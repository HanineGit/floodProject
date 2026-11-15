#!/bin/sh
# Sauvegarde quotidienne de la base (comptes, références vérifiées, journal compris). 14 jours conservés.
set -eu
cd "$(dirname "$0")/.."
DEST=/var/backups/floodscope
mkdir -p "$DEST"
docker compose -f docker-compose.yml -f deploiement/docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d flood -Fc' > "$DEST/flood_$(date -u +%Y%m%d).dump"
find "$DEST" -name 'flood_*.dump' -mtime +14 -delete
ls -la "$DEST" | tail -3
