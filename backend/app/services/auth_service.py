from app.core.security import (
    create_access_token,
    dummy_password_hash,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.services.exceptions import EmailAlreadyRegisteredError, InvalidCredentialsError

__all__ = ["AuthService", "EmailAlreadyRegisteredError", "InvalidCredentialsError"]


class AuthService:
    """Business rules for accounts and logging in. No HTTP, no SQL here."""

    def __init__(self, users: UserRepository) -> None:
        self.users = users

    def register(self, email: str, password: str) -> User:
        email = email.lower()
        if self.users.get_by_email(email):
            raise EmailAlreadyRegisteredError(email)
        return self.users.create(email=email, hashed_password=hash_password(password))

    def login(self, email: str, password: str) -> str:
        user = self.users.get_by_email(email.lower())
        # Same error for "no such user" and "wrong password", and the same amount of
        # work for both, so attackers can't use login to find out which emails exist.
        stored_hash = user.hashed_password if user else dummy_password_hash()
        if not verify_password(password, stored_hash) or user is None:
            raise InvalidCredentialsError()
        return create_access_token(user.id)

    def change_password(self, user: User, current_password: str, new_password: str) -> None:
        if not verify_password(current_password, user.hashed_password):
            raise InvalidCredentialsError()
        self.users.update_password(user, hash_password(new_password))

    def delete_account(self, user: User, password: str) -> None:
        if not verify_password(password, user.hashed_password):
            raise InvalidCredentialsError()
        self.users.delete(user)
