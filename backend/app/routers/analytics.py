from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.repositories.project_repository import ProjectRepository
from app.repositories.task_repository import TaskRepository
from app.schemas.analytics import AnalyticsSummaryRead
from app.services.analytics_service import AnalyticsService

# Kept separate from the CRUD routers: this is the "library" feature
router = APIRouter(prefix="/analytics", tags=["analytics"])


def get_analytics_service(db: Session = Depends(get_db)) -> AnalyticsService:
    return AnalyticsService(TaskRepository(db), ProjectRepository(db))


@router.get("/summary", response_model=AnalyticsSummaryRead)
def get_summary(
    weeks: int = Query(default=8, ge=1, le=52),
    user: User = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
):
    return service.summary_for_user(user.id, today=date.today(), weeks=weeks)