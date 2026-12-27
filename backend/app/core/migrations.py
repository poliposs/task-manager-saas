"""Run database migrations (Alembic) when the app starts."""

import logging
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect

logger = logging.getLogger("uvicorn.error")  # shows up in Railway deploy logs

BACKEND_DIR = Path(__file__).resolve().parents[2]
BASELINE_REVISION = "0001"  # the schema the app created with create_all() before migrations


def alembic_config() -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    return config


def run_migrations(engine: Engine) -> None:
    """Bring the database schema up to date.

    A database created by the old create_all() already has the tables but no
    alembic_version table, so it is stamped at the baseline (which records it as
    up to date without touching any data) before newer migrations run.
    """
    config = alembic_config()
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        tables = set(inspect(connection).get_table_names())
        if "alembic_version" not in tables and "users" in tables:
            logger.info("Existing database without migration history: stamping %s", BASELINE_REVISION)
            command.stamp(config, BASELINE_REVISION)
        command.upgrade(config, "head")
