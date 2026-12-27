# Tests for the Alembic migrations and the startup migration runner
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, inspect, text

import app.models  # noqa: F401
from app.core.database import Base, enable_sqlite_foreign_keys
from app.core.migrations import BASELINE_REVISION, run_migrations


def make_engine(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'test.db'}")
    enable_sqlite_foreign_keys(engine)
    return engine


def current_revision(engine):
    with engine.connect() as connection:
        return MigrationContext.configure(connection).get_current_revision()


def test_migrations_create_the_same_schema_as_the_models(tmp_path):
    engine = make_engine(tmp_path)
    run_migrations(engine)
    with engine.connect() as connection:
        diff = compare_metadata(MigrationContext.configure(connection), Base.metadata)
    assert diff == [], f"Models and migrations differ - create a new migration: {diff}"


def test_migrations_upgrade_a_fresh_database_to_head(tmp_path):
    engine = make_engine(tmp_path)
    run_migrations(engine)
    assert {"users", "projects", "tasks", "alembic_version"} <= set(inspect(engine).get_table_names())
    assert current_revision(engine) is not None


def test_existing_create_all_database_is_stamped_and_keeps_its_data(tmp_path):
    # This is what the live database looks like before migrations existed
    engine = make_engine(tmp_path)
    Base.metadata.create_all(engine)
    with engine.begin() as connection:
        connection.execute(
            text(
                "INSERT INTO users (email, hashed_password, created_at) "
                "VALUES ('a@b.com', 'x', '2026-12-01')"
            )
        )

    run_migrations(engine)

    assert current_revision(engine) is not None
    with engine.connect() as connection:
        assert connection.execute(text("SELECT email FROM users")).scalar_one() == "a@b.com"


def test_running_migrations_twice_is_safe(tmp_path):
    engine = make_engine(tmp_path)
    run_migrations(engine)
    first = current_revision(engine)
    run_migrations(engine)
    assert current_revision(engine) == first


def test_baseline_revision_exists():
    assert BASELINE_REVISION == "0001"
