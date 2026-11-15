# Contrat de données - fichiers à livrer au backend

> **Statut : provisoire.** Les formats réels de R2, R3 et de la collecte ne sont pas encore
> confirmés. Les chargeurs (lot 3) s'adapteront à ce qui est livré, mais suivre ce contrat
> évite les retouches.

Règles communes : EPSG:4326, dates en UTC au format ISO 8601, UTF-8, nommage de la section 6.1.
Dépôt sur le Drive partagé, **jamais dans Git**.

## Collecte (OpenStreetMap) → `data/interim/D10/` — chargeur `referentiel` disponible

La zone (DLA ou EXN) est déduite de la position : inutile de l'indiquer. Un arrondissement sans
aucun quartier reçoit automatiquement une unité « arrondissement entier ». Tester avant de
livrer : `docker compose run --rm charger referentiel /data/interim/D10 --verifier`.

- `arrondissements.geojson` : `code`, `nom`, géométrie (Multi)Polygon
- `quartiers.geojson` : `nom`, `arrondissement_code`, `methode_contour` (`voronoi` ou `saisie_manuelle`), géométrie (Multi)Polygon

## R2 Radar → `data/processed/evenements/{AAAAMMJJ}/`
- `evenement.json` *(proposé par la collecte, adopté)* : zone (`EXN`, `DLA`), dates, validation. Lu en priorité par le chargeur.
- `emprise_{METHODE}_{AAAAMMJJ}.geojson` : eau d'inondation **à une date d'observation** (eau permanente déjà retirée), propriété `confiance` (0-100). Méthodes : `DSWX`, `LOG_RATIO`, `VEG_INONDEE`, `FUSION`. Un fichier par méthode **et par date** (ex. septembre et octobre 2024).
- `carte_{methode}.tif` : raster COG
- `avant.png`, `apres.png` + `images.json` (emprise ouest, sud, est, nord de chaque image)
- `acquisitions.csv` : `identifiant_produit, capteur, produit, date_acquisition, direction, trace, polarisations, chemin_fichier, sha256`

Les statistiques par quartier sont calculées par le backend.

**Chargeur `evenements` disponible** (écrit sur le document de la collecte du 14/11, sans les
fichiers réels) : `docker compose run --rm charger evenements /data/processed/evenements --verifier`.
- Épisode retrouvé par `{zone}-{AAAAMMJJ}` ; nouvel épisode en **brouillon**, publié depuis l'administration.
- `validation` (ou `null`), `capteur`, `reference_sans_crue`, `surfaces_ha`, `comparaison_sentinel1` : seuls les champs connus sont gardés, chacun contrôlé (plages 0-1, 0-100…).
- Emprise : `type` (`eau libre` / `vegetation inondee`), `surface_ha`, `confiance` (0-100), `methode` = celle du nom de fichier ; chaque polygone doit être dans la zone de l'épisode. La végétation inondée forme en plus une carte `VEG_INONDEE`. Avertissement si la surface recalculée s'écarte de plus de 5 % de la somme des `surface_ha`.
- `acquisitions.csv` : `direction` et `sha256` facultatifs ; `chemin_fichier` local ou `https://` ; capteur `Sentinel-1` déduit (S1A à S1D) de l'identifiant.
- `images.json` : objet `{avant: {...}, apres: {...}}` ou liste avec `moment` ; `emprise`, `projection_image` (EPSG:3857 ou 4326), `date`. Les PNG sont servis par nginx sous `/static/evenements/{AAAAMMJJ}/` (seuls `avant.png` et `apres.png`).

## R3 Géo et modèle → `data/processed/`
- `quartiers_indicateurs.csv` : `quartier, arrondissement_code, population, hand_moyen_m, altitude_moyenne_m, taux_bati (0-1), mangrove_perdue_ha`
- `vulnerabilite_{version}.csv` : `quartier, arrondissement_code, score (0-100)`, puis une colonne par composante
- `previsions_{AAAAMMJJTHH}.csv` : `quartier, arrondissement_code, date_emission, date_cible, horizon_h (24/48/72), probabilite (0-1), niveau (faible/modere/eleve), facteurs` (JSON : liste de `{variable, contribution}`)
- `fenetres_critiques.csv` : `debut, fin, pluie_prevue_mm, maree_max_m, niveau`
- `projections/{annee}_{ssp}_{borne}_{scenario}.geojson` : propriétés `montee_mer_m, surface_ha, population`
- `modele.json` : `nom, version, algorithme, variables, metriques, periode_apprentissage`, `sha256` de l'artefact

**Chargeurs `vulnerabilite` et `previsions` disponibles** (écrits sur le document de la collecte) :
- correspondance par (`quartier`, `arrondissement_code`) avec le référentiel : un quartier inconnu bloque le chargement ;
- `vulnerabilite_{version}.csv` : le plus récent est chargé ; la date de calcul est lue dans la version (`rl-20261114`) ; les colonnes après `score` sont les composantes ;
- `modele.json` → modèle actif `exposition` ; `modele_prevision.json` → modèle actif `prevision` (champs en plus ignorés) ; algorithme reconnu dans le texte (« régression logistique » → `logistique`) ; `periode_apprentissage` en `{debut, fin}`, `[debut, fin]` ou `debut/fin` ;
- `previsions_*.csv` : seul le plus récent est chargé ; une seule `date_emission` par fichier ; `date_cible` = émission + horizon ; une émission rechargée remplace ses lignes ;
- `fenetres_critiques.csv` : remplace les fenêtres de la zone sur les 72 h de l'émission ; l'en-tête seul est accepté.

**Chargeurs `projections`, `references` et `pluie` disponibles** (écrits sur le document de la collecte) :
- projections : nom `{annee}_{ssp245|ssp585}_{basse|mediane|haute}_{scenario}.geojson` ; `ssp245` → `SSP2-4.5` ; « pleine-mer » rangé en scénario de base (`tendance`) ; `montee_mer_m` et `niveau_eau_m` identiques dans une couche ; surface recalculée en PostGIS, population = somme du fichier ; `quartiers_exposes.csv` → `GET /projections/quartiers` ; `resume.json` → `GET /projections/resume` ;
- références : statut « à vérifier » ; `verifie_par` et `saisi_par` du fichier **ignorés** (auteur : compte technique d'import) ; épisode retrouvé par la date, quartier par le nom ; une référence vérifiée n'est jamais modifiée par un import ;
- pluie : `date, pluie_moyenne_mm, pluie_max_mm, episode (0/1)` → `GET /pluie/zone?zone=DLA`.

## R1 Chef de projet
- `references_impact.csv` (D14) : `evenement (date), quartier_texte, type_impact, nb_menages, nb_deces, source, url, date_consultation, saisi_par`
- Liste des comptes d'administration : email + rôle (`admin` ou `analyste`)
