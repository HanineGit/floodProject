"""Contrôle qualité des données et des livrables (cahier des charges, section 6.6).

Contrôles :
- catalogue : chaque fichier existe, et son empreinte SHA-256 correspond (fichiers de moins de 200 Mo) ;
- rasters de la grille de 30 m : système de coordonnées, part de pixels valides (seuil 80 %), plages de valeurs
  (rétrodiffusion entre -40 et +10 dB) ;
- séries : pluie IMERG entre 0 et 500 mm/jour sans jour manquant, marée entre -3 et +3 m ;
- livrables : colonnes du contrat de données, géométries valides en EPSG:4326, emprises dans les zones d'étude.

Sortie : data/processed/qualite.json (détail) et qualite.csv (une ligne par contrôle).
"""

from __future__ import annotations

import csv
import glob
import hashlib
import json
import logging
import os
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
from shapely.geometry import box

from .common import ROOT

log = logging.getLogger("pipeline.qualite")
DATA = ROOT / "data"
ZONES = {"DLA": box(9.60, 3.95, 9.85, 4.15), "EXN": box(14.60, 10.20, 15.60, 12.20)}  # migration 0004 du backend
EXN_PROPOSEE = box(14.60, 9.95, 15.60, 12.20)
MAX_HASH = 200 * 1024 * 1024


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def check_catalog(path: Path) -> list[dict]:
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    missing, mismatch, hashed = [], [], 0
    for r in rows:
        f = ROOT / r["chemin_fichier"]
        if not f.exists():
            missing.append(r["chemin_fichier"])
            continue
        if r.get("sha256") and f.stat().st_size <= MAX_HASH:
            hashed += 1
            if _sha256(f) != r["sha256"]:
                mismatch.append(r["chemin_fichier"])
    return [
        {"controle": "catalogue : fichiers présents", "objet": str(path.relative_to(ROOT)), "valeur": f"{len(rows) - len(missing)}/{len(rows)}",
         "ok": not missing, "detail": missing[:10]},
        {"controle": "catalogue : empreintes SHA-256", "objet": str(path.relative_to(ROOT)), "valeur": f"{hashed - len(mismatch)}/{hashed} vérifiées",
         "ok": not mismatch, "detail": mismatch[:10]},
    ]


def check_rasters(folder: Path) -> list[dict]:
    out = []
    # Masques et comptages : la valeur 0 (absent, aucun habitant) est déclarée « sans donnée », la règle ne s'applique pas.
    masks = ("mangrove_", "population", "eau_permanente", "occupation_sol")
    for p in sorted(folder.rglob("*.tif")):
        with rasterio.open(p) as src:
            if p.name.startswith("D02_wtr"):
                raw = src.read(1)
                valid = float((raw < 250).mean())  # DSWx : 0 = pas d'eau (valeur valide), 250 et plus = invalide
            elif p.name.startswith(masks):
                continue
            else:
                a = src.read(1, masked=True)
                valid = float(1 - np.ma.getmaskarray(a).mean()) if a.size else 0.0
            out.append({"controle": "raster : pixels valides >= 80 %", "objet": str(p.relative_to(ROOT)),
                        "valeur": f"{100 * valid:.1f} %", "ok": valid >= 0.8,
                        "detail": "acquisition partielle ou hors de la zone : ignorée par la détection" if valid < 0.8 else ""})
            if "-db_" in p.name:
                arr = src.read(1, masked=True).compressed().astype("float64")
                arr = arr[np.isfinite(arr)]
                if not arr.size:
                    continue
                # Bande C (Sentinel-1) : [-40 ; +10] dB. Bande L (NISAR) : le bâti renvoie plus de +10 dB en HH.
                hi_max = 20 if p.name.startswith("D01_") else 10
                lo, hi = float(np.percentile(arr, 1)), float(np.percentile(arr, 99))
                out.append({"controle": f"raster : rétrodiffusion dans [-40 ; +{hi_max}] dB", "objet": str(p.relative_to(ROOT)),
                            "valeur": f"{lo:.1f} à {hi:.1f} dB (centiles 1-99)", "ok": lo >= -40 and hi <= hi_max, "detail": ""})
    return out


def check_series() -> list[dict]:
    out = []
    f = sorted(glob.glob(str(DATA / "raw" / "D04" / "*imerg-journalier*.csv")))
    if f:
        r = pd.read_csv(f[-1], parse_dates=["date"])
        days = pd.date_range(r.date.min(), r.date.max(), freq="D")
        ok_range = bool(r.pluie_max_mm.between(0, 500).all())
        out.append({"controle": "pluie IMERG dans [0 ; 500] mm/jour", "objet": Path(f[-1]).name,
                    "valeur": f"max {r.pluie_max_mm.max():.1f} mm", "ok": ok_range, "detail": ""})
        out.append({"controle": "pluie IMERG : jours manquants", "objet": Path(f[-1]).name,
                    "valeur": f"{len(days) - r.date.nunique()} sur {len(days)}", "ok": len(days) == r.date.nunique(), "detail": ""})
    f = sorted(p for p in glob.glob(str(DATA / "raw" / "D12" / "*sea-level*.json")) if not p.endswith(".json.json"))
    if f:
        s = pd.Series(json.load(open(f[-1], encoding="utf-8"))["hourly"]["sea_level_height_msl"], dtype=float).dropna()
        out.append({"controle": "niveau de la mer dans [-3 ; +3] m", "objet": Path(f[-1]).name,
                    "valeur": f"{s.min():.2f} à {s.max():.2f} m", "ok": bool(s.between(-3, 3).all()), "detail": ""})
    return out


CONTRAT = {
    "processed/quartiers_indicateurs.csv": {"quartier", "arrondissement_code", "population", "hand_moyen_m", "altitude_moyenne_m", "taux_bati", "mangrove_perdue_ha"},
    "processed/vulnerabilite_*.csv": {"quartier", "arrondissement_code", "score"},
    "processed/previsions_*.csv": {"quartier", "arrondissement_code", "date_emission", "date_cible", "horizon_h", "probabilite", "niveau", "facteurs"},
    "processed/fenetres_critiques.csv": {"debut", "fin", "pluie_prevue_mm", "maree_max_m", "niveau"},
    "processed/references_impact.csv": {"evenement", "quartier_texte", "type_impact", "nb_menages", "nb_deces", "source", "url", "date_consultation", "saisi_par"},
    "processed/evenements/*/acquisitions.csv": {"identifiant_produit", "capteur", "produit", "date_acquisition", "direction", "trace", "polarisations", "chemin_fichier", "sha256"},
    "processed/projections/quartiers_exposes.csv": {"annee", "ssp", "borne", "quartier", "arrondissement_code", "surface_ha", "population"},
}


def check_deliverables() -> list[dict]:
    out = []
    for pattern, cols in CONTRAT.items():
        files = sorted(glob.glob(str(DATA / pattern)))
        if not files:
            out.append({"controle": "livrable : présent", "objet": pattern, "valeur": "absent", "ok": False, "detail": ""})
        for f in files:
            header = set(next(csv.reader(open(f, encoding="utf-8"))))
            miss = sorted(cols - header)
            out.append({"controle": "livrable : colonnes du contrat", "objet": str(Path(f).relative_to(ROOT)),
                        "valeur": "conformes" if not miss else f"manquantes : {miss}", "ok": not miss, "detail": ""})
    geo = [(p, "DLA") for p in ("interim/D10/arrondissements.geojson", "interim/D10/quartiers.geojson")]
    geo += [(str(Path(p).relative_to(DATA)), "EXN") for p in glob.glob(str(DATA / "processed" / "evenements" / "*" / "emprise_*.geojson"))]
    geo += [(str(Path(p).relative_to(DATA)), "DLA") for p in glob.glob(str(DATA / "processed" / "projections" / "*_mediane_*.geojson"))]
    for rel, zone in geo:
        g = gpd.read_file(DATA / rel)
        pts = g.geometry.representative_point()
        inside = int(pts.within(ZONES[zone]).sum())
        res = {"controle": f"géométries valides, EPSG:4326, dans la zone {zone}", "objet": "data/" + rel.replace("\\", "/"),
               "valeur": f"{inside}/{len(g)} dans la zone, {int((~g.is_valid).sum())} invalide(s)",
               "ok": g.crs is not None and g.crs.to_epsg() == 4326 and bool(g.is_valid.all()) and inside == len(g), "detail": ""}
        if zone == "EXN" and inside < len(g):
            res["detail"] = f"{int(pts.within(EXN_PROPOSEE).sum())}/{len(g)} avec la limite sud proposée à 9,95° N (migration 0007)"
        out.append(res)
    return out


def run() -> dict:
    os.environ["PIPELINE_ZONE"] = ""
    checks = []
    for cat in (DATA / "catalog.csv", DATA / "yagoua" / "catalog.csv"):
        if cat.exists():
            checks += check_catalog(cat)
    for folder in (DATA / "interim", DATA / "yagoua" / "interim"):
        if folder.exists():
            checks += check_rasters(folder)
    checks += check_series()
    checks += check_deliverables()
    out_dir = DATA / "processed"
    pd.DataFrame(checks).to_csv(out_dir / "qualite.csv", index=False)
    summary = {"controles": len(checks), "conformes": sum(c["ok"] for c in checks),
               "non_conformes": [f"{c['controle']} | {c['objet']} | {c['valeur']} {c['detail']}".strip() for c in checks if not c["ok"]]}
    (out_dir / "qualite.json").write_text(json.dumps({"resume": summary, "controles": checks}, ensure_ascii=False, indent=2,
                                                     default=str), encoding="utf-8")
    log.info("Contrôle qualité : %s/%s conformes", summary["conformes"], summary["controles"])
    return summary
