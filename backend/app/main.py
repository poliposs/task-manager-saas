import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import engine
from app.core.migrations import run_migrations
from app.routers import analytics, auth, projects, tasks
from app.services.exceptions import EmailAlreadyRegisteredError, NotFoundError

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Apply any pending database migrations before serving requests
    run_migrations(engine)
    # Logged so a misconfigured ALLOWED_ORIGINS is easy to spot in Railway's logs
    logger.info("CORS allowed origins: %s", settings.allowed_origins)
    yield


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Domain errors from the service layer become HTTP responses here, in one place,
# instead of a try/except in every route.
@app.exception_handler(NotFoundError)
async def not_found(_request: Request, exc: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_404_NOT_FOUND, content={"detail": str(exc) or "Not found"})


@app.exception_handler(EmailAlreadyRegisteredError)
async def email_taken(_request: Request, _exc: EmailAlreadyRegisteredError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": "Email already registered"})


app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(analytics.router)


@app.get("/")
async def root():
    return {"name": settings.app_name, "version": settings.version, "docs": "/docs"}


@app.get("/health")
async def health_check():
    return {"status": "ok"}
