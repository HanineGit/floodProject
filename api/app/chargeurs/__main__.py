"""Chargement en base des fichiers produits par l'équipe (étape 10).

Usage (service Compose « charger », données en lecture seule sous /data) :
    docker compose run --rm charger referentiel /data/interim/D10 [--verifier]
    docker compose run --rm charger evenements /data/processed/evenements
    docker compose run --rm charger vulnerabilite /data/processed
    docker compose run --rm charger previsions /data/processed
    docker compose run --rm charger projections /data/processed/projections
    docker compose run --rm charger references /data/processed
    docker compose run --rm charger pluie /data/processed

Enchaînements (voir orchestration.py) :
    docker compose run --rm charger tout [--verifier]      les 7 chargeurs dans l'ordre
    docker compose run --rm charger etape forecast         résultats d'une étape du pipeline
    docker compose run --rm charger demandes               demandes en attente (administration)
"""

import argparse
import sys
from pathlib import Path

from app.chargeurs.commun import ErreurChargement, Rapport, executer, moteur_pipeline
from app.chargeurs.orchestration import (
    CHARGEMENTS,
    PAR_ETAPE,
    Bilan,
    charger_plusieurs,
    executer_demandes,
    executer_etape,
)

RACINE = Path("/data")
ENCHAINEMENTS = ("tout", "etape", "demandes")


def _afficher_rapport(rapport: Rapport, retrait: str = "  ") -> None:
    for cle, n in sorted(rapport.compteurs.items()):
        print(f"{retrait}{cle} : {n}")
    for message in rapport.avertissements:
        print(f"{retrait}⚠ {message}")


def _afficher_bilan(bilan: Bilan) -> int:
    symboles = {"succes": "✔", "echec": "✘", "absent": "-"}
    for r in bilan.resultats:
        detail = {"absent": "fichiers absents, ignoré"}.get(r.statut, r.erreur or "")
        print(f"{symboles[r.statut]} {r.nom}" + (f" : {detail}" if detail else ""))
        if r.rapport:
            _afficher_rapport(r.rapport, "    ")
    if bilan.reussi:
        return 0
    if all(r.statut == "absent" for r in bilan.resultats):
        print("ÉCHEC : aucun fichier à charger.", file=sys.stderr)
    else:
        print("ÉCHEC : chargement arrêté, le chargeur en échec n'a rien écrit.", file=sys.stderr)
    return 1


def _enchainement(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="charger", description=__doc__)
    sous = parser.add_subparsers(dest="commande", required=True)
    tout = sous.add_parser("tout", help="Les 7 chargeurs dans l'ordre")
    tout.add_argument("racine", nargs="?", type=Path, default=RACINE)
    tout.add_argument("--verifier", action="store_true", help="Contrôler sans rien écrire")
    etape = sous.add_parser("etape", help="Résultats d'une étape du pipeline")
    etape.add_argument("etape", choices=list(PAR_ETAPE))
    etape.add_argument("racine", nargs="?", type=Path, default=RACINE)
    demandes = sous.add_parser("demandes", help="Demandes en attente de l'administration")
    demandes.add_argument("racine", nargs="?", type=Path, default=RACINE)
    args = parser.parse_args(argv)

    moteur = moteur_pipeline()
    if args.commande == "tout":
        return _afficher_bilan(
            charger_plusieurs(moteur, list(CHARGEMENTS), args.racine, args.verifier)
        )
    if args.commande == "etape":
        return _afficher_bilan(executer_etape(moteur, args.etape, args.racine))
    bilans = executer_demandes(moteur, args.racine)
    if not bilans:
        print("Aucune demande en attente.")
        return 0
    code = 0
    for nom, bilan in bilans.items():
        print(f"== Demande « {nom} »")
        code |= _afficher_bilan(bilan)
    return code


def main() -> int:
    if len(sys.argv) > 1 and sys.argv[1] in ENCHAINEMENTS:
        return _enchainement(sys.argv[1:])

    parser = argparse.ArgumentParser(description=__doc__, prog="charger")
    parser.add_argument("type", choices=sorted(CHARGEMENTS), help="Type de données")
    parser.add_argument("chemin", type=Path, help="Fichier ou dossier sous /data")
    parser.add_argument("--verifier", action="store_true", help="Contrôler sans rien écrire")
    args = parser.parse_args()

    try:
        rapport = executer(
            moteur_pipeline(),
            f"charger_{args.type}",
            CHARGEMENTS[args.type][0],
            args.chemin,
            args.verifier,
        )
    except ErreurChargement as exc:
        print(f"ÉCHEC : {exc}", file=sys.stderr)
        print("Rien n'a été écrit en base (transaction annulée).", file=sys.stderr)
        return 1
    print("Vérification réussie." if args.verifier else "Chargement réussi.")
    _afficher_rapport(rapport)
    return 0


if __name__ == "__main__":
    sys.exit(main())
