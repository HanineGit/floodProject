"""Lecture à distance des produits NISAR GCOV sur l'AOI, sans télécharger les fichiers complets (environ 6,5 Go chacun)."""

from __future__ import annotations

import csv
import glob
import io
import logging
import re
import time

import numpy as np
import requests
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject

from .common import ROOT, load_config
from .preprocess import Grid, interim, lee_filter, read

log = logging.getLogger("pipeline.nisar")
GRIDS = "/science/LSAR/GCOV/grids/frequencyA"


def inventory(cfg: dict) -> list[dict]:
    path = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D01" / "*inventaire*.csv")))[-1]
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


class CachedHttpFile(io.RawIOBase):
    """Fichier distant lu par requêtes HTTP Range, avec cache par blocs, délai par requête et reprises.

    Remplace fsspec, qui peut rester bloqué indéfiniment sur une connexion instable.
    """

    def __init__(self, url: str, sess, block: int = 1 << 20, timeout: int = 60, retries: int = 5):
        self.url, self.sess, self.block, self.timeout, self.retries = url, sess, block, timeout, retries
        self.pos, self.cache = 0, {}
        r = self._get(0, 0)
        self.size = int(r.headers["Content-Range"].split("/")[-1])

    def _get(self, start: int, end: int):
        for attempt in range(1, self.retries + 1):
            try:
                r = self.sess.get(self.url, headers={"Range": f"bytes={start}-{end}"}, timeout=self.timeout)
                r.raise_for_status()
                return r
            except requests.RequestException as exc:
                log.warning("Requête %s-%s, tentative %s échouée : %s", start, end, attempt, type(exc).__name__)
                time.sleep(5 * attempt)
        raise TimeoutError(f"Lecture impossible après {self.retries} tentatives")

    def _block(self, i: int) -> bytes:
        if i not in self.cache:
            start = i * self.block
            self.cache[i] = self._get(start, min(start + self.block, self.size) - 1).content
        return self.cache[i]

    def readable(self) -> bool:
        return True

    def seekable(self) -> bool:
        return True

    def tell(self) -> int:
        return self.pos

    def seek(self, offset: int, whence: int = 0) -> int:
        self.pos = offset if whence == 0 else self.pos + offset if whence == 1 else self.size + offset
        return self.pos

    def read(self, n: int = -1) -> bytes:
        end = self.size if n < 0 else min(self.pos + n, self.size)
        out = bytearray()
        while self.pos < end:
            i, off = divmod(self.pos, self.block)
            chunk = self._block(i)[off: off + end - self.pos]
            out += chunk
            self.pos += len(chunk)
        return bytes(out)

    def readinto(self, buf) -> int:
        data = self.read(len(buf))
        buf[: len(data)] = data
        return len(data)


def open_remote(url: str):
    import earthaccess
    import h5py

    from .ingest import _has_env_credentials

    if not _has_env_credentials():
        raise RuntimeError("Identifiants Earthdata absents du fichier .env")
    earthaccess.login(strategy="environment")
    f = CachedHttpFile(url, earthaccess.get_requests_https_session())
    return f, h5py.File(f, "r")


def probe(url: str) -> None:
    f, h = open_remote(url)
    with f, h:
        grp = h[GRIDS]
        for k in grp:
            obj = grp[k]
            print(k, getattr(obj, "shape", ""), getattr(obj, "dtype", ""), getattr(obj, "chunks", ""))
        proj = grp["projection"]
        print("projection", {k: proj.attrs[k] for k in proj.attrs})


def extract(cfg: dict, grid: Grid, row: dict, pols=("HHHH", "HVHV")) -> list:
    """Lit la fenêtre couvrant l'AOI, puis reprojette sur la grille de 30 m (moyenne de la puissance linéaire)."""
    url = next(u for u in row["liens"].split() if u.endswith(".h5"))
    stamp = re.search(r"_(\d{8}T\d{6})_", row["granule"]).group(1)
    f, h = open_remote(url)
    written = []
    with f, h:
        grp = h[GRIDS]
        xs, ys = grp["xCoordinates"][:], grp["yCoordinates"][:]
        epsg = int(grp["projection"].attrs.get("epsg_code", grp["projection"][()]))
        tr = Transformer.from_crs(grid.crs, f"EPSG:{epsg}", always_xy=True)
        gx = [grid.left, grid.left + grid.width * grid.res]
        gy = [grid.top - grid.height * grid.res, grid.top]
        cx, cy = tr.transform([gx[0], gx[1], gx[1], gx[0]], [gy[0], gy[0], gy[1], gy[1]])
        margin = 500
        cols = np.flatnonzero((xs >= min(cx) - margin) & (xs <= max(cx) + margin))
        rows = np.flatnonzero((ys >= min(cy) - margin) & (ys <= max(cy) + margin))
        if cols.size == 0 or rows.size == 0:
            log.warning("%s ne couvre pas l'AOI", row["granule"])
            return written
        r0, r1, c0, c1 = rows.min(), rows.max() + 1, cols.min(), cols.max() + 1
        dx, dy = xs[1] - xs[0], ys[1] - ys[0]
        transform = from_origin(xs[c0] - dx / 2, ys[r0] - dy / 2, dx, -dy)
        log.info("%s : fenêtre de %s x %s pixels", stamp, r1 - r0, c1 - c0)
        for pol in pols:
            if pol not in grp:
                continue
            src = grp[pol][r0:r1, c0:c1].astype("float32")
            src[(src <= 0) | ~np.isfinite(src)] = np.nan
            dst = grid.empty("float32", np.nan)
            reproject(src, dst, src_transform=transform, src_crs=f"EPSG:{epsg}", src_nodata=np.nan,
                      dst_transform=grid.transform, dst_crs=grid.crs, dst_nodata=np.nan, resampling=Resampling.average)
            db = 10 * np.log10(lee_filter(dst, cfg["preprocess"]["taille_filtre_lee"]))
            path = interim(cfg, "D01", f"D01_{pol[:2].lower()}-db_{stamp}_{cfg["aoi"]["code"]}_30m.tif")
            written.append(grid.write(path, db.astype("float32"), np.nan))
    return written


def run(dates: list[str] | None = None, attempts: int = 4) -> dict[str, str]:
    """Une date en échec n'interrompt pas les autres ; chaque date est retentée en cas de coupure réseau.

    Les dates par défaut sont celles de la configuration de la zone (clé nisar_dates).
    """
    cfg = load_config()
    grid = Grid(cfg)
    dates = dates or cfg.get("nisar_dates", [])
    results = {}
    for row in inventory(cfg):
        day = row["debut_utc"][:10]
        if day not in dates:
            continue
        stamp = re.search(r"_(\d{8}T\d{6})_", row["granule"]).group(1)
        if interim(cfg, "D01", f"D01_hv-db_{stamp}_{cfg["aoi"]["code"]}_30m.tif").exists():
            results[day] = "déjà extrait"
            continue
        for attempt in range(1, attempts + 1):
            try:
                extract(cfg, grid, row)
                results[day] = "ok"
                break
            except Exception as exc:  # coupures réseau : FSTimeoutError, ClientError, OSError
                log.warning("%s, tentative %s échouée : %s", day, attempt, type(exc).__name__)
                results[day] = f"échec : {type(exc).__name__}"
                time.sleep(30 * attempt)
    log.info("Bilan NISAR : %s", results)
    return results


LAND_COVER = {10: "arbres", 50: "bâti", 95: "mangrove", 90: "zone humide herbacée", 30: "prairie", 40: "cultures"}


def nisar_file(cfg: dict, pol: str, stamp: str):
    """Fichier extrait pour une date : la correspondance se fait à la minute près (AAAAMMJJTHHMM)."""
    matches = sorted(interim(cfg, "D01").glob(f"D01_{pol}-db_{stamp[:13]}*_{cfg['aoi']['code']}_30m.tif"))
    return matches[0] if matches else None


def compare(threshold_db: float = 3.0) -> list[dict]:
    """Variation de HH et HV par occupation du sol, pour chaque paire de la configuration (clé nisar_paires) :
    part de pixels qui s'assombrissent (eau libre) ou s'éclaircissent (double rebond sous végétation ou bâti)."""
    cfg = load_config()
    lc = read(interim(cfg, "static", "occupation_sol.tif"))
    usual = np.nan_to_num(read(interim(cfg, "static", "frequence_eau_habituelle.tif")), nan=1) > 0.2
    rows = []
    for label, (t0, t1) in cfg.get("nisar_paires", {}).items():
        paths = [nisar_file(cfg, p, t) for p in ("hh", "hv") for t in (t0, t1)]
        if not all(paths):
            log.warning("Paire %s incomplète", label)
            continue
        hh0, hh1, hv0, hv1 = (read(p) for p in paths)
        d_hh, d_hv = hh1 - hh0, hv1 - hv0
        for code, name in LAND_COVER.items():
            m = (lc == code) & ~usual & np.isfinite(d_hh)
            if m.sum() < 100:
                continue
            rows.append({"paire": label, "occupation": name, "pixels": int(m.sum()),
                         "hh_moyen_db": round(float(np.mean(d_hh[m])), 2),
                         "hh_baisse_pct": round(100 * float(np.mean(d_hh[m] < -threshold_db)), 2),
                         "hh_hausse_pct": round(100 * float(np.mean(d_hh[m] > threshold_db)), 2),
                         "hv_moyen_db": round(float(np.nanmean(d_hv[m])), 2)})
    return rows
