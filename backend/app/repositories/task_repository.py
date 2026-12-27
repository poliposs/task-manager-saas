from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from app.models.task import Task, TaskPriority, TaskStatus
from app.schemas.task import TaskSort


def _like_pattern(text: str) -> str:
    """Build a LIKE pattern that matches `text` literally (so % and _ aren't wildcards)."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


_PRIORITY_RANK = case(
    (Task.priority == TaskPriority.high, 0),
    (Task.priority == TaskPriority.medium, 1),
    else_=2,
)

_ORDERING = {
    TaskSort.created: [Task.created_at.desc(), Task.id.desc()],
    # is_(None) sorts False before True, so tasks without a due date come last on every database
    TaskSort.due_date: [Task.due_date.is_(None), Task.due_date.asc(), Task.id.desc()],
    TaskSort.priority: [_PRIORITY_RANK, Task.due_date.is_(None), Task.due_date.asc(), Task.id.desc()],
    TaskSort.title: [func.lower(Task.title), Task.id.desc()],
}


class TaskRepository:
    """Every query is filtered by owner_id, so users only ever see their own tasks."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_owner(
        self,
        owner_id: int,
        status: TaskStatus | None = None,
        project_id: int | None = None,
        search: str | None = None,
        sort: TaskSort = TaskSort.created,
    ) -> list[Task]:
        stmt = select(Task).where(Task.owner_id == owner_id)
        if status is not None:
            stmt = stmt.where(Task.status == status)
        if project_id is not None:
            stmt = stmt.where(Task.project_id == project_id)
        if search:
            pattern = _like_pattern(search)
            stmt = stmt.where(
                or_(
                    Task.title.ilike(pattern, escape="\\"),
                    Task.description.ilike(pattern, escape="\\"),
                )
            )
        stmt = stmt.order_by(*_ORDERING[sort])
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
