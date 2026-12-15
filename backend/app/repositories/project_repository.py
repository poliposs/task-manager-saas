from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.task import Task


class ProjectRepository:
    """Every query is filtered by owner_id, so users only ever see their own projects."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_owner(self, owner_id: int) -> list[Project]:
        stmt = select(Project).where(Project.owner_id == owner_id).order_by(Project.name)
        return list(self.db.scalars(stmt))

    def get_for_owner(self, project_id: int, owner_id: int) -> Project | None:
        stmt = select(Project).where(Project.id == project_id, Project.owner_id == owner_id)
        return self.db.scalar(stmt)

    def create(self, owner_id: int, name: str) -> Project:
        project = Project(owner_id=owner_id, name=name)
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def update(self, project: Project, name: str) -> Project:
        project.name = name
        self.db.commit()
        self.db.refresh(project)
        return project

    def delete(self, project: Project) -> None:
        # Keep the tasks, just remove them from the project
        # (done explicitly because SQLite doesn't enforce ON DELETE by default)
        self.db.execute(update(Task).where(Task.project_id == project.id).values(project_id=None))
        self.db.delete(project)
        self.db.commit()