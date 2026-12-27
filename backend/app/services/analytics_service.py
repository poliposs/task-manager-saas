from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from analytics import AnalyticsSummary, TaskRecord, build_summary
from app.repositories.project_repository import ProjectRepository
from app.repositories.task_repository import TaskRepository


def _to_local(moment: datetime | None, tz: ZoneInfo) -> datetime | None:
    """Convert a stored timestamp to the user's time zone (SQLite returns naive UTC values)."""
    if moment is None:
        return None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=UTC)
    return moment.astimezone(tz)


class AnalyticsService:
    """Adapter between our database models and the standalone analytics library."""

    def __init__(self, tasks: TaskRepository, projects: ProjectRepository) -> None:
        self.tasks = tasks
        self.projects = projects

    def summary_for_user(
        self, owner_id: int, tz: ZoneInfo, weeks: int = 8, now: datetime | None = None
    ) -> AnalyticsSummary:
        # "Today" and "which week was it completed in" depend on where the user is,
        # not on the server's clock (Railway runs in UTC).
        now = now or datetime.now(UTC)
        today = now.astimezone(tz).date()
        records = [
            TaskRecord(
                status=task.status.value,
                due_date=task.due_date,
                completed_at=_to_local(task.completed_at, tz),
                project_id=task.project_id,
            )
            for task in self.tasks.list_for_owner(owner_id)
        ]
        project_names = {p.id: p.name for p in self.projects.list_for_owner(owner_id)}
        return build_summary(records, project_names, today=today, weeks=weeks)
