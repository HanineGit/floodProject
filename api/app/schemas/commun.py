"""Schémas transverses : pagination, GeoJSON (documentation OpenAPI)."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class Page[T](BaseModel):
    total: int
    limit: int
    offset: int
    elements: list[T]


class Feature(BaseModel):
    type: Literal["Feature"] = "Feature"
    geometry: dict[str, Any] | None
    properties: dict[str, Any]


class FeatureCollection(BaseModel):
    """Réponse GeoJSON en EPSG:4326 (section 10.1), produite directement par PostGIS."""

    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[Feature] = Field(default_factory=list)


REPONSE_GEOJSON: dict[int | str, dict[str, Any]] = {
    200: {
        "description": "FeatureCollection GeoJSON (EPSG:4326)",
        "content": {"application/geo+json": {"schema": FeatureCollection.model_json_schema()}},
    }
}
