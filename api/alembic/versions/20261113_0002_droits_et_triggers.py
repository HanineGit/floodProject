"""Droits par rôle, journal d'audit en ajout seul, maintien de updated_at.

Section 12.6 : chaque rôle n'a que les droits nécessaires. Les droits par défaut posés par
db/init/01_roles.sh donnent SELECT à flood_api et l'écriture à flood_pipeline ; cette migration
ajoute les écritures limitées de l'API et retire au pipeline l'accès aux tables d'administration.

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-13
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES_HORODATEES = [
    "source_donnee",
    "arrondissement",
    "quartier",
    "acquisition",
    "utilisateur",
    "evenement_inondation",
    "carte_inondation",
    "stat_quartier_evenement",
    "reference_impact",
    "modele",
]


def upgrade() -> None:
    # 1. updated_at maintenu par la base, quel que soit le client (ORM, COPY, SQL).
    op.execute(
        """
        CREATE FUNCTION flood.maj_updated_at() RETURNS trigger
        LANGUAGE plpgsql AS $$
        BEGIN
            NEW.updated_at := now();
            RETURN NEW;
        END $$;
        """
    )
    for table in TABLES_HORODATEES:
        op.execute(
            f"CREATE TRIGGER trg_{table}_updated_at BEFORE UPDATE ON flood.{table} "
            "FOR EACH ROW EXECUTE FUNCTION flood.maj_updated_at();"
        )

    # 2. Journal d'audit en ajout seul, y compris pour le propriétaire du schéma.
    op.execute(
        """
        CREATE FUNCTION flood.interdire_modification_audit() RETURNS trigger
        LANGUAGE plpgsql AS $$
        BEGIN
            RAISE EXCEPTION 'journal_audit est en ajout seul (%)', TG_OP
                USING ERRCODE = 'insufficient_privilege';
        END $$;
        """
    )
    op.execute(
        "CREATE TRIGGER trg_journal_audit_ajout_seul BEFORE UPDATE OR DELETE "
        "ON flood.journal_audit FOR EACH ROW "
        "EXECUTE FUNCTION flood.interdire_modification_audit();"
    )
    op.execute(
        "CREATE TRIGGER trg_journal_audit_pas_de_truncate BEFORE TRUNCATE "
        "ON flood.journal_audit FOR EACH STATEMENT "
        "EXECUTE FUNCTION flood.interdire_modification_audit();"
    )

    # 3. flood_api : lecture partout (droit par défaut) + écritures limitées à l'administration.
    op.execute(
        "GRANT INSERT, UPDATE ON flood.utilisateur, flood.jeton_rafraichissement, "
        "flood.evenement_inondation, flood.reference_impact TO flood_api;"
    )
    op.execute("GRANT INSERT ON flood.journal_audit, flood.pipeline_run TO flood_api;")

    # 4. flood_pipeline : aucun accès aux comptes ni au journal, pas d'écriture sur les
    #    références d'impact saisies et vérifiées à la main (empoisonnement, section 12.5).
    op.execute(
        "REVOKE ALL ON flood.utilisateur, flood.jeton_rafraichissement, flood.journal_audit "
        "FROM flood_pipeline;"
    )
    op.execute("REVOKE INSERT, UPDATE, DELETE ON flood.reference_impact FROM flood_pipeline;")


def downgrade() -> None:
    op.execute("GRANT INSERT, UPDATE, DELETE ON flood.reference_impact TO flood_pipeline;")
    op.execute(
        "GRANT SELECT ON flood.utilisateur, flood.jeton_rafraichissement, flood.journal_audit "
        "TO flood_pipeline;"
    )
    op.execute(
        "GRANT INSERT, UPDATE, DELETE ON flood.utilisateur, flood.jeton_rafraichissement, "
        "flood.journal_audit TO flood_pipeline;"
    )
    op.execute("REVOKE INSERT ON flood.journal_audit, flood.pipeline_run FROM flood_api;")
    op.execute(
        "REVOKE INSERT, UPDATE ON flood.utilisateur, flood.jeton_rafraichissement, "
        "flood.evenement_inondation, flood.reference_impact FROM flood_api;"
    )
    op.execute("DROP TRIGGER trg_journal_audit_pas_de_truncate ON flood.journal_audit;")
    op.execute("DROP TRIGGER trg_journal_audit_ajout_seul ON flood.journal_audit;")
    op.execute("DROP FUNCTION flood.interdire_modification_audit();")
    for table in TABLES_HORODATEES:
        op.execute(f"DROP TRIGGER trg_{table}_updated_at ON flood.{table};")
    op.execute("DROP FUNCTION flood.maj_updated_at();")
