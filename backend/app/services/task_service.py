from datetime import UTC, datetime

from app.models.task import Task, TaskStatus
from app.repositories.project_repository import ProjectRepository
from app.repositories.task_repository import TaskRepository
from app.schemas.task import TaskCreate, TaskSort, TaskUpdate
from app.services.exceptions import NotFoundError


class TaskService:
    """Business rules for tasks. No HTTP, no SQL here."""

    def __init__(self, tasks: TaskRepository, projects: ProjectRepository) -> None:
        self.tasks = tasks
        self.projects = projects

    def _check_project_belongs_to_user(self, project_id: int | None, owner_id: int) -> None:
        if project_id is not None and self.projects.get_for_owner(project_id, owner_id) is None:
            raise NotFoundError("Project not found")

    @staticmethod
    def _apply_completion_rule(task: Task) -> None:
        # Rule: completed_at is set when a task becomes done, cleared if it's reopened
        if task.status == TaskStatus.done and task.completed_at is None:
            task.completed_at = datetime.now(UTC)
        elif task.status != TaskStatus.done:
            task.completed_at = None

    def list_tasks(
        self,
        owner_id: int,
        status: TaskStatus | None = None,
        project_id: int | None = None,
        search: str | None = None,
        sort: TaskSort = TaskSort.created,
    ) -> list[Task]:
        search = search.strip() if search else None
        return self.tasks.list_for_owner(
            owner_id, status=status, project_id=project_id, search=search, sort=sort
        )

    def get_task(self, task_id: int, owner_id: int) -> Task:
        task = self.tasks.get_for_owner(task_id, owner_id)
        if task is None:
            raise NotFoundError("Task not found")
        return task

    def create_task(self, owner_id: int, data: TaskCreate) -> Task:
        self._check_project_belongs_to_user(data.project_id, owner_id)
        task = Task(owner_id=owner_id, **data.model_dump())
        self._apply_completion_rule(task)
        return self.tasks.create(task)

    def update_task(self, task_id: int, owner_id: int, data: TaskUpdate) -> Task:
        task = self.get_task(task_id, owner_id)
        changes = data.model_dump(exclude_unset=True)  # only fields the client sent
        if "project_id" in changes:
            self._check_project_belongs_to_user(changes["project_id"], owner_id)
        for field, value in changes.items():
            setattr(task, field, value)
        self._apply_completion_rule(task)
        return self.tasks.save(task)

    def delete_task(self, task_id: int, owner_id: int) -> None:
        task = self.get_task(task_id, owner_id)
        self.tasks.delete(task)