# floodProject

Cartographie, compréhension et prévision des inondations urbaines à Douala à partir de données radar satellitaires.
Le cahier des charges complet se trouve dans `docs/`.

## Installation

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
cp .env.example .env                                      # puis renseigner les identifiants Earthdata
```

## Collecte des données

```bash
python -m pipeline ingest                # toutes les sources accessibles sans compte + inventaires Earthdata
python -m pipeline ingest D05 D11 D12    # sources choisies
python -m pipeline download D02 D03      # téléchargement Earthdata authentifié (compte requis)
```

Les fichiers sont écrits dans `data/raw/{code_source}/`, chacun accompagné d'un fichier de métadonnées `.json`.
Le fichier `data/catalog.csv` recense l'ensemble des fichiers collectés. Le dossier `data/` n'est jamais versionné.

| Code | Source | Accès |
|---|---|---|
| D01 | NISAR GCOV | Inventaire, lecture à distance sur l'AOI au prétraitement (compte Earthdata) |
| D02 | OPERA DSWx-S1 | `download` (compte Earthdata) |
| D03 | OPERA RTC-S1 | `download`, dates proches des épisodes (compte Earthdata) |
| D04 | GPM IMERG | Inventaire, lecture à distance sur l'AOI au prétraitement (compte Earthdata) |
| D05 | NASA POWER | Sans compte |
| D06, D07 | Copernicus DEM, HAND | Sans compte |
| D08 | Global Mangrove Watch 1996 et 2020 | Sans compte |
| D09 | WorldPop 2025 | Sans compte |
| D10 | OpenStreetMap | Sans compte |
| D11, D12 | Open-Meteo prévisions et marée | Sans compte |
| D13 | Projections GIEC AR6 du niveau de la mer | Sans compte |
| D14 | Références d'impact | Saisie, vérification par un second membre |
| D15 | ESA WorldCover | Sans compte |

## Sécurité

- Ne jamais versionner `.env`, `.netrc` ni le dossier `data/`.
- Ne jamais désactiver la vérification des certificats HTTPS : le pipeline utilise le magasin de certificats du système.
