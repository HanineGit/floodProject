from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field


class IndiceQuartier(BaseModel):
    quartier_id: int
    quartier: str
    score: Decimal
    composantes: dict[str, Any]


class ModeleExposition(BaseModel):
    nom: str
    version: str
    algorithme: str
    auc: float | None = Field(
        description="AUC sur quartiers jamais vus à l'apprentissage (auc_quartier_cache)"
    )


class Vulnerabilite(BaseModel):
    version: str
    date_calcul: datetime
    modele: ModeleExposition | None
    quartiers: list[IndiceQuartier]


class PointPluie(BaseModel):
    horodatage: datetime
    precip_mm: Decimal
    type: str
    source: str
    date_emission: datetime


class SeriePluie(BaseModel):
    quartier_id: int
    debut: datetime
    fin: datetime
    points: list[PointPluie]


class ModeleResume(BaseModel):
    nom: str
    version: str
    algorithme: str


class RisqueQuartier(BaseModel):
    quartier_id: int
    quartier: str
    date_cible: datetime
    probabilite: Decimal
    niveau: str


class Previsions(BaseModel):
    zone: str
    date_emission: datetime
    horizon_h: int
    modele: ModeleResume
    quartiers: list[RisqueQuartier]


class PrevisionHorizon(BaseModel):
    horizon_h: int
    date_cible: datetime
    probabilite: Decimal
    niveau: str
    facteurs: list[dict[str, Any]] | None


class PrevisionsQuartier(BaseModel):
    quartier_id: int
    quartier: str
    date_emission: datetime
    modele: ModeleResume
    previsions: list[PrevisionHorizon]


class FenetreCritique(BaseModel):
    debut: datetime
    fin: datetime
    pluie_prevue_mm: Decimal | None
    maree_max_m: Decimal | None
    niveau: str
