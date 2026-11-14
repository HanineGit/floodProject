"""Authentification et administration (lot 2, sections 10.3 et 12.7).

- journal_audit : actions reutilisation_jeton (vol de jeton détecté) et verification.
- pipeline_run : statut en_attente pour les étapes demandées depuis l'administration ;
  version_code connue seulement au lancement par le pipeline.

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-14 11:04:44.424484+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


ACTIONS_AVANT = (
    "'connexion', 'echec_connexion', 'verrouillage', 'deconnexion', "
    "'creation', 'modification', 'suppression', 'declenchement'"
)
ACTIONS_APRES = (
    "'connexion', 'echec_connexion', 'verrouillage', 'deconnexion', 'reutilisation_jeton', "
    "'creation', 'modification', 'verification', 'suppression', 'declenchement'"
)


def _contrainte(table: str, nom: str, condition: str) -> None:
    op.drop_constraint(op.f(f"ck_{table}_{nom}"), table, schema="flood", type_="check")
    op.create_check_constraint(nom, table, condition, schema="flood")


def upgrade() -> None:
    _contrainte("journal_audit", "action", f"action IN ({ACTIONS_APRES})")
    _contrainte("pipeline_run", "statut", "statut IN ('en_attente', 'en_cours', 'succes', 'echec')")
    op.alter_column(
        "pipeline_run",
        "version_code",
        existing_type=sa.CHAR(length=40),
        nullable=True,
        schema="flood",
    )
    op.create_check_constraint(
        "version_code_requise",
        "pipeline_run",
        "statut = 'en_attente' OR version_code IS NOT NULL",
        schema="flood",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_pipeline_run_version_code_requise"), "pipeline_run", schema="flood", type_="check"
    )
    op.execute("DELETE FROM flood.pipeline_run WHERE version_code IS NULL")
    op.alter_column(
        "pipeline_run",
        "version_code",
        existing_type=sa.CHAR(length=40),
        nullable=False,
        schema="flood",
    )
    _contrainte("pipeline_run", "statut", "statut IN ('en_cours', 'succes', 'echec')")
    _contrainte("journal_audit", "action", f"action IN ({ACTIONS_AVANT})")
