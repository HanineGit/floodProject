"""Références d'impact : saisie et vérification par une seconde personne (section 12.5)."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Request
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.admin import CreationReference, Reference
from app.securite.audit import journaliser
from app.securite.dependances import Analyste

router = APIRouter(prefix="/admin/references", tags=["Administration - références"])
Db = Annotated[Session, Depends(get_db)]


def _lire(db: Session, reference_id: int) -> Reference:
    ligne = (
        db.execute(
            text(
                "SELECT r.id, r.evenement_id, r.quartier_id, r.quartier_texte, r.type_impact, "
                "r.nb_menages, r.nb_deces, r.source, r.url, r.date_consultation, "
                "s.email AS saisi_par, v.email AS verifie_par FROM reference_impact r "
                "JOIN utilisateur s ON s.id = r.saisi_par "
                "LEFT JOIN utilisateur v ON v.id = r.verifie_par WHERE r.id = :id"
            ),
            {"id": reference_id},
        )
        .mappings()
        .first()
    )
    if ligne is None:
        raise HTTPException(404, "Référence introuvable")
    return Reference.model_validate(dict(ligne))


@router.post("", response_model=Reference, status_code=201)
def ajouter(corps: CreationReference, request: Request, db: Db, analyste: Analyste) -> Reference:
    try:
        nouvel_id = db.execute(
            text(
                "INSERT INTO reference_impact (evenement_id, quartier_id, quartier_texte, "
                "type_impact, nb_menages, nb_deces, source, url, date_consultation, saisi_par) "
                "VALUES (:ev, :q, :qt, :t, :m, :d, :s, :url, :dc, :u) RETURNING id"
            ),
            {
                "ev": corps.evenement_id,
                "q": corps.quartier_id,
                "qt": corps.quartier_texte,
                "t": corps.type_impact.value if corps.type_impact else None,
                "m": corps.nb_menages,
                "d": corps.nb_deces,
                "s": corps.source,
                "url": str(corps.url),
                "dc": corps.date_consultation,
                "u": analyste.id,
            },
        ).scalar_one()
    except IntegrityError as exc:  # épisode ou quartier inexistant
        db.rollback()
        raise HTTPException(422, "Épisode ou quartier inexistant") from exc
    journaliser(db, request, "creation", analyste.id, f"reference/{nouvel_id}")
    db.commit()
    return _lire(db, int(nouvel_id))


@router.post("/{reference_id}/verification", response_model=Reference)
def verifier(
    reference_id: Annotated[int, Path(gt=0)], request: Request, db: Db, analyste: Analyste
) -> Reference:
    ligne = db.execute(
        text("SELECT saisi_par, verifie_par FROM reference_impact WHERE id = :id FOR UPDATE"),
        {"id": reference_id},
    ).first()
    if ligne is None:
        raise HTTPException(404, "Référence introuvable")
    if ligne.verifie_par is not None:
        raise HTTPException(409, "Référence déjà vérifiée")
    if ligne.saisi_par == analyste.id:
        # Contrôle à deux personnes : aussi garanti par une contrainte en base.
        raise HTTPException(403, "La vérification doit être faite par une autre personne")
    db.execute(
        text("UPDATE reference_impact SET verifie_par = :u WHERE id = :id"),
        {"u": analyste.id, "id": reference_id},
    )
    journaliser(db, request, "verification", analyste.id, f"reference/{reference_id}")
    db.commit()
    return _lire(db, reference_id)
