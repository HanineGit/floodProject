"""Épisodes d'inondation : liste, fiche, emprise, statistiques, images, validation."""

from datetime import date
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.commun import REPONSE_GEOJSON, Page
from app.schemas.evenements import (
    EvenementResume,
    FicheEvenement,
    ImageEpisode,
    StatQuartier,
    Validation,
)
from app.services import geojson as gj
from app.services.zones import CodeZone, id_zone

router = APIRouter(prefix="/evenements", tags=["Épisodes"])

Db = Annotated[Session, Depends(get_db)]
IdEvenement = Annotated[int, Path(gt=0)]

# Un quartier est considéré comme « détecté inondé » au-delà de ce pourcentage de surface.
SEUIL_DETECTION_PCT = Decimal("1.0")
# Ordre de préférence quand aucune méthode n'est demandée.
PREFERENCE_METHODES = ("FUSION", "DSWX", "LOG_RATIO", "VEG_INONDEE")


class Methode(StrEnum):
    FUSION = "FUSION"
    DSWX = "DSWX"
    LOG_RATIO = "LOG_RATIO"
    VEG_INONDEE = "VEG_INONDEE"


def _verifier_episode_public(db: Session, evenement_id: int) -> None:
    """404 si l'épisode n'existe pas OU n'est pas validé : on ne révèle pas les brouillons."""
    existe = db.execute(
        text("SELECT 1 FROM evenement_inondation WHERE id = :id AND statut = 'valide'"),
        {"id": evenement_id},
    ).first()
    if existe is None:
        raise HTTPException(404, "Épisode introuvable")


_COLONNES_RESUME = (
    "e.id, (SELECT code FROM zone z WHERE z.id = e.zone_id) AS zone, e.nom, e.date_debut, "
    "e.date_fin, e.pluie_24h_mm, e.pluie_72h_mm, e.surface_inondee_ha"
)


@router.get("", response_model=Page[EvenementResume])
def liste(
    db: Db,
    zone: CodeZone = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[EvenementResume]:
    filtre = {"zone": id_zone(db, zone)}
    condition = "e.statut = 'valide' AND (CAST(:zone AS bigint) IS NULL OR e.zone_id = :zone)"
    total = db.execute(
        text(f"SELECT count(*) FROM evenement_inondation e WHERE {condition}"),  # noqa: S608 (constantes SQL)
        filtre,
    ).scalar_one()
    lignes = db.execute(
        text(
            f"SELECT {_COLONNES_RESUME} FROM evenement_inondation e WHERE {condition} "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
            "ORDER BY e.date_debut DESC LIMIT :limit OFFSET :offset"
        ),
        {"limit": limit, "offset": offset, **filtre},
    ).mappings()
    return Page[EvenementResume](
        total=total,
        limit=limit,
        offset=offset,
        elements=[EvenementResume.model_validate(dict(x)) for x in lignes],
    )


@router.get("/{evenement_id}", response_model=FicheEvenement)
def fiche(db: Db, evenement_id: IdEvenement) -> FicheEvenement:
    _verifier_episode_public(db, evenement_id)
    p = {"id": evenement_id}
    e = (
        db.execute(
            text(
                f"SELECT {_COLONNES_RESUME}, e.description, e.capteur, e.reference_sans_crue, "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
                "e.surfaces_ha FROM evenement_inondation e "
                "WHERE e.id = :id"
            ),
            p,
        )
        .mappings()
        .one()
    )
    methodes = db.execute(
        text("SELECT DISTINCT methode FROM carte_inondation WHERE evenement_id = :id"), p
    ).scalars()
    nb_touches = db.execute(
        text(
            "SELECT count(*) FROM stat_quartier_evenement "
            "WHERE evenement_id = :id AND pct_inonde >= :seuil"
        ),
        {**p, "seuil": SEUIL_DETECTION_PCT},
    ).scalar_one()
    acquisitions = db.execute(
        text(
            "SELECT DISTINCT a.capteur, a.produit, a.date_acquisition, a.direction "
            "FROM acquisition a JOIN carte_inondation_acquisition ca ON ca.acquisition_id = a.id "
            "JOIN carte_inondation c ON c.id = ca.carte_id WHERE c.evenement_id = :id "
            "ORDER BY a.date_acquisition"
        ),
        p,
    ).mappings()
    observations = db.execute(
        text(
            "SELECT methode, date_observation, surface_ha, confiance_moyenne "
            "FROM carte_inondation WHERE evenement_id = :id ORDER BY date_observation, methode"
        ),
        p,
    ).mappings()
    return FicheEvenement.model_validate(
        {
            **e,
            "methodes_disponibles": sorted(methodes, key=_rang_methode),
            "observations": [dict(o) for o in observations],
            "nb_quartiers_touches": nb_touches,
            "acquisitions": [dict(a) for a in acquisitions],
        }
    )


def _rang_methode(m: str) -> int:
    return PREFERENCE_METHODES.index(m) if m in PREFERENCE_METHODES else len(PREFERENCE_METHODES)


@router.get("/{evenement_id}/emprise", response_class=Response, responses=REPONSE_GEOJSON)
def emprise(
    db: Db,
    evenement_id: IdEvenement,
    methode: Annotated[Methode | None, Query(description="Par défaut : la meilleure")] = None,
    date_observation: Annotated[
        date | None, Query(description="Jour d'observation (UTC). Par défaut : le pic de crue")
    ] = None,
    tolerance: Annotated[float, Query(ge=0, le=1e-3)] = gj.TOLERANCE_EMPRISE,
) -> Response:
    _verifier_episode_public(db, evenement_id)
    if methode is None:
        dispo = list(
            db.execute(
                text("SELECT DISTINCT methode FROM carte_inondation WHERE evenement_id = :id"),
                {"id": evenement_id},
            ).scalars()
        )
        if not dispo:
            raise HTTPException(404, "Aucune carte d'inondation pour cet épisode")
        choisie = min(dispo, key=_rang_methode)
    else:
        choisie = methode.value
    if date_observation is None:
        # Pic de crue : la date où la carte de cette méthode couvre la plus grande surface.
        date_observation = db.execute(
            text(
                "SELECT (date_observation AT TIME ZONE 'UTC')::date FROM carte_inondation "
                "WHERE evenement_id = :id AND methode = :m AND date_observation IS NOT NULL "
                "ORDER BY surface_ha DESC NULLS LAST LIMIT 1"
            ),
            {"id": evenement_id, "m": choisie},
        ).scalar()
    sql = gj.collection(
        "SELECT json_build_object('type', 'Feature', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        f"'geometry', {gj.geometrie('c.geom')}, "
        "'properties', json_build_object('carte_id', c.id, 'methode', c.methode, "
        "'date_observation', c.date_observation, 'surface_ha', c.surface_ha, "
        "'confiance_moyenne', c.confiance_moyenne)) AS feature "
        "FROM carte_inondation c WHERE c.evenement_id = :id AND c.methode = :methode "
        "AND c.geom IS NOT NULL AND (CAST(:jour AS date) IS NULL "
        "OR (c.date_observation AT TIME ZONE 'UTC')::date = :jour)"
    )
    params = {
        "id": evenement_id,
        "methode": choisie,
        "jour": date_observation,
        "tolerance": tolerance,
    }
    return gj.reponse_geojson(db, sql, params)


def requete_statistiques(db: Session, evenement_id: int) -> list[dict[str, Any]]:
    return [
        dict(x)
        for x in db.execute(
            text(
                "SELECT q.id AS quartier_id, q.nom AS quartier, a.nom AS arrondissement, "
                "s.surface_inondee_ha, s.pct_inonde, s.population_exposee, s.cite_par_reference "
                "FROM stat_quartier_evenement s JOIN quartier q ON q.id = s.quartier_id "
                "JOIN arrondissement a ON a.id = q.arrondissement_id "
                "WHERE s.evenement_id = :id ORDER BY s.pct_inonde DESC, q.nom"
            ),
            {"id": evenement_id},
        ).mappings()
    ]


@router.get("/{evenement_id}/statistiques", response_model=list[StatQuartier])
def statistiques(db: Db, evenement_id: IdEvenement) -> list[StatQuartier]:
    _verifier_episode_public(db, evenement_id)
    return [StatQuartier.model_validate(x) for x in requete_statistiques(db, evenement_id)]


@router.get("/{evenement_id}/images", response_model=list[ImageEpisode])
def images(db: Db, evenement_id: IdEvenement) -> list[ImageEpisode]:
    _verifier_episode_public(db, evenement_id)
    lignes = db.execute(
        text(
            "SELECT moment, chemin_web, date_acquisition, ST_XMin(emprise) AS o, "
            "ST_YMin(emprise) AS s, ST_XMax(emprise) AS e, ST_YMax(emprise) AS n "
            "FROM image_evenement WHERE evenement_id = :id ORDER BY moment DESC"
        ),
        {"id": evenement_id},
    ).mappings()
    return [
        ImageEpisode(
            moment=x["moment"],
            url=f"/static/{x['chemin_web']}",
            emprise=(x["o"], x["s"], x["e"], x["n"]),
            date_acquisition=x["date_acquisition"],
        )
        for x in lignes
    ]


@router.get("/{evenement_id}/validation", response_model=Validation)
def validation(db: Db, evenement_id: IdEvenement) -> Validation:
    """Concordance avec les références d'impact VÉRIFIÉES par une seconde personne (F-18)."""
    _verifier_episode_public(db, evenement_id)
    p = {"id": evenement_id}
    lignes = list(
        db.execute(
            text(
                "SELECT COALESCE(q.nom, r.quartier_texte) AS quartier, r.source, r.url, "
                "r.type_impact, s.pct_inonde FROM reference_impact r "
                "LEFT JOIN quartier q ON q.id = r.quartier_id "
                "LEFT JOIN stat_quartier_evenement s "
                "  ON s.quartier_id = r.quartier_id AND s.evenement_id = r.evenement_id "
                "WHERE r.evenement_id = :id AND r.verifie_par IS NOT NULL ORDER BY quartier"
            ),
            p,
        ).mappings()
    )
    non_verifiees = db.execute(
        text(
            "SELECT count(*) FROM reference_impact WHERE evenement_id = :id AND verifie_par IS NULL"
        ),
        p,
    ).scalar_one()
    details = [
        {
            **x,
            "detecte": x["pct_inonde"] is not None and x["pct_inonde"] >= SEUIL_DETECTION_PCT,
        }
        for x in lignes
    ]
    satellite = db.execute(
        text(
            "SELECT validation_carte, comparaison_capteurs FROM evenement_inondation WHERE id = :id"
        ),
        p,
    ).one()
    nb_ok = sum(d["detecte"] for d in details)
    taux = (Decimal(nb_ok) / len(details) * 100).quantize(Decimal("0.1")) if details else None
    return Validation.model_validate(
        {
            "carte_officielle": satellite.validation_carte,
            "comparaison_capteurs": satellite.comparaison_capteurs,
            "seuil_pct": SEUIL_DETECTION_PCT,
            "nb_references": len(details),
            "nb_concordantes": nb_ok,
            "taux_concordance": taux,
            "nb_non_verifiees": non_verifiees,
            "details": details,
        }
    )
