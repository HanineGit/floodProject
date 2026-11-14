"""Export des statistiques d'un épisode au format CSV (section 10.2)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.routers.public.evenements import _verifier_episode_public, requete_statistiques
from app.services.csv_securise import generer_csv

router = APIRouter(prefix="/export", tags=["Export"])

COLONNES = (
    "quartier",
    "arrondissement",
    "surface_inondee_ha",
    "pct_inonde",
    "population_exposee",
    "cite_par_reference",
)


@router.get(
    "/statistiques.csv",
    response_class=Response,
    responses={200: {"content": {"text/csv": {}}, "description": "Fichier CSV (séparateur ;)"}},
)
def export_statistiques(
    db: Annotated[Session, Depends(get_db)],
    evenement_id: Annotated[int, Query(gt=0)],
) -> Response:
    _verifier_episode_public(db, evenement_id)
    stats = requete_statistiques(db, evenement_id)
    contenu = generer_csv(COLONNES, ([s[c] for c in COLONNES] for s in stats))
    return Response(
        content=contenu,
        media_type="text/csv; charset=utf-8",
        headers={
            # Nom de fichier construit par nous (entier validé) : pas d'injection d'en-tête.
            "Content-Disposition": f'attachment; filename="statistiques_episode_{evenement_id}.csv"'
        },
    )
