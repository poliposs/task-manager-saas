# Unit tests: pure functions, no database, no HTTP
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_does_not_store_plain_text():
    hashed = hash_password("password123")
    assert hashed != "password123"
    assert hashed.startswith("$2b$")  # bcrypt format


def test_same_password_gives_different_hashes():
    # Each hash gets a random salt
    assert hash_password("password123") != hash_password("password123")


def test_verify_password_accepts_correct_password():
    hashed = hash_password("password123")
    assert verify_password("password123", hashed) is True


def test_verify_password_rejects_wrong_password():
    hashed = hash_password("password123")
    assert verify_password("wrong-password", hashed) is False


def test_token_round_trip_returns_user_id():
    token = create_access_token(42)
    assert decode_access_token(token) == 42


def test_tampered_token_is_rejected():
    token = create_access_token(42)
    assert decode_access_token(token + "x") is None


def test_garbage_token_is_rejected():
    assert decode_access_token("not-a-jwt") is None