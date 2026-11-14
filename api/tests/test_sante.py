import pytest
from fastapi.testclient import TestClient

from tests.conftest import BASE_DISPONIBLE


@pytest.mark.skipif(BASE_DISPONIBLE, reason="vérifie le cas base injoignable")
def test_sante_base_indisponible(client: TestClient) -> None:
    r = client.get("/api/v1/health")
    assert r.status_code == 503
    assert r.json()["base_de_donnees"] == "indisponible"
    assert r.headers["Cache-Control"] == "no-store"


def test_en_tetes_securite(client: TestClient) -> None:
    r = client.get("/api/v1/health")
    assert r.headers["X-Content-Type-Options"] == "nosniff"
    assert r.headers["X-Frame-Options"] == "DENY"
    assert "X-Request-ID" in r.headers


def test_erreur_problem_json(client: TestClient) -> None:
    r = client.get("/api/v1/inexistant")
    assert r.status_code == 404
    assert r.headers["content-type"].startswith("application/problem+json")
    assert set(r.json()) == {"type", "title", "status", "detail"}


def test_corps_trop_volumineux(client: TestClient) -> None:
    r = client.post("/api/v1/health", content=b"x" * (1024 * 1024 + 1))
    assert r.status_code == 413


def test_etag_comparaison_faible() -> None:
    from app.core.middleware import _etag_correspond

    assert _etag_correspond('W/"abc"', '"abc"')  # ETag rendu faible par la compression nginx
    assert _etag_correspond('"x", W/"abc"', '"abc"')
    assert _etag_correspond("*", '"abc"')
    assert not _etag_correspond('"autre"', '"abc"')
    assert not _etag_correspond(None, '"abc"')
