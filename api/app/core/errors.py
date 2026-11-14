"""Erreurs au format application/problem+json (RFC 9457), sans trace technique (section 10.1)."""

import logging
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("api.erreurs")
PROBLEM_JSON = "application/problem+json"


def probleme(
    status: int, detail: str | None = None, headers: dict[str, str] | None = None
) -> JSONResponse:
    titre = HTTPStatus(status).phrase
    corps = {"type": "about:blank", "title": titre, "status": status, "detail": detail or titre}
    return JSONResponse(corps, status_code=status, media_type=PROBLEM_JSON, headers=headers)


def enregistrer_gestionnaires(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        return probleme(exc.status_code, str(exc.detail), getattr(exc, "headers", None))

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        # On renvoie l'emplacement et le type de l'erreur, jamais la valeur reçue.
        champs = [".".join(str(p) for p in e["loc"]) + f" ({e['type']})" for e in exc.errors()]
        return probleme(422, "Paramètres invalides : " + ", ".join(champs))

    @app.exception_handler(Exception)
    async def _inattendue(request: Request, exc: Exception) -> JSONResponse:
        logger.error(
            "Erreur non gérée",
            exc_info=exc,
            extra={
                "ctx": {
                    "request_id": getattr(request.state, "request_id", None),
                    "chemin": request.url.path,
                }
            },
        )
        return probleme(500, "Erreur interne du serveur")
