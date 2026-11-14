"""Consultation du journal d'audit (admin uniquement)."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.admin import EntreeAudit
from app.schemas.commun import Page
from app.securite.dependances import Admin

router = APIRouter(prefix="/admin/audit", tags=["Administration - audit"])

ACTIONS = (
    "connexion|echec_connexion|verrouillage|deconnexion|reutilisation_jeton|creation|"
    "modification|verification|suppression|declenchement"
)


@router.get("", response_model=Page[EntreeAudit])
def journal(
    db: Annotated[Session, Depends(get_db)],
    _: Admin,
    action: Annotated[str | None, Query(pattern=f"^({ACTIONS})$")] = None,
    depuis: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[EntreeAudit]:
    condition = (
        "WHERE (CAST(:a AS text) IS NULL OR j.action = :a) "
        "AND (CAST(:d AS timestamptz) IS NULL OR j.horodatage >= :d) "
    )
    p = {"a": action, "d": depuis}
    total = db.execute(
        text(f"SELECT count(*) FROM journal_audit j {condition}"),  # noqa: S608 (constantes SQL)
        p,
    ).scalar_one()
    lignes = db.execute(
        text(
            "SELECT j.id, j.horodatage, u.email AS utilisateur, j.action, j.ressource, "  # noqa: S608 (constantes SQL)
            "j.details, host(j.adresse_ip) AS adresse_ip FROM journal_audit j "
            f"LEFT JOIN utilisateur u ON u.id = j.utilisateur_id {condition}"
            "ORDER BY j.id DESC LIMIT :l OFFSET :o"
        ),
        {**p, "l": limit, "o": offset},
    ).mappings()
    return Page[EntreeAudit](
        total=total,
        limit=limit,
        offset=offset,
        elements=[EntreeAudit.model_validate(dict(x)) for x in lignes],
    )
