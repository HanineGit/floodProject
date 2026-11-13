import pytest
from pydantic import ValidationError

from app.core.config import Settings

BASE = {"DATABASE_URL": "postgresql+psycopg://u:p@db:5432/flood", "JWT_SECRET": "x" * 32}


def test_cors_generique_refuse() -> None:
    with pytest.raises(ValidationError):
        Settings(**BASE, CORS_ORIGINS="*")  # type: ignore[arg-type]


def test_secret_jwt_trop_court_refuse() -> None:
    with pytest.raises(ValidationError):
        Settings(**{**BASE, "JWT_SECRET": "court"})  # type: ignore[arg-type]


def test_docs_desactivees_en_prod() -> None:
    assert Settings(**BASE, ENV="prod").docs_actives is False  # type: ignore[arg-type]
