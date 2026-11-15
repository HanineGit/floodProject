"""Gestion des épisodes : liste avec brouillons (analyste), création et modification (admin)."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.admin import CreationEpisode, EpisodeAdmin, ModificationEpisode, StatutEpisode
from app.schemas.commun import Page
from app.securite.audit import journaliser
from app.securite.dependances import Admin, Analyste
from app.services.zones import CodeZone, id_zone

router = APIRouter(prefix="/admin/evenements", tags=["Administration - épisodes"])
Db = Annotated[Session, Depends(get_db)]

_SELECT = (
    "SELECT e.id, z.code AS zone, e.nom, e.statut, e.date_debut, e.date_fin, e.pluie_24h_mm, "
    "e.pluie_72h_mm, e.surface_inondee_ha, e.description, e.created_at, e.updated_at "
    "FROM evenement_inondation e JOIN zone z ON z.id = e.zone_id "
)
# Colonnes modifiables : liste fermée, jamais construite à partir des clés reçues.
COLONNES_MODIFIABLES = (
    "nom",
    "date_debut",
    "date_fin",
    "pluie_24h_mm",
    "pluie_72h_mm",
    "description",
    "statut",
)


def _lire(db: Session, evenement_id: int) -> EpisodeAdmin:
    ligne = db.execute(text(_SELECT + "WHERE e.id = :id"), {"id": evenement_id}).mappings().first()
    if ligne is None:
        raise HTTPException(404, "Épisode introuvable")
    return EpisodeAdmin.model_validate(dict(ligne))


@router.get("", response_model=Page[EpisodeAdmin])
def liste(
    db: Db,
    _: Analyste,
    zone: CodeZone = None,
    statut: StatutEpisode | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[EpisodeAdmin]:
    p = {"zone": id_zone(db, zone), "statut": statut.value if statut else None}
    condition = (
        "WHERE (CAST(:zone AS bigint) IS NULL OR e.zone_id = :zone) "
        "AND (CAST(:statut AS text) IS NULL OR e.statut = :statut) "
    )
    total = db.execute(
        text(f"SELECT count(*) FROM evenement_inondation e {condition}"),  # noqa: S608 (constantes SQL)
        p,
    ).scalar_one()
    lignes = db.execute(
        text(_SELECT + condition + "ORDER BY e.date_debut DESC LIMIT :l OFFSET :o"),
        {**p, "l": limit, "o": offset},
    ).mappings()
    return Page[EpisodeAdmin](
        total=total,
        limit=limit,
        offset=offset,
        elements=[EpisodeAdmin.model_validate(dict(x)) for x in lignes],
    )


@router.post("", response_model=EpisodeAdmin, status_code=201)
def creer(corps: CreationEpisode, request: Request, db: Db, admin: Admin) -> EpisodeAdmin:
    zone_id = id_zone(db, corps.zone)
    nouvel_id = db.execute(
        text(
            "INSERT INTO evenement_inondation (zone_id, nom, date_debut, date_fin, pluie_24h_mm, "
            "pluie_72h_mm, description, statut) VALUES (:z, :nom, :d, :f, :p24, :p72, :desc, "
            ":statut) RETURNING id"
        ),
        {
            "z": zone_id,
            "nom": corps.nom,
            "d": corps.date_debut,
            "f": corps.date_fin,
            "p24": corps.pluie_24h_mm,
            "p72": corps.pluie_72h_mm,
            "desc": corps.description,
            "statut": (corps.statut or StatutEpisode.BROUILLON).value,
        },
    ).scalar_one()
    journaliser(
        db,
        request,
        "creation",
        admin.id,
        f"evenement/{nouvel_id}",
        {"zone": corps.zone, "statut": (corps.statut or StatutEpisode.BROUILLON).value},
    )
    db.commit()
    return _lire(db, int(nouvel_id))


@router.patch("/{evenement_id}", response_model=EpisodeAdmin)
def modifier(
    evenement_id: Annotated[int, Path(gt=0)],
    corps: ModificationEpisode,
    request: Request,
    db: Db,
    admin: Admin,
) -> EpisodeAdmin:
    avant = _lire(db, evenement_id)
    changes = {
        k: v for k, v in corps.model_dump(exclude_unset=True).items() if k in COLONNES_MODIFIABLES
    }
    if not changes:
        raise HTTPException(422, "Aucun champ à modifier")
    if "nom" in changes and changes["nom"] is None:
        raise HTTPException(422, "Le nom ne peut pas être vide")
    debut = changes.get("date_debut", avant.date_debut)
    fin = changes.get("date_fin", avant.date_fin)
    if debut is None:
        raise HTTPException(422, "date_debut ne peut pas être vide")
    if fin is not None and fin < debut:
        raise HTTPException(422, "date_fin doit être postérieure à date_debut")
    if "statut" in changes and changes["statut"] is not None:
        changes["statut"] = StatutEpisode(changes["statut"]).value
    affectations = ", ".join(f"{c} = :{c}" for c in changes)  # noms issus de la liste fermée
    db.execute(
        text(f"UPDATE evenement_inondation SET {affectations} WHERE id = :id"),  # noqa: S608 (colonnes en liste fermée)
        {**changes, "id": evenement_id},
    )
    # On journalise les champs modifiés et le changement de statut, pas les valeurs libres.
    details: dict[str, object] = {"champs": sorted(changes)}
    if "statut" in changes:
        details["statut"] = {"avant": avant.statut, "apres": changes["statut"]}
    journaliser(db, request, "modification", admin.id, f"evenement/{evenement_id}", details)
    db.commit()
    return _lire(db, evenement_id)
