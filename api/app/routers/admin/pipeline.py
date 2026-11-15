"""Exécutions du pipeline : historique (analyste) et demande d'une étape (admin).

L'API n'exécute rien elle-même (elle n'a ni accès à internet ni aux conteneurs) : elle
enregistre une demande « en_attente » qu'exécute ensuite le service pipeline.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.admin import DemandeExecution, Execution
from app.schemas.commun import Page
from app.securite.audit import journaliser
from app.securite.dependances import Admin, Analyste

router = APIRouter(prefix="/admin/pipeline/runs", tags=["Administration - pipeline"])
Db = Annotated[Session, Depends(get_db)]

_SELECT = (
    "SELECT r.id, r.etape, r.statut, r.debut, r.fin, r.parametres, r.version_code, "
    "u.email AS declenche_par FROM pipeline_run r "
    "LEFT JOIN utilisateur u ON u.id = r.declenche_par "
)


@router.get("", response_model=Page[Execution])
def historique(
    db: Db,
    _: Analyste,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[Execution]:
    total = db.execute(text("SELECT count(*) FROM pipeline_run")).scalar_one()
    lignes = db.execute(
        text(_SELECT + "ORDER BY COALESCE(r.debut, now()) DESC LIMIT :l OFFSET :o"),
        {"l": limit, "o": offset},
    ).mappings()
    return Page[Execution](
        total=total,
        limit=limit,
        offset=offset,
        elements=[Execution.model_validate(dict(x)) for x in lignes],
    )


@router.post("", response_model=Execution, status_code=202)
def demander(corps: DemandeExecution, request: Request, db: Db, admin: Admin) -> Execution:
    deja = db.execute(
        text(
            "SELECT 1 FROM pipeline_run WHERE etape = :e AND statut IN ('en_attente', 'en_cours')"
        ),
        {"e": corps.etape.value},
    ).first()
    if deja is not None:
        raise HTTPException(409, "Cette étape est déjà en attente ou en cours")
    nouvel_id = db.execute(
        text(
            "INSERT INTO pipeline_run (etape, statut, parametres, declenche_par) "
            "VALUES (:e, 'en_attente', '{}'::jsonb, :u) RETURNING id"
        ),
        {"e": corps.etape.value, "u": admin.id},
    ).scalar_one()
    journaliser(
        db,
        request,
        "declenchement",
        admin.id,
        f"pipeline/{corps.etape.value}",
        {"run_id": str(nouvel_id)},
    )
    db.commit()
    ligne = db.execute(text(_SELECT + "WHERE r.id = :id"), {"id": nouvel_id}).mappings().one()
    return Execution.model_validate(dict(ligne))
