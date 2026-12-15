from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401  (registers all models with Base before create_all)
from app.core.config import settings
from app.core.database import Base, engine
from app.routers import analytics, auth, projects, tasks


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create any missing tables on startup (simple alternative to migrations)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Task Manager API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(analytics.router)

@app.get("/")
async def root():
    return {"message": "Hello, welcome to Task Manager API!"}


@app.get("/health")
async def health_check():
    return {"status": "ok"}