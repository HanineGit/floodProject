"""Schémas de l'administration (section 10.3) : entrées strictes, champs inconnus refusés."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, model_validator

from app.schemas.auth import Strict


class StatutEpisode(StrEnum):
    BROUILLON = "brouillon"
    VALIDE = "valide"
    ARCHIVE = "archive"


class StatutReference(StrEnum):
    A_VERIFIER = "a_verifier"
    VERIFIEE = "verifiee"


class TypeImpact(StrEnum):
    INONDATION = "inondation"
    DECES = "deces"
    DEPLACEMENT = "deplacement"
    MENAGES_TOUCHES = "menages_touches"


class EtapePipeline(StrEnum):
    """Liste fermée des étapes déclenchables (section 7) : rien d'autre ne peut être lancé."""

    INGEST = "ingest"
    PREPROCESS = "preprocess"
    DETECT = "detect"
    FLOODMAP = "floodmap"
    AGGREGATE = "aggregate"
    VULNERABILITY = "vulnerability"
    TIDE = "tide"
    MODEL = "model"
    FORECAST = "forecast"
    PROJECT = "project"
    PUBLISH = "publish"


CodeZone = Field(pattern=r"^[A-Z]{3}$")


class _ChampsEpisode(Strict):
    # En JSON, les dates arrivent en texte : le mode strict est assoupli pour ces seuls champs.
    nom: str | None = Field(default=None, min_length=3, max_length=150)
    date_debut: datetime | None = Field(default=None, strict=False)
    date_fin: datetime | None = Field(default=None, strict=False)
    pluie_24h_mm: Decimal | None = Field(default=None, ge=0, le=1000, strict=False)
    pluie_72h_mm: Decimal | None = Field(default=None, ge=0, le=2000, strict=False)
    description: str | None = Field(default=None, max_length=2000)
    statut: StatutEpisode | None = Field(default=None, strict=False)

    @model_validator(mode="after")
    def _dates(self) -> "_ChampsEpisode":
        for d in (self.date_debut, self.date_fin):
            if d is not None and d.tzinfo is None:
                raise ValueError("les dates doivent préciser le fuseau (ex. 2024-09-10T00:00Z)")
        if self.date_debut and self.date_fin and self.date_fin < self.date_debut:
            raise ValueError("date_fin doit être postérieure à date_debut")
        return self


class CreationEpisode(_ChampsEpisode):
    zone: str = CodeZone
    nom: str = Field(min_length=3, max_length=150)
    date_debut: datetime = Field(strict=False)


class ModificationEpisode(_ChampsEpisode):
    """Tous les champs sont facultatifs ; seuls ceux envoyés sont modifiés."""


class EpisodeAdmin(BaseModel):
    id: int
    zone: str
    nom: str
    statut: str
    date_debut: datetime
    date_fin: datetime | None
    pluie_24h_mm: Decimal | None
    pluie_72h_mm: Decimal | None
    surface_inondee_ha: Decimal | None
    description: str | None
    created_at: datetime
    updated_at: datetime


class CreationReference(Strict):
    evenement_id: int | None = Field(default=None, gt=0)
    quartier_id: int | None = Field(default=None, gt=0)
    quartier_texte: str = Field(min_length=2, max_length=150)
    type_impact: TypeImpact | None = Field(default=None, strict=False)
    nb_menages: int | None = Field(default=None, ge=0, le=10_000_000)
    nb_deces: int | None = Field(default=None, ge=0, le=100_000)
    source: str = Field(min_length=2, max_length=300)
    # http(s) uniquement : un lien javascript: serait exécuté au clic dans l'application.
    url: AnyHttpUrl = Field(strict=False)
    date_consultation: date | None = Field(default=None, strict=False)

    @model_validator(mode="after")
    def _longueur_url(self) -> "CreationReference":
        if len(str(self.url)) > 2000:
            raise ValueError("url trop longue")
        return self


class Reference(BaseModel):
    id: int
    evenement_id: int | None
    quartier_id: int | None
    quartier_texte: str
    type_impact: str | None
    nb_menages: int | None
    nb_deces: int | None
    source: str
    url: str
    date_consultation: date | None
    saisi_par: str
    verifie_par: str | None
    statut: StatutReference


class DemandeExecution(Strict):
    etape: EtapePipeline = Field(strict=False)


class Execution(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    etape: str
    statut: str
    debut: datetime | None
    fin: datetime | None
    parametres: dict[str, Any]
    version_code: str | None
    declenche_par: str | None


class EntreeAudit(BaseModel):
    id: int
    horodatage: datetime
    utilisateur: str | None
    action: str
    ressource: str | None
    details: dict[str, Any] | None
    adresse_ip: str | None
