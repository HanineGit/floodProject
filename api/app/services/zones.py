"""Résolution et contrôle des zones d'étude (paramètre ?zone= des routes publiques)."""

from typing import Annotated

from fastapi import HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

CodeZone = Annotated[
    str | None,
    Query(pattern=r"^[A-Z]{3}$", description="Code de zone (ex. DLA, EXN). Voir GET /zones"),
]


def id_zone(db: Session, code: str | None, module: str | None = None) -> int | None:
    """Identifiant de la zone, None si aucun filtre. 404 si inconnue, 422 si le module
    demandé n'est pas proposé dans cette zone (ex. projections dans l'Extrême-Nord)."""
    if code is None:
        return None
    zone = db.execute(text("SELECT id, modules FROM zone WHERE code = :c"), {"c": code}).first()
    if zone is None:
        raise HTTPException(404, f"Zone inconnue : {code}")
    if module is not None and module not in zone.modules:
        raise HTTPException(422, f"Le module « {module} » n'est pas proposé dans la zone {code}")
    return int(zone.id)
