"""Point d'entrée du pipeline.

    python -m pipeline [--zone yagoua] <étape>
    python -m pipeline tout [--avec-collecte]   # régénère tous les livrables (exigence NF-08)
"""

import argparse
import json
import logging
import os
import time


def _ingest(args):
    from . import ingest
    return ingest.run(args.sources or None)


def _download(args):
    from . import ingest
    cfg = ingest.load_config()
    for code in args.sources:
        ingest.download_earthdata(cfg, code)
    return {"telecharge": args.sources}


def _call(module: str, func: str = "run"):
    def run(_args=None):
        mod = __import__(f"pipeline.{module}", fromlist=[func])
        return getattr(mod, func)()
    return run


STEPS = {
    "ingest": ("Collecte des données (D01 à D16)", _ingest),
    "download": ("Téléchargement Earthdata authentifié (D02, D03)", _download),
    "imerg": ("Pluie journalière GPM IMERG 2015-2026 (Douala)", _call("imerg")),
    "nisar": ("Lecture à distance des passages NISAR de la zone", _call("nisar")),
    "preprocess": ("Reprojection sur la grille de 30 m", _call("preprocess")),
    "detect": ("Cartes d'inondation par épisode", _call("detect")),
    "validate": ("Comparaison avec les cartes officielles Copernicus EMS", _call("validate")),
    "figures": ("Images radar avant / après", _call("figures")),
    "nisar-carte": ("Carte d'inondation NISAR 2026, bande L (Yagoua)", _call("nisar", "flood_map")),
    "aggregate": ("Quartiers et indicateurs (Douala)", _call("aggregate")),
    "model": ("Modèle d'exposition des quartiers et validations (Douala)", _call("model")),
    "forecast": ("Prévision du risque à 24, 48 et 72 h (Douala)", _call("forecast")),
    "projections": ("Zones basses exposées à la montée de la mer, 2020-2100 (Douala)", _call("projections")),
    "export": ("Livrables au format du contrat de données du backend", _call("export")),
    "qualite": ("Rapport de contrôle qualité des données et des livrables", _call("qualite")),
}

# Enchaînement complet : (zone, étape). La collecte, longue et dépendante du réseau, est facultative.
COLLECTE = [("", "ingest"), ("", "imerg"), ("", "nisar"), ("yagoua", "ingest"), ("yagoua", "nisar")]
TRAITEMENT = [
    ("", "preprocess"), ("", "aggregate"), ("", "model"), ("", "forecast"), ("", "projections"),
    ("yagoua", "preprocess"), ("yagoua", "detect"), ("yagoua", "validate"), ("yagoua", "figures"),
    ("yagoua", "nisar-carte"), ("", "export"), ("", "qualite"),
]


def _print(result) -> None:
    if result is not None:
        print(json.dumps(result, ensure_ascii=False, indent=2, default=str)[:4000])


def main() -> None:
    parser = argparse.ArgumentParser(prog="pipeline")
    parser.add_argument("--zone", default="", help="Zone étudiée : vide pour Douala, yagoua pour l'Extrême-Nord")
    sub = parser.add_subparsers(dest="etape", required=True)
    for name, (help_text, _) in STEPS.items():
        p = sub.add_parser(name, help=help_text)
        if name == "ingest":
            p.add_argument("sources", nargs="*", help="Codes des sources (D01 à D16). Toutes par défaut.")
        if name == "download":
            p.add_argument("sources", nargs="+", choices=["D02", "D03"])
    p_all = sub.add_parser("tout", help="Toutes les étapes, pour les deux zones, puis export et contrôle qualité")
    p_all.add_argument("--avec-collecte", action="store_true", help="Inclure la collecte (longue, réseau requis)")
    args = parser.parse_args()
    logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"),
                        format='{"niveau": "%(levelname)s", "module": "%(name)s", "message": "%(message)s"}')
    log = logging.getLogger("pipeline")

    if args.etape != "tout":
        os.environ["PIPELINE_ZONE"] = args.zone
        _print(STEPS[args.etape][1](args))
        return

    plan = (COLLECTE if args.avec_collecte else []) + TRAITEMENT
    bilan = []
    for zone, step in plan:
        os.environ["PIPELINE_ZONE"] = zone
        start = time.perf_counter()
        args.sources = []
        try:
            STEPS[step][1](args)
            statut = "ok"
        except Exception as exc:  # une étape en échec est signalée, le bilan final la montre
            statut = f"échec : {type(exc).__name__} : {exc}"
            log.exception("Étape %s (%s) en échec", step, zone or "douala")
        bilan.append({"zone": zone or "douala", "etape": step, "statut": statut,
                      "duree_s": round(time.perf_counter() - start, 1)})
        log.info("%s %s : %s", zone or "douala", step, statut)
    os.environ["PIPELINE_ZONE"] = ""
    _print(bilan)
    if any(b["statut"] != "ok" for b in bilan):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
