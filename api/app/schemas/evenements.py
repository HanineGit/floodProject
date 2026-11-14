from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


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


class SurfacesParType(BaseModel):
    eau_libre_ha: float | None = None
    vegetation_inondee_ha: float | None = None


class FicheEvenement(EvenementResume):
    description: str | None
    capteur: str | None = Field(description="Capteur principal (ex. NISAR) ; null si Sentinel-1")
    reference_sans_crue: date | None = Field(description="Date de l'image de référence sans crue")
    surfaces_ha: SurfacesParType | None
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


class ValidationCarte(BaseModel):
    """Comparaison pixel à pixel avec la carte officielle (Copernicus EMS)."""

    reference: str
    zone_comparee_km2: float | None = None
    surface_officielle_km2: float | None = None
    surface_detectee_km2: float | None = None
    surface_commune_km2: float | None = None
    precision: float | None = None
    rappel: float | None = None
    f1: float | None = None
    iou: float | None = None


class ComparaisonCapteurs(BaseModel):
    """Contrôle croisé NISAR / OPERA DSWx : deux capteurs, deux dates, pas une validation."""

    image: str | None = None
    ecart_jours: float | None = None
    eau_dswx_ha: float | None = None
    eau_nisar_confirmee_pct: float | None = None
    eau_dswx_retrouvee_pct: float | None = None
    f1: float | None = None
    vegetation_nisar_confirmee_pct: float | None = None


class Validation(BaseModel):
    carte_officielle: ValidationCarte | None = Field(
        description="null si aucune carte officielle n'existe (épisodes NISAR de 2026)"
    )
    comparaison_capteurs: ComparaisonCapteurs | None
    seuil_pct: Decimal
    nb_references: int
    nb_concordantes: int
    taux_concordance: Decimal | None
    nb_non_verifiees: int
    details: list[DetailValidation]
