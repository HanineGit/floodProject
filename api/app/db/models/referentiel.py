"""Référentiels : sources de données, arrondissements, quartiers."""

from decimal import Decimal

from geoalchemy2 import Geometry, WKBElement
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    ForeignKey,
    Identity,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, Horodatage


class SourceDonnee(Horodatage, Base):
    __tablename__ = "source_donnee"
    __table_args__ = (CheckConstraint(r"code ~ '^D[0-9]{2}$'", name="code_format"),)

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    code: Mapped[str] = mapped_column(String(5), unique=True)
    nom: Mapped[str] = mapped_column(String(150))
    fournisseur: Mapped[str] = mapped_column(String(150))
    url: Mapped[str | None] = mapped_column(Text)
    licence: Mapped[str] = mapped_column(String(100))
    attribution: Mapped[str | None] = mapped_column(Text)


MODULES = ("observer", "prevoir", "projeter")


class Zone(Horodatage, Base):
    """Zone d'étude et modules proposés (décision du 13/11 : Douala et Extrême-Nord).

    - Douala (DLA) : prevoir + projeter (crues éclair urbaines, marée, montée de la mer)
    - Extrême-Nord (EXN) : observer + prevoir (crues du Logone, persistantes, vues au radar)
    """

    __tablename__ = "zone"
    __table_args__ = (
        CheckConstraint("code ~ '^[A-Z]{3}$'", name="code_format"),
        CheckConstraint(
            "cardinality(modules) > 0 AND modules <@ ARRAY['observer', 'prevoir', 'projeter']"
            "::varchar[]",
            name="modules_valides",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    code: Mapped[str] = mapped_column(String(3), unique=True)
    nom: Mapped[str] = mapped_column(String(100))
    emprise: Mapped[WKBElement] = mapped_column(Geometry("POLYGON", srid=4326), nullable=False)
    modules: Mapped[list[str]] = mapped_column(ARRAY(String(10)))
    description: Mapped[str | None] = mapped_column(Text)


class Arrondissement(Horodatage, Base):
    """Découpage administratif de niveau 1 d'une zone (arrondissement à Douala, département
    dans l'Extrême-Nord)."""

    __tablename__ = "arrondissement"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    zone_id: Mapped[int] = mapped_column(ForeignKey("zone.id"), index=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    nom: Mapped[str] = mapped_column(String(100))
    geom: Mapped[WKBElement] = mapped_column(Geometry("MULTIPOLYGON", srid=4326), nullable=False)
    source_id: Mapped[int | None] = mapped_column(ForeignKey("source_donnee.id"))


class Quartier(Horodatage, Base):
    """Unité d'analyse : quartier à Douala, commune ou village dans l'Extrême-Nord."""

    __tablename__ = "quartier"
    __table_args__ = (
        UniqueConstraint("nom", "arrondissement_id"),
        CheckConstraint(
            # arrondissement : unité = arrondissement entier, faute de point de quartier dans OSM
            # (ex. Douala VI, île de Manoka).
            "methode_contour IN ('voronoi', 'saisie_manuelle', 'arrondissement')",
            name="methode_contour",
        ),
        CheckConstraint("population >= 0", name="population_positive"),
        CheckConstraint("taux_bati BETWEEN 0 AND 1", name="taux_bati_borne"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    nom: Mapped[str] = mapped_column(String(150))
    arrondissement_id: Mapped[int] = mapped_column(ForeignKey("arrondissement.id"), index=True)
    geom: Mapped[WKBElement] = mapped_column(Geometry("MULTIPOLYGON", srid=4326), nullable=False)
    point_osm: Mapped[WKBElement | None] = mapped_column(Geometry("POINT", srid=4326))
    methode_contour: Mapped[str] = mapped_column(String(30))
    population: Mapped[int | None] = mapped_column(Integer)
    hand_moyen_m: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    altitude_moyenne_m: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    taux_bati: Mapped[Decimal | None] = mapped_column(Numeric(5, 4))
    mangrove_perdue_ha: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
