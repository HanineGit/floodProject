"""Chargement des épisodes radar livrés par la collecte (document du 14/11, section 1.2).

- evenement_inondation.code_collecte (ex. « EXN-20241018 ») : clé de mise à jour du chargeur,
  unique ; NULL pour les épisodes créés depuis l'administration ;
- acquisition.sha256 facultatif : les granules NISAR sont lus à distance (adresse https),
  il n'existe pas de copie locale à empreinter. Le format reste contrôlé quand il est fourni.

Revision ID: 0009
Revises: 0008
Create Date: 2026-11-14 20:40:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "evenement_inondation",
        sa.Column("code_collecte", sa.String(40), nullable=True),
        schema="flood",
    )
    op.create_unique_constraint(
        op.f("uq_evenement_inondation_code_collecte"),
        "evenement_inondation",
        ["code_collecte"],
        schema="flood",
    )
    op.alter_column("acquisition", "sha256", nullable=True, schema="flood")


def downgrade() -> None:
    op.execute("DELETE FROM flood.acquisition WHERE sha256 IS NULL")
    op.alter_column("acquisition", "sha256", nullable=False, schema="flood")
    op.drop_constraint(
        op.f("uq_evenement_inondation_code_collecte"),
        "evenement_inondation",
        schema="flood",
        type_="unique",
    )
    op.drop_column("evenement_inondation", "code_collecte", schema="flood")
