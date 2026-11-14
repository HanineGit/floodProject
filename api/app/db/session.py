"""Connexion à PostgreSQL avec le rôle flood_api (moindre privilège, section 12.6)."""

from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    s = get_settings()
    return create_engine(
        s.DATABASE_URL.get_secret_value(),
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=5,
        connect_args={
            "connect_timeout": 5,
            # Une requête lente ne peut pas bloquer l'API (NF-01).
            "options": f"-c statement_timeout={s.DB_STATEMENT_TIMEOUT_MS}",
            "application_name": "flood_api",
        },
    )


@lru_cache
def _fabrique() -> sessionmaker[Session]:
    return sessionmaker(bind=get_engine(), autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """Dépendance FastAPI : une session par requête, toujours fermée."""
    session = _fabrique()()
    try:
        yield session
    finally:
        session.close()
