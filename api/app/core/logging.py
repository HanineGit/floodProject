"""Journaux structurés JSON, sans donnée sensible (NF-13, section 12.11)."""

import json
import logging
import sys
from datetime import UTC, datetime

_CHAMPS_INTERDITS = {"password", "mot_de_passe", "token", "jeton", "authorization", "cookie"}


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entree: dict[str, object] = {
            "ts": datetime.fromtimestamp(record.created, tz=UTC).isoformat(),
            "niveau": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        extra = getattr(record, "ctx", None)
        if isinstance(extra, dict):
            entree.update({k: v for k, v in extra.items() if k.lower() not in _CHAMPS_INTERDITS})
        if record.exc_info:
            entree["exception"] = self.formatException(record.exc_info)
        return json.dumps(entree, ensure_ascii=False, default=str)


def configurer_logging(niveau: str) -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    racine = logging.getLogger()
    racine.handlers = [handler]
    racine.setLevel(niveau.upper())
    # Journal d'accès uvicorn remplacé par notre middleware (aucun en-tête journalisé).
    logging.getLogger("uvicorn.access").disabled = True
