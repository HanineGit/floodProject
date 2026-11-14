from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class EvenementResume(BaseModel):
    id: int
    zone: str
    nom: str
    date_debut: datetime
    date_fin: datetime | None
    pluie_24h_mm: Decimal | None
    pluie_72h_mm: Decimal | None
    surface_inondee_ha: Decimal | None


class AcquisitionResume(BaseModel):
    capteur: str
    produit: str
    date_acquisition: datetime
    direction: str | None


class Observation(BaseModel):
    methode: str
    date_observation: datetime | None
    surface_ha: Decimal | None
    confiance_moyenne: Decimal | None


class FicheEvenement(EvenementResume):
    description: str | None
    methodes_disponibles: list[str]
    observations: list[Observation]
    nb_quartiers_touches: int
    acquisitions: list[AcquisitionResume]


class StatQuartier(BaseModel):
    quartier_id: int
    quartier: str
    arrondissement: str
    surface_inondee_ha: Decimal
    pct_inonde: Decimal
    population_exposee: int | None
    cite_par_reference: bool | None


class ImageEpisode(BaseModel):
    moment: str
    url: str
    emprise: tuple[float, float, float, float]  # ouest, sud, est, nord
    date_acquisition: datetime | None


class DetailValidation(BaseModel):
    quartier: str
    source: str
    url: str
    type_impact: str | None
    detecte: bool
    pct_inonde: Decimal | None


class Validation(BaseModel):
    seuil_pct: Decimal
    nb_references: int
    nb_concordantes: int
    taux_concordance: Decimal | None
    nb_non_verifiees: int
    details: list[DetailValidation]
