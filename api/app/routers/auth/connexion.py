"""Connexion, rafraîchissement avec rotation, déconnexion (sections 10.3, 10.5 et 12.7)."""

import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.schemas.auth import Connexion, JetonAcces, UtilisateurPublic
from app.securite import mots_de_passe
from app.securite.audit import journaliser
from app.securite.dependances import Authentifie
from app.securite.jetons import (
    CHEMIN_COOKIE,
    NOM_COOKIE,
    creer_jeton_acces,
    empreinte,
    nouveau_jeton_rafraichissement,
)

router = APIRouter(prefix="/auth", tags=["Authentification"])
logger = logging.getLogger("api.auth")

Db = Annotated[Session, Depends(get_db)]
CookieRafraichissement = Annotated[str | None, Cookie(alias=NOM_COOKIE, max_length=128)]

# Message identique dans tous les cas d'échec : on ne révèle jamais si le compte existe,
# s'il est verrouillé ou désactivé (section 12.7).
ECHEC = "Identifiants invalides"


def _refus() -> HTTPException:
    return HTTPException(401, ECHEC)


def _poser_cookie(reponse: Response, jeton: str, expire: datetime) -> None:
    reponse.set_cookie(
        NOM_COOKIE,
        jeton,
        max_age=int((expire - datetime.now(UTC)).total_seconds()),
        path=CHEMIN_COOKIE,
        httponly=True,  # illisible par JavaScript : protégé contre le vol par XSS
        secure=True,  # jamais envoyé en clair (localhost est considéré comme sûr)
        samesite="strict",  # jamais envoyé depuis un autre site : protégé contre le CSRF
    )


def _effacer_cookie(reponse: Response) -> None:
    reponse.delete_cookie(
        NOM_COOKIE, path=CHEMIN_COOKIE, secure=True, httponly=True, samesite="strict"
    )


def _emettre(
    db: Session, reponse: Response, utilisateur_id: int, email: str, role: str
) -> JetonAcces:
    jeton, cle, expire = nouveau_jeton_rafraichissement()
    db.execute(
        text(
            "INSERT INTO jeton_rafraichissement (id, utilisateur_id, empreinte_jeton, expire_le) "
            "VALUES (:id, :u, :e, :x)"
        ),
        {"id": uuid.uuid4(), "u": utilisateur_id, "e": cle, "x": expire},
    )
    _poser_cookie(reponse, jeton, expire)
    acces, duree = creer_jeton_acces(utilisateur_id, role)
    return JetonAcces(
        access_token=acces, expire_dans=duree, utilisateur=UtilisateurPublic(email=email, role=role)
    )


def _verifier_origine(request: Request) -> None:
    """Défense en profondeur contre le CSRF en plus de SameSite=Strict : une requête venant
    d'un navigateur sur une autre origine que celles autorisées est refusée."""
    origine = request.headers.get("origin")
    if origine is not None and origine not in get_settings().CORS_ORIGINS:
        raise HTTPException(403, "Origine non autorisée")


@router.post("/login", response_model=JetonAcces)
def connexion(corps: Connexion, request: Request, reponse: Response, db: Db) -> JetonAcces:
    _verifier_origine(request)
    s = get_settings()
    # FOR UPDATE : deux tentatives simultanées ne peuvent pas contourner le compteur d'échecs.
    u = db.execute(
        text(
            "SELECT id, email, role, hash_mot_de_passe, actif, echecs_connexion, "
            "verrouille_jusqu_a FROM utilisateur WHERE email = :e FOR UPDATE"
        ),
        {"e": corps.email},
    ).first()

    if u is None:
        mots_de_passe.verifier(None, corps.mot_de_passe)  # même durée qu'un compte existant
        journaliser(db, request, "echec_connexion", details={"motif": "compte_inconnu"})
        db.commit()
        raise _refus()

    verrouille = u.verrouille_jusqu_a is not None and u.verrouille_jusqu_a > datetime.now(UTC)
    if verrouille or not u.actif:
        mots_de_passe.verifier(None, corps.mot_de_passe)
        motif = "compte_verrouille" if verrouille else "compte_inactif"
        journaliser(db, request, "echec_connexion", u.id, details={"motif": motif})
        db.commit()
        raise _refus()

    if not mots_de_passe.verifier(u.hash_mot_de_passe, corps.mot_de_passe):
        echecs = u.echecs_connexion + 1
        if echecs >= s.VERROUILLAGE_ECHECS:
            fin = datetime.now(UTC) + timedelta(minutes=s.VERROUILLAGE_MINUTES)
            db.execute(
                text(
                    "UPDATE utilisateur SET echecs_connexion = 0, verrouille_jusqu_a = :f "
                    "WHERE id = :id"
                ),
                {"f": fin, "id": u.id},
            )
            # Tous les jetons du compte sont révoqués : un attaquant déjà connecté est expulsé.
            db.execute(
                text("UPDATE jeton_rafraichissement SET revoque = true WHERE utilisateur_id = :id"),
                {"id": u.id},
            )
            journaliser(db, request, "verrouillage", u.id, details={"jusqu_a": fin.isoformat()})
        else:
            db.execute(
                text("UPDATE utilisateur SET echecs_connexion = :n WHERE id = :id"),
                {"n": echecs, "id": u.id},
            )
        journaliser(db, request, "echec_connexion", u.id, details={"motif": "mot_de_passe"})
        db.commit()
        raise _refus()

    maj_hachage = (
        mots_de_passe.hacher(corps.mot_de_passe)
        if mots_de_passe.doit_rehacher(u.hash_mot_de_passe)
        else u.hash_mot_de_passe
    )
    db.execute(
        text(
            "UPDATE utilisateur SET echecs_connexion = 0, verrouille_jusqu_a = NULL, "
            "derniere_connexion = now(), hash_mot_de_passe = :h WHERE id = :id"
        ),
        {"h": maj_hachage, "id": u.id},
    )
    resultat = _emettre(db, reponse, u.id, u.email, u.role)
    journaliser(db, request, "connexion", u.id)
    db.commit()
    return resultat


@router.post("/refresh", response_model=JetonAcces)
def rafraichir(
    request: Request, reponse: Response, db: Db, jeton: CookieRafraichissement = None
) -> JetonAcces:
    """Rotation à chaque usage. Un jeton déjà utilisé qui revient = vol probable :
    tous les jetons du compte sont révoqués (détection de réutilisation)."""
    _verifier_origine(request)
    if not jeton:
        raise HTTPException(401, "Session expirée")
    ligne = db.execute(
        text(
            "SELECT j.id, j.revoque, j.expire_le, u.id AS uid, u.email, u.role, u.actif, "
            "u.verrouille_jusqu_a FROM jeton_rafraichissement j "
            "JOIN utilisateur u ON u.id = j.utilisateur_id "
            "WHERE j.empreinte_jeton = :e FOR UPDATE OF j"
        ),
        {"e": empreinte(jeton)},
    ).first()
    if ligne is None:
        _effacer_cookie(reponse)
        raise HTTPException(401, "Session expirée")

    if ligne.revoque:
        db.execute(
            text("UPDATE jeton_rafraichissement SET revoque = true WHERE utilisateur_id = :u"),
            {"u": ligne.uid},
        )
        journaliser(db, request, "reutilisation_jeton", ligne.uid, details={"jeton": str(ligne.id)})
        db.commit()
        logger.warning(
            "Réutilisation d'un jeton de rafraichissement révoqué",
            extra={"ctx": {"utilisateur_id": ligne.uid}},
        )
        raise HTTPException(401, "Session expirée")

    db.execute(
        text("UPDATE jeton_rafraichissement SET revoque = true WHERE id = :id"), {"id": ligne.id}
    )
    verrouille = ligne.verrouille_jusqu_a is not None and ligne.verrouille_jusqu_a > datetime.now(
        UTC
    )
    if ligne.expire_le <= datetime.now(UTC) or not ligne.actif or verrouille:
        db.commit()
        raise HTTPException(401, "Session expirée")

    resultat = _emettre(db, reponse, ligne.uid, ligne.email, ligne.role)
    db.commit()
    return resultat


@router.post("/logout", status_code=204)
def deconnexion(
    request: Request,
    reponse: Response,
    db: Db,
    utilisateur: Authentifie,
    jeton: CookieRafraichissement = None,
) -> Response:
    if jeton:
        db.execute(
            text(
                "UPDATE jeton_rafraichissement SET revoque = true "
                "WHERE empreinte_jeton = :e AND utilisateur_id = :u"
            ),
            {"e": empreinte(jeton), "u": utilisateur.id},
        )
    journaliser(db, request, "deconnexion", utilisateur.id)
    db.commit()
    reponse = Response(status_code=204)
    _effacer_cookie(reponse)
    return reponse
