# Backend - Architecture

Référence : cahier des charges, sections 5, 9, 10 et 12.

## Vue d'ensemble

```
                 navigateur
                     │  :80 (seul port exposé)
              ┌──────▼──────┐
  réseau      │    web      │  nginx : reverse proxy, fichiers statiques
  public      └──────┬──────┘
 ─────────────────────┼──────────────────────────────────────────
  réseau      ┌──────▼──────┐        ┌─────────────┐
  internal    │    api      │───────▶│     db      │  PostgreSQL 16 + PostGIS 3.4
  (sans       │  FastAPI    │        └──────▲──────┘
  internet)   └─────────────┘               │
              ┌─────────────┐               │
              │  migrate    │───────────────┤  Alembic, s'exécute puis s'arrête
              └─────────────┘               │
 ───────────────────────────────────────────┼────────────────────
  réseau      ┌─────────────┐               │
  egress      │  pipeline   │───────────────┘  seul service qui sort sur internet
              └─────────────┘
```

| Service | Rôle | Réseaux | Secrets reçus |
|---|---|---|---|
| `db` | PostgreSQL + PostGIS | internal | tous (initialisation uniquement) |
| `migrate` | `alembic upgrade head`, puis arrêt | internal | `flood_migrator` |
| `api` | API REST | internal | `flood_api`, `JWT_SECRET` |
| `web` | nginx | internal, public | aucun |
| `pipeline` | collecte et traitements (profil `pipeline`) | internal, egress | `flood_pipeline`, Earthdata |

L'API démarre seulement après le succès de `migrate`. Chaque service ne reçoit **que ses propres
variables** : aucun conteneur applicatif ne connaît le mot de passe du superutilisateur.

## nginx (point d'entrée unique)

Configuration : `nginx/conf.d/default.conf` et `nginx/snippets/` (en-têtes de sécurité, proxy).

| Chemin | Rôle | Protections |
|---|---|---|
| `/api/` | reverse proxy vers `api:8000` | 60 requêtes/min par IP (section 12.7, rafale de 60 : en local tout le navigateur partage une IP), IP réelle transmise |
| `/api/v1/auth/login` | connexion | **5 requêtes/min par IP** (force brute) |
| `/static/` | images avant/après, fichiers du pipeline (`data/processed/web/`) | GET seul, `.html`/`.js`/`.svg` refusés, pas de listing |
| `/assets/` | fichiers compilés du frontend | cache 7 jours (noms versionnés par Vite) |
| `/` | application React (repli sur `index.html`) | CSP stricte, `X-Frame-Options: DENY`, `Permissions-Policy` |
| `/.…` | fichiers cachés (`.env`, `.git`) | toujours 404 |

Également : méthodes limitées à GET, HEAD, POST, PATCH et OPTIONS (sinon 405), corps limité à
1 Mo (413), compression gzip du JSON, GeoJSON et CSV, pas de numéro de version de nginx,
conteneur en lecture seule.

La CSP autorise les tuiles `*.tile.openstreetmap.org` pour le fond de carte : à ajuster si R5
utilise un autre fournisseur. Le projet est présenté **en local, sans déploiement** : pas de
HTTPS ni de HSTS (ligne prête en commentaire si un déploiement est décidé un jour).

**Point corrigé pendant les tests** : nginx transforme l'`ETag` en ETag faible (`W/"…"`)
quand il compresse. L'API compare désormais les ETag en mode faible (RFC 9110), sinon les
réponses 304 ne fonctionnaient plus derrière le proxy.

## Authentification et administration (sections 10.3, 10.5, 12.7)

Code : `app/securite/` (mots de passe, jetons, dépendances, audit), `app/routers/auth/` et
`app/routers/admin/`.

| Mécanisme | Mise en œuvre |
|---|---|
| Mots de passe | Argon2id (RFC 9106) ; 12 à 128 caractères ; refus des 1 259 mots de passe courants (SecLists) et de l'identifiant de l'email ; rehachage automatique si les paramètres évoluent |
| Jeton d'accès | JWT HS256 de 15 min (algorithme figé côté serveur), émetteur, audience, `jti` ; gardé **en mémoire** par le frontend |
| Jeton de rafraîchissement | aléatoire (256 bits), 7 jours, cookie `HttpOnly`, `Secure`, `SameSite=Strict`, limité à `/api/v1/auth` ; **seule son empreinte SHA-256 est en base** |
| Rotation | nouveau jeton à chaque `/auth/refresh` ; **un jeton déjà utilisé qui revient révoque toute la session** (vol détecté, action `reutilisation_jeton`) |
| Force brute | 5 tentatives/min par IP (nginx) ; verrouillage 15 min après 10 échecs consécutifs (et révocation des sessions) ; compteur protégé par `SELECT … FOR UPDATE` |
| Découverte des comptes | même message et **même durée** de réponse que le compte existe ou non (vérification d'un hachage factice) |
| CSRF | `SameSite=Strict` + refus des requêtes d'une origine hors liste blanche sur `/auth/*` |
| Rôles | `analyste` < `admin`, contrôlés par dépendance FastAPI ; **rôle et état du compte relus en base à chaque requête** (un compte désactivé perd ses droits immédiatement) |
| Entrées | schémas Pydantic stricts, **champs inconnus refusés**, liste fermée pour les statuts, types d'impact et étapes du pipeline |
| Audit | connexions, échecs, verrouillages, déconnexions, réutilisations de jeton, créations, modifications, vérifications, déclenchements ; jamais de mot de passe ni de jeton ; adresse IP validée |

### Routes (section 10.3)

| Route | Rôle | Remarque |
|---|---|---|
| `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` | public / cookie / authentifié | |
| `GET /admin/evenements` | analyste | brouillons compris, `?zone=`, `?statut=` |
| `POST /admin/evenements`, `PATCH /admin/evenements/{id}` | admin | brouillon par défaut ; colonnes modifiables en liste fermée |
| `GET /admin/references?statut=a_verifier\|verifiee&evenement_id=` | analyste | liste paginée pour l'écran de vérification |
| `POST /admin/references` | analyste | lien `http(s)` uniquement |
| `POST /admin/references/{id}/verification` | analyste | **par une autre personne** que celle qui a saisi (aussi garanti en base) |
| `GET /admin/pipeline/runs` | analyste | |
| `POST /admin/pipeline/runs` | admin | étape en **liste fermée** ; enregistrée `en_attente`, exécutée par le service pipeline (l'API n'exécute rien) |
| `GET /admin/audit` | admin | filtres `action`, `depuis` |

Création des comptes : `python -m app.outils.creer_utilisateur` (mot de passe saisi masqué, deux fois).

## Chargeurs (étape 10)

Code : `app/chargeurs/` ; service Compose `charger` (rôle `flood_pipeline`, `data/` en lecture
seule, sans internet). Aucune dépendance géospatiale lourde : PostGIS lit le GeoJSON
(`ST_GeomFromGeoJSON`), la bibliothèque standard lit les CSV.

| Garantie | Mise en œuvre (`commun.py`) |
|---|---|
| Tout ou rien | une transaction par chargement |
| Idempotence | mise à jour sur clé naturelle (`ON CONFLICT`), jamais de doublon |
| Traçabilité | ligne `pipeline_run` (chemin, SHA-256, compteurs, avertissements, durée, erreur) écrite dans une **connexion séparée** : les échecs restent enregistrés |
| Contrôles | FeatureCollection, EPSG:4326 (coordonnées projetées détectées), polygones valides (`ST_IsValid` + raison), zone d'étude, propriétés obligatoires, doublons, plages de valeurs ; erreur désignant fichier et entité |
| Vérification | `--verifier` : tous les contrôles, aucune écriture |

**Référentiel OSM** (`referentiel.py`) : zone déduite de la position de chaque arrondissement ;
arrondissement sans quartier → unité « arrondissement entier » (Manoka) ; quartiers absents du
fichier signalés mais jamais supprimés (ils peuvent porter statistiques et prévisions).

**Épisodes radar** (`evenements.py`) : un dossier `{AAAAMMJJ}` par épisode, clé
`code_collecte` = `{zone}-{AAAAMMJJ}` (migration 0009). Cartes remplacées par (épisode, méthode,
date) ; acquisitions par `identifiant_produit` ; images par (épisode, moment) ; statistiques
recalculées. Un épisode nouveau est en brouillon (publication humaine), un épisode existant
garde son statut. Les PNG sont servis par nginx via une route en liste fermée
(`/static/evenements/{8 chiffres}/{avant|apres}.png`) : rasters, GeoJSON et CSV du même dossier
restent inaccessibles.

**Vulnérabilité et prévisions** (`vulnerabilite.py`, `previsions.py`, `modeles.py`) : un modèle
chargé devient l'actif de sa zone pour son usage ; les anciens sont désactivés, jamais supprimés
(les prévisions passées restent rattachées à leur modèle pour le rejeu).

**Enchaînement** (`orchestration.py`) : `charger tout` (7 chargeurs dans l'ordre, entrées
absentes ignorées, arrêt au premier échec), `charger etape <etape>` (résultats d'une étape du
pipeline, liste fermée de l'administration ; clôt ses demandes `en_attente`), `charger
demandes` (toutes les demandes en attente, dans l'ordre du pipeline). Le calcul reste fait par
l'image de la collecte ; `scripts/actualiser.ps1|.sh` enchaîne calcul et chargement. Pas de
socket Docker dans un conteneur (droits administrateur de l'hôte), pas de service permanent.

**Références d'impact** (`references.py`) : `flood_pipeline` n'a toujours **aucun droit
d'écriture** sur `reference_impact`. Le chargeur passe par la fonction `importer_reference()`
(migration 0010, `SECURITY DEFINER`, exécutable par `flood_pipeline` seul) : elle n'ajoute que
des références « à vérifier » au nom d'un compte technique inactif, ne renseigne jamais
`verifie_par` et ne modifie jamais une référence vérifiée. Le contrôle à deux personnes reste
entier (empoisonnement des données, section 12.5).

## Zones d'étude (décision du 13/11)

Le radar ne capte pas les crues éclair urbaines de Douala : l'eau s'évacue avant le passage du
satellite (premier passage 40 h après la crue du 10-11/09/2026). La plateforme gère donc
**deux zones**, chacune avec les modules adaptés à son type d'inondation.

| Code | Zone | Modules | Pourquoi |
|---|---|---|---|
| `DLA` | Douala | `prevoir`, `projeter` | crues éclair urbaines, marée, montée de la mer |
| `EXN` | Extrême-Nord, couloir du Logone (Yagoua - Kousséri) | `observer`, `prevoir` | crues de fleuve persistantes, bien vues au radar |

- Emprises : DLA 9,60-9,85 E / 3,95-4,15 N ; EXN 14,60-15,60 E / **9,95**-12,20 N (étendue au sud de Yagoua par la migration 0007, où s'étend la crue).
- Les tables `arrondissement`, `evenement_inondation`, `fenetre_critique` et `modele` portent un `zone_id`.
- `modele.usage` (`exposition` ou `prevision`) : un seul modèle actif **par zone et par usage**. Douala a les deux en même temps (vulnérabilité et prévision). Les routes de prévision lisent le modèle `prevision`.
- Dans l'Extrême-Nord, « arrondissement » désigne un département et « quartier » une commune ou un village (noms techniques inchangés).
- **Un modèle actif par zone.** Les crues du Logone dépendent de la pluie cumulée sur le bassin (7 à 30 jours), celles de Douala de la pluie locale et de la marée.
- **Année de référence (Extrême-Nord)** : les plaines du Logone sont inondées chaque année. L'image « avant » doit être prise à la même saison d'une année normale, et non en saison sèche.

## Base de données

- Schéma `flood`, **22 tables** : les 20 de la section 9, plus `image_evenement` et `zone`.
- Index spatiaux GIST sur toutes les géométries, en EPSG:4326.
- Migrations : `api/alembic/versions/`
  - `0001` : schéma initial
  - `0002` : droits par rôle, journal en ajout seul, maintien de `updated_at`
  - `0003` : table `image_evenement`
  - `0004` : zones d'étude, `zone_id` (données existantes rattachées à Douala), un modèle actif par zone
  - `0005` : actions d'audit `reutilisation_jeton` et `verification`, statut `en_attente` du pipeline
  - `0006` : `date_observation` des cartes (plusieurs dates par épisode), unité `methode_contour = 'arrondissement'` (Manoka)

### Écarts par rapport à la section 9

| Changement | Raison |
|---|---|
| `serie_pluie` : `date_emission` dans la clé primaire | sinon chaque prévision écrase la précédente (point bloquant n°6) |
| `prevision_risque` : unicité (quartier, émission, horizon, modèle) | pas de doublons de prévision |
| `carte_inondation_acquisition` remplace `acquisitions bigint[]` | intégrité référentielle |
| `acquisition` : produits `GRD` et capteur `S1B` ajoutés | historique Sentinel-1 avant OPERA (point bloquant n°1) |
| `image_evenement` ajoutée | la route `/evenements/{id}/images` n'avait pas de table |
| `modele` : un seul modèle actif **par zone** (index unique partiel) | section 8.9, adaptée aux deux zones |
| `zone` ajoutée, `zone_id` sur 4 tables | décision du 13/11 : Douala + Extrême-Nord |

### Rôles PostgreSQL (section 12.6)

| Rôle | Droits |
|---|---|
| `flood_migrator` | propriétaire du schéma, utilisé uniquement par les migrations |
| `flood_pipeline` | lecture et écriture des données ; **aucun accès** aux comptes et au journal ; ne peut pas modifier `reference_impact` |
| `flood_api` | lecture ; écriture limitée aux tables d'administration ; **INSERT seul** sur `journal_audit` |

Le journal d'audit est protégé par un trigger qui bloque `UPDATE`, `DELETE` et `TRUNCATE`.
Les rôles applicatifs n'ont aucun moyen de le modifier. Un superutilisateur pourrait désactiver
le trigger, mais cela demande une action explicite et visible.

Contraintes de sécurité en base : contrôle à deux personnes sur les références
(`verifie_par <> saisi_par`), liens `http(s)://` uniquement (pas de `javascript:`), emails
insensibles à la casse (`citext`).

## API

- Code : `api/app/`, organisé par domaine.
  ```
  core/        configuration, journaux, erreurs, middlewares
  db/          session, modèles (models/ par domaine)
  routers/     public/ (lecture) et admin/ (à venir)
  schemas/     réponses Pydantic par domaine
  services/    GeoJSON, CSV sécurisé
  outils/      sources, statistiques PostGIS, jeu d'exemple, export OpenAPI
  ```
- Préfixe `/api/v1`, documentation interactive sur `/api/v1/docs` (désactivée en production).
- Contrat exporté dans `docs/openapi.json` : `python -m app.outils.exporter_openapi`.

### Routes publiques (section 10.2) - 19 routes

| Route | Remarque |
|---|---|
| `GET /health` | jamais mise en cache |
| `GET /zones` | **ajoutée** : zones, modules proposés, emprise pour centrer la carte |
| `GET /arrondissements`, `GET /quartiers` | GeoJSON, `?zone=`, `?tolerance=` pour la simplification |
| `GET /quartiers/{id}` | champs de la section 10.6 |
| `GET /sources` | 14 sources, licences et attributions |
| `GET /evenements` | épisodes **validés uniquement**, `?zone=`, pagination `limit` (≤ 200) / `offset` |
| `GET /evenements/{id}` (+ `/emprise`, `/statistiques`, `/images`, `/validation`) | brouillon = 404 ; la fiche liste les `observations` datées ; `/emprise?methode=&date_observation=` (par défaut : **pic de crue**) |
| `GET /vulnerabilite` | `?zone=`, `?version=` (dernière version par défaut) |
| `GET /pluie` | `quartier_id`, `debut`, `fin` (avec fuseau, 366 jours maximum) |
| `GET /previsions`, `GET /previsions/quartiers/{id}` | `?zone=` (DLA par défaut), `?date_emission=` pour **rejouer** une prévision passée |
| `GET /fenetres-critiques` | `?zone=` (DLA par défaut), `?depuis=` pour le rejeu |
| `GET /projections` | `?zone=` (zone côtière uniquement, sinon 422), `annee`, `ssp`, `borne`, `scenario_mangrove` |
| `GET /export/statistiques.csv` | `?evenement_id=`, protégé contre l'injection de formules |

**Validation (F-18)** : seules les références d'impact vérifiées par une seconde personne entrent
dans le taux de concordance. Un quartier est « détecté » au-delà de 1 % de surface inondée.

**Plusieurs dates par épisode** : une carte par méthode et par date d'observation (ex. Yagoua :
septembre confirmé par DSWx, octobre vu par Sentinel-1 seul avec une confiance de 60). Les
statistiques portent sur l'**étendue maximale** de l'épisode (union des dates).

**Unité « arrondissement entier »** : quand OSM n'a aucun point de quartier (Douala VI, île de
Manoka), une unité unique couvre l'arrondissement (`methode_contour = 'arrondissement'`, exposé
dans `/quartiers` pour que le frontend puisse l'indiquer).

**Statistiques par quartier** : calculées en PostGIS à partir de l'emprise et des quartiers
(`app/outils/statistiques.py`), avec des surfaces géodésiques en hectares. La population exposée
est approximée en supposant la population répartie uniformément dans le quartier.

## Sécurité en place

| Exigence | Mise en œuvre |
|---|---|
| 12.2 Secrets | `SecretStr` ; refus de démarrer si `JWT_SECRET` fait moins de 32 octets |
| 12.3 Dépendances | versions figées, `pip install --require-hashes` |
| 12.6 Base | 3 rôles, moindre privilège, SCRAM-SHA-256, `statement_timeout` de 5 s |
| 12.7 API | CORS en liste blanche (`*` refusé), en-têtes de sécurité, corps limité à 1 Mo, docs coupées en prod |
| 12.7 Entrées | validation de tous les paramètres avant toute requête SQL ; SQL uniquement en paramètres liés |
| 12.9 Conteneurs | utilisateur sans privilège (uid 10001), réseaux isolés, pas d'en-tête `Server` |
| 10.1 Erreurs | `application/problem+json`, aucune trace technique |
| 10.4 Cache | `Cache-Control: public, max-age=300` + `ETag` / 304 sur les lectures publiques ; `no-store` ailleurs |
| NF-13 Journaux | JSON, identifiant de requête, aucun en-tête ni secret journalisé |
| Export CSV | neutralisation des cellules commençant par `= + - @` (injection de formules) |

## Tests

```
api/tests/
  test_config.py, test_sante.py, test_csv_securise.py    tests unitaires (sans base)
  integration/test_schema_securite.py                    droits et contraintes, rôle par rôle
  test_securite_unitaire.py                              mots de passe, JWT (expiré, falsifié, « alg: none »)
  integration/test_api_publique.py                       les 19 routes sur le jeu d'exemple (2 zones)
  integration/test_auth_admin.py                         authentification, rôles, administration, scénarios d'attaque
  integration/test_chargeurs.py                          socle des chargeurs et référentiel OSM (fichiers non conformes)
```

- Tests unitaires, en local (Python 3.12) :
  ```bash
  cd api
  python -m venv .venv && .venv\Scripts\activate      # Windows
  pip install -r requirements.txt pytest httpx
  pytest
  ```
- **Tous les tests, en une commande** : `docker compose --profile tests run --rm tests`.
  Services `db_test` (PostGIS en mémoire, réseau isolé) et `tests` (image `Dockerfile.tests` :
  dépendances de production + `requirements-dev.txt`, toutes verrouillées par empreinte). Le
  script `api/tests/executer.sh` enchaîne migrations, `alembic check`, jeu d'exemple, ruff, mypy
  et pytest.
- **CI GitHub Actions** (`.github/workflows/ci.yml`) à chaque push et PR vers `main` : la même
  commande, `pip-audit` sur `requirements.txt`, gitleaks sur tout l'historique
  (exceptions documentées dans `.gitleaks.toml`).

État au 14/11, 23 h 45 : **206 tests passent**, configuration nginx testée devant l'API (routage, limitation de débit, en-têtes, gzip, 304), ruff (avec les règles de sécurité Bandit) et mypy en mode strict sans erreur.
