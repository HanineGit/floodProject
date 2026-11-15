"""Validation des épisodes radar (document de la collecte du 14/11, point 2.10.4).

evenement.json fournit, par épisode :
- validation : comparaison avec la carte officielle Copernicus EMS (précision, rappel, F1,
  IoU, surfaces) ; null pour les épisodes NISAR de 2026 (pas de carte officielle) ;
- pour NISAR : capteur, image de référence sans crue, surfaces par type d'eau et contrôle
  croisé avec la carte OPERA DSWx la plus proche (ce n'est pas une validation).

Revision ID: 0008
Revises: 0007
Create Date: 2026-11-14 20:10:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OBJETS_JSON = ("surfaces_ha", "validation_carte", "comparaison_capteurs")


def upgrade() -> None:
    op.add_column(
        "evenement_inondation", sa.Column("capteur", sa.String(30), nullable=True), schema="flood"
    )
    op.add_column(
        "evenement_inondation",
        sa.Column("reference_sans_crue", sa.Date(), nullable=True),
        schema="flood",
    )
    for colonne in OBJETS_JSON:
        op.add_column(
            "evenement_inondation",
            sa.Column(colonne, postgresql.JSONB(), nullable=True),
            schema="flood",
        )
        op.create_check_constraint(
            f"{colonne}_objet",
            "evenement_inondation",
            f"{colonne} IS NULL OR jsonb_typeof({colonne}) = 'object'",
            schema="flood",
        )


def downgrade() -> None:
    for colonne in reversed(OBJETS_JSON):
        op.drop_constraint(
            op.f(f"ck_evenement_inondation_{colonne}_objet"),
            "evenement_inondation",
            schema="flood",
            type_="check",
        )
        op.drop_column("evenement_inondation", colonne, schema="flood")
    op.drop_column("evenement_inondation", "reference_sans_crue", schema="flood")
    op.drop_column("evenement_inondation", "capteur", schema="flood")
