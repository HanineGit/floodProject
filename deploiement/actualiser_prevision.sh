#!/bin/sh
# Prévision du jour : météo et marée fraîches, calcul, puis chargement. Lancé chaque matin par cron.
# L'étape « forecast » seule réutiliserait la dernière météo téléchargée : il faut d'abord ingest D11 D12.
set -eu
cd "$(dirname "$0")/.."
COMPOSE="docker compose -f docker-compose.yml -f deploiement/docker-compose.prod.yml"
date -u
$COMPOSE --profile pipeline run --rm pipeline ingest D11 D12
$COMPOSE --profile pipeline run --rm pipeline forecast
$COMPOSE run --rm charger previsions /data/processed
