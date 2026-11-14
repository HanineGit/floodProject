"""Chargement en base des fichiers produits par l'équipe (étape 10).

Usage (service Compose « charger », données en lecture seule sous /data) :
    docker compose run --rm charger referentiel /data/interim/D10
    docker compose run --rm charger referentiel /data/interim/D10 --verifier
    docker compose run --rm charger evenements /data/processed/evenements
    docker compose run --rm charger vulnerabilite /data/processed
    docker compose run --rm charger previsions /data/processed
    docker compose run --rm charger projections /data/processed/projections
    docker compose run --rm charger references /data/processed
    docker compose run --rm charger pluie /data/processed
"""

import argparse
import sys
from pathlib import Path

from app.chargeurs import (
    evenements,
    pluie,
    previsions,
    projections,
    references,
    referentiel,
    vulnerabilite,
)
from app.chargeurs.commun import Chargeur, ErreurChargement, executer, moteur_pipeline

CHARGEURS: dict[str, Chargeur] = {
    "referentiel": referentiel.charger,
    "evenements": evenements.charger,
    "vulnerabilite": vulnerabilite.charger,
    "previsions": previsions.charger,
    "projections": projections.charger,
    "references": references.charger,
    "pluie": pluie.charger,
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, prog="charger")
    parser.add_argument("type", choices=sorted(CHARGEURS), help="Type de données")
    parser.add_argument("chemin", type=Path, help="Fichier ou dossier sous /data")
    parser.add_argument("--verifier", action="store_true", help="Contrôler sans rien écrire")
    args = parser.parse_args()

    try:
        rapport = executer(
            moteur_pipeline(),
            f"charger_{args.type}",
            CHARGEURS[args.type],
            args.chemin,
            args.verifier,
        )
    except ErreurChargement as exc:
        print(f"ÉCHEC : {exc}", file=sys.stderr)
        print("Rien n'a été écrit en base (transaction annulée).", file=sys.stderr)
        return 1
    print("Vérification réussie." if args.verifier else "Chargement réussi.")
    for cle, n in sorted(rapport.compteurs.items()):
        print(f"  {cle} : {n}")
    for message in rapport.avertissements:
        print(f"  ⚠ {message}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
