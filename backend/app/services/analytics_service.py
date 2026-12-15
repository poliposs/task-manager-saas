from datetime import date

from analytics import AnalyticsSummary, TaskRecord, build_summary
from app.repositories.project_repository import ProjectRepository
from app.repositories.task_repository import TaskRepository


class AnalyticsService:
    """Adapter between our database models and the standalone analytics library."""

    def __init__(self, tasks: TaskRepository, projects: ProjectRepository) -> None:
        self.tasks = tasks
        self.projects = projects

    def summary_for_user(self, owner_id: int, today: date, weeks: int = 8) -> AnalyticsSummary:
        records = [
            TaskRecord(
                status=task.status.value,
                due_date=task.due_date,
                completed_at=task.completed_at,
                project_id=task.project_id,
            )
            for task in self.tasks.list_for_owner(owner_id)
        ]
        project_names = {p.id: p.name for p in self.projects.list_for_owner(owner_id)}
        return build_summary(records, project_names, today=today, weeks=weeks)