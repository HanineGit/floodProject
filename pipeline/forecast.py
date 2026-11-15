"""Prévision du risque d'inondation à 24, 48 et 72 heures pour les quartiers de Douala.

Deux étages :
1. Déclenchement (ville entière) : régression logistique sur la pluie maximale sur 2 jours (GPM IMERG, case la
   plus arrosée) et la marée haute sur 2 jours, apprise sur 2015-2026 avec les 9 épisodes documentés (D14).
   La marée passée est reconstruite par ajustement harmonique sur la série Open-Meteo Marine (D12).
2. Quartier : probabilité de déclenchement multipliée par la probabilité apprise qu'un quartier soit touché lors
   d'un épisode (modèle de susceptibilité, version rl-…).

La pluie prévue par Open-Meteo (D11) est ramenée à l'échelle d'IMERG par un facteur calculé sur la période où les
deux séries se recouvrent. Sorties au format du contrat de données : previsions_{AAAAMMJJTHH}.csv et
fenetres_critiques.csv.
"""

from __future__ import annotations

import csv
import glob
import json
import logging
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

from .common import ROOT, load_config, sha256_of

log = logging.getLogger("pipeline.forecast")

# Périodes des principales ondes de marée (heures). Trois mois de données suffisent à les séparer.
TIDE_PERIODS_H = {"M2": 12.4206012, "S2": 12.0, "N2": 12.65834751, "K1": 23.93447213, "O1": 25.81934169,
                  "Q1": 26.868350, "M4": 6.210300601, "MS4": 6.103339275}
TIDE_ORIGIN = pd.Timestamp("2000-01-01")
# Variables retenues après comparaison en validation croisée (épisode caché) : la pluie des 5 jours précédents
# (sol saturé) fait passer de 6 à 8 épisodes sur 9 dans les 30 % de jours les plus à risque. L'intensité horaire
# ERA5, l'humidité du sol ERA5, la saison, l'interaction pluie x marée et LightGBM n'amélioraient rien.
FEATURES = ["log_pluie_2j_max_mm", "maree_haute_2j_m", "log_pluie_anterieure_5j_mm"]
HORIZONS_H = (24, 48, 72)


def _latest(cfg: dict, code: str, pattern: str) -> Path:
    files = sorted(glob.glob(str(ROOT / cfg["chemins"]["data"] / "raw" / code / pattern)))
    files = [f for f in files if not f.endswith(".json.json")]  # métadonnées à côté des fichiers
    if not files:
        raise FileNotFoundError(f"Aucun fichier {code} : lancer python -m pipeline ingest {code}")
    return Path(files[-1])


# ---------------------------------------------------------------- marée
def _tide_design(index: pd.DatetimeIndex) -> np.ndarray:
    hours = np.asarray((index - TIDE_ORIGIN) / pd.Timedelta(hours=1), dtype=float)
    cols = [np.ones(len(hours))]
    for period in TIDE_PERIODS_H.values():
        w = 2 * np.pi / period
        cols += [np.cos(w * hours), np.sin(w * hours)]
    return np.column_stack(cols)


def sea_level(cfg: dict) -> pd.Series:
    with open(_latest(cfg, "D12", "*sea-level*.json"), encoding="utf-8") as f:
        h = json.load(f)["hourly"]
    return pd.Series(h["sea_level_height_msl"], index=pd.to_datetime(h["time"]), dtype=float).dropna()


def fit_tide(series: pd.Series) -> dict:
    """Ajustement harmonique par moindres carrés ; erreur mesurée sur le dernier tiers, non utilisé pour l'ajuster."""
    n = len(series) * 2 // 3
    coef_test, *_ = np.linalg.lstsq(_tide_design(series.index[:n]), series.values[:n], rcond=None)
    rmse_test = float(np.sqrt(np.mean((_tide_design(series.index[n:]) @ coef_test - series.values[n:]) ** 2)))
    coef, *_ = np.linalg.lstsq(_tide_design(series.index), series.values, rcond=None)
    return {"ondes": list(TIDE_PERIODS_H), "coefficients": [round(float(c), 6) for c in coef],
            "origine": str(TIDE_ORIGIN), "periode_ajustement": [str(series.index[0]), str(series.index[-1])],
            "rmse_hors_echantillon_m": round(rmse_test, 3), "ecart_type_serie_m": round(float(series.std()), 3)}


def predict_tide(model: dict, index: pd.DatetimeIndex) -> pd.Series:
    return pd.Series(_tide_design(index) @ np.array(model["coefficients"]), index=index)


# ---------------------------------------------------------------- pluie
def imerg_daily(cfg: dict) -> pd.DataFrame:
    df = pd.read_csv(_latest(cfg, "D04", "*imerg-journalier*.csv"), parse_dates=["date"]).set_index("date")
    return df.asfreq("D")


def openmeteo_hourly(cfg: dict) -> pd.DataFrame:
    """Pluie horaire prévue (mm) aux 9 points de la grille, une colonne par point."""
    with open(_latest(cfg, "D11", "*forecast-precip*.json"), encoding="utf-8") as f:
        points = json.load(f)
    cols = {i: pd.Series(p["hourly"]["precipitation"], index=pd.to_datetime(p["hourly"]["time"]), dtype=float)
            for i, p in enumerate(points)}
    return pd.DataFrame(cols)


def rain_scale(imerg: pd.DataFrame, om_hourly: pd.DataFrame) -> dict:
    """Facteur ramenant Open-Meteo à l'échelle IMERG : rapport des moyennes du maximum journalier par case,
    sur les jours pluvieux communs aux deux séries."""
    om_daily = om_hourly.resample("D").sum(min_count=24).max(axis=1)
    both = pd.concat([imerg["pluie_max_mm"], om_daily], axis=1, keys=["imerg", "om"]).dropna()
    wet = both[(both.imerg >= 1) | (both.om >= 1)]
    factor = float(wet.imerg.mean() / wet.om.mean()) if len(wet) >= 20 and wet.om.mean() > 0 else 1.0
    return {"facteur": round(factor, 3), "jours_communs": int(len(both)), "jours_pluvieux": int(len(wet)),
            "periode": [str(both.index.min().date()), str(both.index.max().date())] if len(both) else None}


# ---------------------------------------------------------------- étage 1 : déclenchement
def episode_days(cfg: dict) -> pd.DatetimeIndex:
    with open(ROOT / cfg["chemins"]["data"] / "processed" / "modele_susceptibilite_douala.json", encoding="utf-8") as f:
        return pd.to_datetime(json.load(f)["episodes"])


def daily_features(imerg: pd.DataFrame, tide_daily_max: pd.Series) -> pd.DataFrame:
    rain2 = imerg["pluie_max_mm"].rolling(2).max()
    ante5 = imerg["pluie_max_mm"].shift(2).rolling(5).sum()  # les 5 jours avant la fenêtre de 2 jours
    return pd.DataFrame({"pluie_2j_max_mm": rain2, "log_pluie_2j_max_mm": np.log1p(rain2),
                         "maree_haute_2j_m": tide_daily_max.reindex(imerg.index).rolling(2).max(),
                         "log_pluie_anterieure_5j_mm": np.log1p(ante5)})


def train_trigger(cfg: dict, feats: pd.DataFrame, episodes: pd.DatetimeIndex) -> tuple[LogisticRegression, dict]:
    pcfg = cfg["prevision"]
    y = pd.Series(0, index=feats.index)
    y[episodes] = 1
    # Jours comparables : années où au moins un épisode est documenté, mois de la saison des pluies. Ailleurs,
    # l'absence de référence ne veut pas dire absence d'inondation.
    keep = feats.index.year.isin(sorted(set(episodes.year))) & feats.index.month.isin(pcfg["mois_apprentissage"])
    X = feats.loc[keep, FEATURES].dropna()
    Y = y[X.index]

    def model() -> LogisticRegression:
        return LogisticRegression(C=pcfg["regularisation_c"], class_weight="balanced")

    # Validation en cachant un épisode : rang du jour caché parmi les jours de sa saison.
    percentiles, oof = {}, pd.Series(np.nan, index=X.index)
    for e in episodes:
        train = X.index != e
        m = model().fit(X[train], Y[train])
        s = pd.Series(m.predict_proba(X)[:, 1], index=X.index)
        season = X.index.year == e.year
        percentiles[str(e.date())] = round(float((s[season] < s[e]).mean()), 3)
        oof[e] = s[e]
    final = model().fit(X, Y)
    scores = pd.Series(final.predict_proba(X)[:, 1], index=X.index)
    # Seuils des niveaux : dépassés sur une part fixée (config) des jours de saison des pluies.
    t_mod = float(scores.quantile(1 - pcfg["part_jours_modere"]))
    t_ele = float(scores.quantile(1 - pcfg["part_jours_eleve"]))
    # Garde-fou physique : une pluie exceptionnelle (au-delà du centile fixé) donne toujours « élevé ».
    rain2 = feats.loc[X.index, "pluie_2j_max_mm"]
    t_rain = float(rain2.quantile(pcfg["centile_pluie_eleve"]))
    oof_eps = oof[episodes]
    oof_lvl = [level(oof[e], t_mod, t_ele, rain2[e], t_rain) for e in episodes]
    metrics = {
        "jours_apprentissage": int(len(X)), "episodes": int(Y.sum()),
        "auc_ajustement": round(float(roc_auc_score(Y, scores)), 3),
        "percentile_jour_cache": percentiles,
        "percentile_moyen_jour_cache": round(float(np.mean(list(percentiles.values()))), 3),
        "seuil_modere": round(t_mod, 4), "seuil_eleve": round(t_ele, 4),
        "seuil_pluie_eleve_mm": round(t_rain, 1),
        "episodes_au_moins_modere_valid_croisee": int(sum(lv != "faible" for lv in oof_lvl)),
        "episodes_eleve_valid_croisee": int(sum(lv == "eleve" for lv in oof_lvl)),
        "niveau_par_episode_valid_croisee": {str(e.date()): lv for e, lv in zip(episodes, oof_lvl)},
        "jours_eleve_par_saison": round(float(((scores >= t_ele) | (rain2 >= t_rain)).groupby(scores.index.year).sum().mean()), 1),
        "jours_modere_ou_plus_par_saison": round(float(((scores >= t_mod) | (rain2 >= t_rain)).groupby(scores.index.year).sum().mean()), 1),
        "coefficients": dict(zip(FEATURES, [round(float(c), 4) for c in final.coef_[0]])),
        "constante": round(float(final.intercept_[0]), 4),
        "moyennes": {c: round(float(X[c].mean()), 4) for c in FEATURES},
    }
    return final, metrics


def level(p: float, t_mod: float, t_ele: float, rain2: float | None = None, t_rain: float | None = None) -> str:
    if p >= t_ele or (rain2 is not None and t_rain is not None and rain2 >= t_rain):
        return "eleve"
    return "modere" if p >= t_mod else "faible"


# ---------------------------------------------------------------- étage 2 : quartiers et sorties
def quartiers(cfg: dict) -> pd.DataFrame:
    from .export import arrondissement_code
    q = gpd.read_file(ROOT / cfg["chemins"]["data"] / "processed" / "quartiers_douala.geojson")
    return pd.DataFrame({"quartier": q["nom"], "arrondissement_code": q["arrondissement"].map(arrondissement_code),
                         "susceptibilite": q["probabilite_apprise"].astype(float)})


def emission_time(om: pd.DataFrame) -> pd.Timestamp:
    """Heure d'émission : l'heure UTC courante, ou la dernière heure qui laisse 72 h de prévision disponibles."""
    now = pd.Timestamp(datetime.now(timezone.utc).replace(tzinfo=None)).floor("h")
    last_ok = om.dropna().index.max() - pd.Timedelta(hours=max(HORIZONS_H))
    if now > last_ok:
        log.warning("Prévision Open-Meteo trop ancienne : émission ramenée à %s (relancer ingest D11 D12)", last_ok)
    return min(now, last_ok)


def critical_windows(cfg: dict, rain_max_cell: pd.Series, tide: pd.Series, start: pd.Timestamp) -> list[list]:
    """Heures où la pluie sur 6 h dépasse le seuil ; une fenêtre est élevée si la marée est haute en même temps."""
    pcfg = cfg["prevision"]
    end = start + pd.Timedelta(hours=max(HORIZONS_H))
    r6 = rain_max_cell.rolling(6, min_periods=1).sum()[start:end]
    hot = r6 >= pcfg["seuil_pluie_6h_mm"]
    rows, run = [], []
    for t, flag in hot.items():
        if flag:
            run.append(t)
        if run and (not flag or t == hot.index[-1]):
            a, b = run[0] - pd.Timedelta(hours=5), run[-1]
            rain = float(rain_max_cell[a:b].sum())
            tmax = float(tide[a - pd.Timedelta(hours=3):b + pd.Timedelta(hours=3)].max())
            high = tmax >= pcfg["seuil_maree_haute_m"]
            niv = "eleve" if rain >= 2 * pcfg["seuil_pluie_6h_mm"] and high else "modere" if rain >= 2 * pcfg[
                "seuil_pluie_6h_mm"] or high else "faible"
            rows.append([a.strftime("%Y-%m-%dT%H:%M:%SZ"), (b + pd.Timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ"),
                         round(rain, 1), round(tmax, 2), niv])
            run = []
    return rows


def run() -> dict:
    os.environ["PIPELINE_ZONE"] = ""
    cfg = load_config()
    pcfg = cfg["prevision"]
    data = ROOT / cfg["chemins"]["data"]
    version = pcfg["version"]

    # Marée : ajustement harmonique, puis reconstruction 2015-2026 pour l'apprentissage.
    sl = sea_level(cfg)
    tide_model = fit_tide(sl)
    imerg = imerg_daily(cfg)
    hist_hours = pd.date_range(imerg.index.min(), imerg.index.max() + pd.Timedelta(hours=23), freq="h")
    tide_daily = predict_tide(tide_model, hist_hours).resample("D").max()
    log.info("Marée : erreur hors échantillon %.3f m (écart-type %.3f m)", tide_model["rmse_hors_echantillon_m"],
             tide_model["ecart_type_serie_m"])

    # Étage 1 : apprentissage du déclenchement.
    feats = daily_features(imerg, tide_daily)
    clf, metrics = train_trigger(cfg, feats, episode_days(cfg))
    log.info("Déclenchement : percentile moyen du jour caché %.3f, %s épisodes sur 9 au moins modérés",
             metrics["percentile_moyen_jour_cache"], metrics["episodes_au_moins_modere_valid_croisee"])

    # Prévision : pluie Open-Meteo ramenée à l'échelle IMERG, marée Open-Meteo Marine (prévue, observée sinon).
    om = openmeteo_hourly(cfg)
    scale = rain_scale(imerg, om)
    t0 = emission_time(om)
    rain_cell = om * scale["facteur"]
    rain_max_cell = rain_cell.max(axis=1)
    tide_hourly = sl.reindex(om.index).fillna(predict_tide(tide_model, om.index))

    q = quartiers(cfg)
    rows, horizons = [], {}
    for h in HORIZONS_H:
        target = t0 + pd.Timedelta(hours=h)
        # Équivalent de la variable d'apprentissage : maximum, sur 2 périodes de 24 h, du cumul de la case la plus
        # arrosée. La première période peut inclure de la pluie déjà tombée (observée par Open-Meteo).
        d1 = rain_cell[target - pd.Timedelta(hours=23):target].sum().max()
        d0 = rain_cell[target - pd.Timedelta(hours=47):target - pd.Timedelta(hours=24)].sum().max()
        rain2 = float(max(d0, d1))
        # Pluie antérieure : 5 périodes de 24 h avant la fenêtre, cumul de la case la plus arrosée de chaque période
        # (pluie déjà tombée d'après Open-Meteo, ou prévue pour les horizons lointains).
        ante5 = float(sum(rain_cell[target - pd.Timedelta(hours=24 * k + 23):target - pd.Timedelta(hours=24 * k)]
                          .sum().max() for k in range(2, 7)))
        tide2 = float(tide_hourly[target - pd.Timedelta(hours=47):target].max())
        x = pd.DataFrame([[np.log1p(rain2), tide2, np.log1p(ante5)]], columns=FEATURES)
        p_trig = float(clf.predict_proba(x)[0, 1])
        lvl_city = level(p_trig, metrics["seuil_modere"], metrics["seuil_eleve"], rain2, metrics["seuil_pluie_eleve_mm"])
        contrib = {c: metrics["coefficients"][c] * (x[c].iloc[0] - metrics["moyennes"][c]) for c in FEATURES}
        habituel = {c: float(np.expm1(m)) if c.startswith("log_") else float(m) for c, m in metrics["moyennes"].items()}
        horizons[h] = {"date_cible": str(target), "pluie_2j_max_mm": round(rain2, 1), "maree_haute_2j_m": round(tide2, 2),
                       "pluie_anterieure_5j_mm": round(ante5, 1),
                       "probabilite_declenchement": round(p_trig, 4), "niveau_ville": lvl_city}
        for r in q.itertuples():
            p = p_trig * r.susceptibilite
            # Niveau du quartier : celui de la ville, abaissé d'un cran pour les quartiers peu exposés.
            rank = ["faible", "modere", "eleve"].index(lvl_city)
            if r.susceptibilite < pcfg["susceptibilite_exposee"]:
                rank = max(0, rank - 1)
            # valeur : ce qui est prévu ; habituel : une journée moyenne de l'apprentissage (pour comparer à l'écran).
            facteurs = [{"variable": "pluie_2j_max_mm", "contribution": round(contrib["log_pluie_2j_max_mm"], 3),
                         "valeur": round(rain2, 1), "habituel": round(habituel["log_pluie_2j_max_mm"], 1)},
                        {"variable": "maree_haute_2j_m", "contribution": round(contrib["maree_haute_2j_m"], 3),
                         "valeur": round(tide2, 2), "habituel": round(habituel["maree_haute_2j_m"], 2)},
                        {"variable": "pluie_anterieure_5j_mm",
                         "contribution": round(contrib["log_pluie_anterieure_5j_mm"], 3),
                         "valeur": round(ante5, 1), "habituel": round(habituel["log_pluie_anterieure_5j_mm"], 1)},
                        {"variable": "exposition_quartier", "contribution": round(r.susceptibilite, 3),
                         "valeur": round(r.susceptibilite, 3)}]
            rows.append([r.quartier, r.arrondissement_code, t0.strftime("%Y-%m-%dT%H:%M:%SZ"),
                         target.strftime("%Y-%m-%dT%H:%M:%SZ"), h, round(p, 4), ["faible", "modere", "eleve"][rank],
                         json.dumps(facteurs, ensure_ascii=False)])

    processed = data / "processed"
    out_prev = processed / f"previsions_{t0.strftime('%Y%m%dT%H')}.csv"
    with open(out_prev, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["quartier", "arrondissement_code", "date_emission", "date_cible", "horizon_h", "probabilite",
                    "niveau", "facteurs"])
        w.writerows(rows)
    out_win = processed / "fenetres_critiques.csv"
    with open(out_win, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["debut", "fin", "pluie_prevue_mm", "maree_max_m", "niveau"])
        w.writerows(critical_windows(cfg, rain_max_cell, tide_hourly, t0))

    # Artefact et fiche du modèle (le fichier modele.json du contrat reste celui de la susceptibilité).
    artefact = data / "models" / f"declenchement_{version}.json"
    artefact.parent.mkdir(parents=True, exist_ok=True)
    artefact.write_text(json.dumps({"coefficients": metrics["coefficients"], "constante": metrics["constante"],
                                    "seuils": {"modere": metrics["seuil_modere"], "eleve": metrics["seuil_eleve"]},
                                    "maree": tide_model, "echelle_pluie": scale}, ensure_ascii=False, indent=2),
                        encoding="utf-8")
    fiche = {"nom": "prevision_72h_douala", "version": version, "algorithme": "regression_logistique",
             "variables": FEATURES, "metriques": metrics, "maree": tide_model, "echelle_pluie": scale,
             "periode_apprentissage": [str(imerg.index.min().date()), str(imerg.index.max().date())],
             "emission": str(t0), "horizons": horizons, "sha256": sha256_of(artefact)}
    (processed / "modele_prevision.json").write_text(json.dumps(fiche, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info("Prévision émise à %s : %s", t0, {h: v["niveau_ville"] for h, v in horizons.items()})
    return {"previsions": str(out_prev.relative_to(ROOT)), "fenetres": str(out_win.relative_to(ROOT)),
            "metriques": metrics, "maree": tide_model, "echelle_pluie": scale, "horizons": horizons}
