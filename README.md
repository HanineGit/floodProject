# floodProject

[![CI](https://github.com/HanineGit/floodProject/actions/workflows/ci.yml/badge.svg)](https://github.com/HanineGit/floodProject/actions/workflows/ci.yml)

Plateforme de suivi, de prévision et de projection des inondations au Cameroun à partir de
données satellitaires radar (NASA OPERA, NISAR, Sentinel-1) et de données ouvertes.
Projet réalisé lors du hackathon des 14 et 15 novembre 2026.

> Le cahier des charges est la référence fonctionnelle. Les écarts décidés pendant le
> hackathon sont tracés dans [`docs/backend/AVANCEMENT.md`](docs/backend/AVANCEMENT.md).

## Démarrage rapide

Prérequis : Docker Desktop démarré, Git.

```bash
git clone https://github.com/HanineGit/floodProject.git
cd floodProject
git checkout feature/socle-backend
```

### 1. Créer le fichier `.env`

```bash
copy .env.example .env          # Windows
# cp .env.example .env          # Linux / macOS
```

Générer une valeur pour chaque secret (lancer la commande une fois par ligne) :

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

| Variable | Valeur |
|---|---|
| `POSTGRES_PASSWORD` | valeur générée |
| `FLOOD_MIGRATOR_PASSWORD` | valeur générée |
| `FLOOD_PIPELINE_PASSWORD` | valeur générée |
| `FLOOD_API_PASSWORD` | valeur générée |
| `JWT_SECRET` | valeur générée avec `token_urlsafe(48)` |
| `EARTHDATA_USERNAME` / `EARTHDATA_PASSWORD` | identifiants NASA Earthdata (pipeline uniquement) |

Les autres variables ont des valeurs par défaut correctes pour le développement.
Le fichier `.env` n'est **jamais** commité (il est dans `.gitignore`).

### 2. Lancer la plateforme

```bash
docker compose up -d --build db migrate api web
docker compose ps                # db, api et web doivent être "healthy"
docker compose logs migrate      # doit finir par "Running upgrade 0003 -> 0004"
```

### 3. Charger le jeu de données d'exemple (FICTIF, développement uniquement)

```bash
docker compose run --rm migrate python -m app.outils.donnees_exemple
# pour recharger par-dessus des données existantes : ajouter --remplacer
```

### 4. Ouvrir l'API dans le navigateur

| Adresse | Contenu |
|---|---|
| http://localhost/api/v1/health | état du service (`"base_de_donnees":"ok"`) |
| http://localhost/api/v1/docs | **documentation interactive** (Swagger), tester chaque route |
| http://localhost/api/v1/zones | les deux zones d'étude |

Tout passe par nginx (port 80). L'API elle-même n'est pas exposée : elle reste isolée sur le
réseau interne Docker.

### 5. Créer un compte d'administration

```bash
docker compose run --rm api python -m app.outils.creer_utilisateur --email prenom.nom@exemple.cm --role admin
```

Le mot de passe est demandé deux fois, sans s'afficher : 12 caractères minimum, et il ne doit pas
figurer dans la liste des mots de passe courants. Rôles : `admin` (tout) ou `analyste` (consultation,
saisie et vérification des références d'impact).

Pour tester la connexion : http://localhost/api/v1/docs → `POST /auth/login` → copier
`access_token` → bouton « Authorize ».

### 6. Brancher le frontend en développement (R5)

Le serveur Vite renvoie les appels `/api` vers nginx : même origine, donc **pas de CORS à gérer**.

```js
// frontend/vite.config.js
export default {
  server: { proxy: { "/api": "http://localhost", "/static": "http://localhost" } },
};
```

Dans le code, appeler des chemins relatifs : `fetch("/api/v1/zones")`.
En production, `npm run build` produit `frontend/dist/`, servi directement par nginx.

## Charger les données de l'équipe

Les fichiers sont rangés dans `data/` selon [`docs/backend/CONTRAT_DONNEES.md`](docs/backend/CONTRAT_DONNEES.md).

```bash
# 1. Contrôler sans rien écrire
docker compose run --rm charger referentiel /data/interim/D10 --verifier
# 2. Charger
docker compose run --rm charger referentiel /data/interim/D10
```

Un chargement est **tout ou rien** : à la moindre erreur, rien n'est écrit et le message indique
le fichier et l'entité en cause. Relancer le même chargement met à jour sans dupliquer. Chaque
exécution (succès ou échec) est visible dans `GET /api/v1/admin/pipeline/runs`.

| Type | Chemin | Statut |
|---|---|---|
| `referentiel` | `/data/interim/D10` (arrondissements et quartiers OSM) | disponible |
| `evenements` | `/data/processed/evenements` (tous) ou `/data/processed/evenements/20241018` | disponible ; épisodes créés en brouillon, à publier dans l'administration |
| `vulnerabilite` | `/data/processed` (indicateurs, `vulnerabilite_{version}.csv`, `modele.json`) | disponible |
| `previsions` | `/data/processed` (`previsions_*.csv` le plus récent, `modele_prevision.json`, `fenetres_critiques.csv`) | disponible |
| `projections` | `/data/processed/projections` (30 couches, `quartiers_exposes.csv`, `resume.json`) | disponible |
| `references` | `/data/processed` (`references_impact.csv`) | disponible ; références « à vérifier » |
| `pluie` | `/data/processed` (`pluie_journaliere.csv`) | disponible |

Ordre de chargement : `referentiel`, puis `evenements`, `vulnerabilite`, `previsions`,
`projections`, `references`, `pluie` (les quartiers et épisodes doivent exister avant ce qui
s'y rattache). Chaque commande accepte `--verifier`.

### Tout charger en une commande

```bash
docker compose run --rm charger tout --verifier   # contrôle de toute l'arborescence data/
docker compose run --rm charger tout              # les 7 chargeurs dans l'ordre
```
Les entrées absentes sont ignorées (`-`), le premier échec arrête la suite (`✘`, rien écrit
pour ce chargeur).

### Calculer puis charger (pipeline de la collecte)

```powershell
.\scripts\actualiser.ps1              # prévision : pipeline forecast, puis chargement
.\scripts\actualiser.ps1 tout         # tout le pipeline, puis les 7 chargeurs
.\scripts\actualiser.ps1 forecast -SansCalcul   # chargement seul
```
(Linux / macOS : `./scripts/actualiser.sh [etape] [--sans-calcul]`.)

Le bouton « relancer » de l'administration enregistre une demande **en attente** : le script
ci-dessus (ou `docker compose run --rm charger demandes`) la traite et la marque `succes` ou
`echec`. Le backend ne lance jamais lui-même l'image de la collecte : il faudrait lui donner le
socket Docker, c'est-à-dire les droits administrateur de la machine.

Les **références d'impact** (OCHA, presse) ne se chargent pas par fichier : elles sont saisies
via l'API d'administration, puis vérifiées par une seconde personne (section 12.5).

## Lancer les tests

```bash
docker compose --profile tests run --rm tests
```

Base de test **jetable** (en mémoire, recréée à chaque fois, jamais votre base de développement),
puis : migrations → jeu d'exemple → ruff → mypy → tous les tests. La CI GitHub exécute exactement
la même commande à chaque push, plus un audit des dépendances et une recherche de secrets.

## Démo en local (pas de déploiement)

La plateforme tourne entièrement sur un PC avec Docker. Trois règles pour la démo :

1. **Présenter depuis le PC qui fait tourner Docker, via `http://localhost`** (relié au
   projecteur). Depuis un autre appareil (`http://192.168.x.x`), les pages publiques
   fonctionnent mais **pas la connexion admin** : le cookie de session est `Secure` (accepté
   seulement sur HTTPS ou `localhost`) et l'origine n'est pas dans la liste autorisée.
2. **Le fond de carte OpenStreetMap a besoin d'internet.** Sans Wi-Fi, seuls nos polygones
   s'affichent. Prévoir un fond de carte hors ligne des deux zones (PMTiles servi par nginx)
   ou, au minimum, une **vidéo de secours** de la démo.
3. **Limitation de débit** : 60 requêtes/min (rafale de 60) par adresse IP. En local, toutes
   les requêtes du navigateur ont la même adresse : **faire une répétition complète** de la
   démo avec le frontend pour vérifier qu'aucune erreur 429 n'apparaît.

## Organisation du dépôt

```
api/            API FastAPI, modèles, migrations Alembic, tests      (R4 Backend)
pipeline/       Collecte et traitements                                (R2, R3, collecte)
frontend/       Application React                                      (R5)
db/init/        Création des rôles PostgreSQL au premier démarrage
nginx/          Reverse proxy
docs/           Documentation, contrat OpenAPI
data/           Données (jamais dans Git, partagées sur le Drive)
```

## Documentation

- [`docs/backend/ARCHITECTURE.md`](docs/backend/ARCHITECTURE.md) : architecture, sécurité, base de données, API
- [`docs/backend/AVANCEMENT.md`](docs/backend/AVANCEMENT.md) : ce qui est fait, ce qui reste, décisions, questions ouvertes
- [`docs/backend/CONTRAT_DONNEES.md`](docs/backend/CONTRAT_DONNEES.md) : formats des fichiers à livrer au backend
- [`docs/openapi.json`](docs/openapi.json) : contrat de l'API (fait foi pour le frontend)

## Règles de travail

Procédure complète de fusion : [`docs/FUSION.md`](docs/FUSION.md).

- On ne travaille jamais sur `main` : une branche par tâche (`feature/…`, `fix/…`, `data/…`), puis pull request relue.
- Aucun secret ni aucune donnée dans Git.
- Messages de commit : `type(portée): description` (`feat`, `fix`, `docs`, `chore`, `test`).
