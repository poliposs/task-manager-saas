from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.services.exceptions import EmailAlreadyRegisteredError


class UserRepository:
    """The only place that reads/writes the users table."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: int) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email))

    def create(self, email: str, hashed_password: str) -> User:
        user = User(email=email, hashed_password=hashed_password)
        self.db.add(user)
        try:
            self.db.commit()
        except IntegrityError:
            # Two sign-ups with the same email at the same moment: the unique
            # constraint stops the second one, which we report as a conflict.
            self.db.rollback()
            raise EmailAlreadyRegisteredError(email) from None
        self.db.refresh(user)
        return user

    def update_password(self, user: User, hashed_password: str) -> None:
        user.hashed_password = hashed_password
        self.db.commit()

    def delete(self, user: User) -> None:
        # Remove the user's data explicitly (rather than relying on ON DELETE CASCADE),
        # so it works the same on every database, all in one transaction.
        self.db.execute(delete(Task).where(Task.owner_id == user.id))
        self.db.execute(delete(Project).where(Project.owner_id == user.id))
        self.db.delete(user)
        self.db.commit()
