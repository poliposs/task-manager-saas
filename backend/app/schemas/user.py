from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.validators import new_password


class UserCreate(BaseModel):
    """Body for POST /auth/register."""

    email: EmailStr
    password: str = Field(max_length=200)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return new_password(value)


class UserLogin(BaseModel):
    """Body for POST /auth/login."""

    email: EmailStr
    password: str = Field(max_length=200)


class PasswordChange(BaseModel):
    """Body for POST /auth/change-password."""

    current_password: str = Field(max_length=200)
    new_password: str = Field(max_length=200)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return new_password(value)


class AccountDelete(BaseModel):
    """Body for DELETE /auth/me: the password confirms it's really the owner."""

    password: str = Field(max_length=200)


class UserRead(BaseModel):
    """What we send back about a user. Never includes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds until the token expires
