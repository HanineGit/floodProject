"""Épisodes d'inondation, cartes, statistiques par quartier, références d'impact."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from geoalchemy2 import Geometry, WKBElement
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, Horodatage


class EvenementInondation(Horodatage, Base):
    __tablename__ = "evenement_inondation"
    __table_args__ = (
        CheckConstraint("statut IN ('brouillon', 'valide', 'archive')", name="statut"),
        CheckConstraint("date_fin IS NULL OR date_fin >= date_debut", name="dates"),
        *(
            CheckConstraint(f"{c} IS NULL OR jsonb_typeof({c}) = 'object'", name=f"{c}_objet")
            for c in ("surfaces_ha", "validation_carte", "comparaison_capteurs")
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    zone_id: Mapped[int] = mapped_column(ForeignKey("zone.id"), index=True)
    nom: Mapped[str] = mapped_column(String(150))
    date_debut: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    date_fin: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    pluie_24h_mm: Mapped[Decimal | None] = mapped_column(Numeric(7, 2))
    pluie_72h_mm: Mapped[Decimal | None] = mapped_column(Numeric(7, 2))
    surface_inondee_ha: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    statut: Mapped[str] = mapped_column(String(20), server_default=text("'brouillon'"))
    description: Mapped[str | None] = mapped_column(Text)
    # Clé du chargeur (ex. « EXN-20241018 ») ; NULL pour un épisode créé dans l'administration.
    code_collecte: Mapped[str | None] = mapped_column(String(40), unique=True)
    # evenement.json (collecte) : capteur, comparaison à la carte officielle, contrôle croisé.
    capteur: Mapped[str | None] = mapped_column(String(30))
    reference_sans_crue: Mapped[date | None] = mapped_column(Date)
    surfaces_ha: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    validation_carte: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    comparaison_capteurs: Mapped[dict[str, Any] | None] = mapped_column(JSONB)


class CarteInondation(Horodatage, Base):
    __tablename__ = "carte_inondation"
    __table_args__ = (
        Index("ix_carte_inondation_episode_date", "evenement_id", "date_observation"),
        CheckConstraint(
            "methode IN ('DSWX', 'LOG_RATIO', 'VEG_INONDEE', 'FUSION')", name="methode"
        ),
        CheckConstraint("confiance_moyenne BETWEEN 0 AND 100", name="confiance_borne"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    evenement_id: Mapped[int] = mapped_column(ForeignKey("evenement_inondation.id"), index=True)
    methode: Mapped[str] = mapped_column(String(20))
    # Un épisode peut avoir plusieurs cartes dans le temps (ex. septembre puis octobre 2024).
    date_observation: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    chemin_raster: Mapped[str] = mapped_column(Text)
    geom: Mapped[WKBElement | None] = mapped_column(Geometry("MULTIPOLYGON", srid=4326))
    surface_ha: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    confiance_moyenne: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    run_id: Mapped[uuid.UUID | None] = mapped_column(UUID, ForeignKey("pipeline_run.id"))


class CarteInondationAcquisition(Base):
    """Remplace la colonne acquisitions bigint[] : l'intégrité référentielle est garantie."""

    __tablename__ = "carte_inondation_acquisition"

    carte_id: Mapped[int] = mapped_column(
        ForeignKey("carte_inondation.id", ondelete="CASCADE"), primary_key=True
    )
    acquisition_id: Mapped[int] = mapped_column(ForeignKey("acquisition.id"), primary_key=True)


class StatQuartierEvenement(Horodatage, Base):
    __tablename__ = "stat_quartier_evenement"
    __table_args__ = (
        UniqueConstraint("evenement_id", "quartier_id"),
        CheckConstraint("surface_inondee_ha >= 0", name="surface_positive"),
        CheckConstraint("pct_inonde BETWEEN 0 AND 100", name="pct_borne"),
        CheckConstraint("population_exposee >= 0", name="population_positive"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    evenement_id: Mapped[int] = mapped_column(ForeignKey("evenement_inondation.id"))
    quartier_id: Mapped[int] = mapped_column(ForeignKey("quartier.id"), index=True)
    surface_inondee_ha: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    pct_inonde: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    population_exposee: Mapped[int | None] = mapped_column(Integer)
    cite_par_reference: Mapped[bool | None] = mapped_column(Boolean)


class ReferenceImpact(Horodatage, Base):
    __tablename__ = "reference_impact"
    __table_args__ = (
        CheckConstraint(
            "type_impact IN ('inondation', 'deces', 'deplacement', 'menages_touches')",
            name="type_impact",
        ),
        CheckConstraint("nb_menages >= 0 AND nb_deces >= 0", name="bilans_positifs"),
        # Seuls des liens http(s) : empêche un lien javascript: affiché dans l'application.
        CheckConstraint("url ~* '^https?://'", name="url_http"),
        # Contrôle à deux personnes (D14, section 12.5).
        CheckConstraint("verifie_par IS NULL OR verifie_par <> saisi_par", name="deux_personnes"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    evenement_id: Mapped[int | None] = mapped_column(
        ForeignKey("evenement_inondation.id"), index=True
    )
    quartier_id: Mapped[int | None] = mapped_column(ForeignKey("quartier.id"))
    quartier_texte: Mapped[str] = mapped_column(String(150))
    type_impact: Mapped[str | None] = mapped_column(String(50))
    nb_menages: Mapped[int | None] = mapped_column(Integer)
    nb_deces: Mapped[int | None] = mapped_column(Integer)
    source: Mapped[str] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text)
    date_consultation: Mapped[date | None] = mapped_column(Date)
    saisi_par: Mapped[int] = mapped_column(ForeignKey("utilisateur.id"))
    verifie_par: Mapped[int | None] = mapped_column(ForeignKey("utilisateur.id"))


class ImageEvenement(Horodatage, Base):
    """Images avant/après servies par nginx (route /evenements/{id}/images, section 10.2).

    Ajout au modèle de la section 9 : la route existe dans le CDC mais aucune table ne
    portait les chemins et emprises des images.
    """

    __tablename__ = "image_evenement"
    __table_args__ = (
        UniqueConstraint("evenement_id", "moment"),
        CheckConstraint("moment IN ('avant', 'apres')", name="moment"),
        # Chemin relatif sous /static : pas de schéma d'URL, pas de remontée de dossier.
        CheckConstraint(
            "chemin_web ~ '^[A-Za-z0-9_/.-]+\\.(png|jpg|webp)$' AND chemin_web !~ '\\.\\.'",
            name="chemin_sur",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    evenement_id: Mapped[int] = mapped_column(ForeignKey("evenement_inondation.id"))
    moment: Mapped[str] = mapped_column(String(5))
    chemin_web: Mapped[str] = mapped_column(Text)
    emprise: Mapped[WKBElement] = mapped_column(Geometry("POLYGON", srid=4326), nullable=False)
    date_acquisition: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    acquisition_id: Mapped[int | None] = mapped_column(ForeignKey("acquisition.id"))
