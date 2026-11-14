#!/bin/bash
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v migrator_pw="$FLOOD_MIGRATOR_PASSWORD" \
  -v pipeline_pw="$FLOOD_PIPELINE_PASSWORD" \
  -v api_pw="$FLOOD_API_PASSWORD" <<'EOSQL'
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE ROLE flood_migrator LOGIN PASSWORD :'migrator_pw';
CREATE ROLE flood_pipeline LOGIN PASSWORD :'pipeline_pw';
CREATE ROLE flood_api      LOGIN PASSWORD :'api_pw';

REVOKE ALL ON DATABASE flood FROM PUBLIC;
GRANT CONNECT ON DATABASE flood TO flood_migrator, flood_pipeline, flood_api;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA flood AUTHORIZATION flood_migrator;
GRANT USAGE ON SCHEMA flood TO flood_pipeline, flood_api;

-- Droits par défaut sur les tables que créera Alembic (flood_migrator)
ALTER DEFAULT PRIVILEGES FOR ROLE flood_migrator IN SCHEMA flood
  GRANT SELECT ON TABLES TO flood_api, flood_pipeline;
ALTER DEFAULT PRIVILEGES FOR ROLE flood_migrator IN SCHEMA flood
  GRANT INSERT, UPDATE, DELETE ON TABLES TO flood_pipeline;
ALTER DEFAULT PRIVILEGES FOR ROLE flood_migrator IN SCHEMA flood
  GRANT USAGE, SELECT ON SEQUENCES TO flood_pipeline, flood_api;

ALTER ROLE flood_migrator SET search_path = flood, public;
ALTER ROLE flood_pipeline SET search_path = flood, public;
ALTER ROLE flood_api      SET search_path = flood, public;
EOSQL
