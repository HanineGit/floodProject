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

## R3 Géo et modèle → `data/processed/`
- `quartiers_indicateurs.csv` : `quartier, arrondissement_code, population, hand_moyen_m, altitude_moyenne_m, taux_bati (0-1), mangrove_perdue_ha`
- `vulnerabilite_{version}.csv` : `quartier, arrondissement_code, score (0-100)`, puis une colonne par composante
- `previsions_{AAAAMMJJTHH}.csv` : `quartier, arrondissement_code, date_emission, date_cible, horizon_h (24/48/72), probabilite (0-1), niveau (faible/modere/eleve), facteurs` (JSON : liste de `{variable, contribution}`)
- `fenetres_critiques.csv` : `debut, fin, pluie_prevue_mm, maree_max_m, niveau`
- `projections/{annee}_{ssp}_{borne}_{scenario}.geojson` : propriétés `montee_mer_m, surface_ha, population`
- `modele.json` : `nom, version, algorithme, variables, metriques, periode_apprentissage`, `sha256` de l'artefact

## R1 Chef de projet
- `references_impact.csv` (D14) : `evenement (date), quartier_texte, type_impact, nb_menages, nb_deces, source, url, date_consultation, saisi_par`
- Liste des comptes d'administration : email + rôle (`admin` ou `analyste`)
