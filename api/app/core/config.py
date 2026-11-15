"""Configuration de l'API, lue uniquement depuis l'environnement (section 5.8)."""

from enum import StrEnum
from functools import lru_cache
from typing import Annotated

from pydantic import Field, PostgresDsn, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Environment(StrEnum):
    DEV = "dev"
    RECETTE = "recette"
    PROD = "prod"


class Settings(BaseSettings):
    """Paramètres validés au démarrage : l'API refuse de démarrer si l'un d'eux est invalide."""

    model_config = SettingsConfigDict(case_sensitive=True, extra="ignore")

    ENV: Environment = Environment.DEV
    DATABASE_URL: SecretStr
    JWT_SECRET: SecretStr
    JWT_ACCESS_TTL_MIN: int = Field(default=15, ge=1, le=60)
    JWT_REFRESH_TTL_DAYS: int = Field(default=7, ge=1, le=30)
    # NoDecode : liste séparée par des virgules, pas du JSON (ex. http://localhost,https://flood.cm)
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(default_factory=list)
    LOG_LEVEL: str = "INFO"
    # Authentification (section 12.7)
    JWT_EMETTEUR: str = "floodproject"
    JWT_AUDIENCE: str = "floodproject-api"
    VERROUILLAGE_ECHECS: int = Field(default=10, ge=3, le=50)
    VERROUILLAGE_MINUTES: int = Field(default=15, ge=1, le=1440)
    DB_STATEMENT_TIMEOUT_MS: int = Field(default=5000, ge=100)

    @field_validator("DATABASE_URL")
    @classmethod
    def _valider_dsn(cls, v: SecretStr) -> SecretStr:
        PostgresDsn(v.get_secret_value())
        return v

    @field_validator("JWT_SECRET")
    @classmethod
    def _valider_secret(cls, v: SecretStr) -> SecretStr:
        if len(v.get_secret_value().encode()) < 32:
            raise ValueError("JWT_SECRET doit contenir au moins 32 octets (section 12.2)")
        return v

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _parser_origines(cls, v: object) -> object:
        if isinstance(v, str):
            v = [o.strip() for o in v.split(",") if o.strip()]
        if isinstance(v, list) and "*" in v:
            raise ValueError("Le caractère générique est interdit dans CORS_ORIGINS (section 12.7)")
        return v

    @property
    def docs_actives(self) -> bool:
        """/docs et /redoc sont désactivés en production (section 12.7)."""
        return self.ENV != Environment.PROD


@lru_cache
def get_settings() -> Settings:
    return Settings()
