"""Jetons : accès JWT de 15 min et rafraîchissement opaque de 7 jours (section 12.7)."""

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import get_settings

ALGORITHME = "HS256"  # fixé : jamais lu depuis le jeton (pas d'attaque « alg: none »)
NOM_COOKIE = "flood_refresh"
CHEMIN_COOKIE = "/api/v1/auth"  # le cookie n'est envoyé qu'aux routes d'authentification


@dataclass(frozen=True)
class Identite:
    utilisateur_id: int
    role: str


def creer_jeton_acces(utilisateur_id: int, role: str) -> tuple[str, int]:
    s = get_settings()
    maintenant = datetime.now(UTC)
    duree = timedelta(minutes=s.JWT_ACCESS_TTL_MIN)
    charge = {
        "sub": str(utilisateur_id),
        "role": role,
        "iss": s.JWT_EMETTEUR,
        "aud": s.JWT_AUDIENCE,
        "iat": maintenant,
        "nbf": maintenant,
        "exp": maintenant + duree,
        "jti": uuid.uuid4().hex,
    }
    jeton = jwt.encode(charge, s.JWT_SECRET.get_secret_value(), algorithm=ALGORITHME)
    return jeton, int(duree.total_seconds())


def lire_jeton_acces(jeton: str) -> Identite | None:
    """Identité contenue dans un jeton valide, sinon None (signature, dates, émetteur, audience)."""
    s = get_settings()
    try:
        charge = jwt.decode(
            jeton,
            s.JWT_SECRET.get_secret_value(),
            algorithms=[ALGORITHME],
            audience=s.JWT_AUDIENCE,
            issuer=s.JWT_EMETTEUR,
            options={"require": ["exp", "iat", "nbf", "sub", "iss", "aud", "jti"]},
        )
        return Identite(utilisateur_id=int(charge["sub"]), role=str(charge["role"]))
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


def nouveau_jeton_rafraichissement() -> tuple[str, str, datetime]:
    """(jeton envoyé au navigateur, empreinte stockée en base, date d'expiration).

    Seule l'empreinte SHA-256 est stockée : une fuite de la base ne donne aucun jeton utilisable.
    """
    jeton = secrets.token_urlsafe(32)
    expire = datetime.now(UTC) + timedelta(days=get_settings().JWT_REFRESH_TTL_DAYS)
    return jeton, empreinte(jeton), expire


def empreinte(jeton: str) -> str:
    return hashlib.sha256(jeton.encode()).hexdigest()
