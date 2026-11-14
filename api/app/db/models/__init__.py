"""Import de tous les modèles : nécessaire pour qu'Alembic voie l'ensemble du schéma."""

from app.db.models.administration import (
    JetonRafraichissement,
    JournalAudit,
    PipelineRun,
    Utilisateur,
)
from app.db.models.analyse import (
    FenetreCritique,
    IndiceVulnerabilite,
    Modele,
    PrevisionRisque,
    Projection,
)
from app.db.models.donnees import Acquisition, SerieMaree, SeriePluie
from app.db.models.evenements import (
    CarteInondation,
    CarteInondationAcquisition,
    EvenementInondation,
    ImageEvenement,
    ReferenceImpact,
    StatQuartierEvenement,
)
from app.db.models.referentiel import Arrondissement, Quartier, SourceDonnee, Zone

__all__ = [
    "Acquisition",
    "Arrondissement",
    "CarteInondation",
    "CarteInondationAcquisition",
    "EvenementInondation",
    "FenetreCritique",
    "ImageEvenement",
    "IndiceVulnerabilite",
    "JetonRafraichissement",
    "JournalAudit",
    "Modele",
    "PipelineRun",
    "PrevisionRisque",
    "Projection",
    "Quartier",
    "ReferenceImpact",
    "SerieMaree",
    "SeriePluie",
    "SourceDonnee",
    "StatQuartierEvenement",
    "Utilisateur",
    "Zone",
]
