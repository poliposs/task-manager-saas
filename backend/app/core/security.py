from datetime import UTC, datetime, timedelta
from functools import cache

import bcrypt
import jwt

from app.core.config import settings

# bcrypt only looks at the first 72 bytes of a password, and newer versions of the
# library raise an error for anything longer, so we enforce the limit ourselves.
MAX_PASSWORD_BYTES = 72


def password_byte_length(password: str) -> int:
    return len(password.encode("utf-8"))


def hash_password(password: str) -> str:
    """Hash a password with bcrypt (salted and deliberately slow)."""
    salt = bcrypt.gensalt(rounds=settings.bcrypt_rounds)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, hashed_password: str) -> bool:
    """Check a plain password against a stored bcrypt hash."""
    if password_byte_length(password) > MAX_PASSWORD_BYTES:
        return False  # can never match: registration rejects passwords this long
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed_password.encode("utf-8"))
    except ValueError:  # malformed stored hash
        return False


@cache
def dummy_password_hash() -> str:
    """A real bcrypt hash to check against when a login email doesn't exist.

    Checking it costs the same time as a real check, so response times don't
    reveal which emails are registered.
    """
    return hash_password("not-a-real-password")


def create_access_token(user_id: int) -> str:
    """Create a signed JWT whose subject ('sub') is the user's id."""
    expire = datetime.now(UTC) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> int | None:
    """Return the user id from a valid token, or None if invalid/expired."""
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
