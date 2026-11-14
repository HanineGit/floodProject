# Backend - Avancement, reste à faire, décisions

Document de pilotage du backend : à mettre à jour à chaque étape.
Dernière mise à jour : **14/11/2026, 23 h 45**.

## ✅ Fait

| Lot | Contenu | Commit |
|---|---|---|
| 0. Socle | dépôt, `.gitignore`, `.gitattributes`, `.env.example`, Docker Compose (3 réseaux, secrets par service), 3 rôles PostgreSQL | `chore: socle du dépôt` |
| 0. API | squelette FastAPI : configuration validée, erreurs RFC 9457, en-têtes, journaux JSON, `/health` | `feat(api): socle FastAPI sécurisé` |
| 0. Base | 20 tables de la section 9 + corrections bloquantes, migrations, droits par rôle, journal en ajout seul | `feat(db): modèle de données…` |
| 1. API publique | 18 routes de la section 10.2, cache ETag, export CSV sécurisé, jeu d'exemple, `docs/openapi.json`, 59 tests | `feat(api): 18 routes publiques…` |
| Zones | table `zone` (DLA, EXN), migration 0004, `GET /zones`, `?zone=`, un modèle actif par zone, jeu d'exemple Extrême-Nord, 66 tests | `feat(api): zones d'étude…` |
| 4. Exposition | nginx : reverse proxy, limitation de débit, en-têtes et CSP, `/static/` sécurisé, gzip, conteneur en lecture seule ; ETag faibles gérés par l'API ; proxy Vite documenté pour R5 | `feat(nginx): point d'entrée…` |
| 2. Authentification et administration | Argon2id + politique de mot de passe, JWT 15 min, rafraîchissement par cookie avec rotation et détection de réutilisation, verrouillage, rôles relus en base, 8 routes d'administration, contrôle à deux personnes, audit, commande de création de compte, migration 0005 ; limite publique nginx ramenée à 60/min (CDC 12.7) ; 108 tests | `feat(auth): …` |
| Remarques collecte | migration 0006 : `date_observation` des cartes (pic de crue par défaut, observations datées dans la fiche), unité « Manoka (île entière) » ; jeu d'exemple enrichi (octobre à confiance 60, Douala VI) ; 112 tests | `feat(db): cartes datées…` |
| 5. Tests et CI | `docker compose --profile tests run --rm tests` (base jetable), GitHub Actions (tests, pip-audit, gitleaks), `docs/FUSION.md` (procédure de fusion), badge CI | `ci: …` |
| Contrat livré (0007) | migration 0007 : zone EXN étendue à 9,95 N, `modele.usage` (un actif par zone et par usage), années 2020 et 2070, type d'impact `menages_touches` ; énumérations de l'API alignées ; 130 tests | `feat(db): migration 0007…` |
| API pour le frontend (2.10) | migration 0008 (validation des épisodes) ; `/validation` renvoie `carte_officielle` (précision, rappel, F1, IoU) et `comparaison_capteurs` (NISAR) ; fiche : `capteur`, `reference_sans_crue`, `surfaces_ha` ; `/vulnerabilite` renvoie `modele.auc` ; `GET /admin/references` ; OpenAPI sans `$defs` ; images d'exemple servies (`nginx/exemples`) ; 138 tests | `feat(api): …` |
| Service pipeline (enchaînement) | `charger tout` / `etape` / `demandes` (demandes de l'administration exécutées et closes) ; `scripts/actualiser.ps1|.sh` (calcul de la collecte puis chargement) ; 6 tests ; 206 tests | `feat(chargeurs): enchainement et demandes` |
| Projections, références, pluie | migration 0010 (`niveau_eau_m`, `projection_quartier`, `projection_resume`, `pluie_zone`, fonction `importer_reference`) ; chargeurs `projections`, `references`, `pluie` ; routes `GET /pluie/zone`, `/projections/quartiers`, `/projections/resume` (31 routes) ; jeu d'exemple enrichi ; 200 tests | `feat(chargeurs): projections, references, pluie` |
| Chargeurs vulnérabilité et prévisions | `charger vulnerabilite` (indicateurs, scores, modèle d'exposition) et `charger previsions` (émission la plus récente, modèle de prévision, fenêtres critiques) ; 19 tests dont 14 fichiers non conformes ; écrits sur le document de la collecte ; 178 tests | `feat(chargeurs): vulnerabilite et previsions` |
| Chargeur épisodes | `charger evenements` (migration 0009 : `code_collecte`, `sha256` facultatif) ; validation officielle et NISAR, végétation inondée, acquisitions https, images servies par nginx en liste fermée ; 21 tests dont 14 fichiers non conformes ; **écrit sur le document de la collecte, sans les fichiers réels** ; 159 tests | `feat(chargeurs): episodes radar…` |
| 3. Socle des chargeurs | `app/chargeurs/` (transaction, idempotence, `pipeline_run` séparé, contrôles, `--verifier`), service Compose `charger`, chargeur du référentiel OSM (zone déduite, unité « arrondissement entier »), 123 tests | `feat(chargeurs): …` |

## 🔜 Reste à faire

### Lot 4. Exposition - reste
- [ ] Ajuster la CSP au fournisseur de fond de carte choisi par R5 (ou fond hors ligne servi par nginx)
- [ ] Répétition complète de la démo avec le frontend : aucune erreur 429

### Document de la collecte du 14/11 (formats livrés) - plan
1. [x] Migration 0007 (zone EXN, usage du modèle, années, `menages_touches`)
2. [x] API : bloc validation de l'épisode (et NISAR), AUC du modèle dans la vulnérabilité, `GET /admin/references`, `$defs` dans `components/schemas`, observations et acquisitions toujours présentes, images d'exemple servies
3. [x] Chargeur `evenements` (à valider sur les vrais fichiers avec `--verifier`) (4 épisodes : 305, 265, 63, 244 polygones ; précision 74,8 %, rappel 55,6 % en octobre 2024)
4. [x] Chargeurs `vulnerabilite` (92 scores, Bonadouma 91,6 en tête) et `previsions` (276 lignes, émission la plus récente)
5. [x] Chargeurs `projections` (30 couches ; 2050 SSP2-4.5 médiane : 826 ha, 8 036 hab.), `references` (45, statut « à vérifier », `verifie_par` du fichier ignoré) et pluie journalière (route par zone)

### Lot 3. Chargeurs ETL (étape 10) - à l'arrivée des fichiers
- [ ] Valider le chargeur `referentiel` sur les vrais GeoJSON de la collecte (`--verifier` d'abord)
- [ ] Chargeur épisode (lire `evenement.json` en priorité) : emprises, rasters, images, acquisitions, puis calcul des statistiques
- [ ] Chargeurs R3 : indicateurs, vulnérabilité, modèle, prévisions, fenêtres, projections
- [x] Références D14 : chargeur `references` (statut « à vérifier »), vérification dans l'administration

### Lot 5. Industrialisation - reste
- [ ] **Fusionner `feature/socle-backend` dans `main`** (voir `docs/FUSION.md`), puis les autres branches
- [x] Prévision : `scripts/actualiser.ps1` (calcul puis chargement) ; planification quotidienne non nécessaire en démo locale
- [x] Demandes `en_attente` de l'administration : `charger demandes` (ou le script `actualiser`)

## 🧭 Décisions prises

| Date | Décision | Raison |
|---|---|---|
| 13/11 | 6 points bloquants du CDC corrigés (historique OPERA, eau permanente via JRC, limite DSWx en ville, NISAR hors 72 h, volume IMERG, clé de `serie_pluie`) | disponibilité réelle des données vérifiée |
| 13/11 | Travail sur des branches, jamais sur `main` (pas de protection GitHub, compte gratuit) | règle d'équipe |
| 13/11 | Statistiques par quartier calculées en PostGIS par le backend | retire une dépendance à R3 |
| 13/11 | Jeu de données d'exemple fictif pour débloquer le frontend | les vraies données ne sont pas encore livrées |
| 13/11 | Tout le périmètre est maintenu, sécurité comprise | décision du chef de groupe |
| 13/11 | **Deux zones** : Extrême-Nord pour Observer, Douala pour Prévoir et 2050 | aucun passage radar le 11/09 au matin à Douala (seul passage : S1D le 12/09 à 17 h 35 UTC, 40 h après, trop tard pour une crue éclair). Validé par le chef de groupe. |
| 13/11 | Un modèle de prévision actif par zone | physique différente : pluie locale + marée à Douala, pluie du bassin du Logone dans l'Extrême-Nord |
| 13/11 | Image « avant » de l'Extrême-Nord prise à la même saison d'une année normale | ne pas confondre la crue saisonnière des plaines du Logone avec une inondation |
| 14/11 | **Épisode de l'Extrême-Nord : 2024** | décision d'équipe (très documenté par l'OCHA, couvert par DSWx-S1) |
| 14/11 | Confiance de 60 à Yagoua (octobre) présentée telle quelle | détection Sentinel-1 seule, non confirmée par DSWx ce jour-là : on l'affiche honnêtement |
| 14/11 | Limite publique nginx : 60 requêtes/min | conformité à la section 12.7 du CDC (120 auparavant, par erreur) |
| 14/11 | Le déclenchement d'une étape crée une demande `en_attente` ; l'API n'exécute rien | l'API n'a ni internet ni accès aux conteneurs : séparation des privilèges |
| 14/11 | Les références d'impact sont saisies via l'API, pas chargées par fichier | `flood_pipeline` n'a pas le droit d'y écrire ; contrôle à deux personnes conservé |
| 14/11 (soir) | Références : chargeur accepté finalement, au statut « à vérifier » uniquement ; `verifie_par` du fichier ignoré | 45 références livrées par la collecte ; la vérification reste faite dans l'écran par une 2e personne |
| 14/11 (soir) | Deux fichiers de modèle (`modele.json`, `modele_prevision.json`) → colonne `modele.usage` | Douala a deux modèles actifs ; un seul par zone et par usage |
| 14/11 (soir) | `pluie_journaliere.csv` chargé en base, route par zone | même cache et même export que le reste de l'API |
| 14/11 (soir) | Chargeurs écrits sur le document de la collecte, sans attendre les fichiers réels | contrat précis (formats et valeurs de contrôle) ; un écart sera signalé par `--verifier` sans rien écrire |
| 14/11 (nuit) | Le backend ne lance pas l'image de la collecte : script `actualiser` + `charger demandes` | lancer un conteneur depuis un conteneur exige le socket Docker (= administrateur de l'hôte) ; pas de service permanent pour une démo locale |
| 14/11 (soir) | Épisodes chargés en **brouillon** ; un épisode déjà publié garde son statut au rechargement | la publication reste une décision humaine, tracée dans le journal d'audit |
| 14/11 | **Démo en local, pas de déploiement** : HTTPS/HSTS et pre-commit abandonnés ; rafale nginx portée à 60 | décision d'équipe ; en local tout le navigateur partage une adresse IP |

## ❓ Questions ouvertes

1. **Un dossier d'épisode réel complet** (avec `evenement.json`) pour écrire les chargeurs sur la vraie structure.
2. ~~Emprise de l'Extrême-Nord~~ : réglé par la migration 0007 (9,95-12,20 N), document de la collecte du 14/11.
3. **Variable « pluie du bassin du Logone »** pour la prévision de l'Extrême-Nord (R3).
4. **Formats réels des livrables** de R2, R3 et de la collecte (voir `CONTRAT_DONNEES.md`).
5. **Fournisseur du fond de carte** (R5), pour ajuster la CSP de nginx.

### Argument préparé pour le jury : « pourquoi pas Douala pour le radar ? »
À Douala, les crues sont des crues éclair : l'eau monte et repart en quelques heures. Le satellite
radar passe au mieux toutes les 6 à 12 heures, et le premier passage après la crue du 11/09 a eu
lieu 40 h plus tard. En ville, le radar voit en plus mal l'eau (réflexions sur les bâtiments).
C'est pour cela que Douala a besoin de prévision : l'observation arrive trop tard. Dans
l'Extrême-Nord, les crues du Logone durent des semaines, et c'est là que le radar excelle.
