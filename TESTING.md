# Testing

## Backend (pytest) — 49 tests
```bash
cd backend
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt   # first time
pytest -q
```
Covers: auth/token expiry & secret rotation, DB-path fix, admin gating, AI-job
cron-secret, unique constraints, event lifecycle, reviews, votes, comments,
feedback, summary, and AI-review (mocked LLM). Uses an in-memory SQLite per test.

## Frontend (Vitest + React Testing Library) — 14 tests
```bash
cd frontend
npm test            # vitest run  (use CI=true for clean non-interactive output)
```
Covers: `lib/api` auth helpers, `lib/eventStatus` status-badge mapping, `Spinner`,
and `SupportSection` (donations).

## End-to-end (Playwright) — 3 flows
Requires both dev servers running (backend `uvicorn app.main:app` on :8000,
frontend `npm run dev` on :3000):
```bash
cd frontend
npm run test:e2e    # playwright test
```
Covers: homepage donate section; register-as-host → create event via the 4-step
wizard → Start Event control; login error handling. Run under Node 20 (see below).
Note: not wired into CI yet (needs orchestrated servers + a seeded DB); run locally.

> ⚠️ **Node version:** Vitest's jsdom environment does **not** initialize on
> Node 26 (newer than Vitest supports). Use **Node 20** for `npm test`
> (`.nvmrc` pins it: `nvm use`). The app itself builds/runs fine on Node 26 —
> this only affects the test runner. CI runs the frontend job on Node 20.

## CI
`.github/workflows/ci.yml` runs both suites on every PR/push (backend on Python
3.11, frontend on Node 20) plus a migration check (`alembic upgrade head`) and a
production build.

## Still to add (next test layer)
- **Playwright E2E** for the 7 core flows (register→create, join via invite,
  live event, end→review, AI review, public summary, feedback). Needs both
  servers running; scaffolding not yet in place.
- Broader endpoint/component coverage toward the ~426-test target in the plan.
