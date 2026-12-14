from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

ALLOWED_ORIGIN = "http://localhost:5173"
UNKNOWN_ORIGIN = "https://evil.example.com"


def test_cors_preflight_allows_frontend_origin():
    # A real browser preflight: OPTIONS + Origin + Access-Control-Request-Method
    response = client.options(
        "/health",
        headers={"Origin": ALLOWED_ORIGIN, "Access-Control-Request-Method": "GET"},
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == ALLOWED_ORIGIN


def test_cors_preflight_rejects_unknown_origin():
    # Origins not in ALLOWED_ORIGINS must not get the allow header
    response = client.options(
        "/health",
        headers={"Origin": UNKNOWN_ORIGIN, "Access-Control-Request-Method": "GET"},
    )
    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers


def test_cors_simple_request_allows_frontend_origin():
    # Normal GET from the frontend gets the allow header too
    response = client.get("/health", headers={"Origin": ALLOWED_ORIGIN})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == ALLOWED_ORIGIN