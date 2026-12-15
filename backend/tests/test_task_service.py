# Unit-level tests for the task business rules (service + repositories, test database)
import pytest

from app.models.task import TaskStatus
from app.models.user import User
from app.repositories.project_repository import ProjectRepository
from app.repositories.task_repository import TaskRepository
from app.schemas.task import TaskCreate, TaskUpdate
from app.services.exceptions import NotFoundError
from app.services.task_service import TaskService


@pytest.fixture
def service(db_session):
    return TaskService(TaskRepository(db_session), ProjectRepository(db_session))


@pytest.fixture
def user(db_session):
    user = User(email="unit@example.com", hashed_password="x")
    db_session.add(user)
    db_session.commit()
    return user


def test_new_task_defaults_to_todo_and_not_completed(service, user):
    task = service.create_task(user.id, TaskCreate(title="Write report"))
    assert task.status == TaskStatus.todo
    assert task.completed_at is None


def test_marking_done_sets_completed_at(service, user):
    task = service.create_task(user.id, TaskCreate(title="Write report"))
    task = service.update_task(task.id, user.id, TaskUpdate(status=TaskStatus.done))
    assert task.completed_at is not None


def test_reopening_task_clears_completed_at(service, user):
    task = service.create_task(user.id, TaskCreate(title="Write report", status=TaskStatus.done))
    assert task.completed_at is not None
    task = service.update_task(task.id, user.id, TaskUpdate(status=TaskStatus.todo))
    assert task.completed_at is None


def test_update_only_changes_fields_sent(service, user):
    task = service.create_task(user.id, TaskCreate(title="Original", description="Keep me"))
    task = service.update_task(task.id, user.id, TaskUpdate(title="Renamed"))
    assert task.title == "Renamed"
    assert task.description == "Keep me"


def test_cannot_use_project_that_does_not_exist(service, user):
    with pytest.raises(NotFoundError):
        service.create_task(user.id, TaskCreate(title="Orphan", project_id=999))


def test_get_missing_task_raises_not_found(service, user):
    with pytest.raises(NotFoundError):
        service.get_task(12345, user.id)