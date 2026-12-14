# Integration tests: real HTTP requests through the API to a test database

USER = {"email": "bob@example.com", "password": "password123"}


def test_register_creates_user(client):
    response = client.post("/auth/register", json=USER)
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == USER["email"]
    assert "id" in body
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_duplicate_email_returns_409(client):
    client.post("/auth/register", json=USER)
    response = client.post("/auth/register", json=USER)
    assert response.status_code == 409


def test_register_rejects_invalid_email(client):
    response = client.post("/auth/register", json={"email": "not-an-email", "password": "password123"})
    assert response.status_code == 422


def test_register_rejects_short_password(client):
    response = client.post("/auth/register", json={"email": "c@example.com", "password": "short"})
    assert response.status_code == 422


def test_login_returns_token(client):
    client.post("/auth/register", json=USER)
    response = client.post("/auth/login", json=USER)
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password_returns_401(client):
    client.post("/auth/register", json=USER)
    response = client.post("/auth/login", json={**USER, "password": "wrong-password"})
    assert response.status_code == 401


def test_login_unknown_email_returns_401(client):
    response = client.post("/auth/login", json=USER)
    assert response.status_code == 401


def test_me_returns_current_user(client, auth_headers):
    response = client.get("/auth/me", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"


def test_me_without_token_returns_401(client):
    response = client.get("/auth/me")
    assert response.status_code == 401


def test_me_with_bad_token_returns_401(client):
    response = client.get("/auth/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert response.status_code == 401