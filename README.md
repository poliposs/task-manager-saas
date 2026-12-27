# Task Manager SaaS

A multi-user task manager with a task analytics dashboard. It works in the browser
and installs on a phone as an app (a Progressive Web App) that also works offline.
Built for the NCI Cloud Application Development CA, now continued as a side project.

**Live app:** https://frontend-production-7e1d3561.up.railway.app

**Live API docs:** https://backend-production-88e03a3d.up.railway.app/docs

## Features

- Register / log in with JWT authentication; every user only sees their own data
- Create, edit, complete and delete tasks (title, notes, status, priority, due date)
- Quick filters: Today, Next 7 days, Overdue, Done; search; sort by due date, priority, newest or title
- Group tasks into projects
- **Analytics dashboard** (the library feature): tasks finished per week, overdue and
  due-soon counts, overall completion rate and completion rate per project,
  all calculated in the user's own time zone
- **Phone app**: install to the home screen on Android or iPhone; opens full screen,
  keeps your tasks available offline, and offers updates when a new version is deployed
- Light and dark mode, account settings (change password, delete account)

## Install the phone app

The app must be opened from its live `https://` address.

- **Android (Chrome):** open the live app, then tap **Install app** on the Account page,
  or use the browser menu → **Install app** / **Add to Home screen**.
- **iPhone (Safari):** open the live app, tap **Share**, then **Add to Home Screen**.

Long-press the icon on Android for shortcuts to **New task** and **Dashboard**.

## Tech stack

| Part | Technology |
|---|---|
| Front-end | React 19, Vite, Bootstrap 5, React Router, vite-plugin-pwa (Workbox), Lucide icons |
| Back-end | Python 3.13, FastAPI, SQLAlchemy 2, Pydantic, Alembic |
| Database | PostgreSQL (Railway) in production, SQLite locally and in tests |
| Auth | JWT (PyJWT), bcrypt password hashing |
| Testing | pytest (unit, integration, smoke), Vitest + Testing Library, ruff, ESLint |
| CI/CD | GitHub Actions + Railway (auto-deploy after CI passes) |

## Architecture

```
frontend/                React app; installable PWA with an offline service worker
  src/pages/             Tasks, Dashboard, Account, Log in, Register
  src/components/        Task list, task form, sheets (dialogs), app shell
  src/api/client.js      Every call to the API (JWT, timeouts, error messages)
backend/
  app/
    routers/             HTTP layer: request/response only
    services/            Business rules (ownership, completion timestamps, accounts)
    repositories/        The only code that talks to the database
    models/              SQLAlchemy tables (User, Project, Task)
    schemas/             Pydantic request/response validation
    core/                Config, database, security, auth dependency, migrations runner
  migrations/            Alembic database migrations (run automatically on start-up)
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
| POST | `/auth/login` | Get a JWT (`expires_in` says how long it lasts) |
| GET | `/auth/me` | Current user |
| POST | `/auth/change-password` | Change password (needs the current one) |
| DELETE | `/auth/me` | Delete the account and all its data (needs the password) |
| GET/POST | `/tasks` | List / create tasks. List options: `?status=` `?project_id=` `?q=` (search) `?sort=created\|due_date\|priority\|title` |
| GET/PATCH/DELETE | `/tasks/{id}` | Read / update / delete a task |
| GET/POST | `/projects` | List / create projects |
| GET/PATCH/DELETE | `/projects/{id}` | Read / rename / delete a project |
| GET | `/analytics/summary?weeks=8&tz=Europe/Dublin` | Dashboard statistics |
| GET | `/health` | Health check (used by Railway and the smoke test) |

## Running locally

**Back-end** (from `backend/`):

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements-dev.txt
uvicorn app.main:app --reload    # http://127.0.0.1:8000/docs
```

Optional settings are listed in `backend/.env.example`.

**Front-end** (from `frontend/`):

```bash
npm install
echo VITE_API_URL=http://127.0.0.1:8000 > .env.local
npm run dev                      # http://localhost:5173
```

The offline service worker is only included in production builds. To try the
installable app locally: `npm run build` then `npm run preview`.

### Database migrations

The API applies migrations automatically when it starts. A database created before
migrations existed is recognised and marked as up to date without touching its data.
After changing a model in `app/models/`, create a migration from `backend/`:

```bash
alembic revision --autogenerate -m "describe the change"
alembic upgrade head
```

`tests/test_migrations.py` fails if the models and migrations ever drift apart.

## Testing

```bash
cd backend
ruff check .                     # lint
python -m pytest -v              # unit + integration tests (in-memory SQLite)

cd ../frontend
npm run lint
npm test                         # Vitest unit + component tests
```

To run the back-end tests against Postgres, set `TEST_DATABASE_URL`
(for example `postgresql://user:pass@localhost:5432/test_db`). CI does both.

- **Unit tests:** `test_security.py`, `test_analytics.py`, `test_task_service.py`, `test_config.py`, and the front-end `*.test.js(x)` files
- **Integration tests:** `test_auth_api.py`, `test_account_api.py`, `test_task_api.py`, `test_task_search_sort.py`, `test_analytics_api.py`, `test_bug_fixes.py`, `test_migrations.py`, `test_cors.py`, `test_health.py`
- **Smoke tests:** `tests/smoke/` — run against the deployed app after each deployment

## CI/CD and deployment

1. Every push (any branch) runs the **CI** workflow: back-end lint and tests on SQLite
   and Postgres, front-end lint, tests and build.
2. Railway ("Wait for CI") deploys the back-end and front-end from `main` only when CI passes.
   Back-end deployment settings live in `backend/railway.toml`.
3. The **Smoke test** workflow then waits for the new deployment and tests the live app
   (health, auth, task lifecycle on real Postgres, front-end served, CORS).

### Environment variables

| Service | Variable | Purpose |
|---|---|---|
| backend | `DATABASE_URL` | Postgres connection (Railway reference variable) |
| backend | `JWT_SECRET` | Secret for signing tokens; required (32+ characters) with Postgres |
| backend | `ALLOWED_ORIGINS` | Comma-separated front-end origins for CORS |
| backend | `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional; how long a login lasts (default 7 days) |
| frontend | `VITE_API_URL` | Back-end URL, baked in at build time (also used for offline caching) |
| GitHub Actions vars | `BACKEND_URL`, `FRONTEND_URL` | Live URLs for the smoke test |
