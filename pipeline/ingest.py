"""Étape 1 du pipeline : collecte des données (sources D01 à D15 du cahier des charges)."""

from __future__ import annotations

import csv
import io
import logging
import time
import zipfile
from datetime import date
from pathlib import Path

import requests

from .common import ROOT, already_have, download, file_name, load_config, raw_dir, register, session

log = logging.getLogger("pipeline.ingest")
TODAY = date.today().strftime("%Y%m%d")


def _bbox_tiles_1deg(bbox: list[float]) -> list[tuple[int, int]]:
    """Tuiles d'un degré (latitude, longitude du coin sud-ouest) couvrant l'emprise."""
    w, s, e, n = bbox
    return [(lat, lon) for lat in range(int(s // 1), int(n // 1) + 1) for lon in range(int(w // 1), int(e // 1) + 1)]


def _ns(lat: int) -> str:
    return f"{'N' if lat >= 0 else 'S'}{abs(lat):02d}"


def _ew(lon: int) -> str:
    return f"{'E' if lon >= 0 else 'W'}{abs(lon):03d}"


# ---------------------------------------------------------------- D05 NASA POWER
def ingest_power(cfg: dict) -> None:
    lon, lat = cfg["aoi"]["point_centre"]
    start, end = (d.replace("-", "") for d in cfg["periodes"]["pluie_power"])
    url = "https://power.larc.nasa.gov/api/temporal/daily/point"
    params = {"parameters": "PRECTOTCORR,T2M,RH2M", "community": "AG", "longitude": lon, "latitude": lat,
              "start": start, "end": end, "format": "JSON"}
    out = raw_dir(cfg, "D05") / file_name("D05", "power-daily", f"{end}T000000", cfg["aoi"]["code"], "point", "json")
    if already_have(out):
        return
    download(url, out, cfg, params=params)
    register(cfg, out, "D05", "power-daily", url, date_acquisition=f"{start}/{end}", crs="EPSG:4326",
             resolution_m="point", attribution="NASA POWER Project",
             commentaire="PRECTOTCORR (mm/jour), T2M (°C), RH2M (%)")


# ---------------------------------------------------------------- D11 et D12 Open-Meteo
def _grid_points(bbox: list[float], n: int = 3) -> tuple[list[float], list[float]]:
    w, s, e, nn = bbox
    lats = [round(s + (nn - s) * (i + 0.5) / n, 3) for i in range(n) for _ in range(n)]
    lons = [round(w + (e - w) * (j + 0.5) / n, 3) for _ in range(n) for j in range(n)]
    return lats, lons


def ingest_openmeteo_forecast(cfg: dict) -> None:
    lats, lons = _grid_points(cfg["aoi"]["bbox"])
    url = "https://api.open-meteo.com/v1/forecast"
    params = {"latitude": ",".join(map(str, lats)), "longitude": ",".join(map(str, lons)),
              "hourly": "precipitation", "past_days": 92, "forecast_days": 7, "timezone": "GMT"}
    out = raw_dir(cfg, "D11") / file_name("D11", "forecast-precip", f"{TODAY}T000000", cfg["aoi"]["code"], "grille3x3", "json")
    download(url, out, cfg, params=params)
    register(cfg, out, "D11", "forecast-precip", url, date_acquisition=TODAY, crs="EPSG:4326",
             resolution_m="modele", attribution="Weather data by Open-Meteo.com",
             commentaire="9 points, 92 jours passés et 7 jours de prévision, pluie horaire en mm")


def ingest_openmeteo_marine(cfg: dict) -> None:
    lon, lat = cfg["aoi"]["point_maree"]
    url = "https://marine-api.open-meteo.com/v1/marine"
    params = {"latitude": lat, "longitude": lon, "hourly": "sea_level_height_msl", "past_days": 92,
              "forecast_days": 7, "timezone": "GMT"}
    out = raw_dir(cfg, "D12") / file_name("D12", "sea-level", f"{TODAY}T000000", cfg["aoi"]["code"], "point", "json")
    download(url, out, cfg, params=params)
    register(cfg, out, "D12", "sea-level", url, date_acquisition=TODAY, crs="EPSG:4326", resolution_m="point",
             attribution="Weather data by Open-Meteo.com", commentaire="Niveau de la mer horaire (m), marée incluse")


# ---------------------------------------------------------------- D10 OpenStreetMap
OVERPASS_QUERY = """
[out:json][timeout:180];
(
  relation["boundary"="administrative"]["admin_level"~"^(7|8)$"]({s},{w},{n},{e});
  node["place"~"^(suburb|quarter|neighbourhood)$"]({s},{w},{n},{e});
  way["waterway"~"^(river|stream|canal|drain|ditch)$"]({s},{w},{n},{e});
  way["natural"="water"]({s},{w},{n},{e});
  way["natural"="wetland"]({s},{w},{n},{e});
);
out geom;
"""
OVERPASS_MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]


def ingest_osm(cfg: dict) -> None:
    w, s, e, n = cfg["aoi"]["bbox"]
    out = raw_dir(cfg, "D10") / file_name("D10", "osm-overpass", f"{TODAY}T000000", cfg["aoi"]["code"], "vecteur", "json")
    sess = session()
    for url in OVERPASS_MIRRORS:
        try:
            r = sess.post(url, data={"data": OVERPASS_QUERY.format(s=s, w=w, n=n, e=e)}, timeout=300)
            r.raise_for_status()
            break
        except requests.RequestException as exc:
            log.warning("Serveur Overpass indisponible (%s) : %s", url, exc)
    else:
        raise RuntimeError("Aucun serveur Overpass disponible")
    out.write_bytes(r.content)
    elements = r.json().get("elements", [])
    register(cfg, out, "D10", "osm-overpass", url, date_acquisition=TODAY, crs="EPSG:4326", resolution_m="vecteur",
             attribution="© OpenStreetMap contributors",
             commentaire=f"{len(elements)} éléments : limites, quartiers, cours d'eau, drains, zones humides")


# ---------------------------------------------------------------- D06, D07, D15 tuiles AWS Open Data
def ingest_dem_hand(cfg: dict) -> None:
    for lat, lon in _bbox_tiles_1deg(cfg["aoi"]["bbox"]):
        tile = f"Copernicus_DSM_COG_10_{_ns(lat)}_00_{_ew(lon)}_00"
        zone = f"{_ns(lat)}{_ew(lon)}"
        sources = [
            ("D06", "dem-glo30", f"https://copernicus-dem-30m.s3.amazonaws.com/{tile}_DEM/{tile}_DEM.tif",
             "© DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni dans le cadre du programme Copernicus"),
            ("D07", "hand-glo30", f"https://glo-30-hand.s3.us-west-2.amazonaws.com/v1/2021/{tile}_HAND.tif",
             "ASF DAAC, HAND GLO-30 dérivé de Copernicus DEM"),
        ]
        for code, produit, url, attribution in sources:
            out = raw_dir(cfg, code) / file_name(code, produit, "20210101T000000", zone, "30m", "tif")
            if already_have(out):
                continue
            download(url, out, cfg)
            register(cfg, out, code, produit, url, date_acquisition="2021", crs="EPSG:4326", resolution_m="30",
                     attribution=attribution, commentaire=f"Tuile {tile}")


def ingest_worldcover(cfg: dict) -> None:
    """Tuiles de 3 degrés : une emprise à cheval sur une limite (Yagoua, 15° E) en demande plusieurs."""
    w, s, e, n = cfg["aoi"]["bbox"]
    tiles = {(int(lat // 3) * 3, int(lon // 3) * 3) for lat in (s, n) for lon in (w, e)}
    for lat3, lon3 in sorted(tiles):
        tile = f"{_ns(lat3)[0]}{abs(lat3):02d}{_ew(lon3)}"
        url = f"https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{tile}_Map.tif"
        out = raw_dir(cfg, "D15") / file_name("D15", "worldcover-v200", "20210101T000000", tile, "10m", "tif")
        if already_have(out):
            continue
        download(url, out, cfg)
        register(cfg, out, "D15", "worldcover-v200", url, date_acquisition="2021", crs="EPSG:4326", resolution_m="10",
                 attribution="© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)",
                 commentaire=f"Tuile {tile}")


# ---------------------------------------------------------------- D16 Copernicus EMS (cartes officielles de validation)
def ingest_copernicus_ems(cfg: dict) -> None:
    for item in cfg.get("copernicus_ems", []):
        stamp = item["image"].replace("-", "").replace(":", "")[:15]
        out = raw_dir(cfg, "D16") / file_name("D16", f"{item['activation'].lower()}-{item['aoi'].lower()}", stamp,
                                              cfg["aoi"]["code"], "vecteur", "zip")
        if already_have(out):
            continue
        download(item["url"], out, cfg)
        register(cfg, out, "D16", f"{item['activation']}-{item['aoi']}", item["url"], date_acquisition=item["image"],
                 crs="EPSG:4326", resolution_m="vecteur",
                 attribution=f"Copernicus Emergency Management Service ({item['activation']}), © European Union",
                 commentaire="Délimitation officielle de l'inondation, utilisée pour la validation")


# ---------------------------------------------------------------- D09 WorldPop
def ingest_worldpop(cfg: dict) -> None:
    url = ("https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2025/CMR/v1/100m/constrained/"
           "cmr_pop_2025_CN_100m_R2025A_v1.tif")
    out = raw_dir(cfg, "D09") / file_name("D09", "worldpop-2025", "20250101T000000", "CMR", "100m", "tif")
    if already_have(out):
        return
    download(url, out, cfg)
    register(cfg, out, "D09", "worldpop-2025", url, date_acquisition="2025", crs="EPSG:4326", resolution_m="100",
             attribution="WorldPop (www.worldpop.org), R2025A, CC BY 4.0", commentaire="Cameroun, population contrainte")


# ---------------------------------------------------------------- lecture partielle de fichiers ZIP distants
class RemoteFile(io.RawIOBase):
    """Fichier distant lisible par requêtes HTTP Range : permet d'extraire un membre d'une archive sans la télécharger."""

    def __init__(self, url: str, sess: requests.Session):
        self.url, self.sess, self.pos = url, sess, 0
        head = sess.head(url, allow_redirects=True, timeout=60)
        head.raise_for_status()
        self.size = int(head.headers["content-length"])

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
        if n < 0:
            n = self.size - self.pos
        if n == 0:
            return b""
        r = self.sess.get(self.url, headers={"Range": f"bytes={self.pos}-{self.pos + n - 1}"}, timeout=300)
        r.raise_for_status()
        self.pos += len(r.content)
        return r.content

    def readinto(self, buf) -> int:
        data = self.read(len(buf))
        buf[: len(data)] = data
        return len(data)


def _extract_members(url: str, wanted, dest_dir: Path, sess: requests.Session) -> list[Path]:
    paths = []
    with zipfile.ZipFile(RemoteFile(url, sess)) as z:
        for info in z.infolist():
            if wanted(info.filename):
                target = dest_dir / Path(info.filename).name
                # Un fichier partiel (taille différente) est réextrait ; l'écriture passe par un fichier .part.
                if not target.exists() or target.stat().st_size != info.file_size:
                    tmp = target.with_name(target.name + ".part")
                    with z.open(info) as src, open(tmp, "wb") as dst:
                        while chunk := src.read(1 << 20):
                            dst.write(chunk)
                    tmp.replace(target)
                paths.append(target)
    return paths


# ---------------------------------------------------------------- D08 Global Mangrove Watch
def ingest_mangroves(cfg: dict) -> None:
    sess = session()
    record = "https://zenodo.org/records/6894273/files"
    tiles = sess.get(f"{record}/gmw_v3_tiles.geojson", timeout=120).json()
    w, s, e, n = cfg["aoi"]["bbox"]
    names = set()
    for feat in tiles["features"]:
        xs = [c[0] for ring in feat["geometry"]["coordinates"] for c in ring]
        ys = [c[1] for ring in feat["geometry"]["coordinates"] for c in ring]
        if min(xs) <= e and max(xs) >= w and min(ys) <= n and max(ys) >= s:
            names.add(next(v for v in feat["properties"].values() if isinstance(v, str)))
    log.info("Tuiles Global Mangrove Watch couvrant l'AOI : %s", sorted(names))
    for year in cfg["sources"]["D08"]["annees"]:
        url = f"{record}/gmw_v3_{year}_gtiff.zip"
        tmp = raw_dir(cfg, "D08") / f"_{year}"
        tmp.mkdir(exist_ok=True)
        extracted = _extract_members(url, lambda f: f.endswith(".tif") and any(t in f for t in names), tmp, sess)
        for path in extracted:
            tile = next(t for t in names if t in path.name)
            out = raw_dir(cfg, "D08") / file_name("D08", f"gmw-v3-{year}", f"{year}0101T000000", tile, "25m", "tif")
            path.replace(out)
            register(cfg, out, "D08", f"gmw-v3-{year}", url, date_acquisition=str(year), crs="EPSG:4326",
                     resolution_m="25", attribution="Global Mangrove Watch v3.0 (Bunting et al. 2022), CC BY 4.0",
                     commentaire=f"Extrait de l'archive mondiale, tuile {tile}")
        tmp.rmdir()


# ---------------------------------------------------------------- D13 projections du niveau de la mer (GIEC AR6)
def ingest_sea_level(cfg: dict) -> None:
    sess = session()
    url = "https://zenodo.org/records/5914710/files/ar6-regional-confidence.zip"
    dest = raw_dir(cfg, "D13")
    wanted = {f"total_{ssp}_medium_confidence_values.nc" for ssp in ("ssp245", "ssp585")}
    for path in _extract_members(url, lambda f: Path(f).name in wanted, dest, sess):
        ssp = path.name.split("_")[1]
        out = dest / file_name("D13", f"ar6-slr-{ssp}", "20210809T000000", "global", "points", "nc")
        path.replace(out)
        register(cfg, out, "D13", f"ar6-slr-{ssp}", url, date_acquisition="2021-08-09", crs="EPSG:4326",
                 resolution_m="points", attribution="IPCC AR6 Sea Level Projections (Garner et al. 2021), CC BY 4.0",
                 commentaire="Projections régionales, confiance moyenne, extraction du point le plus proche à l'étape suivante")


# ---------------------------------------------------------------- D14 références d'impact
D14_COLUMNS = ["date_evenement", "quartier", "arrondissement", "type_impact", "nb_menages", "nb_deces", "source",
               "url", "fiabilite", "date_consultation", "saisi_par", "verifie_par"]
# fiabilite : « confirmé » = date et quartier explicitement cités par la source ; « à vérifier » = rattachement
# de l'article à la date ou au quartier déduit d'un résumé de recherche, à contrôler en lisant l'article.
D14_ROWS = [
    ["2026-05-18", "Banya", "Douala V", "deces", "", "1", "237actu",
     "https://237actu.com/inondations-a-douala-un-enfant-de-5-ans-meurt-noye-et-la-ville-est-paralysee-par-les-eaux/"],
    ["2026-09-11", "Bonabo", "Douala V", "deces", "", "1", "Africanews",
     "https://www.africanews.com/2026/09/12/cameroons-economic-capital-douala-wakes-up-underwater-after-heavy-rains/"],
    ["2026-09-11", "Bonamoussadi", "Douala V", "inondation", "", "", "Camer.be",
     "https://camer.be/actualites/societe/cameroun-inondations-douala-5e-sable-et-bonamoussadi-sous-les-eaux.html"],
    ["2026-09-11", "Sable", "Douala V", "inondation", "", "", "Camer.be",
     "https://camer.be/actualites/societe/cameroun-inondations-douala-5e-sable-et-bonamoussadi-sous-les-eaux.html"],
    ["2026-09-11", "Logbessou", "Douala V", "inondation", "", "", "237online", "https://www.237online.com/inondation-a-douala-quartiers-bloques/"],
    ["2026-09-11", "Logpom", "Douala V", "inondation", "", "", "237online", "https://www.237online.com/inondation-a-douala-quartiers-bloques/"],
    ["2026-09-11", "PK12 à PK14", "Douala III", "inondation", "", "", "237online", "https://www.237online.com/inondation-a-douala-quartiers-bloques/"],
] + [
    ["2026-09-13", q, a, "inondation", "", "", "OCHA via PagesJaunes Magazine",
     "https://magazine.pagesjaunes.online/inondations-a-douala-500-menages-touches-en-2026/"]
    for q, a in [("Makèpè", "Douala V"), ("Bépanda", "Douala V"), ("Bonamoussadi", "Douala V"), ("Sable", "Douala V"),
                 ("Ndogpassi", "Douala III"), ("Mabanda", "Douala IV"), ("Bessenguè", "Douala I")]
] + [
    ["2026-09-13", "Douala (ensemble)", "", "menages_touches", "500", "", "OCHA via PagesJaunes Magazine",
     "https://magazine.pagesjaunes.online/inondations-a-douala-500-menages-touches-en-2026/"],
]
D14_ROWS = [r + ["confirmé"] for r in D14_ROWS]

# Historique 2015-2025 constitué par recherche documentaire (presse camerounaise, VOA, étude scientifique).
_CAMER_2015_06 = "https://www.camer.be/actualites/societe/cameroun-inondations-a-douala-trois-morts-et-plus-de-1500-familles-sinistrees-cameroon.html"
_VOA_2020 = "https://www.globalsecurity.org/military/library/news/2020/08/mil-200825-voa06.htm"
_CT_2022_04 = "https://cameroon-tribune.cm/article.html/47762/fr.html/details_2"
D14_HISTORY = [
    *[["2015-06-20", q, a, "inondation", "", "", "Camer.be (Cameroon Tribune)", _CAMER_2015_06, "confirmé"]
      for q, a in [("Makèpè-Missoké", "Douala V"), ("Mbanya", "Douala I"), ("Sable", "Douala V"), ("Mboppi", "Douala I")]],
    ["2015-06-20", "Douala V (ensemble)", "Douala V", "deces", "1500", "3", "Camer.be (Cameroon Tribune)", _CAMER_2015_06, "confirmé"],
    ["2015-08-28", "Mabanda", "Douala IV", "inondation", "", "", "Camer.be (dépêche APA du 28/08/2015, page retirée)",
     "https://www.camer.be/44899/11:1/societe", "confirmé"],
    *[["2015-11-01", q, a, "inondation", "", "", "Camer.be (1er novembre 2015)",
       "https://camer.be/actualites/societe/cameroun-inondations-a-douala-de-nombreux-degats-causes-cameroon.html", "confirmé"]
      for q, a in [("Bonapriso", "Douala I"), ("Bépanda", "Douala V"), ("Mabanda", "Douala IV"), ("New-Town", "Douala III"),
                   ("New Bell", "Douala II")]],
    ["2020-08-21", "Makèpè-Missoké", "Douala V", "inondation", "", "", "Revue Water (IRD) : 82 ha, 2 210 bâtiments, 12 376 sinistrés",
     "https://doaj.org/article/3be1544ba4584ee9bb6a39b6e2c77d78", "confirmé"],
    *[["2020-08-21", q, a, "inondation", "", "", "Voice of America", _VOA_2020, "confirmé"]
      for q, a in [("Bépanda", "Douala V"), ("Akwa", "Douala I"), ("New Bell", "Douala II"), ("Nkololoun", "Douala II"),
                   ("Cité Berge", "Douala III"), ("Mabanda", "Douala IV")]],
    ["2020-08-21", "Bonabéri", "Douala IV", "inondation", "", "", "Camer.be : plus de 50 cm d'eau",
     "https://www.camer.be/81813/11:1/cameroun-de-fortes-pluies-provoquent-des-inondations-dans-la-ville-de-douala-cameroon.html",
     "confirmé"],
    *[["2020-08-21", q, "Douala I", "inondation", "", "", "Camer.be (visite du maire de Douala 1er aux sinistrés)",
       "https://www.camer.be/81840/11:1/cameroun-inondations-a-douala-lengue-malapa-au-plus-pres-des-sinistres-cameroon.html",
       "confirmé"] for q in ("Ngodi", "Bessengue", "Bonantoné", "Grand Moulin")],
    # Pluie de la nuit du 15 au 16 septembre 2021 (article publié le 17).
    *[["2021-09-16", q, a, "inondation", "", "", "Cameroon Tribune (17 septembre 2021)",
       "https://www.cameroon-tribune.cm/article.html/42400/fr.html/douala-nouvelles-pluies-nouveaux", "confirmé"]
      for q, a in [("Ndogbong", "Douala III"), ("Brazzaville", "Douala III"), ("Ndogpassi", "Douala III")]],
    *[["2022-04-23", q, a, "inondation", "", "", "Cameroon Tribune", _CT_2022_04, "confirmé"]
      for q, a in [("Ndogpassi", "Douala III"), ("Vallée Bessengué", "Douala I")]],
    ["2022-04-23", "Vallée Bessengué", "Douala I", "deces", "", "1", "Cameroon Tribune", _CT_2022_04, "confirmé"],
    ["2026-05-19", "Mabanda", "Douala IV", "inondation", "", "", "AllAfrica (crocodiles à Bonabéri)",
     "https://fr.allafrica.com/stories/202605190595.html", "confirmé"],
]


# Fréquence des inondations par quartier, 1984-2018 : Bruckmann et al., Physio-Géo, 2019, tableau II
# (31 événements extraits de 12 000 numéros de Cameroon Tribune). Licence CC BY-NC-ND 4.0, citation obligatoire.
BRUCKMANN_2019 = "https://doi.org/10.4000/physio-geo.8038"
D14_FREQUENCY_COLUMNS = ["quartier", "nb_inondations_1984_2018", "nb_1984_2000", "nb_2000_2010", "nb_depuis_2010",
                         "source", "url"]
D14_FREQUENCY = [
    ["Makèpè-Missoké", 16, 3, 5, 8], ["Bonapriso", 9, 0, 4, 5], ["Bépanda", 8, 3, 3, 2], ["Akwa", 7, 1, 1, 5],
    ["BP Cité", 7, 0, 3, 4], ["Bonabéri", 6, 0, 3, 3], ["New Bell", 6, 2, 3, 1],
]


def ingest_references(cfg: dict) -> None:
    freq = raw_dir(cfg, "D14") / file_name("D14", "frequence-1984-2018", "20190904T000000", cfg["aoi"]["code"], "table", "csv")
    with open(freq, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(D14_FREQUENCY_COLUMNS)
        for row in D14_FREQUENCY:
            w.writerow(row + ["Bruckmann et al., Physio-Géo, 2019, tableau II", BRUCKMANN_2019])
    register(cfg, freq, "D14", "frequence-1984-2018", BRUCKMANN_2019, date_acquisition="1984/2018",
             licence="CC BY-NC-ND 4.0", attribution="Bruckmann L., Amanejieu A., Zogning Moffo M.O., Ozer P. (2019)",
             commentaire="Quartiers inondés au moins 6 fois de 1984 à 2018 ; 103 quartiers sur 186 inondés au moins une fois")
    out = raw_dir(cfg, "D14") / file_name("D14", "references-impact", f"{TODAY}T000000", cfg["aoi"]["code"], "table", "csv")
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(D14_COLUMNS)
        for row in D14_ROWS + D14_HISTORY:
            w.writerow(row + [date.today().isoformat(), "pipeline", ""])
    register(cfg, out, "D14", "references-impact", "saisie manuelle", date_acquisition=TODAY,
             commentaire=f"{len(D14_ROWS) + len(D14_HISTORY)} lignes, 2015-2026. Arrondissements et lignes « à vérifier » "
                         "à contrôler par un second membre (colonne verifie_par).")


# ---------------------------------------------------------------- D01 à D04 NASA Earthdata
EARTHDATA = {
    "D01": {"short_name": "NISAR_L2_GCOV_PROVISIONAL_V1", "periode": "nisar"},
    "D02": {"short_name": "OPERA_L3_DSWX-S1_V1", "periode": "radar_historique"},
    "D03": {"short_name": "OPERA_L2_RTC-S1_V1", "periode": "radar_historique"},
    "D04": {"short_name": "GPM_3IMERGDL", "version": "07", "periode": "pluie_imerg"},
}


def inventory_earthdata(cfg: dict, code: str) -> Path:
    """Inventaire des fichiers disponibles sur l'AOI (recherche CMR publique, sans authentification)."""
    import earthaccess

    spec = EARTHDATA[code]
    start, end = cfg["periodes"][spec["periode"]]
    kwargs = {"short_name": spec["short_name"], "bounding_box": tuple(cfg["aoi"]["bbox"]), "temporal": (start, end),
              "count": -1}
    if "version" in spec:
        kwargs["version"] = spec["version"]
    granules = earthaccess.search_data(**kwargs)

    def size_mb(g) -> float:  # attribut ou méthode selon la version d'earthaccess
        return float(g.size() if callable(g.size) else g.size)

    out = raw_dir(cfg, code) / file_name(code, "inventaire", f"{TODAY}T000000", cfg["aoi"]["code"], "liste", "csv")
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["granule", "debut_utc", "taille_mo", "liens"])
        for g in granules:
            umm = g["umm"]
            w.writerow([umm["GranuleUR"], umm["TemporalExtent"]["RangeDateTime"]["BeginningDateTime"],
                        round(size_mb(g), 2), " ".join(g.data_links())])
    total_go = sum(size_mb(g) for g in granules) / 1024
    register(cfg, out, code, "inventaire", "https://cmr.earthdata.nasa.gov", date_acquisition=f"{start}/{end}",
             commentaire=f"{len(granules)} fichiers disponibles sur l'AOI, {total_go:.1f} Go au total")
    log.info("%s : %s fichiers, %.1f Go", code, len(granules), total_go)
    return out


def download_earthdata(cfg: dict, code: str) -> None:
    """Téléchargement authentifié des fichiers retenus (identifiants dans .env ou .netrc, jamais dans le code).

    D02 : toutes les acquisitions (1,4 Go). La saison sèche sert à définir l'eau permanente (section 7.4).
    D03 : acquisitions situées à moins de 3 jours d'un épisode de référence.
    D01 et D04 ne sont pas téléchargés en entier : ils sont lus à distance sur l'AOI à l'étape de prétraitement.
    """
    import earthaccess

    if code not in ("D02", "D03"):
        raise ValueError(f"{code} est lu à distance au prétraitement, pas téléchargé en entier")
    if not _has_env_credentials():
        raise RuntimeError("Identifiants Earthdata absents : copier .env.example en .env et renseigner "
                           "EARTHDATA_USERNAME et EARTHDATA_PASSWORD dans .env (jamais dans .env.example)")
    auth = earthaccess.login(strategy="environment")
    if not auth.authenticated:
        raise RuntimeError("Authentification Earthdata impossible : renseigner EARTHDATA_USERNAME et EARTHDATA_PASSWORD")
    spec = EARTHDATA[code]
    start, end = cfg["periodes"][spec["periode"]]
    granules = earthaccess.search_data(short_name=spec["short_name"], bounding_box=tuple(cfg["aoi"]["bbox"]),
                                       temporal=(start, end), count=-1)

    def begin(g) -> str:
        return g["umm"]["TemporalExtent"]["RangeDateTime"]["BeginningDateTime"]

    if code == "D02":
        selected = granules
    else:
        # Dates des épisodes et dates supplémentaires de la configuration (image radar « avant », passage le plus proche).
        episodes = [e["debut"][:10] for e in cfg["episodes"]] + cfg.get("dates_radar", [])
        selected = [g for g in granules
                    if any(abs((date.fromisoformat(begin(g)[:10]) - date.fromisoformat(d)).days) <= 3 for d in episodes)]
    dest = raw_dir(cfg, code)
    # Un fichier à la fois, avec reprises : une coupure réseau n'interrompt plus l'ensemble du téléchargement.
    failed = []
    for i, granule in enumerate(selected, 1):
        for attempt in range(1, cfg["reseau"]["tentatives"] + 2):
            try:
                paths = earthaccess.download([granule], str(dest), threads=1, show_progress=False)
                break
            except Exception as exc:  # coupures TLS ou HTTP côté serveur
                log.warning("Fichier %s/%s, tentative %s échouée : %s", i, len(selected), attempt, type(exc).__name__)
                time.sleep(10 * attempt)
        else:
            failed.append(granule["umm"]["GranuleUR"])
            continue
        for path in paths:
            path = Path(path)
            if not already_have(path):
                register(cfg, path, code, spec["short_name"].lower(), "https://search.earthdata.nasa.gov",
                         crs=cfg["crs"]["travail"], resolution_m="30", attribution="NASA JPL OPERA",
                         commentaire="Nom d'origine du fournisseur conservé pour la traçabilité")
    log.info("%s : %s fichiers traités, %s en échec %s", code, len(selected), len(failed), failed[:5])


def _has_env_credentials() -> bool:
    import os

    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
    return bool(os.getenv("EARTHDATA_USERNAME") and os.getenv("EARTHDATA_PASSWORD"))


SOURCES = {
    "D05": ingest_power, "D11": ingest_openmeteo_forecast, "D12": ingest_openmeteo_marine, "D10": ingest_osm,
    "D06": ingest_dem_hand, "D15": ingest_worldcover, "D09": ingest_worldpop, "D08": ingest_mangroves,
    "D13": ingest_sea_level, "D14": ingest_references, "D16": ingest_copernicus_ems,
}


def run(codes: list[str] | None = None) -> dict[str, str]:
    cfg = load_config()
    results = {}
    for code in codes or [*SOURCES, *EARTHDATA]:
        try:
            if code in SOURCES:
                SOURCES[code](cfg)
            elif code in EARTHDATA:
                inventory_earthdata(cfg, code)
            else:
                raise KeyError(f"Source inconnue : {code}")
            results[code] = "ok"
        except Exception as exc:  # une source en échec n'interrompt pas les autres
            log.error("%s en échec : %s", code, exc)
            results[code] = f"échec : {exc}"
    return results
