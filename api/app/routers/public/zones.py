"""Zones d'étude et modules proposés dans chacune."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.zones import Zone

router = APIRouter(tags=["Zones"])


@router.get("/zones", response_model=list[Zone])
def zones(db: Annotated[Session, Depends(get_db)]) -> list[Zone]:
    lignes = db.execute(
        text(
            "SELECT code, nom, modules, description, ST_XMin(emprise) AS o, ST_YMin(emprise) AS s, "
            "ST_XMax(emprise) AS e, ST_YMax(emprise) AS n FROM zone ORDER BY code"
        )
    ).mappings()
    return [
        Zone(
            code=x["code"],
            nom=x["nom"],
            modules=list(x["modules"]),
            description=x["description"],
            emprise=(x["o"], x["s"], x["e"], x["n"]),
        )
        for x in lignes
    ]
