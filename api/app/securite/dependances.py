"""Contrôle d'accès côté serveur par dépendance FastAPI (section 12.7)."""

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.securite.jetons import lire_jeton_acces

_BEARER = HTTPBearer(auto_error=False, description="Jeton d'accès renvoyé par /auth/login")
NIVEAUX = {"analyste": 1, "admin": 2}  # un admin a aussi tous les droits d'un analyste


@dataclass(frozen=True)
class Utilisateur:
    id: int
    email: str
    role: str


def _non_authentifie() -> HTTPException:
    return HTTPException(401, "Authentification requise", headers={"WWW-Authenticate": "Bearer"})


def utilisateur_courant(
    db: Annotated[Session, Depends(get_db)],
    identifiants: Annotated[HTTPAuthorizationCredentials | None, Depends(_BEARER)],
) -> Utilisateur:
    if identifiants is None:
        raise _non_authentifie()
    identite = lire_jeton_acces(identifiants.credentials)
    if identite is None:
        raise _non_authentifie()
    # Le rôle et l'état du compte sont relus en base : un compte désactivé ou rétrogradé
    # perd ses droits immédiatement, sans attendre l'expiration du jeton.
    ligne = db.execute(
        text(
            "SELECT id, email, role FROM utilisateur WHERE id = :id AND actif "
            "AND (verrouille_jusqu_a IS NULL OR verrouille_jusqu_a < now())"
        ),
        {"id": identite.utilisateur_id},
    ).first()
    if ligne is None:
        raise _non_authentifie()
    return Utilisateur(id=int(ligne.id), email=str(ligne.email), role=str(ligne.role))


def exiger_role(minimum: str):  # type: ignore[no-untyped-def]
    """Dépendance : refuse (403) si le rôle de l'utilisateur est inférieur à `minimum`."""

    def _controle(
        utilisateur: Annotated[Utilisateur, Depends(utilisateur_courant)],
    ) -> Utilisateur:
        if NIVEAUX.get(utilisateur.role, 0) < NIVEAUX[minimum]:
            raise HTTPException(403, "Droits insuffisants")
        return utilisateur

    return _controle


Authentifie = Annotated[Utilisateur, Depends(utilisateur_courant)]
Analyste = Annotated[Utilisateur, Depends(exiger_role("analyste"))]
Admin = Annotated[Utilisateur, Depends(exiger_role("admin"))]
