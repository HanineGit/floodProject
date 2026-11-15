"""Référentiels : arrondissements, quartiers, fiche quartier, sources (section 10.2)."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.commun import REPONSE_GEOJSON
from app.schemas.referentiel import FicheQuartier, Source
from app.services import geojson as gj
from app.services.zones import CodeZone, id_zone

router = APIRouter(tags=["Référentiels"])

Db = Annotated[Session, Depends(get_db)]
Tolerance = Annotated[
    float, Query(ge=0, le=1e-3, description="Simplification géométrique, en degrés")
]


@router.get("/arrondissements", response_class=Response, responses=REPONSE_GEOJSON)
def arrondissements(
    db: Db, zone: CodeZone = None, tolerance: Tolerance = gj.TOLERANCE_LIMITES
) -> Response:
    sql = gj.collection(
        "SELECT json_build_object('type', 'Feature', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        f"'geometry', {gj.geometrie('a.geom')}, "
        "'properties', json_build_object('id', a.id, 'code', a.code, 'nom', a.nom, "
        "'zone', z.code)) AS feature "
        "FROM arrondissement a JOIN zone z ON z.id = a.zone_id "
        "WHERE (CAST(:zone AS bigint) IS NULL OR a.zone_id = :zone) ORDER BY a.code"
    )
    return gj.reponse_geojson(db, sql, {"tolerance": tolerance, "zone": id_zone(db, zone)})


@router.get("/quartiers", response_class=Response, responses=REPONSE_GEOJSON)
def quartiers(
    db: Db,
    zone: CodeZone = None,
    arrondissement_id: Annotated[int | None, Query(gt=0)] = None,
    tolerance: Tolerance = gj.TOLERANCE_LIMITES,
) -> Response:
    # Score de vulnérabilité de la version la plus récente, utile pour colorer la carte.
    sql = gj.collection(
        "SELECT json_build_object('type', 'Feature', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        f"'geometry', {gj.geometrie('q.geom')}, "
        "'properties', json_build_object('id', q.id, 'nom', q.nom, "
        "'arrondissement_id', a.id, 'arrondissement', a.nom, 'zone', z.code, "
        "'population', q.population, 'methode_contour', q.methode_contour, "
        "'score_vulnerabilite', iv.score)) AS feature "
        "FROM quartier q JOIN arrondissement a ON a.id = q.arrondissement_id "
        "JOIN zone z ON z.id = a.zone_id "
        "LEFT JOIN LATERAL (SELECT score FROM indice_vulnerabilite i "
        "  WHERE i.quartier_id = q.id ORDER BY i.date_calcul DESC LIMIT 1) iv ON true "
        "WHERE (CAST(:arr AS bigint) IS NULL OR q.arrondissement_id = :arr) "
        "AND (CAST(:zone AS bigint) IS NULL OR a.zone_id = :zone) "
        "ORDER BY a.code, q.nom"
    )
    params = {"tolerance": tolerance, "arr": arrondissement_id, "zone": id_zone(db, zone)}
    return gj.reponse_geojson(db, sql, params)


@router.get("/quartiers/{quartier_id}", response_model=FicheQuartier)
def fiche_quartier(db: Db, quartier_id: Annotated[int, Path(gt=0)]) -> FicheQuartier:
    q = (
        db.execute(
            text(
                "SELECT q.id, q.nom, a.id AS arr_id, a.nom AS arr_nom, z.code AS zone, "
                "q.population, q.hand_moyen_m, q.altitude_moyenne_m, q.taux_bati, "
                "q.mangrove_perdue_ha FROM quartier q "
                "JOIN arrondissement a ON a.id = q.arrondissement_id "
                "JOIN zone z ON z.id = a.zone_id "
                "WHERE q.id = :id"
            ),
            {"id": quartier_id},
        )
        .mappings()
        .first()
    )
    if q is None:
        raise HTTPException(404, "Quartier introuvable")

    p = {"id": quartier_id}
    nb_episodes = db.execute(
        text(
            "SELECT count(*) FROM stat_quartier_evenement s "
            "JOIN evenement_inondation e ON e.id = s.evenement_id "
            "WHERE s.quartier_id = :id AND e.statut = 'valide' AND s.pct_inonde > 0"
        ),
        p,
    ).scalar_one()
    # Seules les références vérifiées par une seconde personne sont publiques (section 12.5).
    nb_citations = db.execute(
        text(
            "SELECT count(*) FROM reference_impact "
            "WHERE quartier_id = :id AND verifie_par IS NOT NULL"
        ),
        p,
    ).scalar_one()
    indice = (
        db.execute(
            text(
                "SELECT score, version, composantes FROM indice_vulnerabilite "
                "WHERE quartier_id = :id ORDER BY date_calcul DESC LIMIT 1"
            ),
            p,
        )
        .mappings()
        .first()
    )
    dernier = (
        db.execute(
            text(
                "SELECT e.id, e.nom, e.date_debut AS date, s.surface_inondee_ha, s.pct_inonde, "
                "s.population_exposee FROM stat_quartier_evenement s "
                "JOIN evenement_inondation e ON e.id = s.evenement_id "
                "WHERE s.quartier_id = :id AND e.statut = 'valide' "
                "ORDER BY e.date_debut DESC LIMIT 1"
            ),
            p,
        )
        .mappings()
        .first()
    )
    prevision = (
        db.execute(
            text(
                "SELECT pr.horizon_h, pr.date_emission, pr.date_cible, pr.probabilite, "
                "pr.niveau, pr.facteurs FROM prevision_risque pr "
                "JOIN modele m ON m.id = pr.modele_id AND m.actif AND m.usage = 'prevision' "
                "WHERE pr.quartier_id = :id AND pr.horizon_h = 24 "
                "ORDER BY pr.date_emission DESC LIMIT 1"
            ),
            p,
        )
        .mappings()
        .first()
    )
    sources = db.execute(
        text(
            "SELECT DISTINCT code FROM ("
            "  SELECT source_code AS code FROM serie_pluie WHERE quartier_id = :id "
            "  UNION SELECT sd.code FROM stat_quartier_evenement s "
            "  JOIN carte_inondation c ON c.evenement_id = s.evenement_id "
            "  JOIN carte_inondation_acquisition ca ON ca.carte_id = c.id "
            "  JOIN acquisition ac ON ac.id = ca.acquisition_id "
            "  JOIN source_donnee sd ON sd.id = ac.source_id WHERE s.quartier_id = :id"
            ") t ORDER BY code"
        ),
        p,
    ).scalars()

    return FicheQuartier.model_validate(
        {
            **q,
            "arrondissement": {"id": q["arr_id"], "nom": q["arr_nom"]},
            "nb_episodes_inondes": nb_episodes,
            "nb_citations_verifiees": nb_citations,
            "indice_vulnerabilite": dict(indice) if indice else None,
            "dernier_episode": dict(dernier) if dernier else None,
            "prevision": dict(prevision) if prevision else None,
            "sources": list(sources),
        }
    )


@router.get("/sources", response_model=list[Source])
def sources(db: Db) -> list[Source]:
    lignes = db.execute(
        text(
            "SELECT code, nom, fournisseur, url, licence, attribution "
            "FROM source_donnee ORDER BY code"
        )
    ).mappings()
    return [Source.model_validate(dict(ligne)) for ligne in lignes]
