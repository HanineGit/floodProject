"""Résultats d'analyse : vulnérabilité, modèles, prévisions, fenêtres critiques, projections."""

from datetime import datetime
from decimal import Decimal
from typing import Any

from geoalchemy2 import Geometry, WKBElement
from sqlalchemy import (
    CHAR,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, TSTZRANGE, Range
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, Horodatage

_NIVEAU = "niveau IN ('faible', 'modere', 'eleve')"


class IndiceVulnerabilite(Base):
    __tablename__ = "indice_vulnerabilite"
    __table_args__ = (
        UniqueConstraint("quartier_id", "version"),
        CheckConstraint("score BETWEEN 0 AND 100", name="score_borne"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    quartier_id: Mapped[int] = mapped_column(ForeignKey("quartier.id"))
    version: Mapped[str] = mapped_column(String(20))
    score: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    composantes: Mapped[dict[str, Any]] = mapped_column(JSONB)
    date_calcul: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Modele(Horodatage, Base):
    __tablename__ = "modele"
    __table_args__ = (
        UniqueConstraint("nom", "version"),
        CheckConstraint("algorithme IN ('LightGBM', 'logistique', 'seuils')", name="algorithme"),
        CheckConstraint("sha256 ~ '^[0-9a-f]{64}$'", name="sha256_format"),
        CheckConstraint("usage IN ('exposition', 'prevision')", name="usage"),
        # Un seul modèle actif par zone et par usage (section 8.9, adaptée aux deux zones ;
        # Douala a en même temps un modèle d'exposition et un modèle de prévision).
        Index(
            "uq_modele_un_actif_par_zone_et_usage",
            "zone_id",
            "usage",
            unique=True,
            postgresql_where=text("actif"),
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    zone_id: Mapped[int] = mapped_column(ForeignKey("zone.id"))
    nom: Mapped[str] = mapped_column(String(100))
    usage: Mapped[str] = mapped_column(String(20))
    version: Mapped[str] = mapped_column(String(20))
    algorithme: Mapped[str] = mapped_column(String(50))
    variables: Mapped[list[str]] = mapped_column(JSONB)
    metriques: Mapped[dict[str, Any]] = mapped_column(JSONB)
    periode_apprentissage: Mapped[Range[datetime]] = mapped_column(TSTZRANGE)
    chemin_artefact: Mapped[str] = mapped_column(Text)
    sha256: Mapped[str] = mapped_column(CHAR(64))
    actif: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))


class PrevisionRisque(Base):
    __tablename__ = "prevision_risque"
    __table_args__ = (
        # Correction : une seule prévision par quartier, émission, horizon et modèle.
        UniqueConstraint("quartier_id", "date_emission", "horizon_h", "modele_id"),
        CheckConstraint("horizon_h IN (24, 48, 72)", name="horizon"),
        CheckConstraint("probabilite BETWEEN 0 AND 1", name="probabilite_borne"),
        CheckConstraint(_NIVEAU, name="niveau"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    quartier_id: Mapped[int] = mapped_column(ForeignKey("quartier.id"))
    date_emission: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    date_cible: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    horizon_h: Mapped[int] = mapped_column(SmallInteger)
    probabilite: Mapped[Decimal] = mapped_column(Numeric(4, 3))
    niveau: Mapped[str] = mapped_column(String(10))
    facteurs: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB)
    modele_id: Mapped[int] = mapped_column(ForeignKey("modele.id"))


class FenetreCritique(Base):
    __tablename__ = "fenetre_critique"
    __table_args__ = (
        CheckConstraint("fin > debut", name="fin_apres_debut"),
        CheckConstraint(_NIVEAU, name="niveau"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    zone_id: Mapped[int] = mapped_column(ForeignKey("zone.id"), index=True)
    debut: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    fin: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    pluie_prevue_mm: Mapped[Decimal | None] = mapped_column(Numeric(7, 2))
    maree_max_m: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    niveau: Mapped[str] = mapped_column(String(10))


class Projection(Base):
    __tablename__ = "projection"
    __table_args__ = (
        UniqueConstraint("annee", "ssp", "borne", "scenario_mangrove"),
        CheckConstraint("annee IN (2020, 2030, 2050, 2070, 2100)", name="annee"),
        CheckConstraint("ssp IN ('SSP2-4.5', 'SSP5-8.5')", name="ssp"),
        CheckConstraint("borne IN ('basse', 'mediane', 'haute')", name="borne"),
        CheckConstraint("scenario_mangrove IN ('preservee', 'tendance')", name="scenario"),
        CheckConstraint("surface_ha >= 0 AND population >= 0", name="exposition_positive"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    annee: Mapped[int] = mapped_column(SmallInteger)
    ssp: Mapped[str] = mapped_column(String(10))
    borne: Mapped[str] = mapped_column(String(10))
    scenario_mangrove: Mapped[str] = mapped_column(String(20))
    montee_mer_m: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    geom: Mapped[WKBElement | None] = mapped_column(Geometry("MULTIPOLYGON", srid=4326))
    surface_ha: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    population: Mapped[int | None] = mapped_column(Integer)
