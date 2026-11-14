"""Zones d'étude : Douala (prévoir, projeter) et Extrême-Nord (observer, prévoir).

Décision d'équipe du 13/11 : le radar ne capte pas les crues éclair de Douala ; le module
Observer porte sur les crues du Logone. Les données existantes sont rattachées à Douala.

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-13 21:53:01.872356+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from geoalchemy2 import Geometry
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


ZONES = [
    {
        "code": "DLA",
        "nom": "Douala",
        "wkt": "POLYGON((9.60 3.95, 9.85 3.95, 9.85 4.15, 9.60 4.15, 9.60 3.95))",
        "modules": ["prevoir", "projeter"],
        "description": "Crues éclair urbaines, marée et montée du niveau de la mer.",
    },
    {
        "code": "EXN",
        "nom": "Extrême-Nord - couloir du Logone",
        "wkt": "POLYGON((14.60 10.20, 15.60 10.20, 15.60 12.20, 14.60 12.20, 14.60 10.20))",
        "modules": ["observer", "prevoir"],
        "description": "Crues du Logone (Yagoua - Kousséri), persistantes et visibles au radar.",
    },
]
TABLES_RATTACHEES = ("arrondissement", "evenement_inondation", "fenetre_critique", "modele")


def upgrade() -> None:
    op.create_geospatial_table(
        "zone",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("code", sa.String(length=3), nullable=False),
        sa.Column("nom", sa.String(length=100), nullable=False),
        sa.Column(
            "emprise",
            Geometry(geometry_type="POLYGON", srid=4326, spatial_index=False, nullable=False),
            nullable=False,
        ),
        sa.Column("modules", postgresql.ARRAY(sa.String(length=10)), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "cardinality(modules) > 0 AND modules <@ ARRAY['observer', 'prevoir', 'projeter']::varchar[]",
            name=op.f("ck_zone_modules_valides"),
        ),
        sa.CheckConstraint("code ~ '^[A-Z]{3}$'", name=op.f("ck_zone_code_format")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_zone")),
        sa.UniqueConstraint("code", name=op.f("uq_zone_code")),
        schema="flood",
    )
    op.create_geospatial_index(
        "idx_zone_emprise",
        "zone",
        ["emprise"],
        unique=False,
        schema="flood",
        postgresql_using="gist",
        postgresql_ops={},
    )
    op.execute(
        "CREATE TRIGGER trg_zone_updated_at BEFORE UPDATE ON flood.zone "
        "FOR EACH ROW EXECUTE FUNCTION flood.maj_updated_at();"
    )
    for z in ZONES:
        op.execute(
            sa.text(
                "INSERT INTO flood.zone (code, nom, emprise, modules, description) VALUES "
                "(:code, :nom, ST_GeomFromText(:wkt, 4326), CAST(:modules AS varchar[]), :description)"
            ).bindparams(**{**z, "modules": "{" + ",".join(z["modules"]) + "}"})
        )

    # Colonne ajoutée nullable, données existantes rattachées à Douala, puis NOT NULL.
    for table in TABLES_RATTACHEES:
        op.add_column(table, sa.Column("zone_id", sa.BigInteger(), nullable=True), schema="flood")
        op.execute(
            f"UPDATE flood.{table} SET zone_id = (SELECT id FROM flood.zone WHERE code = 'DLA')"  # noqa: S608 (tables constantes)
        )
        op.alter_column(table, "zone_id", nullable=False, schema="flood")
        op.create_foreign_key(
            op.f(f"fk_{table}_zone_id_zone"),
            table,
            "zone",
            ["zone_id"],
            ["id"],
            source_schema="flood",
            referent_schema="flood",
        )
        if table != "modele":
            op.create_index(op.f(f"ix_{table}_zone_id"), table, ["zone_id"], schema="flood")

    op.drop_index("uq_modele_un_seul_actif", table_name="modele", schema="flood")
    op.create_index(
        "uq_modele_un_actif_par_zone",
        "modele",
        ["zone_id"],
        unique=True,
        schema="flood",
        postgresql_where=sa.text("actif"),
    )


def downgrade() -> None:
    op.drop_index("uq_modele_un_actif_par_zone", table_name="modele", schema="flood")
    op.create_index(
        "uq_modele_un_seul_actif",
        "modele",
        ["actif"],
        unique=True,
        schema="flood",
        postgresql_where=sa.text("actif"),
    )
    for table in TABLES_RATTACHEES:
        op.drop_constraint(
            op.f(f"fk_{table}_zone_id_zone"), table, schema="flood", type_="foreignkey"
        )
        if table != "modele":
            op.drop_index(op.f(f"ix_{table}_zone_id"), table_name=table, schema="flood")
        op.drop_column(table, "zone_id", schema="flood")
    op.execute("DROP TRIGGER trg_zone_updated_at ON flood.zone;")
    op.drop_geospatial_index(
        "idx_zone_emprise",
        table_name="zone",
        schema="flood",
        postgresql_using="gist",
        column_name="emprise",
    )
    op.drop_geospatial_table("zone", schema="flood")
