from dataclasses import dataclass, field
from datetime import date, datetime

DONE = "done"


@dataclass(frozen=True)
class TaskRecord:
    """The minimum the library needs to know about a task."""

    status: str  # "todo" | "in_progress" | "done"
    due_date: date | None = None
    completed_at: datetime | None = None
    project_id: int | None = None

    @property
    def is_done(self) -> bool:
        return self.status == DONE


@dataclass(frozen=True)
class WeekCount:
    week_start: date  # the Monday of that week
    completed: int


@dataclass(frozen=True)
class ProjectStat:
    project_id: int | None  # None = tasks not in any project
    project_name: str
    total: int
    completed: int
    completion_rate: float  # 0.0 to 1.0


@dataclass(frozen=True)
class AnalyticsSummary:
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    completion_rate: float
    status_counts: dict[str, int]
    completed_per_week: list[WeekCount] = field(default_factory=list)
    projects: list[ProjectStat] = field(default_factory=list)
    due_today: int = 0
    due_this_week: int = 0  # due in the next 7 days, including today