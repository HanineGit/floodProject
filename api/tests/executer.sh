#!/bin/sh
# Chaîne complète de vérification, identique en local et dans la CI GitHub :
#   docker compose --profile tests run --rm tests
set -eu

echo "== 1/5 Migrations (base de test jetable)"
alembic upgrade head
alembic check

echo "== 2/5 Jeu de données d'exemple"
python -m app.outils.donnees_exemple --remplacer

echo "== 3/5 Style et règles de sécurité (ruff + Bandit)"
ruff check app tests alembic
ruff format --check app tests alembic

echo "== 4/5 Typage (mypy strict)"
mypy app

echo "== 5/5 Tests unitaires et d'intégration"
pytest -q -p no:cacheprovider
