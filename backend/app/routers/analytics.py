from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query, status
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


def parse_time_zone(name: str) -> ZoneInfo:
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=f"Unknown time zone: {name}"
        ) from None


@router.get("/summary", response_model=AnalyticsSummaryRead)
def get_summary(
    weeks: int = Query(default=8, ge=1, le=52),
    tz: str = Query(default="UTC", max_length=64, description="IANA time zone, e.g. Europe/Dublin"),
    user: User = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
):
    return service.summary_for_user(user.id, tz=parse_time_zone(tz), weeks=weeks)
