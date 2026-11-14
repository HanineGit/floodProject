"""Écriture dans le journal d'audit (section 12.11). Jamais de mot de passe ni de jeton."""

import ipaddress
import json
from typing import Any

from fastapi import Request
from sqlalchemy import text
from sqlalchemy.orm import Session


def adresse_ip(request: Request) -> str | None:
    """Adresse du client (transmise par nginx), ou None si elle n'est pas une IP valide :
    le journal d'audit ne doit jamais échouer à cause d'une valeur inattendue."""
    hote = request.client.host if request.client else None
    try:
        return str(ipaddress.ip_address(hote)) if hote else None
    except ValueError:
        return None


def journaliser(
    db: Session,
    request: Request,
    action: str,
    utilisateur_id: int | None = None,
    ressource: str | None = None,
    details: dict[str, Any] | None = None,
) -> None:
    """Ajoute une ligne au journal (dans la transaction en cours : validée avec l'action)."""
    db.execute(
        text(
            "INSERT INTO journal_audit (utilisateur_id, action, ressource, details, adresse_ip) "
            "VALUES (:u, :a, :r, CAST(:d AS jsonb), CAST(:ip AS inet))"
        ),
        {
            "u": utilisateur_id,
            "a": action,
            "r": ressource,
            "d": json.dumps(details or {}, ensure_ascii=False, default=str),
            "ip": adresse_ip(request),
        },
    )
