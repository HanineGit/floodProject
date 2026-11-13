"""Construction des réponses GeoJSON directement en PostGIS (NF-01, NF-03).

Le texte JSON est produit par la base et renvoyé tel quel : pas de désérialisation ni de
re-sérialisation en Python, ce qui reste rapide même pour des milliers de polygones.
"""

from typing import Any

from fastapi import Response
from sqlalchemy import text
from sqlalchemy.orm import Session

MEDIA_GEOJSON = "application/geo+json"
PRECISION = 6  # 6 décimales ≈ 10 cm : largement suffisant, et réponses plus légères

# Tolérances de simplification par défaut, en degrés (1e-4 ≈ 11 m à Douala)
TOLERANCE_LIMITES = 5e-5
TOLERANCE_EMPRISE = 1e-4


def collection(features_sql: str) -> str:
    """Enveloppe une sous-requête qui renvoie une colonne `feature` (json) par ligne."""
    return (
        "SELECT json_build_object('type', 'FeatureCollection', 'features', "  # noqa: S608 (constantes SQL, valeurs en paramètres liés)
        "COALESCE(json_agg(f.feature), '[]'::json))::text "
        f"FROM ({features_sql}) AS f"
    )


def geometrie(colonne: str) -> str:
    """Expression SQL : polygones simplifiés (paramètre :tolerance) en GeoJSON.

    ST_Multi garantit un type constant (MultiPolygon) : la simplification peut sinon
    renvoyer un simple Polygon, ce qui obligerait le frontend à gérer les deux cas.
    """
    return (
        "ST_AsGeoJSON(ST_Multi(ST_SimplifyPreserveTopology("
        f"{colonne}, :tolerance)), {PRECISION})::json"
    )


def reponse_geojson(db: Session, sql: str, params: dict[str, Any]) -> Response:
    contenu = db.execute(text(sql), params).scalar_one()
    return Response(content=contenu, media_type=MEDIA_GEOJSON)
