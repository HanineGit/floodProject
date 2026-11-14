"""Projections, références d'impact et pluie journalière (document de la collecte, 1.3 et 1.4).

- projection.niveau_eau_m : pleine mer + montée (affiché avec la montée) ;
- projection_quartier : quartiers exposés par projection (quartiers_exposes.csv) ;
- projection_resume : résumé par zone (resume.json : pleine mer de référence, limites,
  scénario mangrove), servi tel quel ;
- pluie_zone : pluie journalière de la ville et jours d'inondation documentés (F-10) ;
- importer_reference() : SEULE porte d'écriture du pipeline sur reference_impact.
  Fonction SECURITY DEFINER : elle n'insère que des références « à vérifier », ne renseigne
  jamais verifie_par et ne modifie jamais une référence déjà vérifiée. Le contrôle à deux
  personnes (section 12.5) reste entier : la vérification se fait dans l'administration.

Revision ID: 0010
Revises: 0009
Create Date: 2026-11-14 21:00:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

COMPTE_IMPORT = "import-collecte@floodproject.cm"


def upgrade() -> None:
    op.add_column(
        "projection", sa.Column("niveau_eau_m", sa.Numeric(5, 2), nullable=True), schema="flood"
    )
    op.create_table(
        "projection_quartier",
        sa.Column(
            "projection_id",
            sa.BigInteger(),
            sa.ForeignKey("flood.projection.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "quartier_id", sa.BigInteger(), sa.ForeignKey("flood.quartier.id"), primary_key=True
        ),
        sa.Column("surface_ha", sa.Numeric(10, 2), nullable=False),
        sa.Column("part_surface", sa.Numeric(5, 4), nullable=False),
        sa.Column("population", sa.Integer(), nullable=True),
        sa.CheckConstraint("surface_ha >= 0", name="surface_positive"),
        sa.CheckConstraint("part_surface BETWEEN 0 AND 1", name="part_borne"),
        sa.CheckConstraint("population >= 0", name="population_positive"),
        schema="flood",
    )
    op.create_table(
        "projection_resume",
        sa.Column("zone_id", sa.BigInteger(), sa.ForeignKey("flood.zone.id"), primary_key=True),
        sa.Column("contenu", postgresql.JSONB(), nullable=False),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint("jsonb_typeof(contenu) = 'object'", name="contenu_objet"),
        schema="flood",
    )
    op.create_table(
        "pluie_zone",
        sa.Column("zone_id", sa.BigInteger(), sa.ForeignKey("flood.zone.id"), primary_key=True),
        sa.Column("jour", sa.Date(), primary_key=True),
        sa.Column("pluie_moyenne_mm", sa.Numeric(6, 2), nullable=False),
        sa.Column("pluie_max_mm", sa.Numeric(6, 2), nullable=False),
        sa.Column("episode", sa.Boolean(), nullable=False),
        sa.CheckConstraint(
            "pluie_moyenne_mm BETWEEN 0 AND 1000 AND pluie_max_mm BETWEEN 0 AND 1000",
            name="pluie_borne",
        ),
        sa.CheckConstraint("pluie_max_mm >= pluie_moyenne_mm", name="max_superieur_moyenne"),
        schema="flood",
    )

    # Compte technique auteur des références importées : inactif, mot de passe inutilisable.
    op.execute(
        sa.text(
            "INSERT INTO flood.utilisateur (email, hash_mot_de_passe, role, actif) "
            "VALUES (:e, '!', 'analyste', false) ON CONFLICT (email) DO NOTHING"
        ).bindparams(e=COMPTE_IMPORT)
    )
    op.execute(
        """
        CREATE FUNCTION flood.importer_reference(
            p_evenement_id bigint, p_quartier_id bigint, p_quartier_texte text,
            p_type_impact text, p_nb_menages integer, p_nb_deces integer,
            p_source text, p_url text, p_date_consultation date
        ) RETURNS text
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = flood, pg_temp AS $$
        DECLARE
            v_auteur bigint;
            v_id bigint;
            v_verifiee boolean;
        BEGIN
            SELECT id INTO STRICT v_auteur FROM utilisateur WHERE email = 'import-collecte@floodproject.cm';
            SELECT id, verifie_par IS NOT NULL INTO v_id, v_verifiee FROM reference_impact
             WHERE url = p_url AND quartier_texte = p_quartier_texte
               AND type_impact IS NOT DISTINCT FROM p_type_impact
               AND evenement_id IS NOT DISTINCT FROM p_evenement_id
             FOR UPDATE;
            IF v_id IS NULL THEN
                INSERT INTO reference_impact (evenement_id, quartier_id, quartier_texte,
                    type_impact, nb_menages, nb_deces, source, url, date_consultation, saisi_par)
                VALUES (p_evenement_id, p_quartier_id, p_quartier_texte, p_type_impact,
                    p_nb_menages, p_nb_deces, p_source, p_url, p_date_consultation, v_auteur);
                RETURN 'ajoutee';
            ELSIF v_verifiee THEN
                RETURN 'deja_verifiee';  -- jamais modifiée par un import
            ELSE
                UPDATE reference_impact SET quartier_id = p_quartier_id,
                    nb_menages = p_nb_menages, nb_deces = p_nb_deces, source = p_source,
                    date_consultation = p_date_consultation
                 WHERE id = v_id;
                RETURN 'mise_a_jour';
            END IF;
        END $$;
        """
    )
    op.execute(
        "REVOKE ALL ON FUNCTION flood.importer_reference("
        "bigint, bigint, text, text, integer, integer, text, text, date) FROM PUBLIC"
    )
    op.execute(
        "GRANT EXECUTE ON FUNCTION flood.importer_reference("
        "bigint, bigint, text, text, integer, integer, text, text, date) TO flood_pipeline"
    )


def downgrade() -> None:
    op.execute(
        "DROP FUNCTION flood.importer_reference("
        "bigint, bigint, text, text, integer, integer, text, text, date)"
    )
    op.drop_table("pluie_zone", schema="flood")
    op.drop_table("projection_resume", schema="flood")
    op.drop_table("projection_quartier", schema="flood")
    op.drop_column("projection", "niveau_eau_m", schema="flood")
    # Le compte technique reste : il peut figurer dans le journal d'audit (ajout seul).
