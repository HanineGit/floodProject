"""GET /api/v1/health : état du service et de la base (section 10.2)."""

import logging
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import __version__
from app.db.session import get_db
from app.schemas.sante import EtatSante

router = APIRouter(tags=["Santé"])
logger = logging.getLogger("api.sante")


@router.get("/health", response_model=EtatSante, summary="État du service et de la base")
def sante(response: Response, db: Annotated[Session, Depends(get_db)]) -> EtatSante:
    base: Literal["ok", "indisponible"]
    try:
        db.execute(text("SELECT 1"))
        base = "ok"
    except SQLAlchemyError:
        logger.warning("Base de données injoignable")
        base = "indisponible"
    if base != "ok":
        response.status_code = 503
    return EtatSante(
        statut="ok" if base == "ok" else "degrade", base_de_donnees=base, version=__version__
    )
