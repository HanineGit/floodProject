"""Point d'entrée : python -m pipeline [--zone yagoua] ingest [D05 D06 ...]"""

import argparse
import json
import logging
import os


def main() -> None:
    parser = argparse.ArgumentParser(prog="pipeline")
    parser.add_argument("--zone", default="", help="Zone étudiée : vide pour Douala, yagoua pour l'Extrême-Nord")
    sub = parser.add_subparsers(dest="etape", required=True)
    p_ingest = sub.add_parser("ingest", help="Collecte des données")
    p_ingest.add_argument("sources", nargs="*", help="Codes des sources (D01 à D15). Toutes par défaut.")
    p_dl = sub.add_parser("download", help="Téléchargement Earthdata authentifié (D02, D03)")
    p_dl.add_argument("sources", nargs="+", choices=["D02", "D03"])
    sub.add_parser("preprocess", help="Reprojection sur la grille de 30 m")
    sub.add_parser("detect", help="Cartes d'inondation par épisode")
    sub.add_parser("aggregate", help="Quartiers, statistiques et validation")
    sub.add_parser("validate", help="Comparaison avec les cartes officielles Copernicus EMS")
    sub.add_parser("figures", help="Images radar avant / après")
    args = parser.parse_args()
    os.environ["PIPELINE_ZONE"] = args.zone
    from . import ingest

    logging.basicConfig(level=logging.INFO, format='{"niveau": "%(levelname)s", "module": "%(name)s", "message": "%(message)s"}')
    if args.etape == "ingest":
        print(json.dumps(ingest.run(args.sources or None), ensure_ascii=False, indent=2))
    elif args.etape == "download":
        cfg = ingest.load_config()
        for code in args.sources:
            ingest.download_earthdata(cfg, code)
    elif args.etape == "preprocess":
        from . import preprocess
        preprocess.run()
    elif args.etape == "detect":
        from . import detect
        detect.run()
    elif args.etape == "aggregate":
        from . import aggregate
        aggregate.run()
    elif args.etape == "validate":
        from . import validate
        print(json.dumps(validate.run(), ensure_ascii=False, indent=2))
    elif args.etape == "figures":
        from . import figures
        print(json.dumps(figures.run(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
