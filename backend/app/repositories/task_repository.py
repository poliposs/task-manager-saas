from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.task import Task, TaskStatus


class TaskRepository:
    """Every query is filtered by owner_id, so users only ever see their own tasks."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_owner(
        self,
        owner_id: int,
        status: TaskStatus | None = None,
        project_id: int | None = None,
    ) -> list[Task]:
        stmt = select(Task).where(Task.owner_id == owner_id)
        if status is not None:
            stmt = stmt.where(Task.status == status)
        if project_id is not None:
            stmt = stmt.where(Task.project_id == project_id)
        stmt = stmt.order_by(Task.created_at.desc(), Task.id.desc())
        return list(self.db.scalars(stmt))

    def get_for_owner(self, task_id: int, owner_id: int) -> Task | None:
        stmt = select(Task).where(Task.id == task_id, Task.owner_id == owner_id)
        return self.db.scalar(stmt)

    def create(self, task: Task) -> Task:
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task

    def save(self, task: Task) -> Task:
        self.db.commit()
        self.db.refresh(task)
        return task

    def delete(self, task: Task) -> None:
        self.db.delete(task)
        self.db.commit()