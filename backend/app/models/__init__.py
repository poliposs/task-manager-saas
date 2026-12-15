# Import every model here so Base.metadata knows about all tables
from app.models.project import Project
from app.models.task import Task, TaskPriority, TaskStatus
from app.models.user import User

__all__ = ["User", "Project", "Task", "TaskStatus", "TaskPriority"]