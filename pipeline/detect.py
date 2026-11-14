"""Étapes 3 et 4 du pipeline : détection de l'eau et carte d'inondation par épisode (section 7.4 et 7.5)."""

from __future__ import annotations

import logging
import re
import unicodedata
from datetime import datetime, timedelta
from pathlib import Path

import geopandas as gpd
import numpy as np
from rasterio import features
from scipy import ndimage
from shapely.geometry import shape

from .common import ROOT, load_config
from .preprocess import DSWX_INVALID, DSWX_OPEN, DSWX_PARTIAL, DSWX_VEG, Grid, interim, read

log = logging.getLogger("pipeline.detect")

# Classes du raster d'inondation (section 7.4)
NOT_FLOODED, OPEN_WATER, FLOODED_VEG, NODATA = 0, 1, 2, 255


def slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def processed(cfg: dict, name: str) -> Path:
    path = ROOT / cfg["chemins"]["data"] / "processed" / name
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def otsu(values: np.ndarray, bins: int = 256) -> float:
    hist, edges = np.histogram(values, bins=bins)
    centers = (edges[:-1] + edges[1:]) / 2
    w0 = np.cumsum(hist)
    w1 = w0[-1] - w0
    m0 = np.cumsum(hist * centers) / np.maximum(w0, 1)
    m1 = (np.sum(hist * centers) - np.cumsum(hist * centers)) / np.maximum(w1, 1)
    return float(centers[np.argmax(w0 * w1 * (m0 - m1) ** 2)])


def clean(mask: np.ndarray, min_pixels: int) -> np.ndarray:
    """Ouverture morphologique puis suppression des objets trop petits."""
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)))
    labels, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(mask, labels, range(1, n + 1))
    return np.isin(labels, np.flatnonzero(sizes >= min_pixels) + 1)


def parse_time(text: str) -> datetime:
    text = text.rstrip("Z")
    return datetime.fromisoformat(text) if "-" in text else datetime.strptime(text[:13], "%Y%m%dT%H%M")


# ---------------------------------------------------------------- méthode A : DSWx-S1
def method_dswx(cfg: dict, start: datetime) -> tuple[np.ndarray, np.ndarray, np.ndarray, list[str]]:
    end = start + timedelta(hours=cfg["detection"]["fenetre_max_h"])
    used, open_w, veg, valid = [], None, None, None
    for path in sorted(interim(cfg, "D02").glob("D02_wtr_*.tif")):
        acq = parse_time(path.name.split("_")[2])
        if start <= acq <= end:
            wtr = read(path)
            o, v, ok = np.isin(wtr, [DSWX_OPEN, DSWX_PARTIAL]), wtr == DSWX_VEG, ~np.isin(wtr, list(DSWX_INVALID))
            open_w, veg, valid = (o, v, ok) if open_w is None else (open_w | o, veg | v, valid | ok)
            used.append(acq.strftime("%Y-%m-%d %H:%M UTC"))
    return open_w, veg, valid, used


# ---------------------------------------------------------------- méthode B : changement radar Sentinel-1
def method_change(cfg: dict, episode: str) -> tuple[np.ndarray | None, np.ndarray | None, float | None]:
    pair = cfg["detection"]["paires_radar"].get(episode)
    if not pair:
        return None, None, None
    before, after = (read(interim(cfg, "D03", f"D03_vv-db_{t}_{cfg["aoi"]["code"]}_30m.tif")) for t in pair)
    valid = np.isfinite(before) & np.isfinite(after)
    # Le seuil d'Otsu est plafonné par un seuil physique de l'eau libre en VV : sans ce plafond, les sols nus
    # et secs de fin de saison (sombres au radar) sont confondus avec l'eau.
    threshold = min(otsu(after[valid]), cfg["detection"].get("seuil_eau_vv_db", 0.0))
    water = valid & (after < threshold) & ((after - before) < cfg["detection"]["seuil_baisse_db"])
    return water, valid, threshold


def detect_episode(cfg: dict, grid: Grid, episode: dict) -> dict:
    name = episode["nom"]
    start = parse_time(episode["debut"] if "T" in episode["debut"] else episode["debut"] + "T00:00:00")
    permanent = read(interim(cfg, "static", "eau_permanente.tif")) == 1
    hand = read(interim(cfg, "static", "hand_m.tif"))
    plausible = np.nan_to_num(hand, nan=999) <= cfg["detection"]["hand_max_m"]
    min_px = int(np.ceil(cfg["detection"]["surface_min_ha"] * 1e4 / grid.res ** 2))

    a_open, a_veg, a_valid, used = method_dswx(cfg, start)
    b_water, b_valid, threshold = method_change(cfg, name)
    if a_open is None and b_water is None:
        log.warning("%s : aucune acquisition dans la fenêtre de %s h", name, cfg["detection"]["fenetre_max_h"])
        return {"episode": name, "acquisitions": []}

    zeros = np.zeros((grid.height, grid.width), bool)
    a_open, a_veg, a_valid = (x if x is not None else zeros for x in (a_open, a_veg, a_valid))
    b_water, b_valid = (x if x is not None else zeros for x in (b_water, b_valid))
    # Seule l'eau anormale est retenue : un pixel souvent en eau ou en végétation inondée (marée) est exclu.
    max_usual = cfg["detection"]["frequence_habituelle_max"]
    usual_water = np.nan_to_num(read(interim(cfg, "static", "frequence_eau_habituelle.tif")), nan=1) > max_usual
    usual_veg = np.nan_to_num(read(interim(cfg, "static", "frequence_vegetation_inondee.tif")), nan=1) > max_usual
    a_open, a_veg = a_open & ~usual_water, a_veg & ~usual_veg
    b_water = b_water & ~usual_water
    keep = plausible & ~permanent
    open_flood = clean((a_open | b_water) & keep, min_px)
    veg_flood = clean(a_veg & keep, min_px) & ~open_flood

    classes = np.full((grid.height, grid.width), NODATA, "uint8")
    classes[a_valid | b_valid] = NOT_FLOODED
    classes[open_flood] = OPEN_WATER
    classes[veg_flood] = FLOODED_VEG
    confidence = np.zeros_like(classes)
    flooded = open_flood | veg_flood
    confidence[flooded & ((a_open | a_veg) & b_water)] = 100
    confidence[flooded & ((a_open | a_veg) ^ b_water)] = 60
    confidence[flooded & ~(a_open | a_veg | b_water)] = 40  # pixel conservé par le nettoyage morphologique

    tag = slug(name)
    grid.write(processed(cfg, f"carte_inondation_{tag}.tif"), classes, NODATA)
    grid.write(processed(cfg, f"confiance_{tag}.tif"), confidence, 0)

    shapes = [(shape(g), int(v)) for g, v in features.shapes(classes, mask=np.isin(classes, [OPEN_WATER, FLOODED_VEG]),
                                                             transform=grid.transform)]
    if shapes:
        gdf = gpd.GeoDataFrame({"classe": [v for _, v in shapes]}, geometry=[g for g, _ in shapes], crs=grid.crs)
        gdf["type"] = gdf["classe"].map({OPEN_WATER: "eau libre", FLOODED_VEG: "végétation inondée"})
        gdf["surface_ha"] = gdf.area / 1e4
        gdf["geometry"] = gdf.simplify(grid.res / 2)
        gdf.to_crs(cfg["crs"]["stockage"]).to_file(processed(cfg, f"emprise_{tag}.geojson"), driver="GeoJSON")

    ha = grid.res ** 2 / 1e4
    summary = {
        "episode": name, "acquisitions_dswx": used, "paire_radar": cfg["detection"]["paires_radar"].get(name),
        "seuil_otsu_db": None if threshold is None else round(threshold, 2),
        "eau_libre_ha": round(open_flood.sum() * ha), "vegetation_inondee_ha": round(veg_flood.sum() * ha),
        "accord_deux_methodes_ha": round((confidence == 100).sum() * ha),
        "dswx_seul_ha": round((flooded & (a_open | a_veg) & ~b_water).sum() * ha),
        "radar_seul_ha": round((flooded & b_water & ~(a_open | a_veg)).sum() * ha),
    }
    log.info("%s", summary)
    return summary


def run() -> list[dict]:
    cfg = load_config()
    grid = Grid(cfg)
    return [detect_episode(cfg, grid, ep) for ep in cfg["episodes"]]
