import os


def _normalise_db_url(url: str) -> str:
    # Railway gives "postgresql://..." (or old "postgres://...").
    # SQLAlchemy needs the driver name, so we tell it to use psycopg (v3).
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


class Settings:
    """All config comes from environment variables, with safe local defaults."""

    def __init__(self) -> None:
        # Local dev / tests use a SQLite file; Railway sets DATABASE_URL to Postgres
        self.database_url: str = _normalise_db_url(
            os.getenv("DATABASE_URL", "sqlite:///./taskmanager.db")
        )

        # JWT settings. JWT_SECRET MUST be set to a long random value on Railway.
        self.jwt_secret: str = os.getenv("JWT_SECRET", "dev-secret-change-me-in-production")
        self.jwt_algorithm: str = "HS256"
        self.access_token_expire_minutes: int = int(
            os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
        )

        # Comma-separated list of frontend origins allowed by CORS
        self.allowed_origins: list[str] = [
            origin.strip()
            for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
            if origin.strip()
        ]


settings = Settings()