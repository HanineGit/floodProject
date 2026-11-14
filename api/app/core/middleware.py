"""Middlewares transverses : identifiant de requête, journal d'accès, taille de corps, en-têtes."""

import hashlib
import logging
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.errors import probleme

logger = logging.getLogger("api.acces")

TAILLE_MAX_CORPS = 1024 * 1024  # 1 Mo (section 12.7)

EN_TETES_SECURITE = {
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
}

# Routes jamais mises en cache : données personnelles, jetons, état du service.
PREFIXES_PRIVES = ("/api/v1/auth", "/api/v1/admin", "/api/v1/health")
CACHE_PUBLIC = "public, max-age=300"


class LimiteTailleCorps:
    """Refuse les corps de plus de 1 Mo, même envoyés par morceaux sans Content-Length."""

    def __init__(self, app: ASGIApp, maximum: int = TAILLE_MAX_CORPS) -> None:
        self.app = app
        self.maximum = maximum

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        longueur = dict(scope["headers"]).get(b"content-length")
        if longueur is not None and (not longueur.isdigit() or int(longueur) > self.maximum):
            await probleme(413, "Corps de requête trop volumineux")(scope, receive, send)
            return

        recu = 0

        async def receive_borne() -> Message:
            nonlocal recu
            message = await receive()
            if message["type"] == "http.request":
                recu += len(message.get("body", b""))
                if recu > self.maximum:
                    raise _CorpsTropGros
            return message

        try:
            await self.app(scope, receive_borne, send)
        except _CorpsTropGros:
            await probleme(413, "Corps de requête trop volumineux")(scope, receive, send)


class _CorpsTropGros(Exception):
    pass


class ContexteRequete(BaseHTTPMiddleware):
    """Identifiant de requête, en-têtes de sécurité et journal d'accès sans en-têtes."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        request_id = uuid.uuid4().hex
        request.state.request_id = request_id
        debut = time.perf_counter()
        reponse = await call_next(request)
        reponse = await _politique_cache(request, reponse)
        reponse.headers.update(EN_TETES_SECURITE)
        if request.url.path.endswith(("/docs", "/redoc")):
            # Swagger/ReDoc (désactivés en prod) chargent des scripts : pas de CSP stricte.
            del reponse.headers["Content-Security-Policy"]
        reponse.headers["X-Request-ID"] = request_id
        logger.info(
            "requete",
            extra={
                "ctx": {
                    "request_id": request_id,
                    "methode": request.method,
                    "chemin": request.url.path,
                    "statut": reponse.status_code,
                    "duree_ms": round((time.perf_counter() - debut) * 1000, 1),
                }
            },
        )
        return reponse


async def _politique_cache(request: Request, reponse: Response) -> Response:
    """Cache client sur les lectures publiques (section 10.4), avec ETag et réponse 304.

    Tout le reste (authentification, administration, erreurs, écritures) est en no-store.
    """
    public = (
        request.method == "GET"
        and reponse.status_code == 200
        and not request.url.path.startswith(PREFIXES_PRIVES)
    )
    if not public:
        reponse.headers["Cache-Control"] = "no-store"
        return reponse

    corps = b"".join([morceau async for morceau in reponse.body_iterator])  # type: ignore[attr-defined]
    etag = '"' + hashlib.sha256(corps).hexdigest()[:32] + '"'
    en_tetes = {k: v for k, v in reponse.headers.items() if k.lower() != "content-length"}
    en_tetes.update({"ETag": etag, "Cache-Control": CACHE_PUBLIC})
    if _etag_correspond(request.headers.get("if-none-match"), etag):
        en_tetes.pop("content-type", None)
        return Response(status_code=304, headers=en_tetes)
    return Response(content=corps, status_code=200, headers=en_tetes)


def _etag_correspond(if_none_match: str | None, etag: str) -> bool:
    """Comparaison faible imposée par la RFC 9110 (section 13.1.2) pour If-None-Match.

    nginx transforme l'ETag en ETag faible (W/"…") quand il compresse la réponse : sans
    cette comparaison, le cache client ne fonctionnerait plus derrière le proxy.
    """
    if not if_none_match:
        return False
    candidats = {v.strip().removeprefix("W/") for v in if_none_match.split(",")}
    return "*" in candidats or etag in candidats
