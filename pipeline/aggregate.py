"""Étapes 5 et 6 du pipeline : contours des quartiers, indicateurs par quartier et indice de vulnérabilité (section 7.6 et 7.7)."""

from __future__ import annotations

import csv
import glob
import json
import logging
import unicodedata

import geopandas as gpd
import numpy as np
import shapely
from rasterio import features
from scipy import ndimage
from shapely.geometry import LineString, MultiPoint, Point, box
from shapely.ops import linemerge, polygonize, unary_union

from .common import ROOT, load_config
from .detect import processed
from .preprocess import Grid, interim, read

log = logging.getLogger("pipeline.aggregate")
BUILT = 50  # classe « bâti » d'ESA WorldCover


def norm(text: str) -> str:
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower().strip()


def osm_elements(cfg: dict) -> list[dict]:
    path = [p for p in glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D10" / "*.json"))
            if not p.endswith(".json.json")][0]
    with open(path, encoding="utf-8") as f:
        return json.load(f)["elements"]


def _relation_polygon(rel: dict):
    lines = [LineString([(p["lon"], p["lat"]) for p in m["geometry"]])
             for m in rel["members"] if m.get("role") == "outer" and m.get("geometry")]
    return unary_union(list(polygonize(linemerge(lines))))


def arrondissements(cfg: dict, elements: list[dict]) -> gpd.GeoDataFrame:
    prefix = cfg["aggregate"]["prefixe_arrondissements"]
    rows = [{"nom": e["tags"]["name"], "geometry": _relation_polygon(e)} for e in elements
            if e["type"] == "relation" and e.get("tags", {}).get("admin_level") == "8"
            and e["tags"].get("name", "").startswith(prefix)]
    return gpd.GeoDataFrame(rows, crs="EPSG:4326")


def quartiers(cfg: dict, elements: list[dict], arr: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Contours approximés : polygones de Voronoï des points OpenStreetMap, découpés par arrondissement (section 7.6)."""
    pts = [{"nom": e["tags"]["name"], "geometry": Point(e["lon"], e["lat"])} for e in elements
           if e["type"] == "node" and e.get("tags", {}).get("place") in ("suburb", "quarter", "neighbourhood")
           and e["tags"].get("name")]
    pts += [{"nom": p["nom"], "geometry": Point(p["lon"], p["lat"])} for p in cfg["aggregate"].get("points_ajoutes", [])]
    gdf = gpd.GeoDataFrame(pts, crs="EPSG:4326").drop_duplicates("nom").to_crs(cfg["crs"]["travail"])
    arr_w = arr.to_crs(cfg["crs"]["travail"])
    city = arr_w.union_all().intersection(gpd.GeoSeries([box(*cfg["aoi"]["bbox"])], crs="EPSG:4326")
                                          .to_crs(cfg["crs"]["travail"]).iloc[0])
    cells = shapely.voronoi_polygons(MultiPoint(list(gdf.geometry)), extend_to=city.envelope)
    rows = []
    for cell in cells.geoms:
        inside = gdf[gdf.within(cell)]
        if inside.empty:
            continue
        q = inside.iloc[0]
        home = arr_w[arr_w.contains(q.geometry)]
        if home.empty:
            continue
        geom = cell.intersection(home.geometry.iloc[0]).intersection(city)
        if not geom.is_empty:
            rows.append({"nom": q["nom"], "arrondissement": home["nom"].iloc[0], "geometry": geom})
    out = gpd.GeoDataFrame(rows, crs=cfg["crs"]["travail"])
    out["id"] = range(1, len(out) + 1)
    return out


WATERWAYS = ("river", "stream", "canal", "drain", "ditch")
DRAINS = ("drain", "ditch", "canal")


def waterways(cfg: dict, elements: list[dict], kinds: tuple[str, ...]) -> gpd.GeoDataFrame:
    lines = [LineString([(p["lon"], p["lat"]) for p in e["geometry"]]) for e in elements
             if e["type"] == "way" and e.get("tags", {}).get("waterway") in kinds and e.get("geometry")]
    return gpd.GeoDataFrame(geometry=lines, crs="EPSG:4326").to_crs(cfg["crs"]["travail"])


def line_density(lines: gpd.GeoDataFrame, q: gpd.GeoDataFrame) -> list[float]:
    """Longueur de réseau par quartier, en km par km²."""
    joined = gpd.overlay(lines, q[["id", "geometry"]], how="intersection", keep_geom_type=True)
    length = joined.assign(l=joined.length).groupby("id")["l"].sum()
    return [float(length.get(i, 0) / 1000 / (a / 1e6)) for i, a in zip(q["id"], q.area)]


def indicators(cfg: dict, grid: Grid, q: gpd.GeoDataFrame, elements: list[dict]) -> gpd.GeoDataFrame:
    ids = features.rasterize(((g, i) for g, i in zip(q.geometry, q["id"])), out_shape=(grid.height, grid.width),
                             transform=grid.transform, fill=0, dtype="int32")
    labels = q["id"].to_numpy()
    static = {k: read(interim(cfg, "static", f"{k}.tif")) for k in ("hand_m", "altitude_m", "population", "occupation_sol",
                                                                      "mangrove_1996", "mangrove_2020", "pente_deg")}

    def mean(arr):
        return ndimage.mean(np.nan_to_num(arr), ids, labels)

    pop = np.nan_to_num(static["population"])
    hand = np.nan_to_num(static["hand_m"], nan=99)
    q["population"] = ndimage.sum(pop, ids, labels).round()
    q["hand_moyen_m"] = mean(static["hand_m"]).round(2)
    q["part_hand_moins_2m"] = ndimage.mean(hand < 2, ids, labels).round(3)
    # Population vivant à moins de 2 m au-dessus d'un cours d'eau : exposition directe.
    q["population_basse"] = ndimage.sum(pop * (hand < 2), ids, labels).round()
    q["altitude_moyenne_m"] = mean(static["altitude_m"]).round(2)
    q["pente_moyenne_deg"] = mean(static["pente_deg"]).round(2)
    q["taux_bati"] = ndimage.mean(static["occupation_sol"] == BUILT, ids, labels).round(3)
    # Perte de mangrove dans un rayon de 2 km autour du quartier.
    lost = (static["mangrove_1996"] == 1) & (static["mangrove_2020"] != 1)
    radius = int(2000 / grid.res)
    ha = grid.res ** 2 / 1e4
    q["mangrove_perdue_ha"] = [round(float(lost[_buffer_mask(ids == i, radius)].sum() * ha), 1) for i in labels]
    network = waterways(cfg, elements, WATERWAYS)
    q["densite_cours_eau_km_km2"] = np.round(line_density(network, q), 2)
    q["densite_drains_km_km2"] = np.round(line_density(waterways(cfg, elements, DRAINS), q), 2)
    # Bâti construit dans le lit des cours d'eau (moins de 50 m) : principal facteur relevé par Bruckmann et al. (2019).
    on_water = features.rasterize(((g, 1) for g in network.geometry), out_shape=(grid.height, grid.width),
                                  transform=grid.transform, fill=0, dtype="uint8").astype(bool)
    corridor = ndimage.distance_transform_edt(~on_water) * grid.res < cfg["aggregate"]["couloir_m"]
    q["part_bati_en_couloir"] = ndimage.mean((static["occupation_sol"] == BUILT) & corridor, ids, labels).round(3)
    q["surface_km2"] = (q.area / 1e6).round(3)
    q["densite_population"] = (q["population"] / q["surface_km2"].clip(lower=0.01)).round()
    return q


def _buffer_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    """Dilatation rapide par distance euclidienne (rayon en pixels)."""
    return ndimage.distance_transform_edt(~mask) <= radius


def minmax(values: np.ndarray) -> np.ndarray:
    lo, hi = np.nanmin(values), np.nanmax(values)
    return np.zeros_like(values, float) if hi == lo else (values - lo) / (hi - lo)


def vulnerability(cfg: dict, q: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Indice de 0 à 100, combinaison pondérée de composantes normalisées (section 7.7).

    Composantes et poids fixés d'après les facteurs identifiés par Bruckmann et al. (2019), sans ajustement
    sur les quartiers de validation : densité hydrographique, bâti dans le lit des cours d'eau, densité de
    population, faible hauteur au-dessus du réseau, imperméabilisation.
    """
    w = cfg["aggregate"]["poids"]
    parts = {
        "densite_cours_eau": minmax(q["densite_cours_eau_km_km2"].to_numpy(float)),
        "bati_en_couloir": minmax(q["part_bati_en_couloir"].to_numpy(float)),
        "densite_population": minmax(np.log1p(q["densite_population"].to_numpy(float))),
        "hauteur_basse": 1 - minmax(q["hand_moyen_m"].to_numpy(float)),
        "taux_bati": minmax(q["taux_bati"].to_numpy(float)),
    }
    score = sum(w[k] * v for k, v in parts.items()) / sum(w.values())
    q["indice_vulnerabilite"] = (100 * score).round(1)
    q["composantes"] = [json.dumps({k: round(float(v[i]), 3) for k, v in parts.items()}) for i in range(len(q))]
    q["rang"] = q["indice_vulnerabilite"].rank(ascending=False, method="min").astype(int)
    return q


def cited_episodes(cfg: dict, q: gpd.GeoDataFrame, confirmed_only: bool = False) -> dict[str, set[str]]:
    """Pour chaque quartier OpenStreetMap, dates des épisodes où il est cité par les références d'impact (D14)."""
    path = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D14" / "*references-impact*.csv")))[-1]
    with open(path, encoding="utf-8") as f:
        refs = [(norm(r["quartier"]), r["date_evenement"]) for r in csv.DictReader(f)
                if r["type_impact"] == "inondation" and (not confirmed_only or r.get("fiabilite") == "confirmé")]
    out: dict[str, set[str]] = {}
    for name in q["nom"]:
        nn = norm(name)
        for ref, day in refs:
            # « Makèpè-Missoké » correspond aux deux quartiers OpenStreetMap « Makepe II ... »
            key = ref.split("-")[0].split(" ")[0] if ref.startswith("makepe") else ref
            if len(key) > 3 and (key in nn or nn in key):
                out.setdefault(name, set()).add(day)
    return out


def historical_ranks(cfg: dict, q: gpd.GeoDataFrame) -> list[dict]:
    """Rang dans notre classement des quartiers les plus inondés de 1984 à 2018 (Bruckmann et al., 2019)."""
    paths = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / "D14" / "*frequence-1984-2018*.csv")))
    if not paths:
        return []
    with open(paths[-1], encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    out = []
    for r in rows:
        key = norm(r["quartier"]).split("-")[0].split(" ")[0] if norm(r["quartier"]).startswith("makepe") else norm(r["quartier"])
        match = q[q["nom"].map(lambda n: key in norm(n) or norm(n) in key)]
        out.append({"quartier": r["quartier"], "inondations_1984_2018": int(r["nb_inondations_1984_2018"]),
                    "quartiers_osm": match["nom"].tolist(), "meilleur_rang": int(match["rang"].min()) if len(match) else None})
    return out


def auc(scores: np.ndarray, positive: np.ndarray) -> float:
    """Aire sous la courbe ROC : probabilité qu'un quartier cité soit mieux classé qu'un quartier non cité."""
    pos, neg = scores[positive], scores[~positive]
    if not len(pos) or not len(neg):
        return float("nan")
    return float(((pos[:, None] > neg[None, :]).sum() + 0.5 * (pos[:, None] == neg[None, :]).sum()) / (len(pos) * len(neg)))


def run() -> dict:
    cfg = load_config()
    grid = Grid(cfg)
    elements = osm_elements(cfg)
    arr = arrondissements(cfg, elements)
    q = indicators(cfg, grid, quartiers(cfg, elements, arr), elements)
    q = vulnerability(cfg, q)
    episodes = cited_episodes(cfg, q)
    q["nb_episodes_signales"] = q["nom"].map(lambda n: len(episodes.get(n, ())))
    q["cite_par_reference"] = q["nb_episodes_signales"] > 0
    confirmed = cited_episodes(cfg, q, confirmed_only=True)

    zone = cfg["aoi"]["code"]
    q.sort_values("rang").to_crs(cfg["crs"]["stockage"]).to_file(processed(cfg, f"quartiers_{zone}.geojson"), driver="GeoJSON")
    arr.to_file(processed(cfg, f"arrondissements_{zone}.geojson"), driver="GeoJSON")
    q.drop(columns="geometry").sort_values("rang").to_csv(processed(cfg, f"classement_quartiers_{zone}.csv"), index=False)

    positive = q["cite_par_reference"].to_numpy()
    score = q["indice_vulnerabilite"].to_numpy()
    result = {
        "quartiers": len(q), "arrondissements": len(arr),
        "episodes_distincts": len({d for days in episodes.values() for d in days}),
        "quartiers_cites": {n: sorted(d) for n, d in sorted(episodes.items())},
        "auc_indice_vs_citations": round(auc(score, positive), 3),
        "auc_indice_vs_citations_confirmees": round(auc(score, q["nom"].isin(confirmed).to_numpy()), 3),
        "correlation_spearman_indice_nb_episodes": round(float(q["indice_vulnerabilite"].corr(
            q["nb_episodes_signales"], method="spearman")), 3),
        "rang_median_cites": float(np.median(q.loc[positive, "rang"])) if positive.any() else None,
        "rang_median_non_cites": float(np.median(q.loc[~positive, "rang"])),
        "quartiers_les_plus_inondes_1984_2018": historical_ranks(cfg, q),
    }
    with open(processed(cfg, f"validation_quartiers_{zone}.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    log.info("%s", result)
    return result
