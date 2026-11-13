"""Analyses : vulnérabilité, pluie, prévisions, fenêtres critiques, projections."""

from datetime import UTC, datetime, timedelta
from enum import IntEnum, StrEnum
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.analyse import (
    FenetreCritique,
    ModeleResume,
    Previsions,
    PrevisionsQuartier,
    RisqueQuartier,
    SeriePluie,
    Vulnerabilite,
)
from app.schemas.commun import REPONSE_GEOJSON
from app.services import geojson as gj

router = APIRouter(tags=["Analyses"])

Db = Annotated[Session, Depends(get_db)]
DUREE_MAX_SERIE = timedelta(days=366)


class Horizon(IntEnum):
    H24 = 24
    H48 = 48
    H72 = 72


class Ssp(StrEnum):
    SSP2_45 = "SSP2-4.5"
    SSP5_85 = "SSP5-8.5"


class Borne(StrEnum):
    BASSE = "basse"
    MEDIANE = "mediane"
    HAUTE = "haute"


class ScenarioMangrove(StrEnum):
    PRESERVEE = "preservee"
    TENDANCE = "tendance"


class Annee(IntEnum):
    A2030 = 2030
    A2050 = 2050
    A2100 = 2100


@router.get("/vulnerabilite", response_model=Vulnerabilite)
def vulnerabilite(
    db: Db,
    version: Annotated[str | None, Query(max_length=20, pattern=r"^[\w.-]+$")] = None,
) -> Vulnerabilite:
    if version is None:
        version = db.execute(
            text("SELECT version FROM indice_vulnerabilite ORDER BY date_calcul DESC LIMIT 1")
        ).scalar()
        if version is None:
            raise HTTPException(404, "Aucun indice de vulnérabilité calculé")
    lignes = list(
        db.execute(
            text(
                "SELECT i.quartier_id, q.nom AS quartier, i.score, i.composantes, i.date_calcul "
                "FROM indice_vulnerabilite i JOIN quartier q ON q.id = i.quartier_id "
                "WHERE i.version = :v ORDER BY i.score DESC"
            ),
            {"v": version},
        ).mappings()
    )
    if not lignes:
        raise HTTPException(404, "Version d'indice inconnue")
    return Vulnerabilite.model_validate(
        {
            "version": version,
            "date_calcul": max(x["date_calcul"] for x in lignes),
            "quartiers": [dict(x) for x in lignes],
        }
    )


@router.get("/pluie", response_model=SeriePluie)
def pluie(
    db: Db,
    quartier_id: Annotated[int, Query(gt=0)],
    debut: datetime,
    fin: datetime,
) -> SeriePluie:
    """Observations + dernière prévision émise sur la période (max 366 jours)."""
    if debut.tzinfo is None or fin.tzinfo is None:
        raise HTTPException(422, "Les dates doivent préciser le fuseau (ex. 2026-09-10T00:00Z)")
    if not debut < fin or fin - debut > DUREE_MAX_SERIE:
        raise HTTPException(422, "Période invalide : debut < fin et 366 jours au maximum")
    lignes = db.execute(
        text(
            "WITH derniere AS (SELECT max(date_emission) AS d FROM serie_pluie "
            "  WHERE quartier_id = :q AND type = 'prevision') "
            "SELECT horodatage, precip_mm, type, source_code AS source, date_emission "
            "FROM serie_pluie, derniere WHERE quartier_id = :q "
            "AND horodatage >= :debut AND horodatage < :fin "
            "AND (type = 'observation' OR date_emission = derniere.d) ORDER BY horodatage, type"
        ),
        {"q": quartier_id, "debut": debut, "fin": fin},
    ).mappings()
    return SeriePluie.model_validate(
        {
            "quartier_id": quartier_id,
            "debut": debut,
            "fin": fin,
            "points": [dict(x) for x in lignes],
        }
    )


def _emission(db: Session, date_emission: datetime | None, quartier_id: int | None) -> datetime:
    """Émission demandée (rejeu d'une prévision passée) ou la plus récente du modèle actif."""
    if date_emission is not None:
        return date_emission
    trouvee = db.execute(
        text(
            "SELECT max(pr.date_emission) FROM prevision_risque pr "
            "JOIN modele m ON m.id = pr.modele_id AND m.actif "
            "WHERE CAST(:q AS bigint) IS NULL OR pr.quartier_id = :q"
        ),
        {"q": quartier_id},
    ).scalar()
    if trouvee is None:
        raise HTTPException(404, "Aucune prévision disponible")
    return trouvee  # type: ignore[no-any-return]


_MODELE_ACTIF = "SELECT nom, version, algorithme FROM modele WHERE actif"


def _modele_actif(db: Session) -> ModeleResume:
    m = db.execute(text(_MODELE_ACTIF)).mappings().first()
    if m is None:
        raise HTTPException(404, "Aucun modèle actif")
    return ModeleResume.model_validate(dict(m))


@router.get("/previsions", response_model=Previsions)
def previsions(
    db: Db,
    horizon: Horizon = Horizon.H24,
    date_emission: Annotated[
        datetime | None, Query(description="Rejouer une émission passée (ISO 8601)")
    ] = None,
) -> Previsions:
    modele = _modele_actif(db)
    emission = _emission(db, date_emission, None)
    lignes = list(
        db.execute(
            text(
                "SELECT pr.quartier_id, q.nom AS quartier, pr.date_cible, pr.probabilite, "
                "pr.niveau FROM prevision_risque pr JOIN quartier q ON q.id = pr.quartier_id "
                "JOIN modele m ON m.id = pr.modele_id AND m.actif "
                "WHERE pr.date_emission = :e AND pr.horizon_h = :h ORDER BY pr.probabilite DESC"
            ),
            {"e": emission, "h": int(horizon)},
        ).mappings()
    )
    if not lignes:
        raise HTTPException(404, "Aucune prévision pour cette émission et cet horizon")
    return Previsions(
        date_emission=emission,
        horizon_h=int(horizon),
        modele=modele,
        quartiers=[RisqueQuartier.model_validate(dict(x)) for x in lignes],
    )


@router.get("/previsions/quartiers/{quartier_id}", response_model=PrevisionsQuartier)
def previsions_quartier(
    db: Db,
    quartier_id: Annotated[int, Path(gt=0)],
    date_emission: datetime | None = None,
) -> PrevisionsQuartier:
    nom = db.execute(text("SELECT nom FROM quartier WHERE id = :id"), {"id": quartier_id}).scalar()
    if nom is None:
        raise HTTPException(404, "Quartier introuvable")
    modele = _modele_actif(db)
    emission = _emission(db, date_emission, quartier_id)
    lignes = db.execute(
        text(
            "SELECT pr.horizon_h, pr.date_cible, pr.probabilite, pr.niveau, pr.facteurs "
            "FROM prevision_risque pr JOIN modele m ON m.id = pr.modele_id AND m.actif "
            "WHERE pr.quartier_id = :q AND pr.date_emission = :e ORDER BY pr.horizon_h"
        ),
        {"q": quartier_id, "e": emission},
    ).mappings()
    return PrevisionsQuartier.model_validate(
        {
            "quartier_id": quartier_id,
            "quartier": nom,
            "date_emission": emission,
            "modele": modele,
            "previsions": [dict(x) for x in lignes],
        }
    )


@router.get("/fenetres-critiques", response_model=list[FenetreCritique])
def fenetres_critiques(
    db: Db,
    depuis: Annotated[
        datetime | None, Query(description="Par défaut : maintenant (rejeu possible)")
    ] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[FenetreCritique]:
    lignes = db.execute(
        text(
            "SELECT debut, fin, pluie_prevue_mm, maree_max_m, niveau FROM fenetre_critique "
            "WHERE fin >= :depuis ORDER BY debut LIMIT :limit"
        ),
        {"depuis": depuis or datetime.now(UTC), "limit": limit},
    ).mappings()
    return [FenetreCritique.model_validate(dict(x)) for x in lignes]


@router.get("/projections", response_class=Response, responses=REPONSE_GEOJSON)
def projections(
    db: Db,
    annee: Annee = Annee.A2050,
    ssp: Ssp = Ssp.SSP2_45,
    borne: Borne = Borne.MEDIANE,
    scenario_mangrove: ScenarioMangrove = ScenarioMangrove.TENDANCE,
    tolerance: Annotated[float, Query(ge=0, le=1e-3)] = gj.TOLERANCE_EMPRISE,
) -> Response:
    sql = gj.collection(
        "SELECT json_build_object('type', 'Feature', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        f"'geometry', {gj.geometrie('p.geom')}, "
        "'properties', json_build_object('annee', p.annee, 'ssp', p.ssp, 'borne', p.borne, "
        "'scenario_mangrove', p.scenario_mangrove, 'montee_mer_m', p.montee_mer_m, "
        "'surface_ha', p.surface_ha, 'population', p.population)) AS feature "
        "FROM projection p WHERE p.annee = :annee AND p.ssp = :ssp AND p.borne = :borne "
        "AND p.scenario_mangrove = :scenario"
    )
    params = {
        "annee": int(annee),
        "ssp": ssp.value,
        "borne": borne.value,
        "scenario": scenario_mangrove.value,
        "tolerance": tolerance,
    }
    return gj.reponse_geojson(db, sql, params)
