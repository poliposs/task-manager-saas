"""Small reusable validation helpers shared by the request schemas."""

from app.core.security import MAX_PASSWORD_BYTES, password_byte_length


def required_text(value: str, field: str = "Value") -> str:
    """Trim whitespace and reject text that is empty after trimming."""
    value = value.strip()
    if not value:
        raise ValueError(f"{field} cannot be blank")
    return value


def optional_text(value: str | None) -> str | None:
    """Trim whitespace; store empty text as null."""
    if value is None:
        return None
    value = value.strip()
    return value or None


def new_password(value: str) -> str:
    """Rules for any new password (registration and password change)."""
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters")
    if password_byte_length(value) > MAX_PASSWORD_BYTES:
        raise ValueError(f"Password must be at most {MAX_PASSWORD_BYTES} bytes")
    return value


def not_null(value):
    """For PATCH bodies: a field may be left out, but not sent as null."""
    if value is None:
        raise ValueError("This field cannot be null")
    return value
