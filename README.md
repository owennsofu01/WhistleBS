# WhistleBS

A confidential whistleblowing case-management system.

Anyone can file a report — anonymously if they choose — and follow it with a
private tracking code. Officers and administrators triage cases behind
authenticated, role-scoped access. Complainant identity is encrypted at rest and
tracking codes are stored only as hashes, so a database breach does not expose
who reported what.

TypeScript end to end: Express + PostgreSQL on the server, React + Vite +
Tailwind on the client.

---

## Documentation

| Document | What it covers |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Layering, data model, request lifecycles, decisions not taken |
| [`docs/API.md`](docs/API.md) | Every endpoint, error codes, rate limits |
| [`SECURITY.md`](SECURITY.md) | The threat model, control by control — **read before deploying** |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production checklist, Docker, TLS, operating notes |

---

## Getting started

**Prerequisites:** Node 20+, PostgreSQL 14+.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env

npm run keys:generate      # paste the three secrets into .env
#                          also set DATABASE_URL

npm run db:migrate         # create the schema
npm run db:seed            # departments, categories, bootstrap admin
#                          the admin password prints ONCE — save it

npm run dev                # http://localhost:5000
```

```bash
# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                # http://localhost:5173
```

Open the frontend and sign in as `admin` with the seeded password. You will be
required to change it before anything else works — that gate is enforced by the
server, not just the UI.

The dev server proxies `/api` to the backend, so the browser treats both as one
origin. That is what lets the `SameSite=Strict` refresh cookie behave in
development exactly as it does in production.

> **Note:** if port 5173 is taken, Vite moves to 5174 and up. That is fine —
> development accepts any localhost port. Production uses a strict allowlist.

### With Docker

```bash
cp .env.example .env       # fill in the secrets
docker compose up --build  # http://localhost:8080

docker compose exec backend node dist/db/migrate.js
docker compose exec backend node dist/db/seed.js
```

Only the frontend publishes a port. The API and database are reachable by service
name on the internal network only.

---

## Features

**For reporters**
- Submit anonymously or identified, with up to 5 evidence files
- A one-time tracking code — the only credential, and unrecoverable by design
- Track progress and read investigator notes without an account
- Downloadable receipt generated in the browser

**For officers**
- Dashboard scoped to their own caseload
- Filter and search cases; update status with a note visible to the reporter
- Download evidence over an authenticated, per-case authorised route

**For administrators**
- Organisation-wide view and analytics
- Create staff accounts (no self-registration), enable/disable users
- Manage report categories
- Read the append-only audit log

**Throughout**
- Light and dark themes, keyboard navigable, WCAG AA contrast
- Responsive from 375px up

---

## Project layout

```
backend/src/
├── config/         env validation, pg pool, logger
├── controllers/    HTTP in / HTTP out — no business logic
├── services/       business rules, transactions, authorisation decisions
├── repositories/   parameterised SQL; the only layer touching the database
├── middleware/     auth, RBAC, validation, CSRF, rate limits, uploads, errors
├── validation/     Zod schemas, one per route boundary
├── db/             migrations + runner + seed
├── utils/          crypto, password hashing, file-signature sniffing
└── types/          shared interfaces (mirrored in frontend/src/types/api.ts)

frontend/src/
├── app/            router, error boundary
├── components/
│   ├── ui/         design-system primitives (Button, Field, Card, DataTable…)
│   └── layout/     public shell and authenticated app shell
├── features/       one folder per domain area — auth, reports, cases, admin…
├── services/       typed API calls
├── hooks/          useAsync
├── lib/            axios client, formatters, chart palette, cn
├── types/          API contract
└── styles/         design tokens (light + dark)
```

Requests flow **Controller → Service → Repository → Database**. Controllers never
build SQL; repositories never make authorisation decisions. See
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for why.

---

## Security summary

Full detail in [`SECURITY.md`](SECURITY.md).

- **Access token in memory, refresh token in an httpOnly cookie.** No credential
  is ever in `localStorage`, so XSS cannot exfiltrate a session.
- **Refresh-token rotation with reuse detection** — replaying a rotated token
  revokes every session for that user.
- **Tracking codes are ~100-bit random, stored only as a SHA-256 hash.**
- **Complainant name and email are AES-256-GCM encrypted at rest**, and a
  database `CHECK` constraint makes it impossible to store identity against a
  report flagged anonymous.
- **Evidence is never served statically.** Downloads go through a route that
  checks access to the parent case.
- **Uploads validated by magic bytes**, not the client's `Content-Type`.
- **Argon2id** password hashing, account lockout, no user enumeration.
- **Zod at every route boundary**, parameterised SQL everywhere.
- **Append-only audit log**, enforced by a database trigger.
- **No IP address is recorded on the reporting path.**

---

## Scripts

**Backend** — `npm run dev` · `build` · `start` · `typecheck` · `db:migrate` ·
`db:seed` · `keys:generate`

**Frontend** — `npm run dev` · `build` · `typecheck` · `lint` · `preview`

---

## About the v2 rewrite

The v1 codebase had no authentication of any kind. `GET /api/reports/all` was
public and returned every report including complainant names and emails; the
client's "session" was a `localStorage` object whose `role` field could be edited
in devtools. Tracking numbers were `TRK-${Date.now()}`, so reports were
enumerable, and `/uploads` was served statically with no access check.

Those are closed, and the schema changed to support it — tracking codes are
hashed, PII is encrypted, and refresh tokens, revocations, categories and the
audit log are new tables. **v1 data does not migrate forward.** Run `db:migrate`
against a fresh database; see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) if you
need to read an old backup.

Known gaps are listed honestly in [`SECURITY.md`](SECURITY.md) §10 — chiefly:
rate limits are per-instance, there is no MFA, there are no automated tests yet,
and evidence is not virus-scanned.
