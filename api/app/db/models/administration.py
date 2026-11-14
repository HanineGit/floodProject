"""Administration : comptes, jetons, journal d'audit, exécutions du pipeline."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    CHAR,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    SmallInteger,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import CITEXT, INET, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, Horodatage


class Utilisateur(Horodatage, Base):
    __tablename__ = "utilisateur"
    __table_args__ = (
        CheckConstraint("role IN ('admin', 'analyste')", name="role"),
        CheckConstraint("echecs_connexion >= 0", name="echecs_positifs"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    email: Mapped[str] = mapped_column(CITEXT, unique=True)
    hash_mot_de_passe: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(15))
    actif: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    echecs_connexion: Mapped[int] = mapped_column(SmallInteger, server_default=text("0"))
    verrouille_jusqu_a: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    derniere_connexion: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class JetonRafraichissement(Base):
    __tablename__ = "jeton_rafraichissement"
    __table_args__ = (CheckConstraint("empreinte_jeton ~ '^[0-9a-f]{64}$'", name="empreinte"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateur.id", ondelete="CASCADE"), index=True
    )
    empreinte_jeton: Mapped[str] = mapped_column(CHAR(64), unique=True)
    expire_le: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoque: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class JournalAudit(Base):
    """Ajout seul : aucun rôle ne peut modifier ni supprimer une ligne (trigger + droits)."""

    __tablename__ = "journal_audit"
    __table_args__ = (
        CheckConstraint(
            "action IN ('connexion', 'echec_connexion', 'verrouillage', 'deconnexion', "
            "'reutilisation_jeton', 'creation', 'modification', 'verification', 'suppression', "
            "'declenchement')",
            name="action",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    horodatage: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    utilisateur_id: Mapped[int | None] = mapped_column(ForeignKey("utilisateur.id"))
    action: Mapped[str] = mapped_column(String(50))
    ressource: Mapped[str | None] = mapped_column(String(100))
    details: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    adresse_ip: Mapped[str | None] = mapped_column(INET)


class PipelineRun(Base):
    __tablename__ = "pipeline_run"
    __table_args__ = (
        # en_attente : demandé depuis l'administration, exécuté ensuite par le pipeline.
        CheckConstraint("statut IN ('en_attente', 'en_cours', 'succes', 'echec')", name="statut"),
        CheckConstraint("version_code ~ '^[0-9a-f]{40}$'", name="version_code_format"),
        CheckConstraint(
            "statut = 'en_attente' OR version_code IS NOT NULL", name="version_code_requise"
        ),
        CheckConstraint("fin IS NULL OR fin >= debut", name="fin_apres_debut"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, server_default=text("gen_random_uuid()")
    )
    etape: Mapped[str] = mapped_column(String(30))
    statut: Mapped[str] = mapped_column(String(15))
    debut: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    fin: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    parametres: Mapped[dict[str, Any]] = mapped_column(JSONB)
    version_code: Mapped[str | None] = mapped_column(CHAR(40))
    declenche_par: Mapped[int | None] = mapped_column(ForeignKey("utilisateur.id"))
