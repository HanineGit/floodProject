"""Fiches de modèle (modele.json, modele_prevision.json) et correspondance des quartiers.

Un modèle chargé devient le modèle ACTIF de sa zone pour son usage (exposition ou prévision) :
les autres modèles de même zone et même usage sont désactivés, jamais supprimés (les prévisions
passées restent rattachées à leur modèle).
"""

import json
import re
from datetime import UTC, date, datetime, time
from pathlib import Path
from typing import Any

from sqlalchemy import Connection, text

from app.chargeurs.commun import ErreurChargement, Rapport, verifier_fichier

ALGORITHMES = (("lightgbm", "LightGBM"), ("logist", "logistique"), ("seuil", "seuils"))
TAILLE_MAX_METRIQUES = 64 * 1024  # une fiche de modèle reste petite


def lire_json(chemin: Path) -> dict[str, Any]:
    verifier_fichier(chemin)
    try:
        brut = json.loads(chemin.read_text(encoding="utf-8-sig"))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise ErreurChargement(f"{chemin.name} : JSON invalide ({exc})") from exc
    if not isinstance(brut, dict):
        raise ErreurChargement(f"{chemin.name} : objet JSON attendu")
    return brut


def _texte(brut: dict[str, Any], cle: str, ou: str, longueur: int) -> str:
    valeur = brut.get(cle)
    if not isinstance(valeur, str) or not valeur.strip():
        raise ErreurChargement(f"{ou} : « {cle} » absent ou vide")
    return valeur.strip()[:longueur]


def _instant(valeur: Any, ou: str) -> datetime:
    texte = str(valeur).strip()
    try:
        if len(texte) == 10:
            return datetime.combine(date.fromisoformat(texte), time(), UTC)
        instant = datetime.fromisoformat(texte)
    except ValueError as exc:
        raise ErreurChargement(f"{ou} : date « {texte} » invalide") from exc
    return instant if instant.tzinfo else instant.replace(tzinfo=UTC)


def _periode(valeur: Any, ou: str) -> str:
    """Période d'apprentissage : {debut, fin}, [debut, fin] ou « debut/fin »."""
    bornes: list[Any]
    if isinstance(valeur, dict):
        bornes = [valeur.get("debut"), valeur.get("fin")]
    elif isinstance(valeur, list | tuple):
        bornes = list(valeur)
    elif isinstance(valeur, str) and "/" in valeur:
        bornes = valeur.split("/", 1)
    else:
        raise ErreurChargement(f"{ou} : « periode_apprentissage » illisible ({valeur!r})")
    if len(bornes) != 2 or None in bornes:
        raise ErreurChargement(f"{ou} : « periode_apprentissage » : début et fin attendus")
    debut, fin = (_instant(b, f"{ou}, periode_apprentissage") for b in bornes)
    if fin <= debut:
        raise ErreurChargement(f"{ou} : période d'apprentissage vide ou inversée")
    return f"[{debut.isoformat()},{fin.isoformat()})"


def charger_modele(c: Connection, chemin: Path, usage: str, zone_id: int, rapport: Rapport) -> int:
    """Insère ou met à jour la fiche (nom, version) et l'active pour (zone, usage)."""
    brut = lire_json(chemin)
    ou = chemin.name
    nom = _texte(brut, "nom", ou, 100)
    version = _texte(brut, "version", ou, 20)
    algorithme_brut = _texte(brut, "algorithme", ou, 100)
    algorithme = next((v for k, v in ALGORITHMES if k in algorithme_brut.lower()), None)
    if algorithme is None:
        raise ErreurChargement(
            f"{ou} : algorithme « {algorithme_brut} » non reconnu (LightGBM, logistique, seuils)"
        )
    variables = brut.get("variables")
    if not (isinstance(variables, list) and all(isinstance(v, str) for v in variables)):
        raise ErreurChargement(f"{ou} : « variables » doit être une liste de noms")
    metriques = brut.get("metriques")
    if not isinstance(metriques, dict):
        raise ErreurChargement(f"{ou} : « metriques » doit être un objet")
    if len(json.dumps(metriques)) > TAILLE_MAX_METRIQUES:
        raise ErreurChargement(f"{ou} : « metriques » trop volumineux")
    sha = str(brut.get("sha256") or "").strip().lower()
    if not re.fullmatch(r"[0-9a-f]{64}", sha):
        raise ErreurChargement(f"{ou} : « sha256 » de l'artefact absent ou mal formé")
    artefact = str(brut.get("chemin_artefact") or brut.get("artefact") or "").strip()
    if not artefact:
        artefact = f"models/{nom}_{version}.json"
    if ".." in artefact or "://" in artefact:
        raise ErreurChargement(f"{ou} : chemin d'artefact refusé ({artefact})")

    modele_id = int(
        c.execute(
            text(
                "INSERT INTO modele (zone_id, nom, usage, version, algorithme, variables, "
                "metriques, periode_apprentissage, chemin_artefact, sha256, actif) VALUES "
                "(:z, :nom, :usage, :version, :algo, CAST(:variables AS jsonb), "
                "CAST(:metriques AS jsonb), CAST(:periode AS tstzrange), :artefact, :sha, false) "
                "ON CONFLICT (nom, version) DO UPDATE SET zone_id = EXCLUDED.zone_id, "
                "usage = EXCLUDED.usage, algorithme = EXCLUDED.algorithme, "
                "variables = EXCLUDED.variables, metriques = EXCLUDED.metriques, "
                "periode_apprentissage = EXCLUDED.periode_apprentissage, "
                "chemin_artefact = EXCLUDED.chemin_artefact, sha256 = EXCLUDED.sha256 "
                "RETURNING id"
            ),
            {
                "z": zone_id,
                "nom": nom,
                "usage": usage,
                "version": version,
                "algo": algorithme,
                "variables": json.dumps(variables),
                "metriques": json.dumps(metriques),
                "periode": _periode(brut.get("periode_apprentissage"), ou),
                "artefact": artefact,
                "sha": sha,
            },
        ).scalar_one()
    )
    # D'abord désactiver les autres (index unique partiel), puis activer celui-ci.
    anciens = c.execute(
        text(
            "UPDATE modele SET actif = false WHERE zone_id = :z AND usage = :u AND actif "
            "AND id <> :id"
        ),
        {"z": zone_id, "u": usage, "id": modele_id},
    ).rowcount
    c.execute(text("UPDATE modele SET actif = true WHERE id = :id"), {"id": modele_id})
    rapport.compter(f"modele_{usage}")
    if anciens:
        rapport.avertissements.append(
            f"{ou} : {nom} {version} remplace le modèle {usage} actif précédent (conservé, inactif)"
        )
    return modele_id


def quartiers_par_cle(c: Connection) -> dict[tuple[str, str], tuple[int, int]]:
    """(nom du quartier, code d'arrondissement) → (id du quartier, id de la zone)."""
    return {
        (r.nom, r.code): (int(r.id), int(r.zone_id))
        for r in c.execute(
            text(
                "SELECT q.id, q.nom, a.code, a.zone_id FROM quartier q "
                "JOIN arrondissement a ON a.id = q.arrondissement_id"
            )
        )
    }


def quartier(
    index: dict[tuple[str, str], tuple[int, int]], ligne: dict[str, str], ou: str
) -> tuple[int, int]:
    cle = ((ligne.get("quartier") or "").strip(), (ligne.get("arrondissement_code") or "").strip())
    if cle not in index:
        raise ErreurChargement(
            f"{ou} : quartier « {cle[0]} » ({cle[1]}) absent du référentiel "
            "(charger d'abord : charger referentiel)"
        )
    return index[cle]


def zone_unique(zones: set[int], ou: str) -> int:
    if len(zones) != 1:
        raise ErreurChargement(f"{ou} : les quartiers doivent appartenir à une seule zone")
    return zones.pop()
