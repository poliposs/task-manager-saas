# Integration tests: account management (change password, delete account)

PASSWORD = "password123"


def login(client, email, password):
    return client.post("/auth/login", json={"email": email, "password": password})


def test_login_returns_token_lifetime(client, auth_headers):
    body = login(client, "alice@example.com", PASSWORD).json()
    assert body["expires_in"] > 0


def test_change_password(client, auth_headers):
    response = client.post(
        "/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "new-password-456"},
        headers=auth_headers,
    )
    assert response.status_code == 204
    assert login(client, "alice@example.com", PASSWORD).status_code == 401
    assert login(client, "alice@example.com", "new-password-456").status_code == 200


def test_change_password_requires_current_password(client, auth_headers):
    response = client.post(
        "/auth/change-password",
        json={"current_password": "wrong-password", "new_password": "new-password-456"},
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_change_password_validates_new_password(client, auth_headers):
    response = client.post(
        "/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "short"},
        headers=auth_headers,
    )
    assert response.status_code == 422


def test_change_password_requires_login(client):
    response = client.post(
        "/auth/change-password", json={"current_password": PASSWORD, "new_password": "new-password-456"}
    )
    assert response.status_code == 401


def test_delete_account_removes_user_and_their_data(client, auth_headers, other_auth_headers):
    project = client.post("/projects", json={"name": "Mine"}, headers=auth_headers).json()
    client.post("/tasks", json={"title": "Mine", "project_id": project["id"]}, headers=auth_headers)
    client.post("/tasks", json={"title": "Not mine"}, headers=other_auth_headers)

    response = client.request("DELETE", "/auth/me", json={"password": PASSWORD}, headers=auth_headers)
    assert response.status_code == 204

    # The old token no longer works and the account can't log in
    assert client.get("/auth/me", headers=auth_headers).status_code == 401
    assert login(client, "alice@example.com", PASSWORD).status_code == 401
    # Other users are untouched
    assert len(client.get("/tasks", headers=other_auth_headers).json()) == 1


def test_delete_account_requires_password(client, auth_headers):
    response = client.request("DELETE", "/auth/me", json={"password": "wrong-password"}, headers=auth_headers)
    assert response.status_code == 400
    assert client.get("/auth/me", headers=auth_headers).status_code == 200


def test_deleted_user_tasks_are_removed_from_database(client, db_session, auth_headers):
    from sqlalchemy import func, select

    from app.models import Project, Task

    project = client.post("/projects", json={"name": "Mine"}, headers=auth_headers).json()
    client.post("/tasks", json={"title": "Mine", "project_id": project["id"]}, headers=auth_headers)
    client.request("DELETE", "/auth/me", json={"password": PASSWORD}, headers=auth_headers)

    assert db_session.scalar(select(func.count()).select_from(Task)) == 0
    assert db_session.scalar(select(func.count()).select_from(Project)) == 0
