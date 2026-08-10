# Security model

A whistleblowing system fails differently from most software. If it leaks, the
cost is not embarrassment or a fine — it is that someone who reported wrongdoing
is identified and retaliated against. Every decision below is made with that as
the worst case.

---

## 1. What was wrong in v1

Recorded here because the fixes only make sense against what they replaced.

| Issue | Impact |
|---|---|
| No authentication anywhere on the API | `GET /api/reports/all` returned every report, including complainant names and emails, to anyone |
| "Auth" was `localStorage.setItem("loggedInUser", {username, role})` | Editing `role: "admin"` in devtools granted admin |
| Tracking numbers were `TRK-${Date.now()}` | Sequential and guessable; combined with an unauthenticated lookup, every report was enumerable |
| `app.use('/uploads', express.static('uploads'))` | All evidence files publicly readable by filename |
| `multer({ dest: 'uploads/' })` with no limits | Unbounded size, count, and file type — arbitrary file upload |
| No helmet, `cors()` wide open, no rate limiting, no input validation | Standard web attack surface entirely undefended |
| DB password committed to `.env` | Credential in version control |
| Passwords hashed with bcrypt cost 10 | Below current guidance, and GPU-friendly |

---

## 2. Authentication

**Access token — 15 minutes, memory only.** A signed HS256 JWT with a pinned
algorithm list, so a token forged with `alg: none` or via key confusion is
rejected. Held in a module variable in the browser, never in `localStorage` or
`sessionStorage`: those are readable by any script on the origin, so an XSS
payload can exfiltrate whatever is in them.

**Refresh token — 7 days, httpOnly cookie.** `httpOnly` + `Secure` +
`SameSite=Strict`, scoped to `/api/auth`. JavaScript cannot read it, so XSS
cannot steal the long-lived credential. Only a SHA-256 hash is stored server-side.

**Rotation with reuse detection.** Every refresh issues a new token and revokes
the old one. Presenting an already-rotated token means it was captured, so every
session for that user is revoked, not just the replayed one.

**Revocation.** Logout adds the access token's `jti` to a denylist for its
remaining lifetime, closing the window where a stolen access token stays valid
after sign-out. Changing a password revokes every session.

**Passwords.** Argon2id at OWASP's baseline (19 MiB, t=2, p=1) — memory-hard, so
a stolen hash dump is expensive to crack. Policy favours length (12+) over
character-class rules, per NIST SP 800-63B, and rejects passwords containing the
user's own name, username, or email.

**No user enumeration.** Every credential failure — unknown user, wrong password,
deactivated account — returns one identical message. When the account does not
exist, a dummy Argon2 verification runs so response time does not distinguish the
cases either.

**Lockout.** Five failed attempts locks an account for 15 minutes, applied in a
single SQL statement so concurrent attempts cannot race past the threshold.

---

## 3. Authorisation

Two roles: `admin` and `officer`.

Scoping lives in **one function**, `scopeFor()` in `reportService.ts`. An admin
gets `null` (no restriction); an officer gets their own officer id, and every
list, detail, status change, transfer, and file download is filtered by it. A
route added later cannot forget to apply it, because it cannot reach case data
without going through that service.

Detail access is checked **after** the row is fetched, so an officer guessing
another case's id gets an explicit `403` rather than a silent empty result — the
difference matters when diagnosing an actual probe in the audit log.

The client-side `ProtectedRoute` mirrors this, but it is a usability feature, not
a boundary. Anyone can edit the bundle; the server is what enforces it.

---

## 4. Protecting the reporter

This is the part that is specific to this system rather than generic hardening.

**Tracking codes.** 20 Crockford-base32 characters ≈ 100 bits of entropy,
generated with `crypto.randomBytes`. Ambiguous characters (I, L, O, U) are
excluded so a code survives being read aloud or written down. **Only a SHA-256
hash is stored** — a database leak does not give an attacker the ability to look
up reports. The plaintext is shown to the reporter exactly once; there is no
reset flow, because a reset flow would need a way to identify the reporter.

**Complainant identity is encrypted at rest.** Name and email are stored as
AES-256-GCM ciphertext under `PII_ENCRYPTION_KEY`, which lives outside the
database. Exfiltrating the database alone does not identify a named reporter.
The field format is versioned (`v1.<iv>.<tag>.<ct>`) so the scheme can be rotated.

> **Losing `PII_ENCRYPTION_KEY` is unrecoverable.** Back it up in a secret
> manager, not in the repository or on the database host.

**A database constraint enforces anonymity.** `anonymous_reports_carry_no_identity`
makes it impossible to store a name or email against a report flagged anonymous,
even through a future code path that forgets to check.

**No IP address is recorded on the reporting path.** The audit log stores hashed
IPs for staff actions, but report submission and tracking-code lookup pass
`null`. Recording where a report came from would undermine the anonymity the
system promises.

**The audit log never contains report contents or complainant identities** — only
that an event occurred, who did it, and against which record.

**The reporter-facing status view is a narrow projection.** Possession of a
tracking code proves you filed the report; it does not make you staff. The
lookup returns status, category, department, and history notes — never the
description, the complainant fields, or internal detail.

**Search does not cover descriptions.** Case search matches the visible last-4 of
a tracking code and the category only, so a broad query cannot be used to trawl
report contents.

---

## 5. File uploads

Historically the single most dangerous feature here.

1. **Memory storage.** Nothing untrusted reaches disk before it is verified.
2. **Magic-byte verification.** The real first bytes are read and matched against
   an allowlist. A client `Content-Type` is attacker-controlled, so it is only
   used as a cross-check — a file whose content disagrees with its label is
   rejected, not silently corrected.
3. **Limits.** 10 MB per file, 5 files, enforced by multer and re-checked after.
4. **Opaque storage keys.** Files are written under a 48-hex random name; the
   original name is metadata and never used to build a filesystem path. Path
   resolution is validated against the upload root regardless.
5. **Stored outside any served directory**, mode `0600` in a `0700` directory.
6. **Downloads are authenticated.** `GET /api/reports/files/:id/download` checks
   the caller's access to the *parent report*, then serves with
   `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, and
   `Content-Security-Policy: default-src 'none'; sandbox` — so even a file that
   slipped past validation cannot execute in the app's origin.
7. **Checksums** are verified on read, catching corruption or tampering on the
   storage volume.

---

## 6. Input handling

Every route boundary parses through a Zod schema. Bodies are `.strict()`, so an
unexpected field is a hard rejection rather than being silently ignored — that is
what closes off mass assignment. The parsed result **replaces** the raw request
part, so handlers only ever see coerced, stripped values.

All SQL is parameterised. No query in the codebase is built by string
concatenation of user input. `hpp` collapses duplicated query parameters, which
otherwise arrive as arrays and can slip past a validator written for one value.

Server-derived values are never accepted from the client. The old form let the
submitter send `department_id`, so a reporter could route a case anywhere; it is
now derived from the assigned officer's record.

---

## 7. Transport, headers, and CSRF

`helmet` sets a restrictive CSP (`default-src 'none'`, `frame-ancestors 'none'`),
`nosniff`, `no-referrer`, HSTS in production, and a `Permissions-Policy` that
disables camera, microphone, geolocation, and payment.

CORS is an **explicit allowlist**. `origin: true` and `*` are both rejected, and
production configuration refuses `http://` origins outright. A rejected origin
returns `403`, not `500` — a disallowed caller is a client error, and treating it
as a server fault would put a stack trace in the response body.

In **development only**, any `localhost` / `127.0.0.1` port is additionally
accepted, because Vite falls through to 5174, 5175… whenever a port is taken and
pinning one origin breaks as soon as a second instance runs. The branch is gated
on `NODE_ENV`, and `env.ts` independently refuses `http://` origins in
production, so it cannot widen a deployed allowlist.

**CSRF:** the refresh cookie is `SameSite=Strict`, which is the first defence. On
top of that, every state-changing request must echo a value from a separate,
JS-readable cookie in an `X-CSRF-Token` header. A cross-site page can trigger the
request but cannot read the cookie to set the header. Comparison is timing-safe.

---

## 8. Rate limiting

| Scope | Budget | Why |
|---|---|---|
| All API | 300 / 15 min | Broad backstop |
| `POST /auth/login` | 10 / 15 min (successes not counted) | Credential stuffing |
| `POST /auth/refresh` | 60 / 15 min | Token grinding |
| `GET /reports/track/:code` | 20 / 10 min | Makes tracking-code probing pointless |
| `POST /reports` | 5 / hour | Uploads are expensive; genuine reports are rare |

Per-source limits and the per-account lockout are complementary: lockout stops
one account being hammered, rate limiting stops one source spraying many
accounts. nginx adds a cheaper IP-based layer in front of both.

> These are in-process counters, correct for a single instance. **Behind more
> than one replica they must move to a shared store** or each replica enforces
> its own budget. Swap `express-rate-limit`'s store for `rate-limit-redis`;
> nothing else changes.

---

## 9. Operational posture

- **Config is validated at boot.** The process exits rather than starting with a
  missing or weak secret, an `http://` production origin, or identical access and
  refresh secrets. A silently-insecure running server is worse than one that
  never starts.
- **`TRUST_PROXY` defaults to off.** With it on and no proxy in front, a client
  can spoof `X-Forwarded-For` and defeat every IP-based limit.
- **Errors never leak internals.** Only `AppError` instances reach the client;
  everything else becomes a generic 500 with a request id for correlation. Stack
  traces are development-only. A handful of Postgres error codes are translated
  to user-facing messages; the rest are not.
- **Logs are redacted.** Authorization headers, cookies, passwords, report
  descriptions, complainant fields, and tracking codes are censored at the logger.
- **The audit log is append-only**, enforced by a database trigger that raises on
  `UPDATE` or `DELETE`. A compromised application account cannot rewrite history.
- **Containers run as non-root** (`USER node`), read-only root filesystem, and
  `no-new-privileges`. Only the frontend publishes a port.
- **Graceful shutdown** drains in-flight requests, so a deploy does not drop a
  report mid-submission.
- **Slowloris limits** on header, request, and keep-alive timeouts.

---

## 10. Known gaps

Stated plainly rather than left implied.

- **Rate limits are per-instance.** See §8 — needs Redis before scaling out.
- **No MFA.** The highest-value addition for staff accounts, particularly admins.
- **No key rotation tooling.** The ciphertext format is versioned to allow it,
  but re-encrypting existing rows would need to be written.
- **No automated tests.** The security-critical paths — `scopeFor`,
  `verifyFileSignature`, tracking-code hashing, refresh reuse detection — should
  have unit tests before this carries real reports.
- **TLS terminates at nginx and is not configured here.** Add certificates and
  enable the HSTS header in `frontend/nginx.conf`.
- **No alerting.** Repeated `auth.login.failure` and `auth.account.locked` events
  are recorded but nothing watches them.
- **Evidence is not virus-scanned.** Type validation stops disguised executables
  from running in our origin, but a malicious PDF is still a malicious PDF on the
  investigator's machine. ClamAV in the upload path would close this.

---

## Reporting a vulnerability

Do not open a public issue. Contact the maintainers directly.
