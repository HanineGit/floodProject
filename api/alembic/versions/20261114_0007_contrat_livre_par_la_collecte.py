"""Ajustements au contrat livré par la collecte (document du 14/11).

- zone EXN étendue au sud jusqu'à 9,95 N : la crue de Yagoua s'étend au sud de la ville
  (sinon 318 polygones sur 877 seraient refusés par les chargeurs) ;
- modele.usage (exposition | prevision) : Douala a deux modèles actifs en même temps
  (vulnérabilité et prévision) ; un seul modèle actif par zone ET par usage ;
- projections : années 2020 (référence « aujourd'hui ») et 2070 ;
- références d'impact : type « menages_touches ».

La migration 0004 n'est pas modifiée : une base déjà migrée ne la rejouerait pas.

Revision ID: 0007
Revises: 0006
Create Date: 2026-11-14 19:45:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

EXN_NOUVELLE = "POLYGON((14.60 9.95, 15.60 9.95, 15.60 12.20, 14.60 12.20, 14.60 9.95))"
EXN_ANCIENNE = "POLYGON((14.60 10.20, 15.60 10.20, 15.60 12.20, 14.60 12.20, 14.60 10.20))"


def _emprise_exn(wkt: str) -> None:
    op.execute(
        sa.text(
            "UPDATE flood.zone SET emprise = ST_GeomFromText(:w, 4326) WHERE code = 'EXN'"
        ).bindparams(w=wkt)
    )


def _remplacer_check(table: str, nom: str, condition: str) -> None:
    op.drop_constraint(op.f(f"ck_{table}_{nom}"), table, schema="flood", type_="check")
    op.create_check_constraint(nom, table, condition, schema="flood")


def upgrade() -> None:
    _emprise_exn(EXN_NOUVELLE)

    # Modèles existants : tous des modèles de prévision.
    op.add_column(
        "modele",
        sa.Column("usage", sa.String(20), nullable=False, server_default="prevision"),
        schema="flood",
    )
    op.alter_column("modele", "usage", server_default=None, schema="flood")
    op.create_check_constraint(
        "usage", "modele", "usage IN ('exposition', 'prevision')", schema="flood"
    )
    op.drop_index("uq_modele_un_actif_par_zone", table_name="modele", schema="flood")
    op.create_index(
        "uq_modele_un_actif_par_zone_et_usage",
        "modele",
        ["zone_id", "usage"],
        unique=True,
        schema="flood",
        postgresql_where=sa.text("actif"),
    )

    _remplacer_check("projection", "annee", "annee IN (2020, 2030, 2050, 2070, 2100)")
    _remplacer_check(
        "reference_impact",
        "type_impact",
        "type_impact IN ('inondation', 'deces', 'deplacement', 'menages_touches')",
    )


def downgrade() -> None:
    _remplacer_check(
        "reference_impact", "type_impact", "type_impact IN ('inondation', 'deces', 'deplacement')"
    )
    _remplacer_check("projection", "annee", "annee IN (2030, 2050, 2100)")
    op.drop_index("uq_modele_un_actif_par_zone_et_usage", table_name="modele", schema="flood")
    op.create_index(
        "uq_modele_un_actif_par_zone",
        "modele",
        ["zone_id"],
        unique=True,
        schema="flood",
        postgresql_where=sa.text("actif"),
    )
    op.drop_constraint(op.f("ck_modele_usage"), "modele", schema="flood", type_="check")
    op.drop_column("modele", "usage", schema="flood")
    _emprise_exn(EXN_ANCIENNE)
