import os

# Used only for local development and tests (SQLite). A real deployment must set JWT_SECRET.
DEFAULT_DEV_SECRET = "dev-secret-change-me-in-production"
MIN_SECRET_LENGTH = 32


def normalise_db_url(url: str) -> str:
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
        self.app_name: str = "Task Manager API"
        self.version: str = "1.1.0"

        # Local dev / tests use a SQLite file; Railway sets DATABASE_URL to Postgres
        self.database_url: str = normalise_db_url(
            os.getenv("DATABASE_URL", "sqlite:///./taskmanager.db")
        )

        self.jwt_secret: str = os.getenv("JWT_SECRET", DEFAULT_DEV_SECRET)
        # bcrypt work factor: 12 is a sensible production default; tests lower it for speed
        self.bcrypt_rounds: int = max(4, int(os.getenv("BCRYPT_ROUNDS", "12")))
        self.jwt_algorithm: str = "HS256"
        # 7 days by default so the phone app doesn't log people out every hour
        self.access_token_expire_minutes: int = int(
            os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(7 * 24 * 60))
        )

        # Comma-separated list of frontend origins allowed by CORS.
        # Browsers send origins without a trailing slash, so we strip any.
        self.allowed_origins: list[str] = [
            origin.strip().rstrip("/")
            for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
            if origin.strip()
        ]

        self._check_production_secret()

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    def _check_production_secret(self) -> None:
        # Anything that isn't the local SQLite database is treated as a real deployment.
        # Starting there with the public default secret would let anyone forge tokens.
        if self.is_sqlite:
            return
        if self.jwt_secret == DEFAULT_DEV_SECRET or len(self.jwt_secret) < MIN_SECRET_LENGTH:
            raise RuntimeError(
                f"JWT_SECRET must be set to a random value of at least {MIN_SECRET_LENGTH} "
                "characters when using a production database."
            )


settings = Settings()
