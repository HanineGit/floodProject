"""Export des résultats au format du contrat de données du backend (docs/backend/CONTRAT_DONNEES.md).

Règles communes du contrat : EPSG:4326, dates ISO 8601 en UTC, UTF-8. Les fichiers sont écrits sous data/
(jamais dans Git) et chargés en base par les chargeurs du backend.
"""

from __future__ import annotations

import csv
import glob
import hashlib
import json
import logging
import os
import re
from pathlib import Path

import geopandas as gpd
import numpy as np
import rasterio
from matplotlib import colormaps
from PIL import Image
from rasterio import features
from rasterio.enums import Resampling
from rasterio.warp import calculate_default_transform, reproject
from scipy import ndimage

from .common import ROOT, load_config, sha256_of
from .detect import FLOODED_VEG, NODATA, OPEN_WATER, slug

log = logging.getLogger("pipeline.export")
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}
STORAGE = "EPSG:4326"



# Valeurs de la propriete "type" fixees par le contrat de donnees (sans accents).
TYPES_CONTRAT = {"eau libre": "eau libre", "végétation inondée": "vegetation inondee", "vegetation inondee": "vegetation inondee"}


def _types_contrat(emprise):
    """Ramene la propriete type aux valeurs du contrat ; une valeur inconnue est une erreur."""
    inconnus = set(emprise["type"]) - set(TYPES_CONTRAT)
    if inconnus:
        raise ValueError(f"type d'emprise hors contrat : {sorted(inconnus)}")
    return emprise.assign(type=emprise["type"].map(TYPES_CONTRAT))

def data_root() -> Path:
    """Racine commune des livrables (DATA_DIR du backend), indépendante de la zone traitée."""
    return ROOT / "data"


def _write_csv(path: Path, header: list[str], rows: list[list]) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    return path


# ---------------------------------------------------------------- Douala : référentiel, indicateurs, vulnérabilité
def arrondissement_code(nom: str) -> str:
    """« Douala V » devient DLA5, code utilisé par le backend."""
    m = re.search(r"Douala\s+([IVX]+)$", nom)
    if not m:
        raise ValueError(f"Arrondissement inattendu : {nom}")
    return f"DLA{ROMAN[m.group(1)]}"


def export_douala() -> list[Path]:
    os.environ["PIPELINE_ZONE"] = ""
    cfg = load_config()
    processed = ROOT / cfg["chemins"]["data"] / "processed"
    out = []

    arr = gpd.read_file(processed / "arrondissements_douala.geojson").to_crs(STORAGE)
    arr["code"] = arr["nom"].map(arrondissement_code)
    path = data_root() / "interim" / "D10" / "arrondissements.geojson"
    path.parent.mkdir(parents=True, exist_ok=True)
    arr[["code", "nom", "geometry"]].to_file(path, driver="GeoJSON")
    out.append(path)

    q = gpd.read_file(processed / "quartiers_douala.geojson").to_crs(STORAGE)
    q["arrondissement_code"] = q["arrondissement"].map(arrondissement_code)
    q["methode_contour"] = "voronoi"
    path = data_root() / "interim" / "D10" / "quartiers.geojson"
    q[["nom", "arrondissement_code", "methode_contour", "geometry"]].to_file(path, driver="GeoJSON")
    out.append(path)

    out.append(_write_csv(
        data_root() / "processed" / "quartiers_indicateurs.csv",
        ["quartier", "arrondissement_code", "population", "hand_moyen_m", "altitude_moyenne_m", "taux_bati",
         "mangrove_perdue_ha"],
        [[r.nom, r.arrondissement_code, int(r.population), r.hand_moyen_m, r.altitude_moyenne_m, r.taux_bati,
          r.mangrove_perdue_ha] for r in q.itertuples()]))

    # Vulnérabilité : score appris (régression logistique, section 4 du rapport), sur 100. Les composantes
    # sont les indicateurs qui portent le modèle, pour l'explication dans la fiche quartier.
    version = cfg["export"]["version_vulnerabilite"]
    components = ["population_basse", "densite_cours_eau_km_km2", "densite_drains_km_km2", "part_bati_en_couloir",
                  "densite_population", "hand_moyen_m", "taux_bati"]
    out.append(_write_csv(
        data_root() / "processed" / f"vulnerabilite_{version}.csv",
        ["quartier", "arrondissement_code", "score", *components],
        [[r.nom, r.arrondissement_code, round(100 * r.probabilite_apprise, 1), *[getattr(r, c) for c in components]]
         for r in q.sort_values("rang_appris").itertuples()]))

    with open(processed / "modele_susceptibilite_douala.json", encoding="utf-8") as f:
        m = json.load(f)
    artefact = data_root() / "models" / f"susceptibilite_{version}.json"
    artefact.parent.mkdir(parents=True, exist_ok=True)
    artefact.write_text(json.dumps({"poids": m["poids_appris"]}, ensure_ascii=False, indent=2), encoding="utf-8")
    model = {
        "nom": "susceptibilite_quartiers_douala", "version": version, "algorithme": "regression_logistique",
        "variables": list(m["poids_appris"]),
        "metriques": {"auc_episode_cache": m["modeles"]["regression_logistique"]["auc_moyenne"],
                      "auc_quartier_cache": m["modeles"]["regression_logistique"].get("auc_quartier_cache"),
                      "auc_arrondissement_cache": m["modeles"]["regression_logistique"].get("auc_arrondissement_cache"),
                      "auc_par_episode": m["modeles"]["regression_logistique"]["auc_par_episode"],
                      "exemples": m["exemples"], "inondations": m["positifs"]},
        "periode_apprentissage": [m["episodes"][0], m["episodes"][-1]],
        "sha256": sha256_of(artefact),
    }
    path = data_root() / "processed" / "modele.json"
    path.write_text(json.dumps(model, ensure_ascii=False, indent=2), encoding="utf-8")
    out.append(path)

    # Relation pluie et inondation (F-10) : pluie journalière IMERG, jours d'épisode marqués.
    from .forecast import episode_days, imerg_daily
    rain = imerg_daily(cfg)
    eps = {d.strftime("%Y-%m-%d") for d in episode_days(cfg)}
    out.append(_write_csv(
        data_root() / "processed" / "pluie_journaliere.csv",
        ["date", "pluie_moyenne_mm", "pluie_max_mm", "episode"],
        [[d.strftime("%Y-%m-%d"), r.pluie_moyenne_mm, r.pluie_max_mm, int(d.strftime("%Y-%m-%d") in eps)]
         for d, r in rain.dropna(subset=["pluie_max_mm"]).iterrows()]))

    refs = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D14" / "*references-impact*.csv")))[-1]
    with open(refs, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    out.append(_write_csv(
        data_root() / "processed" / "references_impact.csv",
        ["evenement", "quartier_texte", "type_impact", "nb_menages", "nb_deces", "source", "url", "date_consultation",
         "saisi_par", "verifie_par"],
        [[r["date_evenement"], r["quartier"], r["type_impact"], r["nb_menages"], r["nb_deces"], r["source"], r["url"],
          r["date_consultation"], r["saisi_par"], r["verifie_par"]] for r in rows]))
    return out


# ---------------------------------------------------------------- Yagoua : épisodes observés par radar
def _to_wgs84(src_path: Path, dst_path: Path, resampling: Resampling, nodata,
              dst_crs: str = STORAGE) -> tuple[np.ndarray, list[float]]:
    """Reprojection (EPSG:4326 par défaut). Renvoie le tableau et l'emprise dans le système d'arrivée."""
    with rasterio.open(src_path) as src:
        transform, width, height = calculate_default_transform(src.crs, dst_crs, src.width, src.height, *src.bounds)
        arr = np.full((height, width), nodata, dtype=src.dtypes[0])
        reproject(rasterio.band(src, 1), arr, dst_transform=transform, dst_crs=dst_crs, dst_nodata=nodata,
                  resampling=resampling)
        profile = {"driver": "COG", "width": width, "height": height, "count": 1, "dtype": src.dtypes[0],
                   "crs": dst_crs, "transform": transform, "nodata": nodata, "compress": "DEFLATE"}
    if dst_path.suffix == ".tif":
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        with rasterio.open(dst_path, "w", **profile) as dst:
            dst.write(arr, 1)
    west, north = transform.c, transform.f
    bounds = [west, north + transform.e * height, west + transform.a * width, north]
    return arr, [round(v, 6) for v in bounds]


def _radar_png(src_path: Path, dst_path: Path, vmin: float = -25, span: float = 23) -> list[float]:
    """Image radar en niveaux de gris (eau en noir), fond transparent hors données.

    L'image est reprojetée en EPSG:3857 (projection des fonds de carte web, cahier des charges 7.11) pour se
    superposer exactement ; l'emprise renvoyée reste en degrés [ouest, sud, est, nord] (contrat de données)."""
    from pyproj import Transformer
    arr, b = _to_wgs84(src_path, dst_path.with_suffix(".tmp"), Resampling.bilinear, np.nan, dst_crs="EPSG:3857")
    tr = Transformer.from_crs("EPSG:3857", STORAGE, always_xy=True)
    (west, east), (south, north) = tr.transform([b[0], b[2]], [b[1], b[3]])
    bounds = [round(v, 6) for v in (west, south, east, north)]
    valid = np.isfinite(arr)
    norm = np.clip((np.nan_to_num(arr, nan=vmin) - vmin) / span, 0, 1)
    rgba = (colormaps["gray"](norm) * 255).astype("uint8")
    rgba[..., 3] = np.where(valid, 255, 0)
    Image.fromarray(rgba, "RGBA").save(dst_path, optimize=True)
    return bounds


def _acquisitions(cfg: dict, stamps: list[str]) -> list[list]:
    rows = []
    for p in sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D03" / "*_VV.tif"))):
        name = Path(p).name
        m = re.search(r"OPERA_L2_RTC-S1_(T\d+)-\d+-IW\d_(\d{8}T\d{6})Z_.*_(S1[A-D])_", name)
        if m and any(m.group(2).startswith(s[:11]) for s in stamps):
            rows.append([name.replace("_VV.tif", ""), m.group(3), "RTC-S1",
                         f"{m.group(2)[:4]}-{m.group(2)[4:6]}-{m.group(2)[6:8]}T{m.group(2)[9:11]}:{m.group(2)[11:13]}:"
                         f"{m.group(2)[13:15]}Z", "", m.group(1), "VV,VH",
                         Path(p).relative_to(ROOT).as_posix(), sha256_of(Path(p))])
    return rows


def export_yagoua() -> list[Path]:
    os.environ["PIPELINE_ZONE"] = "yagoua"
    cfg = load_config()
    processed = ROOT / cfg["chemins"]["data"] / "processed"
    interim = ROOT / cfg["chemins"]["data"] / "interim" / "D03"
    out = []
    for ep in cfg["episodes"]:
        tag = slug(ep["nom"])
        pair = cfg["detection"]["paires_radar"][ep["nom"]]
        folder = data_root() / "processed" / "evenements" / pair[1][:8]
        folder.mkdir(parents=True, exist_ok=True)

        classes, _ = _to_wgs84(processed / f"carte_inondation_{tag}.tif", folder / "carte_FUSION.tif",
                               Resampling.nearest, NODATA)
        conf_path = processed / f"confiance_{tag}.tif"
        emprise = gpd.read_file(processed / f"emprise_{tag}.geojson")
        with rasterio.open(conf_path) as src:
            conf = src.read(1)
            ids = features.rasterize(((g, i + 1) for i, g in enumerate(emprise.to_crs(src.crs).geometry)),
                                     out_shape=conf.shape, transform=src.transform, fill=0, dtype="int32")
        emprise["confiance"] = np.round(ndimage.mean(conf, ids, np.arange(1, len(emprise) + 1))).astype(int)
        emprise["methode"] = "FUSION"
        # Contrat : une emprise par méthode et par date d'observation (date de l'image radar « après »).
        (folder / "emprise_FUSION.geojson").unlink(missing_ok=True)
        _types_contrat(emprise)[["type", "surface_ha", "confiance", "methode", "geometry"]].to_crs(STORAGE).to_file(
            folder / f"emprise_FUSION_{pair[1][:8]}.geojson", driver="GeoJSON")

        images = {}
        for role, stamp in (("avant", pair[0]), ("apres", pair[1])):
            src = interim / f"D03_vv-db_{stamp}_{cfg['aoi']['code']}_30m.tif"
            images[f"{role}.png"] = {"emprise": _radar_png(src, folder / f"{role}.png"), "projection_image": "EPSG:3857",
                                     "date": f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:8]}", "capteur": "Sentinel-1 RTC (VV)"}
        (folder / "images.json").write_text(json.dumps(images, ensure_ascii=False, indent=2), encoding="utf-8")

        _write_csv(folder / "acquisitions.csv",
                   ["identifiant_produit", "capteur", "produit", "date_acquisition", "direction", "trace",
                    "polarisations", "chemin_fichier", "sha256"], _acquisitions(cfg, pair))
        validation = processed / f"validation_{tag}.json"
        meta = {"zone": "EXN", "nom": ep["nom"], "debut": ep["debut"], "fin": ep["fin"],
                "validation": json.loads(validation.read_text(encoding="utf-8")) if validation.exists() else None}
        (folder / "evenement.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
        out.append(folder)
    out += export_nisar(cfg)
    return out


def export_nisar(cfg: dict) -> list[Path]:
    """Épisodes observés par NISAR (bande L) : même format que les épisodes Sentinel-1 du contrat de données.

    Pas de carte officielle Copernicus EMS pour ces dates : validation absente (null)."""
    from .nisar import inventory, nisar_file
    processed = ROOT / cfg["chemins"]["data"] / "processed"
    rows = {re.search(r"_(\d{8}T\d{6})_", r["granule"]).group(1)[:13]: r for r in inventory(cfg)}
    names = {"09": "septembre", "10": "octobre", "11": "novembre", "08": "août"}
    stats_path = processed / "nisar_cartes.json"
    stats = {s["crue"]: s for s in json.loads(stats_path.read_text(encoding="utf-8"))} if stats_path.exists() else {}
    out = []
    for label, (t0, t1) in cfg.get("nisar_paires", {}).items():
        tag = f"nisar-{t1[:8]}"
        if not (processed / f"carte_inondation_{tag}.tif").exists():
            continue
        folder = data_root() / "processed" / "evenements" / t1[:8]
        folder.mkdir(parents=True, exist_ok=True)
        _to_wgs84(processed / f"carte_inondation_{tag}.tif", folder / "carte_FUSION.tif", Resampling.nearest, NODATA)
        emprise = gpd.read_file(processed / f"emprise_{tag}.geojson")
        with rasterio.open(processed / f"confiance_{tag}.tif") as src:
            conf = src.read(1)
            ids = features.rasterize(((g, i + 1) for i, g in enumerate(emprise.to_crs(src.crs).geometry)),
                                     out_shape=conf.shape, transform=src.transform, fill=0, dtype="int32")
        emprise["confiance"] = np.round(ndimage.mean(conf, ids, np.arange(1, len(emprise) + 1))).astype(int)
        emprise["methode"] = "FUSION"
        _types_contrat(emprise)[["type", "surface_ha", "confiance", "methode", "geometry"]].to_crs(STORAGE).to_file(
            folder / f"emprise_FUSION_{t1[:8]}.geojson", driver="GeoJSON")
        images, acq = {}, []
        for role, stamp in (("avant", t0), ("apres", t1)):
            src = nisar_file(cfg, "hh", stamp)
            images[f"{role}.png"] = {"emprise": _radar_png(src, folder / f"{role}.png", vmin=-30, span=28),
                                     "projection_image": "EPSG:3857", "date": f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:8]}",
                                     "capteur": "NISAR GCOV, bande L (HH)"}
            r = rows.get(stamp[:13])
            if r:
                g = r["granule"]
                acq.append([g, "NISAR", "GCOV", r["debut_utc"][:19] + "Z", "ascendante" if "_A_" in g else "descendante",
                            g.split("_")[5] if len(g.split("_")) > 5 else "", "HH,HV" if "DHDH" in g else "HH",
                            next((u for u in r["liens"].split() if u.endswith(".h5")), ""), ""])
        (folder / "images.json").write_text(json.dumps(images, ensure_ascii=False, indent=2), encoding="utf-8")
        _write_csv(folder / "acquisitions.csv", ["identifiant_produit", "capteur", "produit", "date_acquisition", "direction",
                                                  "trace", "polarisations", "chemin_fichier", "sha256"], acq)
        month = names.get(t1[4:6], t1[4:6])
        meta = {"zone": "EXN", "nom": f"Crue du Logone, {month} {t1[:4]} (NISAR)",
                "debut": f"{t1[:4]}-{t1[4:6]}-{t1[6:8]}T00:00:00Z", "fin": f"{t1[:4]}-{t1[4:6]}-{t1[6:8]}T23:59:59Z",
                "capteur": "NISAR", "reference_sans_crue": f"{t0[:4]}-{t0[4:6]}-{t0[6:8]}", "validation": None,
                "comparaison_sentinel1": stats.get(t1, {}).get("comparaison_sentinel1"),
                "surfaces_ha": {k: stats.get(t1, {}).get(k) for k in ("eau_libre_ha", "vegetation_inondee_ha")}}
        (folder / "evenement.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
        out.append(folder)
    return out


def run() -> dict:
    result = {"douala": [str(p.relative_to(ROOT)) for p in export_douala()],
              "yagoua": [str(p.relative_to(ROOT)) for p in export_yagoua()]}
    os.environ["PIPELINE_ZONE"] = ""
    log.info("%s", result)
    return result
