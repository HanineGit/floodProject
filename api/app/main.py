"""Point d'entrée de l'API floodProject."""

from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.core.config import get_settings
from app.core.errors import enregistrer_gestionnaires
from app.core.logging import configurer_logging
from app.core.middleware import ContexteRequete, LimiteTailleCorps
from app.routers.admin import audit as admin_audit
from app.routers.admin import evenements as admin_evenements
from app.routers.admin import pipeline as admin_pipeline
from app.routers.admin import references as admin_references
from app.routers.auth import connexion
from app.routers.public import analyse, evenements, export, referentiel, sante, zones
from app.schemas.commun import schemas_geojson

PREFIXE = "/api/v1"


def creer_app() -> FastAPI:
    s = get_settings()
    configurer_logging(s.LOG_LEVEL)

    app = FastAPI(
        title="floodProject API",
        version=__version__,
        docs_url=f"{PREFIXE}/docs" if s.docs_actives else None,
        redoc_url=f"{PREFIXE}/redoc" if s.docs_actives else None,
        openapi_url=f"{PREFIXE}/openapi.json" if s.docs_actives else None,
    )

    # Ordre : le dernier ajouté s'exécute en premier.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH"],
        allow_headers=["Authorization", "Content-Type", "If-None-Match"],
        expose_headers=["ETag", "X-Request-ID", "Content-Disposition"],
    )
    app.add_middleware(ContexteRequete)
    app.add_middleware(LimiteTailleCorps)

    enregistrer_gestionnaires(app)
    for module in (
        sante,
        zones,
        referentiel,
        evenements,
        analyse,
        export,
        connexion,
        admin_evenements,
        admin_references,
        admin_pipeline,
        admin_audit,
    ):
        app.include_router(module.router, prefix=PREFIXE)

    generer = app.openapi

    def openapi() -> dict[str, Any]:
        # Schémas GeoJSON déclarés dans components/schemas : les générateurs de types
        # (openapi-typescript) ne savent pas résoudre des $defs locaux.
        if app.openapi_schema is None:
            schema = generer()  # mémorise aussi le schéma dans app.openapi_schema
            schema.setdefault("components", {}).setdefault("schemas", {}).update(schemas_geojson())
            app.openapi_schema = schema
        return app.openapi_schema

    app.openapi = openapi  # type: ignore[method-assign]
    return app


app = creer_app()
