"""Projections de la montée de la mer à Douala (D13, GIEC AR6) : zones basses reliées à l'estuaire.

Méthode de la « baignoire connectée » :
- niveau d'eau = pleine mer maximale prévue (modèle harmonique de marée, D12) + montée de la mer (AR6, D13) ;
- une cellule de 30 m est exposée si son altitude (Copernicus DEM, D06) est inférieure ou égale à ce niveau ET si elle
  est reliée à l'eau permanente (estuaire, chenaux) par d'autres cellules exposées ;
- surface et population (WorldPop, D09) sont calculées par polygone et par quartier.

Sorties (contrat de données) : data/processed/projections/{annee}_{ssp}_{borne}_pleine-mer.geojson, propriétés
montee_mer_m, niveau_eau_m, surface_ha, population ; plus quartiers_exposes.csv et resume.json.

Limites déclarées : le Copernicus DEM est un modèle numérique de surface (bâtiments et arbres inclus) avec une
erreur verticale de l'ordre du mètre ; les digues, l'affaissement du sol et l'urbanisation future sont ignorés.
"""

from __future__ import annotations

import glob
import json
import logging
import os

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
import xarray as xr
from rasterio import features
from scipy import ndimage
from shapely.geometry import shape

from .common import ROOT, load_config

log = logging.getLogger("pipeline.projections")
QUANTILES = {"basse": 0.17, "mediane": 0.5, "haute": 0.83}
SSP = ("ssp245", "ssp585")


def sea_level_rise(cfg: dict, years: list[int]) -> dict:
    """Montée de la mer (m, référence 1995-2014) au point AR6 le plus proche du centre de l'AOI."""
    lon, lat = cfg["aoi"]["point_centre"]
    out = {}
    for ssp in SSP:
        path = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D13" / f"D13_ar6-slr-{ssp}_*.nc")))[-1]
        ds = xr.open_dataset(path)
        i = int(np.nanargmin((ds["lat"].values - lat) ** 2 + (ds["lon"].values - lon) ** 2))
        v = ds["sea_level_change"].isel(locations=i)
        out[ssp] = {y: {b: float(v.sel(years=y, quantiles=q, method="nearest")) / 1000 for b, q in QUANTILES.items()}
                    for y in years}
        out["point"] = [float(ds["lon"].values[i]), float(ds["lat"].values[i])]
    return out


def reference_high_tide(cfg: dict) -> float:
    """Pleine mer maximale prévue sur une année par le modèle harmonique (m, niveau moyen)."""
    from . import forecast
    tide = forecast.fit_tide(forecast.sea_level(cfg))
    hours = pd.date_range(f"{cfg['projections']['annee_maree']}-01-01", f"{cfg['projections']['annee_maree']}-12-31 23:00",
                          freq="h")
    return round(float(forecast.predict_tide(tide, hours).max()), 2)


def exposed(alt: np.ndarray, water: np.ndarray, level: float) -> np.ndarray:
    """Cellules de terre sous le niveau et reliées à l'eau permanente (connexité à 8 voisins)."""
    low = (alt <= level) | water
    labels, _ = ndimage.label(low, structure=np.ones((3, 3), bool))
    connected = np.unique(labels[water & (labels > 0)])
    return np.isin(labels, connected[connected > 0]) & ~water


def mangrove_trend(static, pixel_ha: float, exposed_2050: np.ndarray, years: list[int]) -> dict:
    """Scénario mangrove (F-16) : tendance 1996-2020 de Global Mangrove Watch prolongée jusqu'aux horizons.

    Le cahier des charges demande d'appliquer la tendance 1996-2020. Elle est mesurée ici plutôt que supposée :
    si elle est nulle ou positive, aucune perte n'est projetée et le scénario se confond avec le scénario de base."""
    with rasterio.open(static / "mangrove_1996.tif") as a, rasterio.open(static / "mangrove_2020.tif") as b:
        m96, m20 = a.read(1) == 1, b.read(1) == 1
    lost, gained = (m96 & ~m20).sum() * pixel_ha, (~m96 & m20).sum() * pixel_ha
    per_year = (gained - lost) / 24
    return {
        "source": "Global Mangrove Watch v3, 1996 et 2020 (D08)",
        "mangrove_1996_ha": round(float(m96.sum() * pixel_ha)), "mangrove_2020_ha": round(float(m20.sum() * pixel_ha)),
        "perdue_1996_2020_ha": round(float(lost)), "gagnee_1996_2020_ha": round(float(gained)),
        "tendance_nette_ha_par_an": round(float(per_year), 1),
        "mangrove_projetee_ha": {y: round(float(m20.sum() * pixel_ha + per_year * (y - 2020))) for y in years},
        "mangrove_sous_le_niveau_2050_ha": round(float((m20 & exposed_2050).sum() * pixel_ha)),
        "conclusion": ("Tendance nette positive ou nulle : la tendance 1996-2020 ne projette aucune perte de mangrove, "
                       "le scénario se confond avec le scénario de base." if per_year >= 0 else
                       "Tendance nette négative : la perte projetée réduit l'effet tampon des mangroves."),
        "limite": "Résolution de 25 m : les défrichements diffus en lisière de ville peuvent échapper à Global Mangrove Watch.",
    }


def run() -> dict:
    os.environ["PIPELINE_ZONE"] = ""
    cfg = load_config()
    pcfg = cfg["projections"]
    data = ROOT / cfg["chemins"]["data"]
    static = data / "interim" / "static"
    with rasterio.open(static / "altitude_m.tif") as src:
        alt = src.read(1).astype("float32")
        transform, crs = src.transform, src.crs
        pixel_ha = abs(transform.a * transform.e) / 10_000
    with rasterio.open(static / "eau_permanente.tif") as src:
        water = src.read(1) == 1
    with rasterio.open(static / "population.tif") as src:
        pop = np.nan_to_num(src.read(1).astype("float64"))
    alt = np.where(np.isfinite(alt), alt, np.inf)  # sans donnée : jamais exposé

    quartiers = gpd.read_file(data / "processed" / "quartiers_douala.geojson").to_crs(crs)
    q_ids = features.rasterize(((g, i + 1) for i, g in enumerate(quartiers.geometry)), out_shape=alt.shape,
                               transform=transform, fill=0, dtype="int32")
    from .export import arrondissement_code
    quartiers["arrondissement_code"] = quartiers["arrondissement"].map(arrondissement_code)

    tide = reference_high_tide(cfg)
    slr = sea_level_rise(cfg, pcfg["annees"])
    out_dir = data / "processed" / "projections"
    out_dir.mkdir(parents=True, exist_ok=True)
    summary, per_quartier = [], []
    for ssp in SSP:
        for year in pcfg["annees"]:
            for borne in QUANTILES:
                rise = round(slr[ssp][year][borne], 3)
                level = round(tide + rise, 3)
                mask = exposed(alt, water, level)
                # Polygones : surface et population par composante connexe.
                comp, n = ndimage.label(mask, structure=np.ones((3, 3), bool))
                idx = np.arange(1, n + 1)
                area = ndimage.sum(mask, comp, idx) * pixel_ha
                people = ndimage.sum(pop, comp, idx)
                geoms, props = [], []
                for geom, value in features.shapes(comp.astype("int32"), mask=mask, transform=transform):
                    k = int(value) - 1
                    geoms.append(shape(geom))
                    props.append({"montee_mer_m": rise, "niveau_eau_m": level, "surface_ha": round(float(area[k]), 2),
                                  "population": int(round(float(people[k])))})
                name = f"{year}_{ssp}_{borne}_pleine-mer"
                gdf = gpd.GeoDataFrame(props, geometry=geoms, crs=crs)
                gdf = gdf.dissolve(by=["montee_mer_m", "niveau_eau_m", "surface_ha", "population"], as_index=False)
                gdf["geometry"] = gdf.geometry.simplify(pcfg["simplification_m"], preserve_topology=True)
                gdf = gdf[gdf.surface_ha >= pcfg["surface_min_ha"]].to_crs("EPSG:4326")
                gdf.to_file(out_dir / f"{name}.geojson", driver="GeoJSON")
                total_ha = float(mask.sum() * pixel_ha)
                total_pop = int(round(float(pop[mask].sum())))
                summary.append({"annee": year, "ssp": ssp, "borne": borne, "montee_mer_m": rise, "niveau_eau_m": level,
                                "surface_ha": round(total_ha, 1), "population": total_pop, "fichier": f"{name}.geojson"})
                # Exposition par quartier.
                q_area = ndimage.sum(mask, q_ids, np.arange(1, len(quartiers) + 1)) * pixel_ha
                q_pop = ndimage.sum(pop * mask, q_ids, np.arange(1, len(quartiers) + 1))
                for r, a, pp in zip(quartiers.itertuples(), q_area, q_pop):
                    if a > 0:
                        per_quartier.append({"annee": year, "ssp": ssp, "borne": borne, "quartier": r.nom,
                                             "arrondissement_code": r.arrondissement_code,
                                             "surface_ha": round(float(a), 2), "part_surface": round(float(a) / (r.surface_km2 * 100), 4),
                                             "population": int(round(float(pp)))})
                log.info("%s : niveau %.2f m, %.0f ha, %s habitants", name, level, total_ha, total_pop)
    pd.DataFrame(per_quartier).to_csv(out_dir / "quartiers_exposes.csv", index=False)
    level_2050 = tide + slr["ssp245"][2050]["mediane"] if 2050 in pcfg["annees"] else tide
    mangrove = mangrove_trend(static, pixel_ha, exposed(alt, water, level_2050), pcfg["annees"])
    resume = {"methode": "baignoire connectée : altitude <= pleine mer + montée de la mer, relié à l'eau permanente",
              "pleine_mer_reference_m": tide, "annee_maree": pcfg["annee_maree"], "point_ar6": slr["point"],
              "reference_ar6": "1995-2014", "limites": ["Copernicus DEM : modèle de surface (bâtiments, arbres), erreur verticale métrique",
                                                        "digues, affaissement du sol et urbanisation future ignorés"],
              "scenario_mangrove": mangrove, "projections": summary}
    (out_dir / "resume.json").write_text(json.dumps(resume, ensure_ascii=False, indent=2), encoding="utf-8")
    return resume
