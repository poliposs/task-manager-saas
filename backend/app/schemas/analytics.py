from datetime import date

from pydantic import BaseModel, ConfigDict


class WeekCountRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    week_start: date
    completed: int


class ProjectStatRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    project_id: int | None
    project_name: str
    total: int
    completed: int
    completion_rate: float


class AnalyticsSummaryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    due_today: int
    due_this_week: int
    completion_rate: float
    status_counts: dict[str, int]
    completed_per_week: list[WeekCountRead]
    projects: list[ProjectStatRead]
