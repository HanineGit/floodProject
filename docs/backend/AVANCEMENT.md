# Backend - Avancement, reste à faire, décisions

Document de pilotage du backend : à mettre à jour à chaque étape.
Dernière mise à jour : **13/11/2026, 22 h**.

## ✅ Fait

| Lot | Contenu | Commit |
|---|---|---|
| 0. Socle | dépôt, `.gitignore`, `.gitattributes`, `.env.example`, Docker Compose (3 réseaux, secrets par service), 3 rôles PostgreSQL | `chore: socle du dépôt` |
| 0. API | squelette FastAPI : configuration validée, erreurs RFC 9457, en-têtes, journaux JSON, `/health` | `feat(api): socle FastAPI sécurisé` |
| 0. Base | 20 tables de la section 9 + corrections bloquantes, migrations, droits par rôle, journal en ajout seul | `feat(db): modèle de données…` |
| 1. API publique | 18 routes de la section 10.2, cache ETag, export CSV sécurisé, jeu d'exemple, `docs/openapi.json`, 59 tests | `feat(api): 18 routes publiques…` |

## 🔜 Reste à faire

### Décision en attente : changement de zone (voir « Questions ouvertes »)
- [ ] Table `zone` + paramètre `?zone=` sur les routes publiques (environ 1 h)
- [ ] Jeu d'exemple pour l'Extrême-Nord

### Lot 4. Exposition (prioritaire : débloque le frontend)
- [ ] `nginx/nginx.conf` : reverse proxy `/api/` vers `api:8000`, fichiers statiques `/static/`, frontend `/`
- [ ] En-têtes de sécurité, gzip, limitation de débit (120 requêtes/min en public, 5/min sur la connexion)
- [ ] CORS de développement : origine du serveur Vite de R5

### Lot 2. Authentification et administration (section 10.3)
- [ ] `POST /auth/login` : Argon2id, JWT d'accès de 15 min, jeton de rafraîchissement en cookie HttpOnly, Secure, SameSite=Strict
- [ ] `POST /auth/refresh` avec rotation et détection de réutilisation ; `POST /auth/logout`
- [ ] Verrouillage après 10 échecs en 15 min, limitation de débit sur la connexion
- [ ] Dépendance de rôle (`admin` / `analyste`), journal d'audit sur chaque action
- [ ] Routes `/admin/evenements`, `/admin/references` (+ vérification par une seconde personne), `/admin/pipeline/runs`, `/admin/audit`
- [ ] Commande de création du premier administrateur (mot de passe saisi, jamais en argument)

### Lot 3. Chargeurs ETL (étape 10)
- [ ] Chargeur référentiel : arrondissements et quartiers (OSM)
- [ ] Chargeur épisode : emprises, rasters, images, acquisitions, puis calcul des statistiques
- [ ] Chargeurs R3 : indicateurs, vulnérabilité, modèle, prévisions, fenêtres, projections
- [ ] Chargeur références D14
- [ ] Chaque chargement : transaction, idempotent, tracé dans `pipeline_run`

### Lot 5. Industrialisation
- [ ] Service Docker de tests (dépendances de dev + base de test)
- [ ] CI GitHub Actions : ruff, mypy, pytest, `pip-audit`, gitleaks
- [ ] `.pre-commit-config.yaml`
- [ ] Prévision quotidienne déclenchée par le pipeline

## 🧭 Décisions prises

| Date | Décision | Raison |
|---|---|---|
| 13/11 | 6 points bloquants du CDC corrigés (historique OPERA, eau permanente via JRC, limite DSWx en ville, NISAR hors 72 h, volume IMERG, clé de `serie_pluie`) | disponibilité réelle des données vérifiée |
| 13/11 | Travail sur des branches, jamais sur `main` (pas de protection GitHub, compte gratuit) | règle d'équipe |
| 13/11 | Statistiques par quartier calculées en PostGIS par le backend | retire une dépendance à R3 |
| 13/11 | Jeu de données d'exemple fictif pour débloquer le frontend | les vraies données ne sont pas encore livrées |
| 13/11 | Tout le périmètre est maintenu, sécurité comprise | décision du chef de groupe |

## ❓ Questions ouvertes

1. **Zone de démonstration.** Le radar n'a pas capté la crue éclair de Douala (nuit du 10 au
   11/09/2026) : l'eau s'est évacuée avant le passage du satellite. Proposition : **deux zones**.
   L'Extrême-Nord (crues du Logone, persistantes, bien vues par le radar) pour « Observer », et
   Douala pour « Prévoir » et « Douala 2050 ». À valider par l'équipe, après une vérification de
   30 min d'un éventuel passage Sentinel-1 le 11/09 au matin.
2. **Prévision dans l'Extrême-Nord** : ajouter la pluie cumulée sur le bassin du Logone (7 à 30 jours), car les crues de fleuve ne dépendent pas que de la pluie locale.
3. **Formats réels des livrables** de R2, R3 et de la collecte (voir `CONTRAT_DONNEES.md`).
4. **Origine du serveur de dev du frontend**, pour le CORS.
