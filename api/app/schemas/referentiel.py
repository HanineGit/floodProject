from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field


class ArrondissementRef(BaseModel):
    id: int
    nom: str


class IndiceResume(BaseModel):
    score: Decimal
    version: str
    composantes: dict[str, Any]


class DernierEpisode(BaseModel):
    id: int
    nom: str
    date: datetime
    surface_inondee_ha: Decimal
    pct_inonde: Decimal
    population_exposee: int | None


class PrevisionResume(BaseModel):
    horizon_h: int
    date_emission: datetime
    date_cible: datetime
    probabilite: Decimal
    niveau: str
    facteurs: list[dict[str, Any]] | None


class FicheQuartier(BaseModel):
    """Champs de la section 10.6 du CDC."""

    id: int
    nom: str
    zone: str
    arrondissement: ArrondissementRef
    population: int | None
    hand_moyen_m: Decimal | None
    altitude_moyenne_m: Decimal | None
    taux_bati: Decimal | None
    mangrove_perdue_ha: Decimal | None
    nb_episodes_inondes: int
    nb_citations_verifiees: int = Field(
        0, description="Références d'impact vérifiées (presse, OCHA) citant le quartier"
    )
    indice_vulnerabilite: IndiceResume | None
    dernier_episode: DernierEpisode | None
    prevision: PrevisionResume | None
    sources: list[str]


class Source(BaseModel):
    code: str
    nom: str
    fournisseur: str
    url: str | None
    licence: str
    attribution: str | None
