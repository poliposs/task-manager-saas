from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    """Body for POST /auth/register."""

    email: EmailStr
    # bcrypt only uses the first 72 bytes, so we cap the length
    password: str = Field(min_length=8, max_length=72)


class UserLogin(BaseModel):
    """Body for POST /auth/login."""

    email: EmailStr
    password: str


class UserRead(BaseModel):
    """What we send back about a user. Never includes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"