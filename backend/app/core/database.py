from collections.abc import Generator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


def enable_sqlite_foreign_keys(engine: Engine) -> None:
    """SQLite ignores foreign keys unless asked; turn them on so it behaves like Postgres."""

    @event.listens_for(engine, "connect")
    def _set_pragma(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


# SQLite needs check_same_thread=False because FastAPI may use the connection from another thread
connect_args = {"check_same_thread": False} if settings.is_sqlite else {}

# pool_pre_ping replaces connections the database has silently closed (e.g. after idling)
engine = create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)
if settings.is_sqlite:
    enable_sqlite_foreign_keys(engine)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Parent class for all SQLAlchemy models (User, Project, Task)."""


def get_db() -> Generator[Session]:
    """FastAPI dependency: one database session per request, always closed after."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
