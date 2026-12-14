from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class AuthService:
    """Business rules for registering and logging in. No HTTP, no SQL here."""

    def __init__(self, users: UserRepository) -> None:
        self.users = users

    def register(self, email: str, password: str) -> User:
        email = email.lower()
        if self.users.get_by_email(email):
            raise EmailAlreadyRegisteredError(email)
        return self.users.create(email=email, hashed_password=hash_password(password))

    def login(self, email: str, password: str) -> str:
        user = self.users.get_by_email(email.lower())
        # Same error for "no such user" and "wrong password" so attackers
        # can't use login to find out which emails are registered
        if user is None or not verify_password(password, user.hashed_password):
            raise InvalidCredentialsError()
        return create_access_token(user.id)