"""Regression tests for bugs found in the December 2026 code audit.

Each test reproduces a request that used to crash the API (HTTP 500) or
store bad data. They must keep passing so the bugs never come back.
"""

from unittest.mock import patch

import pytest


def create_task(client, headers, **fields):
    response = client.post("/tasks", json={"title": "Task", **fields}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


# ---------- PATCH with null for a required field used to crash (500) ----------

@pytest.mark.parametrize("field", ["title", "status", "priority"])
def test_patch_null_for_required_field_returns_422(client, auth_headers, field):
    task = create_task(client, auth_headers)
    response = client.patch(f"/tasks/{task['id']}", json={field: None}, headers=auth_headers)
    assert response.status_code == 422


@pytest.mark.parametrize("field", ["description", "due_date", "project_id"])
def test_patch_null_clears_optional_field(client, auth_headers, field):
    project = client.post("/projects", json={"name": "P"}, headers=auth_headers).json()
    task = create_task(client, auth_headers, description="d", due_date="2026-12-31", project_id=project["id"])
    response = client.patch(f"/tasks/{task['id']}", json={field: None}, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()[field] is None


# ---------- blank names / descriptions used to be saved ----------

@pytest.mark.parametrize("name", ["", "   ", "\t\n"])
def test_blank_project_name_is_rejected(client, auth_headers, name):
    assert client.post("/projects", json={"name": name}, headers=auth_headers).status_code == 422


def test_blank_project_rename_is_rejected(client, auth_headers):
    project = client.post("/projects", json={"name": "Real"}, headers=auth_headers).json()
    response = client.patch(f"/projects/{project['id']}", json={"name": "   "}, headers=auth_headers)
    assert response.status_code == 422


def test_project_name_is_trimmed(client, auth_headers):
    project = client.post("/projects", json={"name": "  College  "}, headers=auth_headers).json()
    assert project["name"] == "College"


def test_whitespace_only_description_is_stored_as_null(client, auth_headers):
    task = create_task(client, auth_headers, description="   ")
    assert task["description"] is None


# ---------- passwords longer than bcrypt's 72-byte limit used to crash (500) ----------

def test_register_rejects_password_over_72_bytes(client):
    # 40 characters but 80 bytes in UTF-8
    response = client.post("/auth/register", json={"email": "e@example.com", "password": "é" * 40})
    assert response.status_code == 422


def test_register_accepts_multibyte_password_within_72_bytes(client):
    response = client.post("/auth/register", json={"email": "f@example.com", "password": "é" * 36})
    assert response.status_code == 201


def test_login_with_very_long_password_returns_401_not_500(client, auth_headers):
    response = client.post("/auth/login", json={"email": "alice@example.com", "password": "p" * 100})
    assert response.status_code == 401


# ---------- login timing used to reveal which emails are registered ----------

def test_login_with_unknown_email_still_checks_a_password_hash(client):
    # Without this, "unknown email" answered ~40x faster than "wrong password",
    # letting an attacker discover registered emails by timing the response.
    with patch("app.services.auth_service.verify_password", return_value=False) as verify:
        response = client.post("/auth/login", json={"email": "nobody@example.com", "password": "password123"})
    assert response.status_code == 401
    verify.assert_called_once()


# ---------- duplicate registration race used to crash (500) ----------

def test_register_race_on_same_email_returns_409(client):
    body = {"email": "race@example.com", "password": "password123"}
    client.post("/auth/register", json=body)
    # Simulate a second request that passed the "email exists?" check just before
    # the first one committed: the database unique constraint must still give 409.
    with patch("app.repositories.user_repository.UserRepository.get_by_email", return_value=None):
        response = client.post("/auth/register", json=body)
    assert response.status_code == 409
