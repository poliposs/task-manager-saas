# Unit tests: configuration read from environment variables
import pytest

from app.core.config import DEFAULT_DEV_SECRET, Settings


def make(monkeypatch, **env):
    for key in ["DATABASE_URL", "JWT_SECRET", "ALLOWED_ORIGINS", "ACCESS_TOKEN_EXPIRE_MINUTES"]:
        monkeypatch.delenv(key, raising=False)
    for key, value in env.items():
        monkeypatch.setenv(key, value)
    return Settings()


def test_local_defaults(monkeypatch):
    settings = make(monkeypatch)
    assert settings.database_url.startswith("sqlite")
    assert settings.jwt_secret == DEFAULT_DEV_SECRET
    assert settings.allowed_origins == ["http://localhost:5173"]


def test_railway_postgres_url_gets_psycopg_driver(monkeypatch):
    settings = make(monkeypatch, DATABASE_URL="postgres://u:p@host:5432/db", JWT_SECRET="x" * 40)
    assert settings.database_url == "postgresql+psycopg://u:p@host:5432/db"


def test_production_database_without_jwt_secret_refuses_to_start(monkeypatch):
    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        make(monkeypatch, DATABASE_URL="postgresql://u:p@host:5432/db")


def test_production_database_with_short_jwt_secret_refuses_to_start(monkeypatch):
    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        make(monkeypatch, DATABASE_URL="postgresql://u:p@host:5432/db", JWT_SECRET="short")


def test_allowed_origins_ignore_blanks_and_trailing_slashes(monkeypatch):
    settings = make(monkeypatch, ALLOWED_ORIGINS=" http://a.com/ , ,https://b.com,")
    assert settings.allowed_origins == ["http://a.com", "https://b.com"]


def test_token_lifetime_is_configurable(monkeypatch):
    assert make(monkeypatch, ACCESS_TOKEN_EXPIRE_MINUTES="15").access_token_expire_minutes == 15
