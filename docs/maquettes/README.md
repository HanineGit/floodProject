# Maquettes floodProject

Maquettes de référence pour le frontend : 8 pages HTML fonctionnelles, alimentées par les **vraies données du pipeline**, et 26 captures JPG couvrant chaque écran et chaque état.

```
docs/maquettes/
├── html/                 pages à ouvrir dans un navigateur (double-clic, aucun serveur nécessaire)
│   ├── styles.css        toutes les variables visuelles (couleurs, police, espacements)
│   ├── app.js            barre latérale, barre supérieure, langue, état dans l'URL
│   ├── data/*.js         données réelles extraites du pipeline
│   └── assets/*.jpg      images radar Sentinel-1 (Yagoua)
├── jpg/                  captures à reproduire
├── capture.py            regénère les JPG (Microsoft Edge)
└── preparer_donnees.py   regénère html/data et html/assets à partir de data/
```

## Choix de design

| Élément | Valeur |
|---|---|
| Thème | B « bleu nuit » : navigation bleu nuit, contenu clair (les variantes A et C restent dans `styles.css`, URL `#theme=a` ou `#theme=c`) |
| Titres | Barlow Semi Condensed (500, 600, 700) |
| Texte | IBM Plex Sans (400, 500, 600) |
| Valeurs | IBM Plex Mono (400, 500), chiffres tabulaires |
| Accent | `#0F5BB5` ; menu `#0B1F3A`, repère actif `#7DB8F2` |
| Fond / panneaux / filets | `#F4F6F9` / `#FFFFFF` / `#E2E7ED` |
| Rayon | 6 px |
| Fonds de carte | imagerie satellite Esri World Imagery (Douala), Esri Dark Gray (radar de Yagoua) |
| Bibliothèque de carte | Leaflet 1.9.4 |

Principe : **l'image d'abord**. Imagerie satellite, cartes et schémas portent le message ; une phrase par bloc.

Composants illustratifs (fonctions SVG dans `app.js`, documentés dans `00_systeme.html`) :

| Composant | Fonction | Où |
|---|---|---|
| Anneau de pourcentage | `Shell.ring` | précision et rappel (radar), score du quartier, validations |
| Jauge à trois zones | `Shell.gauge` | niveau de la ville (prévision) |
| Recouvrement à aires proportionnelles | `Shell.venn` | surface officielle et surface détectée (radar) |
| Profil en radar | `Shell.spider` | 6 indicateurs du quartier comparés à la médiane |
| Pictogrammes | `Shell.pictos`, `Shell.icon` (23 icônes) | épisodes cités, part des quartiers touchés, cartes de conditions |
| Tuiles de niveau | classe `.tile` | quartiers les plus exposés |
| Hydrogrammes, règle de niveau d'eau | SVG dans la page | pourquoi deux zones (méthode), montée de la mer (projection) |

Les niveaux de risque combinent toujours **couleur + motif + libellé** : faible (gris-bleu, points), modéré (ambre, hachures), élevé (rouge brique, hachures serrées). Le détail est dans `00_systeme.html`, qui lit les couleurs directement dans les variables du thème.

## Écrans et états

| JPG | Page HTML | État (après `#` dans l'URL) | Contenu |
|---|---|---|---|
| 00_systeme_de_design | 00_systeme.html | | Couleurs, typographie, espacements, composants, états chargement / vide / erreur, icônes, règles de rédaction |
| 01_accueil | 01_accueil.html | | Indicateurs, carte d'exposition, prévision en cours, classement, aperçu radar, état des données |
| 02a_observer_octobre | 02_observer.html | `ep=oct` | Comparateur avant / après (glisser), validation EMS, acquisitions |
| 02b_observer_octobre_couches | 02_observer.html | `ep=oct&pos=0&ems=1&det=1` | Image de crue seule, eau détectée et contour officiel affichés |
| 02c_observer_novembre | 02_observer.html | `ep=nov` | Épisode de novembre 2024 |
| 02d_observer_nisar_octobre_2026 | 02_observer.html | `ep=oct26&det=1` | NISAR bande L : avant / après, eau libre et végétation inondée, contrôle croisé avec Sentinel-1 |
| 02e_observer_nisar_septembre_2026 | 02_observer.html | `ep=sep26` | NISAR, septembre 2026 (HH seul : végétation inondée non évaluée) |
| 03a_quartiers | 03_quartiers.html | | Carte des scores, fiche du quartier n° 1, classement paginé |
| 03b_quartiers_fiche_new_bell | 03_quartiers.html | `q=New Bell` | Fiche d'un quartier sélectionné, ligne surlignée |
| 04a_prevision_actuelle | 04_prevision.html | `mode=actuelle&h=24` | Prévision réelle du 14/11 (niveau faible partout), pluie et marée horaires |
| 04b_prevision_rejeu_2026-09-11 | 04_prevision.html | `mode=rejeu&ep=2026-09-11` | Rejeu : 27 quartiers en élevé, pluie IMERG autour de l'épisode, alerte simulée |
| 04c_prevision_rejeu_2020-08-21 | 04_prevision.html | `mode=rejeu&ep=2020-08-21` | Rejeu d'un second épisode |
| 05a_projection_2050_ssp245 | 05_projection.html | `an=2050&ssp=SSP2-4.5` | Valeurs GIEC, trajectoires, carte en attente de la couche |
| 05b_projection_2100_ssp585 | 05_projection.html | `an=2100&ssp=SSP5-8.5` | Scénario fort |
| 06_methodologie | 06_methodologie.html | | Deux zones, chaîne de traitement, modèles, validations, 16 sources et licences, limites |
| 07a_admin_connexion | 07_admin.html | `vue=connexion` | Connexion avec message d'erreur |
| 07b_admin_references | 07_admin.html | `vue=references` | 45 références réelles, statut, formulaire d'ajout, règle des deux personnes |
| 07c_admin_episodes | 07_admin.html | `vue=episodes` | 11 épisodes (Douala, Extrême-Nord) |
| 07d_admin_executions | 07_admin.html | `vue=executions` | Étapes du pipeline et statut |
| 07e_admin_modeles | 07_admin.html | `vue=modeles` | Modèles actifs, métriques, historique des versions |
| 07f_admin_audit | 07_admin.html | `vue=audit` | Journal en lecture seule |
| 08a – 08e_mobile_* | mêmes pages | largeur 390 px | Accueil, fiche quartier, prévision, radar, menu ouvert |

## D'où viennent les données affichées

| Écran | Fichier du contrat de données (`docs/backend/CONTRAT_DONNEES.md`) |
|---|---|
| Quartiers, carte d'accueil | `interim/D10/quartiers.geojson`, `arrondissements.geojson`, `processed/vulnerabilite_rl-20261114.csv`, `quartiers_indicateurs.csv` |
| Prévision | `processed/previsions_{AAAAMMJJTHH}.csv`, `fenetres_critiques.csv`, `modele_prevision.json` |
| Observation radar (Sentinel-1 2024, NISAR 2026) | `processed/evenements/{date}/` : `emprise_FUSION.geojson`, `avant.png`, `apres.png`, `images.json`, `evenement.json`, `acquisitions.csv` |
| Méthodologie, Modèles | `processed/modele.json`, `modele_prevision.json` |
| Administration, références | `processed/references_impact.csv` |
| Projection | GIEC AR6 (D13) ; la couche `projections/{annee}_{ssp}_…geojson` reste à produire |

Les valeurs entre crochets `[ ]` (horodatages d'audit, surface et population 2050) n'existent pas encore : l'API les fournira.

## Regénérer

Depuis la racine du dépôt, avec l'environnement du pipeline :

```
python docs/maquettes/preparer_donnees.py
python docs/maquettes/capture.py              (tous les écrans)
python docs/maquettes/capture.py 04           (seulement les écrans dont le nom contient 04)
```

## À reproduire dans l'application

- Toutes les chaînes de texte passent par des clés de traduction FR / EN (les maquettes ne traduisent que la navigation).
- Le bandeau « Prévision expérimentale » est permanent et ne peut pas être masqué.
- Chaque carte affiche l'attribution de ses sources.
- L'état de chaque page tient dans l'URL (épisode, échéance, quartier sélectionné), pour pouvoir partager un lien.
