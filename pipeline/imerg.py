"""Pluie journalière GPM IMERG (D04) sur l'AOI, extraite par OPeNDAP : seules les cases de 0,1° couvrant la zone
sont lues, au lieu des fichiers mondiaux (environ 28 Mo par jour, 124 Go sur 2015-2026)."""

from __future__ import annotations

import csv
import glob
import logging
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np

from .common import ROOT, file_name, load_config, raw_dir, register

log = logging.getLogger("pipeline.imerg")
OPENDAP = "https://gpm1.gesdisc.eosdis.nasa.gov/opendap/"
DATA = "https://data.gesdisc.earthdata.nasa.gov/data/"
RES = 0.1  # grille IMERG : longitudes de -180 à 180, latitudes de -90 à 90, centres des cases à x,x5


def cell_indices(bbox: list[float]) -> tuple[range, range]:
    """Indices des cases IMERG dont le centre tombe dans l'emprise (au moins une case par direction)."""
    w, s, e, n = bbox

    def span(lo: float, hi: float, offset: float) -> range:
        # centre de la case i : -offset + (i + 0.5) * RES ; arrondi pour absorber les erreurs de virgule flottante
        first = int(np.ceil(round((lo + offset) / RES - 0.5, 6)))
        last = int(np.floor(round((hi + offset) / RES - 0.5, 6)))
        return range(first, max(first, last) + 1)

    return span(w, e, 180), span(s, n, 90)


def parse_ascii(text: str) -> list[float]:
    """Valeurs de pluie d'une réponse OPeNDAP au format ASCII (mm/jour), dans l'ordre longitude puis latitude."""
    values = []
    for line in text.splitlines():
        if line.startswith("precipitation.precipitation["):
            values += [float(v) for v in line.split(",")[1:]]
    return values


def login(attempts: int = 6):
    """Connexion Earthdata retentée : sur un réseau lent, le délai interne d'earthaccess (10 s) est souvent dépassé."""
    import earthaccess

    for attempt in range(1, attempts + 1):
        try:
            auth = earthaccess.login(strategy="environment")
            if auth.authenticated:
                return earthaccess.get_requests_https_session()
        except Exception as exc:  # délai dépassé, coupure réseau
            log.warning("Connexion Earthdata, tentative %s échouée : %s", attempt, type(exc).__name__)
        time.sleep(15 * attempt)
    raise RuntimeError("Connexion Earthdata impossible : vérifier la connexion internet")


def fetch(sess, url: str, attempts: int = 4) -> list[float]:
    for attempt in range(1, attempts + 1):
        try:
            r = sess.get(url, timeout=120)
            r.raise_for_status()
            return parse_ascii(r.text)
        except Exception as exc:  # coupures réseau ou erreurs temporaires du serveur
            log.warning("Tentative %s échouée (%s) : %s", attempt, type(exc).__name__, url.split("/")[-1][:60])
            time.sleep(5 * attempt)
    raise RuntimeError(f"Échec après {attempts} tentatives : {url}")


def run(workers: int = 2) -> Path:
    from .ingest import _has_env_credentials

    cfg = load_config()
    if not _has_env_credentials():
        raise RuntimeError("Identifiants Earthdata absents du fichier .env")
    sess = login()

    inv = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D04" / "*inventaire*.csv")))[-1]
    with open(inv, encoding="utf-8") as f:
        days = {r["debut_utc"][:10]: next(l for l in r["liens"].split() if l.endswith(".nc4")) for r in csv.DictReader(f)}
    lon, lat = cell_indices(cfg["aoi"]["bbox"])
    subset = f".ascii?precipitation[0:0][{lon.start}:{lon.stop - 1}][{lat.start}:{lat.stop - 1}]"
    n_cells = len(lon) * len(lat)

    start, end = (d.replace("-", "") for d in cfg["periodes"]["pluie_imerg"])
    out = raw_dir(cfg, "D04") / file_name("D04", "imerg-journalier", f"{start}T000000", cfg["aoi"]["code"],
                                          f"{n_cells}cases", "csv")
    done = set()
    if out.exists():  # reprise après une coupure : les jours déjà extraits ne sont pas redemandés
        with open(out, encoding="utf-8") as f:
            done = {r["date"] for r in csv.DictReader(f)}
    todo = sorted(d for d in days if d not in done)
    log.info("IMERG : %s jours à extraire, %s déjà présents, %s cases par jour", len(todo), len(done), n_cells)

    new_file = not out.exists()
    with open(out, "a", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        if new_file:
            w.writerow(["date", "pluie_moyenne_mm", "pluie_max_mm", "nb_cases"])
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = {pool.submit(fetch, sess, days[d].replace(DATA, OPENDAP) + subset): d for d in todo}
            for k, fut in enumerate(as_completed(futures), 1):
                d = futures[fut]
                try:
                    vals = np.array([v for v in fut.result() if v >= 0])
                except RuntimeError as exc:
                    log.error("%s : %s", d, exc)
                    continue
                if vals.size:
                    w.writerow([d, round(float(vals.mean()), 2), round(float(vals.max()), 2), vals.size])
                if k % 200 == 0:
                    f.flush()
                    log.info("%s / %s jours extraits", k, len(todo))

    # Tri chronologique et enregistrement au catalogue.
    with open(out, encoding="utf-8") as f:
        rows = sorted(csv.DictReader(f), key=lambda r: r["date"])
    with open(out, "w", encoding="utf-8", newline="") as f:
        wr = csv.DictWriter(f, fieldnames=["date", "pluie_moyenne_mm", "pluie_max_mm", "nb_cases"])
        wr.writeheader()
        wr.writerows(rows)
    register(cfg, out, "D04", "imerg-journalier", OPENDAP + "GPM_L3/GPM_3IMERGDL.07/",
             date_acquisition=f"{rows[0]['date']}/{rows[-1]['date']}", crs="EPSG:4326", resolution_m="0.1 degre",
             attribution="GPM IMERG Late Run V07, NASA GES DISC",
             commentaire=f"{len(rows)} jours ; moyenne et maximum des {n_cells} cases IMERG couvrant l'AOI (mm/jour)")
    log.info("IMERG terminé : %s jours dans %s", len(rows), out.name)
    return out
