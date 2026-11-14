"""Étape 2 du pipeline : découpage et reprojection de toutes les couches sur la grille de référence de 30 m."""

from __future__ import annotations

import glob
import logging
import re
from collections import defaultdict
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject
from scipy import ndimage

from .common import ROOT, load_config

log = logging.getLogger("pipeline.preprocess")

# Classes de la couche WTR de DSWx-S1
DSWX_NOT_WATER, DSWX_OPEN, DSWX_PARTIAL, DSWX_VEG = 0, 1, 2, 3
DSWX_INVALID = {250, 251, 252, 253, 254, 255}


class Grid:
    """Grille de référence : emprise de l'AOI en EPSG:32632, alignée sur la tuile DSWx-S1 T32NNK (multiples de 30 m)."""

    def __init__(self, cfg: dict):
        res = cfg["grille"]["resolution_m"]
        w, s, e, n = cfg["aoi"]["bbox"]
        tr = Transformer.from_crs("EPSG:4326", cfg["crs"]["travail"], always_xy=True)
        xs, ys = tr.transform([w, e, e, w], [s, s, n, n])
        self.left = np.floor(min(xs) / res) * res
        self.top = np.ceil(max(ys) / res) * res
        self.width = int(np.ceil((max(xs) - self.left) / res))
        self.height = int(np.ceil((self.top - min(ys)) / res))
        self.res = res
        self.crs = cfg["crs"]["travail"]
        self.transform = from_origin(self.left, self.top, res, res)

    def empty(self, dtype, fill) -> np.ndarray:
        return np.full((self.height, self.width), fill, dtype=dtype)

    def warp(self, paths: list[str | Path], resampling: Resampling, dtype="float32", nodata=np.nan,
             src_nodata=None) -> np.ndarray:
        """Reprojette une ou plusieurs tuiles sur la grille ; les tuiles suivantes complètent les vides."""
        out = self.empty(dtype, nodata)
        for p in paths:
            with rasterio.open(p) as src:
                tmp = self.empty(dtype, nodata)
                reproject(rasterio.band(src, 1), tmp, src_nodata=src.nodata if src_nodata is None else src_nodata,
                          dst_transform=self.transform, dst_crs=self.crs, dst_nodata=nodata, resampling=resampling)
            empty = np.isnan(out) if np.issubdtype(np.dtype(dtype), np.floating) else out == nodata
            out[empty] = tmp[empty]
        return out

    def write(self, path: Path, arr: np.ndarray, nodata) -> Path:
        path.parent.mkdir(parents=True, exist_ok=True)
        profile = {"driver": "COG", "width": self.width, "height": self.height, "count": 1, "dtype": arr.dtype.name,
                   "crs": self.crs, "transform": self.transform, "nodata": nodata, "compress": "DEFLATE"}
        with rasterio.open(path, "w", **profile) as dst:
            dst.write(arr, 1)
        return path


def interim(cfg: dict, *parts: str) -> Path:
    return ROOT / cfg["chemins"]["data"] / "interim" / Path(*parts)


def raw(cfg: dict, pattern: str) -> list[str]:
    return sorted(p for p in glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / pattern)) if not p.endswith(".json"))


def read(path: Path) -> np.ndarray:
    with rasterio.open(path) as src:
        return src.read(1)


# ---------------------------------------------------------------- couches statiques
def static_layers(cfg: dict, grid: Grid) -> None:
    out = interim(cfg, "static")
    dem = grid.warp(raw(cfg, "D06/*.tif"), Resampling.bilinear)
    grid.write(out / "altitude_m.tif", dem, np.nan)
    gy, gx = np.gradient(dem, grid.res)
    grid.write(out / "pente_deg.tif", np.degrees(np.arctan(np.hypot(gx, gy))).astype("float32"), np.nan)
    grid.write(out / "hand_m.tif", grid.warp(raw(cfg, "D07/*.tif"), Resampling.bilinear), np.nan)
    grid.write(out / "occupation_sol.tif", grid.warp(raw(cfg, "D15/*.tif"), Resampling.mode, "uint8", 0), 0)
    # La population est une somme : on conserve le total lors du passage de 100 m à 30 m.
    grid.write(out / "population.tif", grid.warp(raw(cfg, "D09/*.tif"), Resampling.sum), np.nan)
    # Mangroves : seulement pour les zones côtières (absentes de la configuration de Yagoua).
    for year in cfg["sources"].get("D08", {}).get("annees", []):
        # Dans Global Mangrove Watch, 0 signifie à la fois « absence de mangrove » et nodata : on le conserve tel quel.
        grid.write(out / f"mangrove_{year}.tif", grid.warp(raw(cfg, f"D08/*{year}*.tif"), Resampling.mode, "uint8", 0), 0)
    log.info("Couches statiques écrites dans %s", out)


# ---------------------------------------------------------------- DSWx-S1
DSWX_RE = re.compile(r"OPERA_L3_DSWx-S1_(T\w{5})_(\d{8}T\d{6})Z_(\d{8}T\d{6})Z_.*_(B\d\d_[A-Z]+)\.tif$")


def dswx_acquisitions(cfg: dict) -> dict[str, list[str]]:
    """Une entrée par passage du satellite, avec les tuiles MGRS qui le composent.

    Les tuiles d'un même passage ont des heures de début voisines (à quelques secondes près) : on les regroupe
    par date et par heure. Pour chaque tuile, seule la version de production la plus récente est conservée.
    """
    tiles: dict[tuple[str, str], tuple[str, str, str]] = {}
    for p in raw(cfg, "D02/*_B01_WTR.tif"):
        m = DSWX_RE.search(Path(p).name)
        if not m:
            continue
        tile, acq, prod = m.group(1), m.group(2), m.group(3)
        key = (acq[:11], tile)
        if key not in tiles or prod > tiles[key][1]:
            tiles[key] = (acq, prod, p)
    passes: dict[str, list[tuple[str, str]]] = defaultdict(list)
    for (hour, _), (acq, _, path) in tiles.items():
        passes[hour].append((acq, path))
    return {min(a for a, _ in items): [p for _, p in items] for _, items in sorted(passes.items())}


def dswx_stack(cfg: dict, grid: Grid) -> None:
    out = interim(cfg, "D02")
    zone = cfg["aoi"]["code"]
    acqs = dswx_acquisitions(cfg)
    shape = (grid.height, grid.width)
    dry = {k: np.zeros(shape, "uint16") for k in ("valid", "water", "veg")}
    usual = {k: np.zeros(shape, "uint16") for k in ("valid", "water", "veg")}
    for acq, paths in acqs.items():
        wtr = grid.warp(paths, Resampling.nearest, "uint8", 255)
        grid.write(out / f"D02_wtr_{acq}_{zone}_30m.tif", wtr, 255)
        valid = ~np.isin(wtr, list(DSWX_INVALID))
        water = valid & np.isin(wtr, [DSWX_OPEN, DSWX_PARTIAL])
        veg = valid & (wtr == DSWX_VEG)
        if int(acq[4:6]) in cfg["preprocess"]["mois_saison_seche"]:
            dry["valid"] += valid
            dry["water"] += water
            dry["veg"] += veg
        usual["valid"] += valid
        usual["water"] += water
        usual["veg"] += veg
    # Sur une crue saisonnière (Logone), la situation « habituelle » de référence est la saison sèche.
    if cfg["preprocess"].get("reference_habituelle") == "saison_seche":
        usual = dry

    def ratio(num, den):
        return np.where(den > 0, num / np.maximum(den, 1), np.nan).astype("float32")

    freq = ratio(dry["water"], dry["valid"])
    grid.write(interim(cfg, "static", "frequence_eau_saison_seche.tif"), freq, np.nan)
    permanent = (freq >= cfg["preprocess"]["seuil_eau_permanente"]).astype("uint8")
    grid.write(interim(cfg, "static", "eau_permanente.tif"), permanent, 255)
    # Fréquences habituelles : référence pour ne garder que l'eau anormale (marée, mangrove, lit habituel).
    grid.write(interim(cfg, "static", "frequence_eau_habituelle.tif"), ratio(usual["water"], usual["valid"]), np.nan)
    grid.write(interim(cfg, "static", "frequence_vegetation_inondee.tif"), ratio(usual["veg"], usual["valid"]), np.nan)
    log.info("DSWx-S1 : %s acquisitions, eau permanente sur %.0f ha", len(acqs), permanent.sum() * grid.res ** 2 / 1e4)


# ---------------------------------------------------------------- Sentinel-1 RTC
RTC_RE = re.compile(r"OPERA_L2_RTC-S1_T\d+-\d+-IW\d_(\d{8})T(\d{6})Z_.*_(VV|VH|mask)\.tif$")


def lee_filter(img: np.ndarray, size: int) -> np.ndarray:
    """Filtre de Lee sur l'intensité linéaire, pour réduire le chatoiement radar."""
    valid = np.isfinite(img)
    x = np.where(valid, img, 0.0)
    w = ndimage.uniform_filter(valid.astype(float), size)
    mean = ndimage.uniform_filter(x, size) / np.maximum(w, 1e-6)
    sq = ndimage.uniform_filter(x * x, size) / np.maximum(w, 1e-6)
    var = np.maximum(sq - mean ** 2, 0)
    noise = np.nanmean(var) if np.isfinite(np.nanmean(var)) else 0
    k = var / np.maximum(var + noise, 1e-12)
    return np.where(valid, mean + k * (x - mean), np.nan).astype("float32")


def rtc_mosaics(cfg: dict, grid: Grid) -> None:
    """Mosaïque des bursts d'une même passe, conversion en dB et filtrage.

    Les bursts d'une passe s'étalent sur une à deux minutes (17 h 13 et 17 h 14 par exemple) : on regroupe par heure.
    """
    passes: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
    for p in raw(cfg, "D03/*.tif"):
        m = RTC_RE.search(Path(p).name)
        if m:
            passes[f"{m.group(1)}T{m.group(2)[:2]}0000"][m.group(3)].append(p)
    for key, layers in sorted(passes.items()):
        mask = grid.warp(layers["mask"], Resampling.nearest, "uint8", 255)
        for pol in ("VV", "VH"):
            lin = grid.warp(layers[pol], Resampling.average)
            lin[(mask != 0) | (lin <= 0)] = np.nan
            db = 10 * np.log10(lee_filter(lin, cfg["preprocess"]["taille_filtre_lee"]))
            name = f"D03_{pol.lower()}-db_{key}_{cfg['aoi']['code']}_30m.tif"
            grid.write(interim(cfg, "D03", name), db.astype("float32"), np.nan)
    log.info("Sentinel-1 : %s passes mosaïquées", len(passes))


def run() -> None:
    cfg = load_config()
    grid = Grid(cfg)
    log.info("Grille : %s x %s pixels de %s m (%s)", grid.width, grid.height, grid.res, grid.crs)
    static_layers(cfg, grid)
    dswx_stack(cfg, grid)
    rtc_mosaics(cfg, grid)
