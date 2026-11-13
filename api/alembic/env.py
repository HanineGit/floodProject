"""Migrations exécutées avec le rôle flood_migrator, propriétaire du schéma (section 12.6)."""

import os
from logging.config import fileConfig

from alembic import context
from geoalchemy2 import alembic_helpers
from sqlalchemy import create_engine, pool

import app.db.models  # noqa: F401  (enregistre toutes les tables)
from app.db.base import SCHEMA, Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

URL = os.environ.get("MIGRATOR_DATABASE_URL")
if not URL:
    raise RuntimeError("MIGRATOR_DATABASE_URL est requis pour exécuter les migrations")


def inclure_nom(nom: str | None, type_: str, _parent: object) -> bool:
    # On ne gère que le schéma flood : les tables de PostGIS, dans public, sont ignorées.
    return nom == SCHEMA if type_ == "schema" else True


def executer_migrations() -> None:
    # Toutes les opérations nomment explicitement le schéma flood : on fixe public comme
    # schéma par défaut de la connexion pour que la comparaison d'Alembic soit sans ambiguïté.
    moteur = create_engine(
        URL, poolclass=pool.NullPool, connect_args={"options": "-c search_path=public"}
    )
    with moteur.connect() as connexion:
        context.configure(
            connection=connexion,
            target_metadata=Base.metadata,
            include_schemas=True,
            include_name=inclure_nom,
            include_object=alembic_helpers.include_object,
            process_revision_directives=alembic_helpers.writer,
            render_item=alembic_helpers.render_item,
            version_table_schema=SCHEMA,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    raise RuntimeError("Le mode hors ligne n'est pas utilisé : lancer alembic upgrade head")
executer_migrations()
