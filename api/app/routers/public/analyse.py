"""Analyses : vulnérabilité, pluie, prévisions, fenêtres critiques, projections."""

from datetime import UTC, date, datetime, timedelta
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
    QuartierExpose,
    ResumeProjections,
    RisqueQuartier,
    SeriePluie,
    SeriePluieZone,
    Vulnerabilite,
)
from app.schemas.commun import REPONSE_GEOJSON
from app.services import geojson as gj
from app.services.zones import CodeZone, id_zone

router = APIRouter(tags=["Analyses"])

Db = Annotated[Session, Depends(get_db)]
DUREE_MAX_SERIE = timedelta(days=366)

# Zone obligatoire pour les modules propres à une zone (un modèle actif par zone).
ZoneRequise = Annotated[
    str, Query(pattern=r"^[A-Z]{3}$", description="Code de zone (DLA, EXN). Voir GET /zones")
]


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


class TriExposition(StrEnum):
    POPULATION = "population"  # le plus concerné = le plus d'habitants exposés
    SURFACE = "surface"


class Annee(IntEnum):
    A2020 = 2020  # référence « aujourd'hui »
    A2030 = 2030
    A2050 = 2050
    A2070 = 2070
    A2100 = 2100


@router.get("/vulnerabilite", response_model=Vulnerabilite)
def vulnerabilite(
    db: Db,
    zone: CodeZone = None,
    version: Annotated[str | None, Query(max_length=20, pattern=r"^[\w.-]+$")] = None,
) -> Vulnerabilite:
    p: dict[str, object] = {"zone": id_zone(db, zone)}
    filtre_zone = (
        "(CAST(:zone AS bigint) IS NULL OR q.arrondissement_id IN "
        "(SELECT id FROM arrondissement WHERE zone_id = :zone))"
    )
    if version is None:
        version = db.execute(
            text(
                "SELECT i.version FROM indice_vulnerabilite i JOIN quartier q "  # noqa: S608 (constantes SQL)
                f"ON q.id = i.quartier_id WHERE {filtre_zone} ORDER BY i.date_calcul DESC LIMIT 1"
            ),
            p,
        ).scalar()
        if version is None:
            raise HTTPException(404, "Aucun indice de vulnérabilité calculé")
    lignes = list(
        db.execute(
            text(
                "SELECT i.quartier_id, q.nom AS quartier, i.score, i.composantes, i.date_calcul "  # noqa: S608 (constantes SQL)
                "FROM indice_vulnerabilite i JOIN quartier q ON q.id = i.quartier_id "
                f"WHERE i.version = :v AND {filtre_zone} ORDER BY i.score DESC"
            ),
            {**p, "v": version},
        ).mappings()
    )
    if not lignes:
        raise HTTPException(404, "Version d'indice inconnue")
    return Vulnerabilite.model_validate(
        {
            "version": version,
            "date_calcul": max(x["date_calcul"] for x in lignes),
            "modele": _modele_exposition(db, int(lignes[0]["quartier_id"])),
            "quartiers": [dict(x) for x in lignes],
        }
    )


def _modele_exposition(db: Session, quartier_id: int) -> dict[str, object] | None:
    """Modèle d'exposition actif de la zone du quartier, avec l'AUC à afficher."""
    m = (
        db.execute(
            text(
                "SELECT m.nom, m.version, m.algorithme, CASE WHEN "
                "jsonb_typeof(m.metriques -> 'auc_quartier_cache') = 'number' "
                "THEN (m.metriques ->> 'auc_quartier_cache')::float END AS auc "
                "FROM modele m JOIN arrondissement a ON a.zone_id = m.zone_id "
                "JOIN quartier q ON q.arrondissement_id = a.id "
                "WHERE q.id = :q AND m.actif AND m.usage = 'exposition'"
            ),
            {"q": quartier_id},
        )
        .mappings()
        .first()
    )
    return dict(m) if m is not None else None


@router.get("/pluie/zone", response_model=SeriePluieZone)
def pluie_zone(
    db: Db,
    zone: ZoneRequise = "DLA",
    debut: date | None = None,
    fin: date | None = None,
) -> SeriePluieZone:
    """Pluie journalière de la ville et jours d'inondation documentés (graphique F-10)."""
    zone_id = id_zone(db, zone)
    if debut is not None and fin is not None and fin < debut:
        raise HTTPException(422, "Période invalide : debut <= fin")
    lignes = db.execute(
        text(
            "SELECT jour, pluie_moyenne_mm, pluie_max_mm, episode FROM pluie_zone "
            "WHERE zone_id = :z AND (CAST(:d AS date) IS NULL OR jour >= :d) "
            "AND (CAST(:f AS date) IS NULL OR jour <= :f) ORDER BY jour"
        ),
        {"z": zone_id, "d": debut, "f": fin},
    ).mappings()
    return SeriePluieZone.model_validate({"zone": zone, "jours": [dict(x) for x in lignes]})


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


def _modele_actif(db: Session, zone_id: int) -> tuple[int, ModeleResume]:
    m = (
        db.execute(
            text(
                "SELECT id, nom, version, algorithme FROM modele "
                "WHERE actif AND usage = 'prevision' AND zone_id = :z"
            ),
            {"z": zone_id},
        )
        .mappings()
        .first()
    )
    if m is None:
        raise HTTPException(404, "Aucun modèle de prévision actif pour cette zone")
    return int(m["id"]), ModeleResume.model_validate(dict(m))


def _emission(
    db: Session, modele_id: int, date_emission: datetime | None, quartier_id: int | None
) -> datetime:
    """Émission demandée (rejeu d'une prévision passée) ou la plus récente du modèle actif."""
    if date_emission is not None:
        return date_emission
    trouvee = db.execute(
        text(
            "SELECT max(date_emission) FROM prevision_risque WHERE modele_id = :m "
            "AND (CAST(:q AS bigint) IS NULL OR quartier_id = :q)"
        ),
        {"m": modele_id, "q": quartier_id},
    ).scalar()
    if trouvee is None:
        raise HTTPException(404, "Aucune prévision disponible")
    return trouvee  # type: ignore[no-any-return]


@router.get("/previsions", response_model=Previsions)
def previsions(
    db: Db,
    zone: ZoneRequise = "DLA",
    horizon: Horizon = Horizon.H24,
    date_emission: Annotated[
        datetime | None, Query(description="Rejouer une émission passée (ISO 8601)")
    ] = None,
) -> Previsions:
    zone_id = id_zone(db, zone, "prevoir")
    assert zone_id is not None  # noqa: S101 (zone toujours fournie ici)
    modele_id, modele = _modele_actif(db, zone_id)
    emission = _emission(db, modele_id, date_emission, None)
    lignes = list(
        db.execute(
            text(
                "SELECT pr.quartier_id, q.nom AS quartier, pr.date_cible, pr.probabilite, "
                "pr.niveau FROM prevision_risque pr JOIN quartier q ON q.id = pr.quartier_id "
                "WHERE pr.modele_id = :m AND pr.date_emission = :e AND pr.horizon_h = :h "
                "ORDER BY pr.probabilite DESC"
            ),
            {"m": modele_id, "e": emission, "h": int(horizon)},
        ).mappings()
    )
    if not lignes:
        raise HTTPException(404, "Aucune prévision pour cette émission et cet horizon")
    return Previsions(
        zone=zone,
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
    q = db.execute(
        text(
            "SELECT q.nom, a.zone_id FROM quartier q "
            "JOIN arrondissement a ON a.id = q.arrondissement_id WHERE q.id = :id"
        ),
        {"id": quartier_id},
    ).first()
    if q is None:
        raise HTTPException(404, "Quartier introuvable")
    modele_id, modele = _modele_actif(db, int(q.zone_id))
    emission = _emission(db, modele_id, date_emission, quartier_id)
    lignes = db.execute(
        text(
            "SELECT horizon_h, date_cible, probabilite, niveau, facteurs FROM prevision_risque "
            "WHERE modele_id = :m AND quartier_id = :q AND date_emission = :e "
            "ORDER BY horizon_h"
        ),
        {"m": modele_id, "q": quartier_id, "e": emission},
    ).mappings()
    return PrevisionsQuartier.model_validate(
        {
            "quartier_id": quartier_id,
            "quartier": q.nom,
            "date_emission": emission,
            "modele": modele,
            "previsions": [dict(x) for x in lignes],
        }
    )


@router.get("/fenetres-critiques", response_model=list[FenetreCritique])
def fenetres_critiques(
    db: Db,
    zone: ZoneRequise = "DLA",
    depuis: Annotated[
        datetime | None, Query(description="Par défaut : maintenant (rejeu possible)")
    ] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[FenetreCritique]:
    lignes = db.execute(
        text(
            "SELECT debut, fin, pluie_prevue_mm, maree_max_m, niveau FROM fenetre_critique "
            "WHERE zone_id = :z AND fin >= :depuis ORDER BY debut LIMIT :limit"
        ),
        {
            "z": id_zone(db, zone, "prevoir"),
            "depuis": depuis or datetime.now(UTC),
            "limit": limit,
        },
    ).mappings()
    return [FenetreCritique.model_validate(dict(x)) for x in lignes]


@router.get("/projections", response_class=Response, responses=REPONSE_GEOJSON)
def projections(
    db: Db,
    zone: ZoneRequise = "DLA",
    annee: Annee = Annee.A2050,
    ssp: Ssp = Ssp.SSP2_45,
    borne: Borne = Borne.MEDIANE,
    scenario_mangrove: ScenarioMangrove = ScenarioMangrove.TENDANCE,
    tolerance: Annotated[float, Query(ge=0, le=1e-3)] = gj.TOLERANCE_EMPRISE,
) -> Response:
    # Montée du niveau de la mer : uniquement dans une zone côtière (module « projeter »).
    id_zone(db, zone, "projeter")
    sql = gj.collection(
        "SELECT json_build_object('type', 'Feature', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        f"'geometry', {gj.geometrie('p.geom')}, "
        "'properties', json_build_object('annee', p.annee, 'ssp', p.ssp, 'borne', p.borne, "
        "'scenario_mangrove', p.scenario_mangrove, 'montee_mer_m', p.montee_mer_m, "
        "'niveau_eau_m', p.niveau_eau_m, 'surface_ha', p.surface_ha, "
        "'population', p.population)) AS feature "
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


_EXPOSITION = (
    "SELECT pq.quartier_id, q.nom AS quartier, a.nom AS arrondissement, pq.surface_ha, "
    "pq.part_surface, pq.population FROM projection_quartier pq "
    "JOIN projection p ON p.id = pq.projection_id "
    "JOIN quartier q ON q.id = pq.quartier_id "
    "JOIN arrondissement a ON a.id = q.arrondissement_id "
    "WHERE p.annee = :annee AND p.ssp = :ssp AND p.borne = :borne "
    "AND p.scenario_mangrove = :scenario ORDER BY "
)
# Requêtes entièrement constantes : l'ordre choisi n'insère jamais de valeur reçue.
_REQUETES_EXPOSITION = {
    TriExposition.POPULATION: _EXPOSITION
    + "pq.population DESC NULLS LAST, pq.surface_ha DESC, q.nom",
    TriExposition.SURFACE: _EXPOSITION + "pq.surface_ha DESC, q.nom",
}


@router.get("/projections/quartiers", response_model=list[QuartierExpose])
def projections_quartiers(
    db: Db,
    zone: ZoneRequise = "DLA",
    annee: Annee = Annee.A2050,
    ssp: Ssp = Ssp.SSP2_45,
    borne: Borne = Borne.MEDIANE,
    scenario_mangrove: ScenarioMangrove = ScenarioMangrove.TENDANCE,
    tri: TriExposition = TriExposition.POPULATION,
) -> list[QuartierExpose]:
    """Quartiers exposés, du plus concerné (habitants exposés) au moins concerné."""
    id_zone(db, zone, "projeter")
    lignes = db.execute(
        text(_REQUETES_EXPOSITION[tri]),
        {
            "annee": int(annee),
            "ssp": ssp.value,
            "borne": borne.value,
            "scenario": scenario_mangrove.value,
        },
    ).mappings()
    return [QuartierExpose.model_validate(dict(x)) for x in lignes]


@router.get("/projections/resume", response_model=ResumeProjections)
def projections_resume(db: Db, zone: ZoneRequise = "DLA") -> ResumeProjections:
    """Pleine mer de référence, totaux, limites à afficher et scénario mangrove."""
    zone_id = id_zone(db, zone, "projeter")
    ligne = db.execute(
        text("SELECT contenu, updated_at FROM projection_resume WHERE zone_id = :z"),
        {"z": zone_id},
    ).first()
    if ligne is None:
        raise HTTPException(404, "Aucun résumé de projections pour cette zone")
    return ResumeProjections(zone=zone, mis_a_jour=ligne.updated_at, contenu=ligne.contenu)
