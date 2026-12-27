"""Task analytics library.

A standalone module: it has NO dependency on FastAPI, SQLAlchemy or the
database. It works on plain TaskRecord objects, so it can be unit tested
in isolation and reused by any app.

Public API:
    TaskRecord, ProjectStat, WeekCount, AnalyticsSummary
    completed_per_week(), overdue_count(), due_soon_count(), completion_rate_by_project(),
    build_summary()
"""

from analytics.calculations import (
    build_summary,
    completed_per_week,
    completion_rate_by_project,
    due_soon_count,
    overdue_count,
)
from analytics.models import AnalyticsSummary, ProjectStat, TaskRecord, WeekCount

__all__ = [
    "TaskRecord",
    "ProjectStat",
    "WeekCount",
    "AnalyticsSummary",
    "completed_per_week",
    "overdue_count",
    "due_soon_count",
    "completion_rate_by_project",
    "build_summary",
]