# Yamily Production Deploy (Vercel + EC2 + Neon)

> Supersedes the SQLite/Amplify steps in `DEPLOYMENT_CHECKLIST.md`.
> Frontend is standardized on **Vercel** (Amplify is decommissioned).

## Architecture
- **Frontend:** Next.js on **Vercel**.
- **Backend:** FastAPI on **EC2** (systemd), behind **nginx + Let's Encrypt** for TLS.
- **Database:** **Neon Postgres** (schema managed by Alembic; automated PITR backups).

---

## 1. Database — Neon (one-time)
1. Create a Neon project + database `yamily`. Copy the **pooled** connection string.
2. Apply schema:
   ```bash
   cd backend
   DATABASE_URL="postgresql://...neon.tech/yamily?sslmode=require" alembic upgrade head
   ```
3. Copy existing data from the current SQLite (run AFTER step 2):
   ```bash
   SOURCE_SQLITE_URL="sqlite:////home/ec2-user/yamily/backend/yamily.db" \
   TARGET_DATABASE_URL="postgresql://...neon.tech/yamily?sslmode=require" \
   python scripts/migrate_sqlite_to_postgres.py    # prints + verifies row counts
   ```

## 2. Backend secrets (EC2) — fixes the "forced re-login" bug
Create `/etc/yamily/yamily.env` (root-owned, 600) and reference it from systemd so the
values PERSIST across restarts:
```ini
APP_ENV=production
JWT_SECRET_KEY=<openssl rand -hex 32>        # generate ONCE, never regenerate
DATABASE_URL=postgresql://...neon.tech/yamily?sslmode=require
CORS_ORIGINS=https://yamily.app
CRON_SECRET=<openssl rand -hex 32>           # for the AI cron job
OPENWEBUI_API_KEY=...                          # if using AI personas
```
systemd unit (`/etc/systemd/system/yamily-backend.service`):
```ini
[Service]
WorkingDirectory=/home/ec2-user/yamily/backend
EnvironmentFile=/etc/yamily/yamily.env
ExecStart=/home/ec2-user/yamily/backend/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
```
> `JWT_SECRET_KEY` MUST be stable across restarts or all tokens are invalidated.
> The DB path is now CWD-independent, but `WorkingDirectory` is still good hygiene.

## 3. TLS (no extra AWS cost)
Use nginx as a reverse proxy to `127.0.0.1:8000` and certbot for the cert:
```bash
sudo certbot --nginx -d api.yamily.app
```
(Avoid an ALB unless you later need multi-instance — it adds ~$16–22/mo.)

## 4. Frontend — Vercel
```bash
cd frontend
vercel link
vercel env add NEXT_PUBLIC_API_URL   # -> https://api.yamily.app
vercel env add NEXT_PUBLIC_KOFI_HANDLE  # -> your Ko-fi handle (donations section)
vercel --prod
```
Point the `yamily.app` domain at Vercel.

## 5. AI cron (after secrets are set)
The job endpoint now requires the `X-Cron-Secret` header:
```bash
*/10 * * * * curl -fsS -X POST https://api.yamily.app/admin/process-ai-guests \
  -H "X-Cron-Secret: $CRON_SECRET" >/dev/null 2>&1
```

## Smoke test
- `curl https://api.yamily.app/health` → `{"status":"healthy"}`
- Register → login → reload (token refreshes via `/refresh`) → still logged in.
- Non-admin hitting `/admin/events` → 403. Cron endpoint without secret → 401.
