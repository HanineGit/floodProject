#!/bin/sh
# Calcul d'une étape par la collecte, puis chargement de ses résultats en base.
#   ./scripts/actualiser.sh                 prévision (forecast), par défaut
#   ./scripts/actualiser.sh tout            tout le pipeline, puis les 7 chargeurs
#   ./scripts/actualiser.sh forecast --sans-calcul   chargement seul
# Les demandes « en attente » de l'administration pour cette étape sont closes au passage.
set -eu
ETAPE="${1:-forecast}"
case "$ETAPE" in
  tout|ingest|preprocess|detect|floodmap|aggregate|vulnerability|tide|model|forecast|project|publish) ;;
  *) echo "Étape inconnue : $ETAPE" >&2; exit 2 ;;
esac
if [ "${2:-}" != "--sans-calcul" ]; then
  echo "== Calcul : pipeline $ETAPE (image de la collecte)"
  docker compose --profile pipeline run --rm pipeline "$ETAPE" \
    || { echo "Le calcul a échoué : rien n'a été chargé." >&2; exit 1; }
fi
echo "== Chargement des résultats en base"
exec docker compose run --rm charger etape "$ETAPE"
