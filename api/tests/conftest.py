import os

import pytest
from fastapi.testclient import TestClient

# Base PostGIS de test si fournie (TEST_API_URL), sinon base volontairement injoignable :
# les tests unitaires ne dépendent pas d'un PostgreSQL local.
os.environ.setdefault(
    "DATABASE_URL",
    os.environ.get("TEST_API_URL", "postgresql+psycopg://test:test@127.0.0.1:1/test"),
)
os.environ.setdefault("JWT_SECRET", "x" * 32)
os.environ.setdefault("CORS_ORIGINS", "http://localhost")

BASE_DISPONIBLE = "TEST_API_URL" in os.environ


@pytest.fixture
def client() -> TestClient:
    from app.main import app

    return TestClient(app)
