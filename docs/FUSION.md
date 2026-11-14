# Fusionner son travail dans `main`

Objectif : des fusions **sans conflit**, en 5 minutes, même le dimanche matin.

## Qui possède quoi

Chacun travaille dans **son** dossier : deux personnes ne modifient jamais le même fichier.

| Dossier | Responsable |
|---|---|
| `api/`, `db/`, `nginx/`, `docs/backend/`, `docker-compose.yml`, `.github/` | Backend (R4) |
| `frontend/` | Frontend (R5) |
| `pipeline/` | Radar (R2), Géo et modèle (R3), collecte |
| `README.md`, `.gitignore`, `.env.example` | **Fichiers partagés** : modification par une petite PR dédiée, annoncée dans le groupe |

Les **migrations de base** (`api/alembic/versions/`) ne sont créées que par le backend : deux
migrations créées en parallèle porteraient le même numéro.

## Ordre de fusion

1. **Le backend en premier** : `main` ne contient que le commit initial, la fusion de
   `feature/socle-backend` est donc directe, sans aucun conflit possible.
2. **Ensuite, chaque autre branche** se met à jour sur `main` **avant** d'ouvrir sa PR :
   ```bash
   git checkout ma-branche
   git fetch origin
   git merge origin/main        # récupère le backend ; conflits éventuels réglés ICI, chez soi
   git push
   ```

## Ouvrir et fusionner une pull request

1. Sur GitHub : **Pull requests → New pull request**, base `main`, comparer `ma-branche`.
2. Attendre que la **CI soit verte** (3 contrôles : backend, dépendances, secrets).
3. **Une autre personne relit** et approuve.
4. **Merge pull request** → supprimer la branche fusionnée.

## Avant chaque PR : la check-list

- [ ] `git status` : ni `.env`, ni fichier de `data/`
- [ ] La CI est verte (ou en local : `docker compose --profile tests run --rm tests`)
- [ ] Je n'ai modifié que mon dossier, ou j'ai prévenu le groupe pour un fichier partagé
- [ ] Le message de commit suit `type(portée): description`

La protection de `main` n'est pas disponible sur un dépôt privé gratuit : ces règles reposent
sur la discipline de l'équipe. **Personne ne pousse directement sur `main`.**
