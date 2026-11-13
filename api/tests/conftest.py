import os

import pytest
from fastapi.testclient import TestClient

# Base volontairement injoignable : les tests ne dépendent pas d'un PostgreSQL local.
os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://test:test@127.0.0.1:1/test")
os.environ.setdefault("JWT_SECRET", "x" * 32)
os.environ.setdefault("CORS_ORIGINS", "http://localhost")


@pytest.fixture
def client() -> TestClient:
    from app.main import app

    return TestClient(app)
