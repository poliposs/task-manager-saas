import os

# Fast, low-cost password hashing in tests (must be set before the app is imported)
os.environ.setdefault("BCRYPT_ROUNDS", "4")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: F401, E402  (make sure all tables are registered)
from app.core.config import normalise_db_url  # noqa: E402
from app.core.database import Base, enable_sqlite_foreign_keys, get_db  # noqa: E402
from app.main import app  # noqa: E402

# By default: in-memory SQLite, fast and a brand new empty database for every test.
# Set TEST_DATABASE_URL to run the same tests against Postgres (CI does this).
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL")
if TEST_DATABASE_URL:
    test_engine = create_engine(normalise_db_url(TEST_DATABASE_URL))
else:
    # StaticPool keeps the single in-memory connection alive across the test
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    enable_sqlite_foreign_keys(test_engine)  # behave like Postgres
TestingSessionLocal = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)


@pytest.fixture
def db_session():
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def client(db_session):
    # Swap the real database for the test database in every route
    app.dependency_overrides[get_db] = lambda: db_session
    yield TestClient(app)
    app.dependency_overrides.clear()


def _register_and_login(client, email: str) -> dict:
    """Register + log in a user, return headers with their token."""
    client.post("/auth/register", json={"email": email, "password": "password123"})
    response = client.post("/auth/login", json={"email": email, "password": "password123"})
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def auth_headers(client):
    return _register_and_login(client, "alice@example.com")


@pytest.fixture
def other_auth_headers(client):
    """A second user, for checking users can't see each other's data."""
    return _register_and_login(client, "mallory@example.com")