"""Sources de données de référence (CDC 6.3 + ESA WorldCover) insérées par migration.

Jusqu'ici, seul le jeu d'exemple les insérait : une base de production neuve n'en avait aucune
et le chargement des acquisitions radar échouait (source_id obligatoire). Ce sont des données
de référence, au même titre que les zones : elles appartiennent au schéma.

Insertion idempotente (mise à jour si la source existe déjà). La liste reste définie à un seul
endroit : app/outils/sources.py.

Revision ID: 0011
Revises: 0010
Create Date: 2026-11-18 08:40:00+00:00
"""

from collections.abc import Sequence

from alembic import op

from app.outils.sources import charger_sources

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    charger_sources(op.get_bind())


def downgrade() -> None:
    # Rien à retirer : les sources sont référencées par les données (acquisitions…).
    pass
