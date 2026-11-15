#!/bin/sh
# Installation de FloodScope sur un serveur Ubuntu 22.04 ou 24.04 (Azure, Google Cloud...).
# À lancer dans le dossier du dépôt cloné, après avoir déposé donnees_serveur.zip à la racine :
#   sudo sh deploiement/installer.sh floodscope.mondomaine.org
# Le domaine doit déjà pointer vers l'adresse IP du serveur (enregistrement DNS de type A).
set -eu
DOMAINE="${1:?Usage : sh deploiement/installer.sh <domaine>}"
cd "$(dirname "$0")/.."
COMPOSE="docker compose -f docker-compose.yml -f deploiement/docker-compose.prod.yml"

echo "== 1. Docker"
if ! command -v docker >/dev/null 2>&1; then
  apt-get update && apt-get install -y ca-certificates curl unzip openssl
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update && apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

echo "== 2. Données"
[ -d data/processed ] || { [ -f donnees_serveur.zip ] || { echo "Déposer donnees_serveur.zip à la racine du dépôt." >&2; exit 1; }; unzip -q donnees_serveur.zip; }

echo "== 3. Fichier .env (secrets générés, jamais ceux du poste de développement)"
if [ ! -f .env ]; then
  cp deploiement/env.production.exemple .env
  for v in POSTGRES_PASSWORD FLOOD_MIGRATOR_PASSWORD FLOOD_PIPELINE_PASSWORD FLOOD_API_PASSWORD; do
    sed -i "s|^$v=.*|$v=$(openssl rand -hex 24)|" .env
  done
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n/+=')|" .env
  chmod 600 .env
fi
sed -i "s|^DOMAINE=.*|DOMAINE=$DOMAINE|; s|^CORS_ORIGINS=.*|CORS_ORIGINS=https://$DOMAINE|; s|^ENV=.*|ENV=prod|" .env

echo "== 4. Interface (compilée dans un conteneur Node, sans rien installer sur le serveur)"
docker run --rm -v "$PWD/frontend:/app" -w /app node:20.18.0-alpine sh -c "npm ci --no-audit --no-fund && npm run build"

echo "== 5. Configuration nginx de production (celle du backend + adresse réelle du visiteur)"
rm -rf deploiement/genere/nginx-conf.d && mkdir -p deploiement/genere/nginx-conf.d
cp nginx/conf.d/*.conf deploiement/genere/nginx-conf.d/
cp deploiement/nginx/00-ip-reelle.conf deploiement/genere/nginx-conf.d/

echo "== 6. Démarrage"
$COMPOSE up -d --build db migrate api web caddy
$COMPOSE build charger pipeline

echo "== 7. Chargement des données (vérification d'abord, rien n'est écrit en cas d'écart)"
for c in "referentiel /data/interim/D10" "evenements /data/processed/evenements" "vulnerabilite /data/processed" \
         "previsions /data/processed" "projections /data/processed/projections" "references /data/processed" "pluie /data/processed"; do
  # shellcheck disable=SC2086
  if ! $COMPOSE run --rm charger $c --verifier; then echo "Vérification en échec : $c (rien n'a été écrit)" >&2; exit 1; fi
  # shellcheck disable=SC2086
  $COMPOSE run --rm charger $c
done

echo "== 8. Tâches quotidiennes : prévision à 5 h UTC, sauvegarde à 2 h UTC"
DOSSIER="$PWD"
( crontab -l 2>/dev/null | grep -v floodscope ; \
  echo "0 5 * * * cd $DOSSIER && sh deploiement/actualiser_prevision.sh >> /var/log/floodscope-prevision.log 2>&1 # floodscope" ; \
  echo "0 2 * * * cd $DOSSIER && sh deploiement/sauvegarder.sh >> /var/log/floodscope-sauvegarde.log 2>&1 # floodscope" ) | crontab -

echo
echo "FloodScope est en ligne : https://$DOMAINE"
echo "Reste à créer les comptes d'administration :"
echo "  $COMPOSE run --rm api python -m app.outils.creer_utilisateur --email <email> --role admin"
