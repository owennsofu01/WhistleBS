# API reference

Base URL: `/api`

Every response uses one of two shapes:

```jsonc
// success
{ "success": true, "data": { /* ... */ } }

// failure
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted data is invalid.",
    "details": [{ "field": "email", "message": "Enter a valid email address" }]
  },
  "requestId": "de636023-c8ff-415d-ba44-d86509a70ec0"
}
```

`requestId` is echoed in the `X-Request-Id` header and appears in the server log,
so an operator can find the matching entry without the API disclosing internals.

## Error codes

| Code | HTTP | Meaning |
|---|---|---|
| `BAD_REQUEST` | 400 | Malformed or semantically invalid request |
| `UNAUTHORIZED` | 401 | Missing, invalid, or revoked token |
| `TOKEN_EXPIRED` | 401 | Access token expired — refresh and retry |
| `FORBIDDEN` | 403 | Authenticated but not permitted |
| `PASSWORD_CHANGE_REQUIRED` | 403 | Still on an admin-issued initial password |
| `CSRF_TOKEN_MISSING` / `CSRF_TOKEN_INVALID` | 403 | Double-submit check failed |
| `NOT_FOUND` | 404 | No such route or resource |
| `CONFLICT` | 409 | Unique constraint (duplicate username, category…) |
| `PAYLOAD_TOO_LARGE` | 413 | File or body over the limit |
| `VALIDATION_ERROR` | 422 | Zod rejected the input; see `details` |
| `ACCOUNT_LOCKED` | 423 | Too many failed sign-ins |
| `TOO_MANY_REQUESTS` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Unexpected fault — never includes internals |

## Authentication

Send the access token as `Authorization: Bearer <token>`.

Every **state-changing** request (`POST`, `PATCH`, `DELETE`) must also send
`X-CSRF-Token`, whose value is read from the `wb_csrf` cookie.

---

## Public — no account required

### `POST /api/reports`

File a report. `multipart/form-data`. Rate limit: **5/hour**.

| Field | Type | Notes |
|---|---|---|
| `category` | string | Must match an active category |
| `description` | string | 20–10,000 characters |
| `anonymous` | `"true"` / `"false"` | Defaults to `true` |
| `name`, `email` | string | **Required unless anonymous.** Ignored when anonymous |
| `personInvolved` | string | Optional, ≤200 chars |
| `assignedOfficerId` | number | Optional. Department is derived server-side |
| `files` | file[] | ≤5 files, ≤10 MB each |

Accepted file types: JPEG, PNG, GIF, WebP, PDF, MP4, WebM, MP3, WAV, OGG —
verified by **magic bytes**, not the declared `Content-Type`.

```jsonc
// 201
{ "success": true, "data": {
    "trackingCode": "WB-7K2M9-P4XQR-3TVBN-8HJZC",  // shown ONCE, stored hashed
    "status": "Submitted", "createdAt": "…", "fileCount": 2 } }
```

> The tracking code cannot be recovered. Only its SHA-256 hash is stored.

### `GET /api/reports/track/:code`

Status lookup. Rate limit: **20/10 min**.

Returns a deliberately narrow projection — status, category, department,
assigned officer name, and history notes. **Never** the description or
complainant details. Possession of the code proves you filed the report; it does
not make you staff.

### `GET /api/public/categories` · `GET /api/public/officers`

Reference data for the reporting form. Officers are projected to
`{ id, name, department }` only.

---

## Auth

| Endpoint | Body | Notes |
|---|---|---|
| `POST /api/auth/login` | `{ identifier, password }` | 10/15 min. Sets `wb_refresh` (httpOnly) + `wb_csrf` |
| `POST /api/auth/refresh` | — | Cookie + CSRF. Rotates the refresh token |
| `POST /api/auth/logout` | — | Denylists the access token's `jti` |
| `GET /api/auth/me` | — | Current user |
| `POST /api/auth/change-password` | `{ currentPassword, newPassword }` | Revokes **all** sessions |
| `POST /api/auth/staff` | see below | **Admin only** |

Login returns the same message for every failure — wrong password, unknown user,
deactivated account — and burns equivalent CPU when the user does not exist, so
valid usernames cannot be discovered.

`POST /api/auth/staff` body: `{ username, fullName, email, password, role, departmentId }`.
There is no self-registration. New accounts start with `mustChangePassword: true`
and are blocked from every other endpoint until they rotate it.

---

## Cases — authenticated

An **officer** sees only cases assigned to them. An **admin** sees all, and is
the only role for whom complainant identity is decrypted.

| Endpoint | Notes |
|---|---|
| `GET /api/reports` | `?page&pageSize&status&category&search`. Search covers the tracking-code last-4 and category only — never descriptions |
| `GET /api/reports/summary` | Status counts, scoped to the caller |
| `GET /api/reports/analytics` | Summary + by-category + last 6 months |
| `GET /api/reports/:id` | Full detail with files and history. Writes `report.viewed` to the audit log |
| `PATCH /api/reports/:id/status` | `{ status, note? }`. The note is visible to the reporter |
| `PATCH /api/reports/:id/transfer` | `{ toOfficerId, note? }` |
| `GET /api/reports/files/:id/download` | Authorised against the **parent case**, not the file id |

Valid statuses: `Submitted`, `Under Review`, `Under Investigation`, `Escalated`,
`Resolved`, `Closed`.

Evidence downloads are served with `Content-Disposition: attachment`,
`X-Content-Type-Options: nosniff`, and `Content-Security-Policy: default-src
'none'; sandbox`, so a file that somehow passed validation still cannot execute
in the application's origin.

---

## Admin

| Endpoint | Notes |
|---|---|
| `GET /api/admin/users` | All accounts |
| `PATCH /api/admin/users/:id/active` | `{ isActive }`. Cannot deactivate yourself |
| `GET /api/admin/officers` · `/departments` · `/categories` | Full records |
| `POST /api/admin/departments` · `/categories` | Create |
| `DELETE /api/admin/categories/:id` | Deactivates; existing cases stay readable |
| `GET /api/admin/audit` | `?page&pageSize&action`. Read-only — there is no write or delete endpoint |

---

## Health

`GET /api/health` → `{ status, uptime }`. Unauthenticated, excluded from request logs.

---

## Rate limits

| Scope | Budget |
|---|---|
| All `/api` | 300 / 15 min |
| `POST /auth/login` | 10 / 15 min (successes not counted) |
| `POST /auth/refresh` | 60 / 15 min |
| `GET /reports/track/:code` | 20 / 10 min |
| `POST /reports` | 5 / hour |

These are **per-instance** counters. Behind more than one replica they must move
to a shared store — see `SECURITY.md` §8.
