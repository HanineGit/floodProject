"""Chargeur de la vulnérabilité des quartiers (document de la collecte du 14/11, section 1.3).

Chemin attendu : data/processed/
    quartiers_indicateurs.csv       quartier, arrondissement_code, population, hand_moyen_m,
                                    altitude_moyenne_m, taux_bati, mangrove_perdue_ha
    vulnerabilite_{version}.csv     quartier, arrondissement_code, score (0-100), puis une
                                    colonne par composante (la plus récente si plusieurs)
    modele.json                     modèle d'exposition → actif pour la zone (usage exposition)

- Chaque ligne doit correspondre à un quartier du référentiel (nom + code d'arrondissement).
- Les unités « arrondissement entier » (Douala VI) n'ont pas de score : l'API ne les liste pas
  et le frontend affiche « non évalué ».
"""

import json
import re
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import Connection, text

from app.chargeurs.commun import ErreurChargement, Rapport, lire_csv, nombre
from app.chargeurs.modeles import charger_modele, quartier, quartiers_par_cle, zone_unique

CLES = {"quartier", "arrondissement_code"}
INDICATEURS = {
    # colonne : (minimum, maximum)
    "population": (0, 10_000_000),
    "hand_moyen_m": (-50, 1000),
    "altitude_moyenne_m": (-50, 5000),
    "taux_bati": (0, 1),
    "mangrove_perdue_ha": (0, 1_000_000),
}
FICHIER_VULNERABILITE = re.compile(r"^vulnerabilite_([\w.-]{1,20})\.csv$")


def charger(c: Connection, dossier: Path, rapport: Rapport) -> None:
    if not dossier.is_dir():
        raise ErreurChargement(f"Dossier introuvable : {dossier}")
    index = quartiers_par_cle(c)

    # --- Indicateurs : mis à jour sur les quartiers ---------------------------------------
    fichier = dossier / "quartiers_indicateurs.csv"
    vus: set[int] = set()
    for n, ligne in lire_csv(fichier, CLES | set(INDICATEURS)):
        ou = f"{fichier.name}, ligne {n}"
        quartier_id, _ = quartier(index, ligne, ou)
        if quartier_id in vus:
            raise ErreurChargement(f"{ou} : quartier en double")
        vus.add(quartier_id)
        valeurs = {k: nombre(ligne[k], k, ou, *bornes) for k, bornes in INDICATEURS.items()}
        if valeurs["population"] is not None:
            valeurs["population"] = round(valeurs["population"])
        c.execute(
            text(
                "UPDATE quartier SET population = :population, hand_moyen_m = :hand_moyen_m, "
                "altitude_moyenne_m = :altitude_moyenne_m, taux_bati = :taux_bati, "
                "mangrove_perdue_ha = :mangrove_perdue_ha WHERE id = :id"
            ),
            {**valeurs, "id": quartier_id},
        )
        rapport.compter("indicateurs")

    # --- Indice de vulnérabilité ------------------------------------------------------------
    candidats = sorted(f for f in dossier.iterdir() if FICHIER_VULNERABILITE.match(f.name))
    if not candidats:
        raise ErreurChargement(f"{dossier} : aucun fichier vulnerabilite_{{version}}.csv")
    fichier = candidats[-1]
    for ignore in candidats[:-1]:
        rapport.avertissements.append(f"{ignore.name} ignoré : {fichier.name} est plus récent")
    trouve = FICHIER_VULNERABILITE.match(fichier.name)
    assert trouve is not None  # noqa: S101 (filtré ci-dessus)
    version = trouve.group(1)
    date_calcul = _date_version(version)

    zones: set[int] = set()
    scores: list[tuple[int, float, dict[str, float | None]]] = []
    lignes = lire_csv(fichier, CLES | {"score"})
    for n, ligne in lignes:
        ou = f"{fichier.name}, ligne {n}"
        quartier_id, zone_id = quartier(index, ligne, ou)
        if any(q == quartier_id for q, _, _ in scores):
            raise ErreurChargement(f"{ou} : quartier en double")
        score = nombre(ligne["score"], "score", ou, 0, 100)
        if score is None:
            raise ErreurChargement(f"{ou} : score vide")
        composantes = {
            k: nombre(v, k, ou, -1e9, 1e9)
            for k, v in ligne.items()
            if k and k not in CLES | {"score"}
        }
        zones.add(zone_id)
        scores.append((quartier_id, score, composantes))
    if not scores:
        raise ErreurChargement(f"{fichier.name} : aucune ligne")
    zone_id = zone_unique(zones, fichier.name)

    sans_indicateurs = {q for q, _, _ in scores} - vus
    if sans_indicateurs:
        rapport.avertissements.append(
            f"{len(sans_indicateurs)} quartier(s) notés sans ligne dans quartiers_indicateurs.csv"
        )

    for quartier_id, score, composantes in scores:
        c.execute(
            text(
                "INSERT INTO indice_vulnerabilite (quartier_id, version, score, composantes, "
                "date_calcul) VALUES (:q, :v, :s, CAST(:comp AS jsonb), :d) "
                "ON CONFLICT (quartier_id, version) DO UPDATE SET score = EXCLUDED.score, "
                "composantes = EXCLUDED.composantes, date_calcul = EXCLUDED.date_calcul"
            ),
            {
                "q": quartier_id,
                "v": version,
                "s": round(score, 2),
                "comp": json.dumps(composantes),
                "d": date_calcul,
            },
        )
        rapport.compter("scores")

    charger_modele(c, dossier / "modele.json", "exposition", zone_id, rapport)


def _date_version(version: str) -> datetime:
    """Date de calcul lue dans la version (ex. rl-20261114), sinon maintenant."""
    trouve = re.search(r"(\d{8})", version)
    if trouve:
        try:
            return datetime.strptime(trouve.group(1), "%Y%m%d").replace(tzinfo=UTC)
        except ValueError:
            pass
    return datetime.now(UTC)
