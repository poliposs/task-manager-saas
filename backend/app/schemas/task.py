import enum
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.task import TaskPriority, TaskStatus
from app.schemas.validators import not_null, optional_text, required_text


class TaskSort(enum.StrEnum):
    """Allowed values for GET /tasks?sort=..."""

    created = "created"  # newest first (default)
    due_date = "due_date"  # soonest first, tasks without a date last
    priority = "priority"  # high first
    title = "title"  # A to Z


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    status: TaskStatus = TaskStatus.todo
    priority: TaskPriority = TaskPriority.medium
    due_date: date | None = None
    project_id: int | None = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        return required_text(value, "Title")

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        return optional_text(value)


class TaskUpdate(BaseModel):
    """PATCH body: every field optional, only the fields sent are changed.

    description, due_date and project_id may be sent as null to clear them;
    title, status and priority are required on a task, so null is rejected.
    """

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: date | None = None
    project_id: int | None = None

    @field_validator("title", "status", "priority", mode="before")
    @classmethod
    def required_fields_not_null(cls, value):
        return not_null(value)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        return required_text(value, "Title")

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        return optional_text(value)


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    due_date: date | None
    project_id: int | None
    owner_id: int
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime
