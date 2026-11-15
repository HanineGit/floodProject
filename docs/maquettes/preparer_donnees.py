"""Prépare les données réelles utilisées par les maquettes HTML (docs/maquettes/html/data et assets).

Usage, depuis la racine du dépôt, après le pipeline (aggregate, export, forecast) :
    python docs/maquettes/preparer_donnees.py
"""
import glob, json, os, sys, warnings, zipfile
warnings.filterwarnings("ignore")
ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)
os.chdir(ROOT)
os.environ["PIPELINE_ZONE"] = ""
import numpy as np, pandas as pd, geopandas as gpd
from PIL import Image
from shapely.geometry import box

OUT = os.path.join(ROOT, "docs", "maquettes", "html")
os.makedirs(os.path.join(OUT, "data"), exist_ok=True)
os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}


def js(name, obj):
    with open(os.path.join(OUT, "data", name + ".js"), "w", encoding="utf-8") as f:
        f.write(f"window.{name.upper()} = " + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + ";\n")


def gj(gdf, tol):
    g = gdf.copy()
    g["geometry"] = g.geometry.simplify(tol, preserve_topology=True)
    g = g[~g.geometry.is_empty]
    d = json.loads(g.to_json(drop_id=True))
    def rnd(c):
        return [rnd(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
    for f in d["features"]:
        f["geometry"]["coordinates"] = rnd(f["geometry"]["coordinates"])
    return d


def code(nom):
    return "DLA" + str(ROMAN[nom.split()[-1]])


# ---------------------------------------------------------------- Douala : quartiers et arrondissements
q = gpd.read_file("data/processed/quartiers_douala.geojson").to_crs(4326)
q["arr"] = q["arrondissement"].map(code)
q["score"] = (100 * q["probabilite_apprise"]).round(1)
keep = {"nom": "nom", "arr": "arr", "score": "score", "rang_appris": "rang", "population": "pop",
        "densite_cours_eau_km_km2": "cours_eau", "densite_drains_km_km2": "drains", "part_bati_en_couloir": "couloir",
        "densite_population": "densite", "hand_moyen_m": "hand", "taux_bati": "bati", "altitude_moyenne_m": "alt",
        "mangrove_perdue_ha": "mangrove", "nb_episodes_signales": "episodes", "surface_km2": "surface",
        "population_basse": "pop_basse"}
qq = q[list(keep) + ["geometry"]].rename(columns=keep)
for c in ["cours_eau", "drains", "densite", "hand", "alt", "mangrove", "surface"]:
    qq[c] = qq[c].astype(float).round(2)
qq["couloir"] = (qq["couloir"] * 100).round(1)
qq["bati"] = (qq["bati"] * 100).round(1)
qq["pop"] = qq["pop"].round(0).astype(int)
qq["pop_basse"] = qq["pop_basse"].round(0).astype(int)
qq["rang"] = qq["rang"].astype(int)
qq["episodes"] = qq["episodes"].fillna(0).astype(int)
js("quartiers", gj(qq, 0.0002))
a = gpd.read_file("data/processed/arrondissements_douala.geojson").to_crs(4326)
a["code"] = a["nom"].map(code)
js("arrondissements", gj(a[["code", "nom", "geometry"]], 0.0003))

# ---------------------------------------------------------------- Yagoua : emprises, EMS, images radar
bbox = [15.05, 10.00, 15.45, 10.40]
yag = {}
EPISODES = [("oct", "20241018", "D16_emsr772"), ("nov", "20241123", "D16_emsr779")]
EPISODES += [(t, f, None) for t, f in (("sep26", "20260925"), ("oct26", "20261019"))
             if os.path.exists(f"data/processed/evenements/{f}/evenement.json")]  # épisodes NISAR 2026
for tag, folder, ems_zip in EPISODES:
    em = gpd.read_file(sorted(glob.glob(f"data/processed/evenements/{folder}/emprise_FUSION*.geojson"))[-1]).to_crs(4326)
    if ems_zip:
        z = sorted(glob.glob(f"data/yagoua/raw/D16/{ems_zip}-*.zip"))[-1]
        shp = next(n for n in zipfile.ZipFile(z).namelist() if "observedEvent" in n and n.endswith(".shp"))
        ems = gpd.clip(gpd.read_file(f"zip://{z}!{shp}").to_crs(4326), box(*bbox))
    else:
        ems = gpd.GeoDataFrame(geometry=[], crs=4326)  # pas de carte officielle Copernicus EMS pour 2026
    ev = json.load(open(f"data/processed/evenements/{folder}/evenement.json", encoding="utf-8"))
    imgs = json.load(open(f"data/processed/evenements/{folder}/images.json", encoding="utf-8"))
    for role in ("avant", "apres"):
        im = Image.open(f"data/processed/evenements/{folder}/{role}.png").convert("RGBA")
        bg = Image.new("RGBA", im.size, (14, 18, 24, 255))
        bg.alpha_composite(im)
        bg = bg.convert("RGB")
        bg.thumbnail((1400, 1400))
        bg.save(os.path.join(OUT, "assets", f"radar_{tag}_{role}.jpg"), quality=84, optimize=True)
    yag[tag] = {"detection": gj(em[["type", "surface_ha", "confiance", "geometry"]], 0.0004),
                "ems": gj(ems[["geometry"]], 0.0004) if len(ems) else {"type": "FeatureCollection", "features": []}, "evenement": ev,
                "images": {k.replace(".png", ""): v for k, v in imgs.items()}}
js("yagoua", yag)

# ---------------------------------------------------------------- modèles et validation
sus = json.load(open("data/processed/modele.json", encoding="utf-8"))
prev = json.load(open("data/processed/modele_prevision.json", encoding="utf-8"))
js("modeles", {"susceptibilite": sus, "prevision": {k: prev[k] for k in ("version", "algorithme", "variables",
               "metriques", "maree", "echelle_pluie", "periode_apprentissage", "emission", "horizons")}})

# ---------------------------------------------------------------- prévision actuelle et rejeu d'un épisode passé
from pipeline import forecast as fc
from pipeline.common import load_config
cfg = load_config()
pf = sorted(glob.glob("data/processed/previsions_*.csv"))[-1]
p = pd.read_csv(pf)
current = {"fichier": os.path.basename(pf), "emission": p.date_emission.iloc[0],
           "lignes": p[["quartier", "arrondissement_code", "horizon_h", "probabilite", "niveau"]].to_dict("records")}
om = fc.openmeteo_hourly(cfg)
sl = fc.sea_level(cfg)
tm = fc.fit_tide(sl)
t0 = pd.Timestamp(current["emission"]).tz_localize(None)
hours = pd.date_range(t0, t0 + pd.Timedelta(hours=71), freq="h")
rain_h = (om * prev["echelle_pluie"]["facteur"]).max(axis=1).reindex(hours).fillna(0)
tide_h = sl.reindex(hours).fillna(fc.predict_tide(tm, hours))
current["horaire"] = [{"t": t.strftime("%Y-%m-%dT%H:00Z"), "pluie": round(float(r), 2), "maree": round(float(m), 2)}
                      for t, r, m in zip(hours, rain_h, tide_h)]
current["fenetres"] = pd.read_csv("data/processed/fenetres_critiques.csv").to_dict("records")

# Rejeu : modèle appris SANS l'épisode rejoué (comme en validation), appliqué à la pluie IMERG observée.
im = fc.imerg_daily(cfg)
hh = pd.date_range(im.index.min(), im.index.max() + pd.Timedelta(hours=23), freq="h")
tide_all = fc.predict_tide(tm, hh)
feats = fc.daily_features(im, tide_all.resample("D").max())
eps = fc.episode_days(cfg)
qs = fc.quartiers(cfg)
replays = {}
for e in [pd.Timestamp("2020-08-21"), pd.Timestamp("2026-09-11")]:
    clf, met = fc.train_trigger(cfg, feats.drop(e), eps.drop(e))
    days = pd.date_range(e - pd.Timedelta(days=2), e, freq="D")
    rows = []
    for d in days:
        x = feats.loc[[d], fc.FEATURES]
        pt = float(clf.predict_proba(x)[0, 1])
        lvl = fc.level(pt, met["seuil_modere"], met["seuil_eleve"], float(feats.loc[d, "pluie_2j_max_mm"]), met["seuil_pluie_eleve_mm"])
        rows.append({"date": str(d.date()), "p": round(pt, 3), "niveau": lvl,
                     "pluie_2j": round(float(feats.loc[d, "pluie_2j_max_mm"]), 1),
                     "maree": round(float(feats.loc[d, "maree_haute_2j_m"]), 2),
                     "anterieure": round(float(np.expm1(feats.loc[d, "log_pluie_anterieure_5j_mm"])), 1)})
    pt = rows[-1]["p"]
    city = rows[-1]["niveau"]
    lv = ["faible", "modere", "eleve"]
    quart = []
    for r in qs.itertuples():
        k = lv.index(city)
        if r.susceptibilite < cfg["prevision"]["susceptibilite_exposee"]:
            k = max(0, k - 1)
        quart.append({"quartier": r.quartier, "arr": r.arrondissement_code, "p": round(pt * r.susceptibilite, 3),
                      "niveau": lv[k]})
    daily = im.loc[e - pd.Timedelta(days=8):e + pd.Timedelta(days=1), "pluie_max_mm"]
    replays[str(e.date())] = {"jours": rows, "quartiers": quart, "seuils": [met["seuil_modere"], met["seuil_eleve"]],
                              "pluie_journaliere": [{"date": str(d.date()), "mm": round(float(v), 1)} for d, v in daily.items()],
                              }
js("previsions", {"actuelle": current, "rejeux": replays})

# ---------------------------------------------------------------- projections GIEC AR6 (D13), point le plus proche de Douala
import xarray as xr
slr = {}
for s_ in ("ssp245", "ssp585"):
    ds = xr.open_dataset(glob.glob(f"data/raw/D13/D13_ar6-slr-{s_}_*.nc")[0])
    i = int(np.nanargmin((ds["lat"].values - 4.05) ** 2 + (ds["lon"].values - 9.70) ** 2))
    v = ds["sea_level_change"].isel(locations=i)
    slr[s_] = {int(y): [round(float(v.sel(years=y, quantiles=k, method="nearest")) / 1000, 3) for k in (0.17, 0.5, 0.83)]
               for y in range(2020, 2101, 10)}
js("slr", {"point": [4.0, 10.0], "reference": "1995-2014", "valeurs": slr})

# ---------------------------------------------------------------- projections (pipeline projections)
pdir = os.path.join("data", "processed", "projections")
if os.path.exists(os.path.join(pdir, "resume.json")):
    resume = json.load(open(os.path.join(pdir, "resume.json"), encoding="utf-8"))
    qx = pd.read_csv(os.path.join(pdir, "quartiers_exposes.csv"))
    layers, top = {}, {}
    for s_ in ("ssp245", "ssp585"):
        for y in (2020, 2030, 2050, 2070, 2100):
            gdf = gpd.read_file(os.path.join(pdir, f"{y}_{s_}_mediane_pleine-mer.geojson"))
            gdf = gdf[gdf.surface_ha >= 2]
            layers[f"{y}_{s_}"] = gj(gdf[["surface_ha", "population", "geometry"]], 0.00025)
            t = qx[(qx.annee == y) & (qx.ssp == s_) & (qx.borne == "mediane")].sort_values("population", ascending=False).head(8)
            top[f"{y}_{s_}"] = t[["quartier", "arrondissement_code", "surface_ha", "part_surface", "population"]].to_dict("records")
    js("projections", {"resume": resume, "couches": layers, "quartiers": top})

# ---------------------------------------------------------------- références d'impact (D14)
refs = pd.read_csv("data/processed/references_impact.csv")
js("references", refs.fillna("").to_dict("records"))
print("OK", os.listdir(os.path.join(OUT, "data")), os.listdir(os.path.join(OUT, "assets")))
