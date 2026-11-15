"""Chargeur des prévisions à 24, 48 et 72 h (document de la collecte du 14/11, section 1.3).

Chemin attendu : data/processed/
    previsions_{AAAAMMJJTHH}.csv   quartier, arrondissement_code, date_emission, date_cible,
                                   horizon_h, probabilite, niveau, facteurs (JSON)
                                   → seul le fichier le plus récent est chargé (il fait foi)
    modele_prevision.json          modèle de prévision → actif pour la zone (usage prevision)
    fenetres_critiques.csv         debut, fin, pluie_prevue_mm, maree_max_m, niveau
                                   (peut ne contenir que l'en-tête)

- Une émission rechargée remplace ses propres lignes ; les émissions passées restent (rejeu).
- Les fenêtres critiques de la zone sur les 72 h de l'émission sont remplacées par celles du
  fichier (fichier vide = aucune fenêtre critique annoncée).
"""

import json
import re
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import Connection, text

from app.chargeurs.commun import ErreurChargement, Rapport, lire_csv, nombre
from app.chargeurs.modeles import charger_modele, quartier, quartiers_par_cle, zone_unique

FICHIER_PREVISIONS = re.compile(r"^previsions_(\d{8}T\d{2})\.csv$")
COLONNES = {
    "quartier",
    "arrondissement_code",
    "date_emission",
    "date_cible",
    "horizon_h",
    "probabilite",
    "niveau",
    "facteurs",
}
COLONNES_FENETRES = {"debut", "fin", "pluie_prevue_mm", "maree_max_m", "niveau"}
HORIZONS = {24, 48, 72}
NIVEAUX = {"faible", "modere", "eleve"}
FACTEURS_MAX = 20


def _instant(valeur: str | None, champ: str, ou: str) -> datetime:
    texte = (valeur or "").strip()
    try:
        instant = datetime.fromisoformat(texte)
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : « {champ} » n'est pas une date ISO 8601") from exc
    if instant.tzinfo is None:
        raise ErreurChargement(f"{ou} : « {champ} » sans fuseau (UTC attendu, suffixe Z)")
    return instant


def _niveau(valeur: str | None, ou: str) -> str:
    niveau = (valeur or "").strip().lower()
    if niveau not in NIVEAUX:
        raise ErreurChargement(f"{ou} : niveau « {niveau} » inconnu (faible, modere, eleve)")
    return niveau


def _facteurs(valeur: str | None, ou: str) -> list[dict[str, Any]]:
    try:
        brut = json.loads(valeur or "[]")
    except json.JSONDecodeError as exc:
        raise ErreurChargement(f"{ou} : « facteurs » n'est pas un JSON valide") from exc
    if not isinstance(brut, list) or len(brut) > FACTEURS_MAX:
        raise ErreurChargement(f"{ou} : « facteurs » doit être une liste (≤ {FACTEURS_MAX})")
    facteurs = []
    for f in brut:
        if not (isinstance(f, dict) and isinstance(f.get("variable"), str)):
            raise ErreurChargement(f"{ou} : facteur sans « variable »")
        contribution = nombre(f.get("contribution"), "contribution", ou, -1e6, 1e6)
        facteur: dict[str, Any] = {"variable": f["variable"][:60], "contribution": contribution}
        # Facultatifs : valeur prévue et valeur habituelle, affichées pour comparaison.
        for cle in ("valeur", "habituel"):
            if f.get(cle) is not None:
                facteur[cle] = nombre(f[cle], cle, ou, -1e6, 1e6)
        facteurs.append(facteur)
    return facteurs


def charger(c: Connection, dossier: Path, rapport: Rapport) -> None:
    if not dossier.is_dir():
        raise ErreurChargement(f"Dossier introuvable : {dossier}")
    candidats = sorted(f for f in dossier.iterdir() if FICHIER_PREVISIONS.match(f.name))
    if not candidats:
        raise ErreurChargement(f"{dossier} : aucun fichier previsions_{{AAAAMMJJTHH}}.csv")
    fichier = candidats[-1]
    for ignore in candidats[:-1]:
        rapport.avertissements.append(f"{ignore.name} ignoré : {fichier.name} fait foi")

    index = quartiers_par_cle(c)
    lignes: list[dict[str, Any]] = []
    emissions: set[datetime] = set()
    zones: set[int] = set()
    cles: set[tuple[int, int]] = set()
    for n, ligne in lire_csv(fichier, COLONNES):
        ou = f"{fichier.name}, ligne {n}"
        quartier_id, zone_id = quartier(index, ligne, ou)
        emission = _instant(ligne["date_emission"], "date_emission", ou)
        cible = _instant(ligne["date_cible"], "date_cible", ou)
        horizon = nombre(ligne["horizon_h"], "horizon_h", ou, 0, 1000)
        if horizon not in HORIZONS:
            raise ErreurChargement(f"{ou} : horizon_h {ligne['horizon_h']} (24, 48 ou 72)")
        if cible - emission != timedelta(hours=int(horizon)):
            raise ErreurChargement(f"{ou} : date_cible ≠ date_emission + {int(horizon)} h")
        if (quartier_id, int(horizon)) in cles:
            raise ErreurChargement(f"{ou} : quartier et horizon en double")
        cles.add((quartier_id, int(horizon)))
        probabilite = nombre(ligne["probabilite"], "probabilite", ou, 0, 1)
        if probabilite is None:
            raise ErreurChargement(f"{ou} : probabilite vide")
        emissions.add(emission)
        zones.add(zone_id)
        lignes.append(
            {
                "q": quartier_id,
                "e": emission,
                "c": cible,
                "h": int(horizon),
                "p": round(probabilite, 3),
                "n": _niveau(ligne["niveau"], ou),
                "f": json.dumps(_facteurs(ligne["facteurs"], ou)),
            }
        )
    if not lignes:
        raise ErreurChargement(f"{fichier.name} : aucune prévision")
    if len(emissions) != 1:
        raise ErreurChargement(f"{fichier.name} : une seule date_emission attendue par fichier")
    emission = emissions.pop()
    zone_id = zone_unique(zones, fichier.name)

    modele_id = charger_modele(c, dossier / "modele_prevision.json", "prevision", zone_id, rapport)
    c.execute(
        text("DELETE FROM prevision_risque WHERE modele_id = :m AND date_emission = :e"),
        {"m": modele_id, "e": emission},
    )
    for ligne in lignes:
        c.execute(
            text(
                "INSERT INTO prevision_risque (quartier_id, date_emission, date_cible, horizon_h, "
                "probabilite, niveau, facteurs, modele_id) VALUES (:q, :e, :c, :h, :p, :n, "
                "CAST(:f AS jsonb), :m)"
            ),
            {**ligne, "m": modele_id},
        )
    rapport.compter("previsions", len(lignes))
    rapport.compter("quartiers", len({x["q"] for x in lignes}))

    _charger_fenetres(c, dossier / "fenetres_critiques.csv", zone_id, emission, rapport)


def _charger_fenetres(
    c: Connection, fichier: Path, zone_id: int, emission: datetime, rapport: Rapport
) -> None:
    fenetres = []
    for n, ligne in lire_csv(fichier, COLONNES_FENETRES):
        ou = f"{fichier.name}, ligne {n}"
        debut = _instant(ligne["debut"], "debut", ou)
        fin = _instant(ligne["fin"], "fin", ou)
        if fin <= debut:
            raise ErreurChargement(f"{ou} : fin antérieure ou égale au début")
        fenetres.append(
            {
                "z": zone_id,
                "d": debut,
                "f": fin,
                "pluie": nombre(ligne["pluie_prevue_mm"], "pluie_prevue_mm", ou, 0, 2000),
                "maree": nombre(ligne["maree_max_m"], "maree_max_m", ou, -10, 10),
                "n": _niveau(ligne["niveau"], ou),
            }
        )
    # Remplace les fenêtres annoncées sur la période couverte par cette émission.
    c.execute(
        text("DELETE FROM fenetre_critique WHERE zone_id = :z AND debut < :fin AND fin > :debut"),
        {"z": zone_id, "debut": emission, "fin": emission + timedelta(hours=72)},
    )
    for f in fenetres:
        c.execute(
            text(
                "INSERT INTO fenetre_critique (zone_id, debut, fin, pluie_prevue_mm, maree_max_m, "
                "niveau) VALUES (:z, :d, :f, :pluie, :maree, :n)"
            ),
            f,
        )
    rapport.compter("fenetres_critiques", len(fenetres))
