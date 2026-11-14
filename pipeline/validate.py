"""Validation des cartes d'inondation contre les délimitations officielles Copernicus EMS (source D16)."""

from __future__ import annotations

import glob
import json
import logging
import zipfile

import geopandas as gpd
import numpy as np
from rasterio import features
from shapely.geometry import box

from .common import ROOT, load_config
from .detect import FLOODED_VEG, NODATA, OPEN_WATER, processed, slug
from .preprocess import Grid, read

log = logging.getLogger("pipeline.validate")


def ems_layer(cfg: dict, activation: str, layer: str) -> gpd.GeoDataFrame:
    """Lit une couche (observedEvent, imageFootprint) d'un produit Copernicus EMS, découpée sur l'AOI."""
    pattern = str(ROOT / cfg["chemins"]["data"] / "raw" / "D16" / f"D16_{activation.lower()}-*.zip")
    path = sorted(glob.glob(pattern))[-1]
    name = next(n for n in zipfile.ZipFile(path).namelist() if layer in n and n.endswith(".shp"))
    gdf = gpd.read_file(f"zip://{path}!{name}")
    return gpd.clip(gdf.to_crs(cfg["crs"]["stockage"]), box(*cfg["aoi"]["bbox"]))


def rasterize(gdf: gpd.GeoDataFrame, grid: Grid) -> np.ndarray:
    geoms = [g for g in gdf.to_crs(grid.crs).geometry if g is not None and not g.is_empty]
    if not geoms:
        return np.zeros((grid.height, grid.width), bool)
    return features.rasterize(((g, 1) for g in geoms), out_shape=(grid.height, grid.width),
                              transform=grid.transform, fill=0, dtype="uint8").astype(bool)


def scores(ours: np.ndarray, ref: np.ndarray, area: np.ndarray, pixel_km2: float) -> dict:
    tp = int((ours & ref & area).sum())
    fp = int((ours & ~ref & area).sum())
    fn = int((~ours & ref & area).sum())
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return {
        "surface_officielle_km2": round((ref & area).sum() * pixel_km2, 1),
        "surface_detectee_km2": round((ours & area).sum() * pixel_km2, 1),
        "surface_commune_km2": round(tp * pixel_km2, 1),
        "precision": round(precision, 3),   # part de notre détection confirmée par la carte officielle
        "rappel": round(recall, 3),         # part de l'inondation officielle que nous retrouvons
        "f1": round(2 * precision * recall / (precision + recall), 3) if precision + recall else 0.0,
        "iou": round(tp / (tp + fp + fn), 3) if tp + fp + fn else 0.0,
    }


def validate_episode(cfg: dict, grid: Grid, episode: dict, ems: dict) -> dict:
    tag = slug(episode["nom"])
    classes = read(processed(cfg, f"carte_inondation_{tag}.tif"))
    ref = rasterize(ems_layer(cfg, ems["activation"], "observedEvent"), grid)
    footprint = rasterize(ems_layer(cfg, ems["activation"], "imageFootprint"), grid)
    # Comparaison limitée aux pixels observés par les deux sources.
    area = footprint & (classes != NODATA)
    ours = np.isin(classes, [OPEN_WATER, FLOODED_VEG])
    result = {"episode": episode["nom"], "reference": f"Copernicus EMS {ems['activation']} ({ems['image']})",
              "zone_comparee_km2": round(area.sum() * grid.res ** 2 / 1e6, 1),
              **scores(ours, ref, area, grid.res ** 2 / 1e6)}
    with open(processed(cfg, f"validation_{tag}.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    log.info("%s", result)
    return result


def run() -> list[dict]:
    cfg = load_config()
    grid = Grid(cfg)
    return [validate_episode(cfg, grid, ep, ems) for ep, ems in zip(cfg["episodes"], cfg.get("copernicus_ems", []))]
