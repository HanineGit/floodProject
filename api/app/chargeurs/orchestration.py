"""Enchaînement des chargeurs et exécution des demandes de l'administration.

Le calcul (ingest, detect, model, forecast…) est fait par l'image de la collecte
(`docker compose --profile pipeline run --rm pipeline <etape>`). Le backend ne lance jamais
cette image lui-même : il faudrait lui donner le socket Docker, c'est-à-dire les droits
administrateur de la machine. Il charge ensuite les résultats :

    charger tout [racine]           les 7 chargeurs dans l'ordre (entrées absentes ignorées)
    charger etape <etape> [racine]  les chargeurs des résultats d'une étape du pipeline ;
                                    clôt les demandes « en_attente » de cette étape
    charger demandes [racine]       exécute toutes les demandes « en_attente »

Racine par défaut : /data (dossier data/ du dépôt, en lecture seule dans le service).
"""

import json
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import Engine, text

from app.chargeurs import (
    evenements,
    pluie,
    previsions,
    projections,
    references,
    referentiel,
    vulnerabilite,
)
from app.chargeurs.commun import Chargeur, ErreurChargement, Rapport, executer, version_code

# Ordre de chargement : les quartiers et les épisodes avant ce qui s'y rattache.
# nom : (fonction, chemin sous la racine, fichier ou motif dont la présence déclenche)
CHARGEMENTS: dict[str, tuple[Chargeur, str, str]] = {
    "referentiel": (referentiel.charger, "interim/D10", "arrondissements.geojson"),
    "evenements": (evenements.charger, "processed/evenements", "*/evenement.json"),
    "vulnerabilite": (vulnerabilite.charger, "processed", "quartiers_indicateurs.csv"),
    "previsions": (previsions.charger, "processed", "previsions_*.csv"),
    "projections": (projections.charger, "processed/projections", "*.geojson"),
    "references": (references.charger, "processed", "references_impact.csv"),
    "pluie": (pluie.charger, "processed", "pluie_journaliere.csv"),
}

# Étape du pipeline (liste fermée de l'administration) → résultats à charger.
PAR_ETAPE: dict[str, list[str]] = {
    "ingest": ["evenements"],
    "preprocess": ["evenements"],
    "detect": ["evenements"],
    "floodmap": ["evenements"],
    "aggregate": ["evenements"],
    "vulnerability": ["vulnerabilite"],
    "tide": ["previsions"],
    "model": ["vulnerabilite", "previsions"],
    "forecast": ["previsions"],
    "project": ["projections"],
    "publish": list(CHARGEMENTS),
    "tout": list(CHARGEMENTS),
}


@dataclass
class Resultat:
    nom: str
    statut: str  # succes, echec, absent
    rapport: Rapport | None = None
    erreur: str | None = None


@dataclass
class Bilan:
    resultats: list[Resultat] = field(default_factory=list)

    @property
    def reussi(self) -> bool:
        statuts = {r.statut for r in self.resultats}
        return "echec" not in statuts and "succes" in statuts

    def resume(self) -> dict[str, object]:
        return {
            r.nom: {
                "statut": r.statut,
                **({"compteurs": r.rapport.compteurs} if r.rapport else {}),
                **({"erreur": r.erreur} if r.erreur else {}),
            }
            for r in self.resultats
        }


def _present(racine: Path, sous_chemin: str, motif: str) -> bool:
    dossier = racine / sous_chemin
    return dossier.is_dir() and any(dossier.glob(motif))


def charger_plusieurs(
    moteur: Engine, noms: list[str], racine: Path, verifier: bool = False
) -> Bilan:
    """Lance les chargeurs dans l'ordre ; s'arrête au premier échec."""
    bilan = Bilan()
    for nom in [n for n in CHARGEMENTS if n in noms]:
        chargeur, sous_chemin, motif = CHARGEMENTS[nom]
        if not _present(racine, sous_chemin, motif):
            bilan.resultats.append(Resultat(nom, "absent"))
            continue
        try:
            rapport = executer(moteur, f"charger_{nom}", chargeur, racine / sous_chemin, verifier)
        except ErreurChargement as exc:
            bilan.resultats.append(Resultat(nom, "echec", erreur=str(exc)))
            break  # la suite dépend souvent de ce qui a échoué
        bilan.resultats.append(Resultat(nom, "succes", rapport=rapport))
    return bilan


def executer_etape(moteur: Engine, etape: str, racine: Path) -> Bilan:
    """Charge les résultats d'une étape et clôt ses demandes « en_attente »."""
    if etape not in PAR_ETAPE:
        raise ErreurChargement(f"Étape « {etape} » inconnue ({', '.join(PAR_ETAPE)})")
    with moteur.begin() as c:
        demandes = list(
            c.execute(
                text(
                    "UPDATE pipeline_run SET statut = 'en_cours', debut = now(), "
                    "version_code = :v WHERE etape = :e AND statut = 'en_attente' RETURNING id"
                ),
                {"e": etape, "v": version_code()},
            ).scalars()
        )
    bilan = charger_plusieurs(moteur, PAR_ETAPE[etape], racine)
    if demandes:
        erreur = None
        if not bilan.reussi:
            erreur = next(
                (r.erreur for r in bilan.resultats if r.erreur),
                "Aucun résultat à charger : lancer d'abord le calcul de la collecte "
                f"(docker compose --profile pipeline run --rm pipeline {etape})",
            )
        with moteur.begin() as c:
            c.execute(
                text(
                    "UPDATE pipeline_run SET statut = :s, fin = now(), "
                    "parametres = parametres || CAST(:p AS jsonb) "
                    "WHERE id = ANY(CAST(:ids AS uuid[]))"
                ),
                {
                    "s": "succes" if bilan.reussi else "echec",
                    "p": json.dumps(
                        {"chargements": bilan.resume(), **({"erreur": erreur} if erreur else {})},
                        ensure_ascii=False,
                    ),
                    "ids": [str(d) for d in demandes],
                },
            )
    return bilan


def executer_demandes(moteur: Engine, racine: Path) -> dict[str, Bilan]:
    """Exécute, étape par étape, toutes les demandes « en_attente » de l'administration."""
    with moteur.connect() as c:
        etapes = list(
            c.execute(
                text("SELECT DISTINCT etape FROM pipeline_run WHERE statut = 'en_attente'")
            ).scalars()
        )
    # Ordre du pipeline (les épisodes avant les prévisions…), pas l'ordre des clics.
    return {e: executer_etape(moteur, e, racine) for e in PAR_ETAPE if e in etapes}
