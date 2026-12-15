"""Smoke tests: run against the REAL deployed app on Railway.

They are skipped in normal test runs. They only run when SMOKE_BACKEND_URL is set
(the smoke-test GitHub Actions workflow sets it after each deployment).

Run by hand:
    SMOKE_BACKEND_URL=https://... SMOKE_FRONTEND_URL=https://... python -m pytest tests/smoke -v
"""

import os
import uuid

import httpx
import pytest

BACKEND_URL = os.getenv("SMOKE_BACKEND_URL", "").rstrip("/")
FRONTEND_URL = os.getenv("SMOKE_FRONTEND_URL", "").rstrip("/")

pytestmark = pytest.mark.skipif(not BACKEND_URL, reason="SMOKE_BACKEND_URL not set")


@pytest.fixture(scope="module")
def http():
    with httpx.Client(base_url=BACKEND_URL, timeout=20) as client:
        yield client


@pytest.fixture(scope="module")
def auth_headers(http):
    # A fresh throwaway user each run, so runs never clash
    email = f"smoke-{uuid.uuid4().hex[:12]}@example.com"
    password = "smoke-test-password"
    assert http.post("/auth/register", json={"email": email, "password": password}).status_code == 201
    token = http.post("/auth/login", json={"email": email, "password": password}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_backend_health(http):
    response = http.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_protected_route_rejects_anonymous(http):
    assert http.get("/tasks").status_code == 401


def test_task_lifecycle_and_analytics_on_real_database(http, auth_headers):
    # Create -> complete -> check analytics -> delete, against live Postgres
    created = http.post("/tasks", json={"title": "Smoke test task"}, headers=auth_headers)
    assert created.status_code == 201
    task_id = created.json()["id"]

    done = http.patch(f"/tasks/{task_id}", json={"status": "done"}, headers=auth_headers)
    assert done.status_code == 200
    assert done.json()["completed_at"] is not None

    summary = http.get("/analytics/summary", headers=auth_headers).json()
    assert summary["total_tasks"] == 1
    assert summary["completed_tasks"] == 1

    assert http.delete(f"/tasks/{task_id}", headers=auth_headers).status_code == 204


@pytest.mark.skipif(not FRONTEND_URL, reason="SMOKE_FRONTEND_URL not set")
def test_frontend_is_served():
    response = httpx.get(FRONTEND_URL, timeout=20, follow_redirects=True)
    assert response.status_code == 200
    assert '<div id="root">' in response.text


@pytest.mark.skipif(not FRONTEND_URL, reason="SMOKE_FRONTEND_URL not set")
def test_backend_allows_frontend_origin(http):
    response = http.options(
        "/health",
        headers={"Origin": FRONTEND_URL, "Access-Control-Request-Method": "GET"},
    )
    assert response.headers.get("access-control-allow-origin") == FRONTEND_URL