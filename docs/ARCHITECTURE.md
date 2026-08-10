# Architecture

## Why it is shaped this way

WhistleBS has two audiences with opposite needs, and the architecture exists to
keep them apart:

- **Reporters** must be able to file without an account, without being
  identified, and without trusting the staff who will read the report.
- **Staff** must be able to investigate, which means reading exactly the cases
  they are responsible for and nothing else.

Almost every structural decision below follows from that split.

---

## Layers

```
HTTP request
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ middleware/    requestContext → helmet → cors → rate limit   │
│                → authenticate → authorize → validate → csrf  │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ controllers/   Parse the request, call one service, shape    │
│                the response. No business rules, no SQL.      │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ services/      Business rules, transactions, and every       │
│                authorisation decision. Encrypt/decrypt PII.  │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ repositories/  Parameterised SQL. The only layer that        │
│                touches the database. No auth logic.          │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
 PostgreSQL
```

**The rule that matters:** a controller cannot reach the database, and a
repository cannot decide who is allowed to see something. If either boundary is
crossed, an authorisation check can be skipped by adding a route that goes
straight to SQL — which is exactly how v1 ended up serving every report to the
public internet.

### Where authorisation actually lives

One function, `scopeFor()` in `services/reportService.ts`:

```ts
const scopeFor = (actor: AuthenticatedActor): number | null => {
  if (actor.role === 'admin') return null;        // no restriction
  if (actor.officerId == null) throw AppError.forbidden(...);
  return actor.officerId;                          // own cases only
};
```

Every list, detail, status change, transfer, and file download passes through it.
A new endpoint cannot forget to apply the rule, because it cannot reach case data
without calling a service that already does.

Detail access is checked **after** fetching the row, so an officer probing
another case's id gets an explicit `403` rather than an empty result. The
difference matters when reading the audit log: a silent empty response looks
identical to a case that does not exist.

---

## Data model

```
departments ──┬── officers ──┬── reports ──┬── report_files
              │      │        │             └── status_history
              │      │        │
users ────────┴──────┘        └── (tracking_code_hash, unique)

users ──── refresh_tokens          revoked_tokens     audit_log
```

### Decisions worth knowing

**`reports.tracking_code_hash`, never the code itself.** The plaintext tracking
code is shown to the reporter once and never persisted. Stealing the database
does not let an attacker look up reports. There is deliberately no reset flow —
a reset would require identifying the reporter.

**`reporter_name_enc` / `reporter_email_enc` hold AES-256-GCM ciphertext.** The
key lives in the application environment, not the database, so a database dump
alone does not identify a named reporter.

**A `CHECK` constraint enforces anonymity at the storage layer:**

```sql
CONSTRAINT anonymous_reports_carry_no_identity
    CHECK (NOT is_anonymous OR (reporter_name_enc IS NULL
                            AND reporter_email_enc IS NULL))
```

Application code already refuses to write identity onto an anonymous report.
This makes it impossible even through a future code path that forgets.

**`audit_log` is append-only, enforced by a trigger** that raises on `UPDATE` and
`DELETE`. An audit trail an attacker can edit is not an audit trail — and this
holds even if the application's database account is fully compromised.

**`report_files` stores an opaque `storage_key`,** not a path. The original
filename is metadata and is never used to construct a filesystem location.

---

## Request lifecycles

### Filing a report (public, unauthenticated)

```
POST /api/reports  (multipart)
  → submitReportLimiter        5/hour per source
  → multer                     memory storage, 10 MB × 5 max
  → validate(submitReportBody) Zod, .strict()
  → reportService.submit()
       ├── category must exist and be active
       ├── officer must be available → department derived SERVER-SIDE
       ├── isAnonymous ⇒ identity fields forced to null
       ├── each file: magic-byte check, then write under a random key
       └── transaction: report + files + initial history
  → audit: report.created   (no IP, no contents)
  → 201 { trackingCode }    ← shown once, never stored in plaintext
```

If any file is rejected, files already written are cleaned up and the transaction
never opens — no orphaned report.

### Checking status (public, tracking code only)

```
GET /api/reports/track/:code
  → trackingLimiter           20/10min
  → hash the code, look up by hash
  → return a NARROW projection:
        status, category, department, history notes
    never: description, complainant fields, internal notes
```

Possession of a tracking code proves you filed the report. It does not make you
staff, so it does not return the report.

### Staff session

```
POST /api/auth/login
  → 15-min access token  →  returned in the body, held in JS memory only
  → 7-day refresh token  →  httpOnly, SameSite=Strict cookie, stored hashed
  → CSRF token           →  JS-readable cookie, echoed back in a header

... 15 minutes later ...

POST /api/auth/refresh   (cookie + CSRF header)
  → old token revoked, new pair issued        ← rotation on every use
  → if the presented token was ALREADY rotated:
        every session for that user is revoked ← reuse means it was stolen
```

Nothing long-lived is ever readable by JavaScript, so an XSS payload cannot
exfiltrate a session.

---

## Frontend

```
src/
├── app/          router (code-split), error boundary
├── components/
│   ├── ui/       design-system primitives — no feature knowledge
│   └── layout/   public shell, authenticated shell
├── features/     one folder per domain area; owns its own pages and state
├── services/     typed API calls, one module per domain
├── hooks/        useAsync — loading/error/stale-response in one place
├── lib/          axios client, formatters, chart palette
└── styles/       design tokens (light + dark)
```

**Staff screens are lazily loaded.** Someone filing a report never downloads the
dashboard, the charts, or the admin tooling — which matters because the public
form is the page most likely to be opened on a poor connection, possibly in a
hurry.

**`ProtectedRoute` is a usability feature, not a boundary.** Anyone can edit the
bundle. It exists so users are not shown a screen that would fail server-side.

**The access token lives in a module variable**, never `localStorage`. On reload,
`AuthProvider` silently exchanges the refresh cookie for a new access token, so
the session survives without a readable credential existing anywhere.

---

## Things deliberately not done

**No ORM.** Repositories use raw parameterised SQL. The schema is small, the
queries are aggregate-heavy, and the security-critical ones (scoping, hashed
lookups) are clearer written out than expressed through a query builder.

**No global state library.** Server data is fetched per-screen through `useAsync`;
the only genuinely global state is the authenticated user. Redux here would be
ceremony.

**No `express.static` for evidence.** Files are reachable only through
`GET /api/reports/files/:id/download`, which checks access to the parent case.
This absence is a feature — see `SECURITY.md` §5.
