"""Étape 8 du pipeline : modèle de susceptibilité par quartier appris sur les épisodes signalés (section 8).

Chaque exemple est un couple (quartier, épisode) : étiquette 1 si le quartier est cité pour cet épisode.
La validation retire un épisode entier, entraîne sur les autres et mesure si le modèle retrouve les quartiers
touchés lors de l'épisode retiré : aucune information de l'épisode testé n'est vue à l'entraînement.
"""

from __future__ import annotations

import json
import logging

import geopandas as gpd
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from .aggregate import auc, cited_episodes, norm
from .common import load_config
from .detect import processed

log = logging.getLogger("pipeline.model")

# Exposition : population vivant à moins de 2 m au-dessus du drainage (HAND), et non population totale.
# La population totale dépend de la taille du polygone de Voronoï et apprend surtout « grand quartier = cité dans la
# presse » : sur des quartiers jamais vus, AUC 0,68 avec elle, 0,76 avec la population en zone basse (audit du 14/11).
FEATURES = ["hand_moyen_m", "part_hand_moins_2m", "altitude_moyenne_m", "pente_moyenne_deg", "taux_bati",
            "densite_cours_eau_km_km2", "densite_drains_km_km2", "part_bati_en_couloir", "log_densite_population",
            "log_population_basse", "mangrove_perdue_ha"]


def dataset(cfg: dict) -> tuple[pd.DataFrame, list[str]]:
    q = gpd.read_file(processed(cfg, f"quartiers_{cfg['aoi']['code']}.geojson"))
    q["log_densite_population"] = np.log1p(q["densite_population"])
    q["log_population_basse"] = np.log1p(q["population_basse"])
    episodes = cited_episodes(cfg, q, confirmed_only=True)
    dates = sorted({d for days in episodes.values() for d in days})
    rows = [{**{f: r[f] for f in FEATURES}, "nom": r["nom"], "arrondissement": r["arrondissement"], "episode": d,
             "inonde": int(d in episodes.get(r["nom"], ()))}
            for _, r in q.iterrows() for d in dates]
    return pd.DataFrame(rows), dates


def models() -> dict:
    import lightgbm as lgb

    return {
        # Référence interprétable : régression logistique régularisée.
        "regression_logistique": lambda: make_pipeline(StandardScaler(), LogisticRegression(C=0.5, class_weight="balanced",
                                                                                            max_iter=2000)),
        # Modèle retenu au cahier des charges, volontairement contraint (peu d'exemples).
        "lightgbm": lambda: lgb.LGBMClassifier(n_estimators=150, learning_rate=0.05, num_leaves=4, max_depth=2,
                                               min_child_samples=10, subsample=0.8, subsample_freq=1,
                                               colsample_bytree=0.8, class_weight="balanced", verbose=-1, random_state=0),
    }


def leave_group_out(df: pd.DataFrame, dates: list[str], make, group: str) -> float:
    """AUC moyenne par épisode quand chaque groupe (quartier ou arrondissement) est prédit sans avoir été vu."""
    pred = pd.Series(np.nan, index=df.index)
    for g in df[group].unique():
        train, test = df[group] != g, df[group] == g
        pred[test] = make().fit(df.loc[train, FEATURES], df.loc[train, "inonde"]).predict_proba(df.loc[test, FEATURES])[:, 1]
    return round(float(np.mean([auc(pred[df.episode == d].to_numpy(), df.loc[df.episode == d, "inonde"].to_numpy(bool))
                                for d in dates if df.loc[df.episode == d, "inonde"].any()])), 3)


def leave_one_episode_out(df: pd.DataFrame, dates: list[str], make) -> dict:
    scores = {}
    for d in dates:
        train, test = df[df.episode != d], df[df.episode == d]
        if test.inonde.sum() == 0:
            continue
        m = make().fit(train[FEATURES], train.inonde)
        scores[d] = round(auc(m.predict_proba(test[FEATURES])[:, 1], test.inonde.to_numpy(bool)), 3)
    return {"auc_par_episode": scores, "auc_moyenne": round(float(np.mean(list(scores.values()))), 3)}


def run() -> dict:
    cfg = load_config()
    df, dates = dataset(cfg)
    result = {"exemples": len(df), "episodes": dates, "positifs": int(df.inonde.sum()), "modeles": {}}
    # Référence naïve : la note de vulnérabilité fixée à la main (aggregate).
    q = gpd.read_file(processed(cfg, f"quartiers_{cfg['aoi']['code']}.geojson"))
    hand_made = df.merge(q[["nom", "indice_vulnerabilite"]], on="nom")
    result["indice_fixe_a_la_main"] = {"auc_moyenne": round(float(np.mean(
        [auc(g.indice_vulnerabilite.to_numpy(), g.inonde.to_numpy(bool)) for _, g in hand_made.groupby("episode")
         if g.inonde.any()])), 3)}
    for name, make in models().items():
        result["modeles"][name] = leave_one_episode_out(df, dates, make)
    # Validations spatiales : le quartier (ou l'arrondissement) prédit n'a jamais été vu à l'apprentissage.
    rl = models()["regression_logistique"]
    result["modeles"]["regression_logistique"]["auc_quartier_cache"] = leave_group_out(df, dates, rl, "nom")
    result["modeles"]["regression_logistique"]["auc_arrondissement_cache"] = leave_group_out(df, dates, rl, "arrondissement")
    # Modèle final entraîné sur tous les épisodes : probabilité par quartier et importance des variables.
    final = models()["regression_logistique"]().fit(df[FEATURES], df.inonde)
    coefs = final[-1].coef_[0]
    result["poids_appris"] = {f: round(float(c), 3) for f, c in sorted(zip(FEATURES, coefs), key=lambda x: -abs(x[1]))}
    q["log_densite_population"] = np.log1p(q["densite_population"])
    q["log_population_basse"] = np.log1p(q["population_basse"])
    q["probabilite_apprise"] = final.predict_proba(q[FEATURES])[:, 1].round(3)
    q["rang_appris"] = q["probabilite_apprise"].rank(ascending=False, method="min").astype(int)
    q.to_file(processed(cfg, f"quartiers_{cfg['aoi']['code']}.geojson"), driver="GeoJSON")
    result["top10_appris"] = q.sort_values("rang_appris")[["nom", "probabilite_apprise"]].head(10).values.tolist()
    with open(processed(cfg, f"modele_susceptibilite_{cfg['aoi']['code']}.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    log.info("%s", {k: result[k] for k in ("exemples", "positifs", "indice_fixe_a_la_main")})
    return result
