# Deployment

## Before the first deploy

Work through this list. Several items are the difference between a hardened
system and one that merely looks hardened.

### Secrets

- [ ] Generate fresh secrets — **never reuse development values**:
      `cd backend && npm run keys:generate`
- [ ] Store `PII_ENCRYPTION_KEY` in a secret manager, not in a file on the host.
      **Losing it makes every non-anonymous reporter's identity permanently
      unreadable.** There is no recovery path.
- [ ] `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must differ from each other
      (the app refuses to boot otherwise) and be ≥32 characters.
- [ ] Confirm no `.env` is tracked: `git ls-files | grep -c '\.env$'` → `0`

### Configuration

- [ ] `NODE_ENV=production`
- [ ] `CORS_ORIGINS` set to your exact public origin(s). Production refuses
      `http://`, and the development localhost allowance does not apply.
- [ ] `TRUST_PROXY=true` — **only** because nginx sits in front. With it on and
      no proxy, a client can spoof `X-Forwarded-For` and defeat every IP limit.
- [ ] `DATABASE_SSL=true` for managed Postgres.
- [ ] `UPLOAD_DIR` on a persistent volume, **outside** any served directory.

### TLS

- [ ] Certificates terminating at nginx.
- [ ] Uncomment the HSTS header in `frontend/nginx.conf`.
- [ ] Verify the refresh cookie has `Secure` — it is set from `isProduction`,
      so this follows automatically once `NODE_ENV=production`.

### Database

- [ ] `npm run db:migrate`
- [ ] `npm run db:seed` — **capture the printed admin password**; it is shown once.
- [ ] Sign in as `admin` and change the password immediately. Every other
      endpoint returns `403 PASSWORD_CHANGE_REQUIRED` until you do.
- [ ] Automated backups configured. **Dumps contain report contents in
      plaintext** — encrypt them at rest and restrict access accordingly.

### Before accepting real reports

- [ ] Move rate limiting to Redis if running more than one replica
      (`SECURITY.md` §8) — otherwise each replica enforces its own budget.
- [ ] Add tests for `scopeFor`, `verifyFileSignature`, tracking-code hashing,
      and refresh-token reuse detection.
- [ ] Alerting on repeated `auth.login.failure` and `auth.account.locked`.
- [ ] Decide whether evidence needs virus scanning (`SECURITY.md` §10).

---

## Docker Compose

```bash
cp .env.example .env      # fill in POSTGRES_PASSWORD and the three secrets
docker compose up --build -d

docker compose exec backend node dist/db/migrate.js
docker compose exec backend node dist/db/seed.js   # capture the password
```

Only the frontend publishes a port (`HTTP_PORT`, default 8080). The API and
database have no `ports:` entry and are reachable only by service name on the
internal network — so there is no way to reach the API bypassing the edge rate
limits.

The backend container runs as `node` (non-root), with a read-only root
filesystem, `no-new-privileges`, and evidence on a named volume.

### Put TLS in front

The bundled nginx listens on plain HTTP because certificate management is
site-specific. Either terminate TLS at a load balancer ahead of it, or mount
certificates into the frontend container and add a `listen 443 ssl;` server
block that redirects port 80.

---

## Manual deployment

```bash
# backend
cd backend && npm ci && npm run build
NODE_ENV=production node dist/server.js    # behind systemd/pm2

# frontend
cd frontend && npm ci && npm run build      # serve dist/ via nginx
```

Use `frontend/nginx.conf` as the server config — it carries the CSP, the rate
limit zones, the SPA fallback, and the `/api` proxy.

---

## Operating notes

**Zero-downtime restarts.** The server drains in-flight requests on `SIGTERM`
before exiting, with a 10-second hard cap. A deploy will not drop a report
mid-submission. This depends on the signal reaching the process — the Dockerfile
uses `dumb-init` for exactly that reason.

**Health check.** `GET /api/health`, excluded from request logs. Both images
declare a `HEALTHCHECK`.

**Log volume.** `LOG_LEVEL=info` in production. Authorization headers, cookies,
passwords, report descriptions, complainant fields, and tracking codes are
redacted at the logger — but verify your log shipper is not capturing raw request
bodies somewhere upstream.

**Token cleanup** runs hourly in-process; no cron needed.

**Rotating `PII_ENCRYPTION_KEY`** is not yet automated. The ciphertext format is
versioned (`v1.<iv>.<tag>.<ct>`) to allow it, but re-encrypting existing rows
would have to be written. Plan for this before it becomes urgent.

---

## Restoring the v1 backup

The v1 → v2 migration is not reversible: tracking codes are now hashed and
complainant details encrypted, so old rows cannot be converted forward. The
pre-migration dump in `backups/` can only be restored into a **separate**
database for reading:

```bash
createdb whistlebs_v1_archive
psql -d whistlebs_v1_archive -f backups/whistlebs-v1-<timestamp>.sql
```

That dump contains report contents in plaintext. It is gitignored; treat it as
sensitive and delete it once you no longer need it.
