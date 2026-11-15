"""Prépare donnees_serveur.zip : tout ce dont le serveur a besoin, sans les images radar brutes (plusieurs Go).
Usage, sur le poste de développement, à la racine du dépôt : python deploiement/preparer_donnees.py
Contenu : référentiel (interim/D10), livrables (processed), modèles, catalogue, et les entrées de la
prévision quotidienne (raw/D04 pluie IMERG, raw/D11 et raw/D12 météo et marée Open-Meteo).
"""
import zipfile
from pathlib import Path

DOSSIERS = ["data/interim/D10", "data/processed", "data/models", "data/raw/D04", "data/raw/D11", "data/raw/D12"]
FICHIERS = ["data/catalog.csv"]
sortie = Path("donnees_serveur.zip")
n = 0
with zipfile.ZipFile(sortie, "w", zipfile.ZIP_DEFLATED) as z:
    for d in DOSSIERS:
        for f in sorted(Path(d).rglob("*")):
            if f.is_file():
                z.write(f, f.as_posix())
                n += 1
    for f in FICHIERS:
        if Path(f).exists():
            z.write(f, f)
            n += 1
print(f"{sortie} : {n} fichiers, {sortie.stat().st_size / 1e6:.1f} Mo")
