"""Données d'entrée : acquisitions satellitaires, séries de pluie et de marée."""

from datetime import datetime
from decimal import Decimal

from geoalchemy2 import Geometry, WKBElement
from sqlalchemy import (
    CHAR,
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, Horodatage


class Acquisition(Horodatage, Base):
    __tablename__ = "acquisition"
    __table_args__ = (
        CheckConstraint("capteur IN ('NISAR', 'S1A', 'S1B', 'S1C', 'S1D')", name="capteur"),
        CheckConstraint("produit IN ('GCOV', 'DSWx-S1', 'RTC-S1', 'GRD')", name="produit"),
        CheckConstraint("direction IN ('ascendante', 'descendante')", name="direction"),
        CheckConstraint("sha256 ~ '^[0-9a-f]{64}$'", name="sha256_format"),
        CheckConstraint("taux_valide BETWEEN 0 AND 1", name="taux_valide_borne"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("source_donnee.id"))
    capteur: Mapped[str] = mapped_column(String(20))
    produit: Mapped[str] = mapped_column(String(50))
    date_acquisition: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    trace: Mapped[str | None] = mapped_column(String(10))
    direction: Mapped[str | None] = mapped_column(String(12))
    polarisations: Mapped[str | None] = mapped_column(String(20))
    identifiant_produit: Mapped[str] = mapped_column(Text, unique=True)
    chemin_fichier: Mapped[str] = mapped_column(Text)
    # Facultatif : un granule lu à distance (NISAR, https) n'a pas de copie locale.
    sha256: Mapped[str | None] = mapped_column(CHAR(64))
    emprise: Mapped[WKBElement | None] = mapped_column(Geometry("POLYGON", srid=4326))
    taux_valide: Mapped[Decimal | None] = mapped_column(Numeric(5, 4))


class SeriePluie(Base):
    """Pluie par quartier.

    Correction bloquante n°6 : date_emission fait partie de la clé primaire, sinon chaque
    nouvelle prévision écrase la précédente. Pour une observation, date_emission = horodatage.
    """

    __tablename__ = "serie_pluie"
    __table_args__ = (
        CheckConstraint("type IN ('observation', 'prevision')", name="type"),
        CheckConstraint("source_code IN ('D04', 'D05', 'D11')", name="source"),
        CheckConstraint("precip_mm BETWEEN 0 AND 500", name="precip_borne"),
        CheckConstraint(
            "type = 'prevision' OR date_emission = horodatage", name="observation_emission"
        ),
    )

    quartier_id: Mapped[int] = mapped_column(ForeignKey("quartier.id"), primary_key=True)
    horodatage: Mapped[datetime] = mapped_column(DateTime(timezone=True), primary_key=True)
    source_code: Mapped[str] = mapped_column(
        String(5), ForeignKey("source_donnee.code"), primary_key=True
    )
    date_emission: Mapped[datetime] = mapped_column(DateTime(timezone=True), primary_key=True)
    type: Mapped[str] = mapped_column(String(12))
    precip_mm: Mapped[Decimal] = mapped_column(Numeric(7, 2))


class SerieMaree(Base):
    __tablename__ = "serie_maree"
    __table_args__ = (
        CheckConstraint("type IN ('observation', 'modele', 'prevision')", name="type"),
        CheckConstraint("niveau_m BETWEEN -3 AND 3", name="niveau_borne"),
    )

    horodatage: Mapped[datetime] = mapped_column(DateTime(timezone=True), primary_key=True)
    type: Mapped[str] = mapped_column(String(12), primary_key=True)
    niveau_m: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    source_code: Mapped[str] = mapped_column(String(5), ForeignKey("source_donnee.code"))
