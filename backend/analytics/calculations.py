from collections import Counter
from collections.abc import Iterable, Mapping
from datetime import date, timedelta

from analytics.models import AnalyticsSummary, ProjectStat, TaskRecord, WeekCount

NO_PROJECT_NAME = "No project"


def _week_start(day: date) -> date:
    """Monday of the week containing `day`."""
    return day - timedelta(days=day.weekday())


def _rate(part: int, whole: int) -> float:
    return round(part / whole, 2) if whole else 0.0


def completed_per_week(tasks: Iterable[TaskRecord], today: date, weeks: int = 8) -> list[WeekCount]:
    """Tasks completed in each of the last `weeks` weeks (oldest first, current week last).

    Weeks with nothing completed are included with a count of 0, so a chart
    always has a continuous x-axis.
    """
    if weeks < 1:
        raise ValueError("weeks must be at least 1")

    current_week = _week_start(today)
    week_starts = [current_week - timedelta(weeks=i) for i in range(weeks - 1, -1, -1)]

    counts = Counter(
        _week_start(task.completed_at.date())
        for task in tasks
        if task.is_done and task.completed_at is not None
    )
    return [WeekCount(week_start=start, completed=counts.get(start, 0)) for start in week_starts]


def overdue_count(tasks: Iterable[TaskRecord], today: date) -> int:
    """Tasks that are not done and whose due date is before today."""
    return sum(
        1 for task in tasks if not task.is_done and task.due_date is not None and task.due_date < today
    )


def due_soon_count(tasks: Iterable[TaskRecord], today: date, days: int = 7) -> int:
    """Unfinished tasks due in the next `days` days, counting today as day 1.

    Overdue tasks are not included; they are counted by overdue_count().
    """
    if days < 1:
        raise ValueError("days must be at least 1")
    last_day = today + timedelta(days=days - 1)
    return sum(
        1
        for task in tasks
        if not task.is_done and task.due_date is not None and today <= task.due_date <= last_day
    )


def completion_rate_by_project(
    tasks: Iterable[TaskRecord], project_names: Mapping[int, str]
) -> list[ProjectStat]:
    """Completion rate for every project, plus a 'No project' row if needed.

    Projects with no tasks are still listed (rate 0.0) so the user sees all of them.
    """
    totals: Counter = Counter()
    completed: Counter = Counter()
    for task in tasks:
        totals[task.project_id] += 1
        if task.is_done:
            completed[task.project_id] += 1

    stats = [
        ProjectStat(
            project_id=project_id,
            project_name=name,
            total=totals[project_id],
            completed=completed[project_id],
            completion_rate=_rate(completed[project_id], totals[project_id]),
        )
        for project_id, name in sorted(project_names.items(), key=lambda item: item[1].lower())
    ]

    if totals[None]:
        stats.append(
            ProjectStat(
                project_id=None,
                project_name=NO_PROJECT_NAME,
                total=totals[None],
                completed=completed[None],
                completion_rate=_rate(completed[None], totals[None]),
            )
        )
    return stats


def build_summary(
    tasks: Iterable[TaskRecord],
    project_names: Mapping[int, str],
    today: date,
    weeks: int = 8,
) -> AnalyticsSummary:
    """Everything the dashboard needs, in one call."""
    tasks = list(tasks)  # we iterate several times
    completed = sum(1 for task in tasks if task.is_done)
    status_counts = {"todo": 0, "in_progress": 0, "done": 0}
    status_counts.update(Counter(task.status for task in tasks))

    return AnalyticsSummary(
        total_tasks=len(tasks),
        completed_tasks=completed,
        overdue_tasks=overdue_count(tasks, today),
        completion_rate=_rate(completed, len(tasks)),
        status_counts=status_counts,
        completed_per_week=completed_per_week(tasks, today, weeks),
        projects=completion_rate_by_project(tasks, project_names),
        due_today=due_soon_count(tasks, today, days=1),
        due_this_week=due_soon_count(tasks, today, days=7),
    )