# Warehouse Management System

Full-stack take-home: a 5×5 warehouse floor with role-based pallet loading/unloading, shuttle status and an auditor dashboard.

| | Link |
|---|---|
| UI repository | https://github.com/MrPhonix/wms-ui |
| API repository | https://github.com/MrPhonix/wms-api ([setup README](https://github.com/MrPhonix/wms-api#readme)) |
| Hosted UI | https://wms-ui-kappa.vercel.app |
| Browser login | https://wms-ui-kappa.vercel.app/login |
| Hosted API | https://wms-api-oawf.onrender.com (health: `/health/`) |
| Design notes | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

**Demo usernames:** `demo_admin`, `demo_auditor`, `demo_technician` (hosted passwords are submitted separately and are not in this repository).

## Stack
- **UI:** React 19 + TypeScript + Vite, Tailwind CSS, TanStack Query (polling), React Router, Recharts, sonner, lucide-react
- **API:** Django + Django REST Framework, DRF token authentication
- **Database:** SQLite locally (`SQLITE_PATH`), PostgreSQL (Neon) when hosted
- **Tests:** Playwright (Chromium) E2E in this repo; Django API tests in the API repo
- **Hosting:** Vercel (UI), Render free web service (API), Neon free Postgres

## Supported runtimes
- Node.js 20+ (developed and tested on 24.13)
- Python 3.12 (developed and tested on 3.12.6)

## Run locally

**1. API** (see the [API README](https://github.com/MrPhonix/wms-api#readme) for details)
```bash
git clone https://github.com/MrPhonix/wms-api && cd wms-api
python3.12 -m venv .venv && source .venv/bin/activate   # Windows: py -3.12 -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate --noinput
# export the six EVAL_* variables first (see "Environment variables")
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

**2. UI**
```bash
git clone https://github.com/MrPhonix/wms-ui && cd wms-ui
npm install
npm start            # honours HOST and PORT (defaults 127.0.0.1:5173)
```

## Environment variables

**UI** (see `.env.example`)
| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL` / `API_BASE_URL` | API base URL; first one set wins, default `http://127.0.0.1:8000` |
| `HOST`, `PORT` | Dev server bind address |
| `UI_BASE_URL` / `BASE_URL` | Playwright target, default `http://127.0.0.1:5173` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | JSON report path, default `test-results/results.json` |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`, `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | Demo credentials used by the tests (never hardcoded) |

**API:** `SQLITE_PATH`, `DATABASE_URL`, `SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `DJANGO_TIME_ZONE`, and the same six `EVAL_*` variables (read by `seed_demo`). `evaluation.json` in the API repo runs `seed_demo` and uses `/health/` as the readiness path.

## Tests

With the API and UI running and the `EVAL_*` variables exported:
```bash
npx playwright install chromium
npm test
```
`npm test` runs `playwright test` (Chromium, no `webServer`, list + full JSON reporter).

**Recorded result (local, 1 Dec 2026):** `9 passed (21.7s)`; a second consecutive run also passed (tests pick free cells at runtime, use unique pallet numbers and clean up).

| Test | Covers |
|---|---|
| login rejects a wrong password | auth failure message |
| technician loads a pallet into a free cell, then unloads it | full load/unload workflow, map + details update |
| loading a pallet number that is already stored shows a clear error | 409 conflict handling |
| load dialog validates required fields | client-side validation |
| map shows a change made in another session within 5 seconds | polling requirement |
| auditor is read-only in the UI and blocked by the API | UI hiding + backend 403, dashboard stats/chart |
| technician cannot open the auditor dashboard | route restriction |
| admin creates a user who can log in, then removes their access | user administration, token revocation |
| shuttle page shows identifier, status and battery | shuttle page |

API tests (API repo): `python manage.py test core` → 17 passed.

## Known limitations
- Render free tier sleeps after inactivity; the first request can take ~50 s (cold start).
- Each Playwright run leaves one deactivated `e2e_<timestamp>` user (users are soft-deleted by design).
- E2E tests run on a desktop viewport only; the mobile layout was checked manually.
- Tests assume at least two free storage locations.
- Admin accounts cannot be edited through the UI/API (protection against lock-out); they are managed by `seed_demo`.
- See [DESIGN.md](DESIGN.md#trade-offs-and-deferred-work) for design trade-offs.
## Hosted
Render free web service + Neon Postgres. Build: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --noinput && python manage.py seed_demo`. Start: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`. Free tier sleeps when idle (~50 s cold start).