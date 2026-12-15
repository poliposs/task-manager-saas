from app.models.project import Project
from app.repositories.project_repository import ProjectRepository
from app.services.exceptions import NotFoundError


class ProjectService:
    def __init__(self, projects: ProjectRepository) -> None:
        self.projects = projects

    def list_projects(self, owner_id: int) -> list[Project]:
        return self.projects.list_for_owner(owner_id)

    def get_project(self, project_id: int, owner_id: int) -> Project:
        project = self.projects.get_for_owner(project_id, owner_id)
        if project is None:
            raise NotFoundError("Project not found")
        return project

    def create_project(self, owner_id: int, name: str) -> Project:
        return self.projects.create(owner_id, name.strip())

    def rename_project(self, project_id: int, owner_id: int, name: str) -> Project:
        project = self.get_project(project_id, owner_id)
        return self.projects.update(project, name.strip())

    def delete_project(self, project_id: int, owner_id: int) -> None:
        project = self.get_project(project_id, owner_id)
        self.projects.delete(project)