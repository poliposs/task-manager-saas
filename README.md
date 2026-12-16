# Task Manager SaaS

A multi-user task manager with a task analytics dashboard.
Built for the NCI Cloud Application Development CA.

**Live app:** https://frontend-production-7e1d3561.up.railway.app

**Live API docs:** https://backend-production-88e03a3d.up.railway.app/docs

## Features

- Register / log in with JWT authentication; every user only sees their own data
- Create, edit, complete and delete tasks (title, description, status, priority, due date)
- Group tasks into projects; filter tasks by status or project
- **Analytics dashboard** (the library feature): tasks completed per week,
  overdue count, overall completion rate and completion rate per project

## Tech stack

| Part | Technology |
|---|---|
| Front-end | React 19, Vite, Bootstrap 5, React Router |
| Back-end | Python 3.13, FastAPI, SQLAlchemy 2, Pydantic |
| Database | PostgreSQL (Railway) in production, SQLite locally and in tests |
| Auth | JWT (PyJWT), bcrypt password hashing |
| Testing | pytest (unit, integration, smoke), ESLint |
| CI/CD | GitHub Actions + Railway (auto-deploy after CI passes) |

## Architecture

```
frontend/                React SPA (talks to the API over HTTPS + JWT)
backend/
  app/
    routers/             HTTP layer: request/response only
    services/            Business rules (ownership, completion timestamps)
    repositories/        The only code that talks to the database
    models/              SQLAlchemy tables (User, Project, Task)
    schemas/             Pydantic request/response validation
    core/                Config, database session, security, auth dependency
  analytics/             Standalone analytics library (no FastAPI/DB dependency)
  tests/                 Unit + integration tests; tests/smoke runs against the live app
```

The back-end uses a **router → service → repository** layered design.
The analytics library works on plain `TaskRecord` objects; `AnalyticsService`
adapts database rows into those records, so the library can be tested and reused on its own.

## API overview

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Get a JWT |
| GET | `/auth/me` | Current user |
| GET/POST | `/tasks` | List (filter `?status=` `?project_id=`) / create tasks |
| GET/PATCH/DELETE | `/tasks/{id}` | Read / update / delete a task |
| GET/POST | `/projects` | List / create projects |
| GET/PATCH/DELETE | `/projects/{id}` | Read / rename / delete a project |
| GET | `/analytics/summary?weeks=8` | Dashboard statistics |
| GET | `/health` | Health check (used by Railway and the smoke test) |

## Running locally

**Back-end** (from `backend/`):

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn app.main:app --reload    # http://127.0.0.1:8000/docs
```

**Front-end** (from `frontend/`):

```bash
npm install
echo VITE_API_URL=http://127.0.0.1:8000 > .env.local
npm run dev                      # http://localhost:5173
```

## Testing

```bash
cd backend
python -m pytest -v              # unit + integration tests (in-memory SQLite)
```

- **Unit tests:** `test_security.py`, `test_analytics.py`, `test_task_service.py`
- **Integration tests:** `test_auth_api.py`, `test_tasks_api.py`, `test_analytics_api.py`, `test_cors.py`, `test_health.py`
- **Smoke tests:** `tests/smoke/` — run against the deployed app after each deployment

## CI/CD and deployment

1. Every push to `main` runs the **CI** workflow: back-end tests, front-end lint and build.
2. Railway ("Wait for CI") deploys the back-end and front-end only when CI passes.
   Back-end deployment settings live in `backend/railway.toml`.
3. The **Smoke test** workflow then waits for the new deployment and tests the live app
   (health, auth, task lifecycle on real Postgres, front-end served, CORS).

### Environment variables

| Service | Variable | Purpose |
|---|---|---|
| backend | `DATABASE_URL` | Postgres connection (Railway reference variable) |
| backend | `JWT_SECRET` | Secret for signing tokens |
| backend | `ALLOWED_ORIGINS` | Comma-separated front-end origins for CORS |
| frontend | `VITE_API_URL` | Back-end URL, baked in at build time |
| GitHub Actions vars | `BACKEND_URL`, `FRONTEND_URL` | Live URLs for the smoke test |
