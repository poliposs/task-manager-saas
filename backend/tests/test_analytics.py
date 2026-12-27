# Unit tests for the standalone analytics library (no database, no HTTP)
from datetime import UTC, date, datetime

import pytest

from analytics import (
    TaskRecord,
    build_summary,
    completed_per_week,
    completion_rate_by_project,
    overdue_count,
)

TODAY = date(2026, 12, 16)  # a Wednesday; its week starts Monday 14 Dec


def done_on(day: date, project_id: int | None = None) -> TaskRecord:
    completed_at = datetime(day.year, day.month, day.day, 12, 0, tzinfo=UTC)
    return TaskRecord(status="done", completed_at=completed_at, project_id=project_id)


# ---------- completed_per_week ----------

def test_completed_per_week_returns_requested_number_of_weeks():
    result = completed_per_week([], TODAY, weeks=4)
    assert [w.week_start for w in result] == [
        date(2026, 11, 23),
        date(2026, 11, 30),
        date(2026, 12, 7),
        date(2026, 12, 14),
    ]
    assert all(w.completed == 0 for w in result)


def test_completed_per_week_groups_by_monday():
    tasks = [
        done_on(date(2026, 12, 14)),  # Monday this week
        done_on(date(2026, 12, 16)),  # Wednesday this week
        done_on(date(2026, 12, 13)),  # Sunday last week
    ]
    result = completed_per_week(tasks, TODAY, weeks=2)
    assert [(w.week_start, w.completed) for w in result] == [
        (date(2026, 12, 7), 1),
        (date(2026, 12, 14), 2),
    ]


def test_completed_per_week_ignores_unfinished_and_old_tasks():
    tasks = [
        TaskRecord(status="todo"),
        TaskRecord(status="in_progress"),
        done_on(date(2025, 1, 1)),  # outside the window
    ]
    result = completed_per_week(tasks, TODAY, weeks=8)
    assert sum(w.completed for w in result) == 0


def test_completed_per_week_rejects_zero_weeks():
    with pytest.raises(ValueError):
        completed_per_week([], TODAY, weeks=0)


# ---------- overdue_count ----------

def test_overdue_counts_only_unfinished_tasks_due_before_today():
    tasks = [
        TaskRecord(status="todo", due_date=date(2026, 12, 15)),  # overdue
        TaskRecord(status="in_progress", due_date=date(2026, 12, 1)),  # overdue
        TaskRecord(status="done", due_date=date(2026, 12, 1)),  # done, not overdue
        TaskRecord(status="todo", due_date=TODAY),  # due today, not overdue yet
        TaskRecord(status="todo", due_date=date(2026, 12, 20)),  # future
        TaskRecord(status="todo"),  # no due date
    ]
    assert overdue_count(tasks, TODAY) == 2


def test_overdue_count_of_empty_list_is_zero():
    assert overdue_count([], TODAY) == 0


# ---------- completion_rate_by_project ----------

def test_completion_rate_by_project():
    tasks = [
        TaskRecord(status="done", project_id=1),
        TaskRecord(status="todo", project_id=1),
        TaskRecord(status="done", project_id=2),
        TaskRecord(status="todo", project_id=None),
    ]
    stats = completion_rate_by_project(tasks, {1: "College", 2: "Home"})
    by_name = {s.project_name: s for s in stats}

    assert by_name["College"].total == 2
    assert by_name["College"].completion_rate == 0.5
    assert by_name["Home"].completion_rate == 1.0
    assert by_name["No project"].completion_rate == 0.0


def test_project_with_no_tasks_is_listed_with_zero_rate():
    stats = completion_rate_by_project([], {7: "Empty"})
    assert len(stats) == 1
    assert stats[0].total == 0
    assert stats[0].completion_rate == 0.0


def test_no_project_row_only_when_needed():
    stats = completion_rate_by_project([TaskRecord(status="done", project_id=1)], {1: "A"})
    assert [s.project_name for s in stats] == ["A"]


def test_completion_rate_is_rounded_to_two_decimals():
    tasks = [TaskRecord(status="done", project_id=1)] + [
        TaskRecord(status="todo", project_id=1) for _ in range(2)
    ]
    stats = completion_rate_by_project(tasks, {1: "Thirds"})
    assert stats[0].completion_rate == 0.33


# ---------- build_summary ----------

def test_build_summary_combines_everything():
    tasks = [
        done_on(date(2026, 12, 15), project_id=1),
        TaskRecord(status="todo", due_date=date(2026, 12, 10), project_id=1),
        TaskRecord(status="in_progress"),
    ]
    summary = build_summary(tasks, {1: "College"}, today=TODAY, weeks=4)

    assert summary.total_tasks == 3
    assert summary.completed_tasks == 1
    assert summary.overdue_tasks == 1
    assert summary.completion_rate == 0.33
    assert summary.status_counts == {"todo": 1, "in_progress": 1, "done": 1}
    assert len(summary.completed_per_week) == 4
    assert summary.completed_per_week[-1].completed == 1


def test_build_summary_with_no_tasks():
    summary = build_summary([], {}, today=TODAY)
    assert summary.total_tasks == 0
    assert summary.completion_rate == 0.0
    assert summary.status_counts == {"todo": 0, "in_progress": 0, "done": 0}
    assert summary.projects == []

# ---------- due_soon_count ----------

def test_due_soon_counts_unfinished_tasks_due_in_the_window():
    from analytics import due_soon_count

    tasks = [
        TaskRecord(status="todo", due_date=TODAY),  # due today
        TaskRecord(status="todo", due_date=date(2026, 12, 22)),  # day 6 of 7
        TaskRecord(status="todo", due_date=date(2026, 12, 23)),  # day 7: outside a 7-day window
        TaskRecord(status="done", due_date=TODAY),  # done: not counted
        TaskRecord(status="todo", due_date=date(2026, 12, 15)),  # overdue: not "due soon"
        TaskRecord(status="todo"),  # no due date
    ]
    assert due_soon_count(tasks, TODAY, days=1) == 1
    assert due_soon_count(tasks, TODAY, days=7) == 2


def test_build_summary_includes_due_today_and_this_week():
    tasks = [
        TaskRecord(status="todo", due_date=TODAY),
        TaskRecord(status="in_progress", due_date=date(2026, 12, 20)),
    ]
    summary = build_summary(tasks, {}, today=TODAY)
    assert summary.due_today == 1
    assert summary.due_this_week == 2
