# Backend - Avancement, reste à faire, décisions

Document de pilotage du backend : à mettre à jour à chaque étape.
Dernière mise à jour : **14/11/2026, minuit**.

## ✅ Fait

| Lot | Contenu | Commit |
|---|---|---|
| 0. Socle | dépôt, `.gitignore`, `.gitattributes`, `.env.example`, Docker Compose (3 réseaux, secrets par service), 3 rôles PostgreSQL | `chore: socle du dépôt` |
| 0. API | squelette FastAPI : configuration validée, erreurs RFC 9457, en-têtes, journaux JSON, `/health` | `feat(api): socle FastAPI sécurisé` |
| 0. Base | 20 tables de la section 9 + corrections bloquantes, migrations, droits par rôle, journal en ajout seul | `feat(db): modèle de données…` |
| 1. API publique | 18 routes de la section 10.2, cache ETag, export CSV sécurisé, jeu d'exemple, `docs/openapi.json`, 59 tests | `feat(api): 18 routes publiques…` |
| Zones | table `zone` (DLA, EXN), migration 0004, `GET /zones`, `?zone=`, un modèle actif par zone, jeu d'exemple Extrême-Nord, 66 tests | `feat(api): zones d'étude…` |
| 4. Exposition | nginx : reverse proxy, limitation de débit (120/min public, 5/min connexion), en-têtes et CSP, `/static/` sécurisé, gzip, conteneur en lecture seule ; ETag faibles gérés par l'API ; proxy Vite documenté pour R5 | `feat(nginx): point d'entrée…` |

## 🔜 Reste à faire

### Lot 4. Exposition - reste
- [ ] HTTPS + HSTS au déploiement (Oracle Cloud ou autre hébergeur)
- [ ] Ajuster la CSP au fournisseur de fond de carte choisi par R5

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
| 13/11 | **Deux zones** : Extrême-Nord pour Observer, Douala pour Prévoir et 2050 | aucun passage radar le 11/09 au matin à Douala (seul passage : S1D le 12/09 à 17 h 35 UTC, 40 h après, trop tard pour une crue éclair). Validé par le chef de groupe. |
| 13/11 | Un modèle de prévision actif par zone | physique différente : pluie locale + marée à Douala, pluie du bassin du Logone dans l'Extrême-Nord |
| 13/11 | Image « avant » de l'Extrême-Nord prise à la même saison d'une année normale | ne pas confondre la crue saisonnière des plaines du Logone avec une inondation |

## ❓ Questions ouvertes

1. **Épisode de l'Extrême-Nord** : 2024 (très documenté par l'OCHA, couvert par DSWx-S1) ou 2026 ?
2. **Emprise exacte de l'Extrême-Nord** : provisoirement le couloir du Logone (14,60-15,60 E / 10,20-12,20 N). À confirmer avec R2.
3. **Variable « pluie du bassin du Logone »** pour la prévision de l'Extrême-Nord (R3).
4. **Formats réels des livrables** de R2, R3 et de la collecte (voir `CONTRAT_DONNEES.md`).
5. **Fournisseur du fond de carte** (R5), pour ajuster la CSP de nginx.

### Argument préparé pour le jury : « pourquoi pas Douala pour le radar ? »
À Douala, les crues sont des crues éclair : l'eau monte et repart en quelques heures. Le satellite
radar passe au mieux toutes les 6 à 12 heures, et le premier passage après la crue du 11/09 a eu
lieu 40 h plus tard. En ville, le radar voit en plus mal l'eau (réflexions sur les bâtiments).
C'est pour cela que Douala a besoin de prévision : l'observation arrive trop tard. Dans
l'Extrême-Nord, les crues du Logone durent des semaines, et c'est là que le radar excelle.
