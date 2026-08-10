-- =============================================================================
-- WhistleBS — initial hardened schema
--
-- Design notes that matter for safety, not just correctness:
--  * Tracking codes are stored ONLY as a SHA-256 hash. A database leak must not
--    hand an attacker the ability to look up every report.
--  * Complainant name/email are stored as AES-256-GCM ciphertext, so identifying
--    a non-anonymous reporter requires the application key, not just DB access.
--  * Evidence files live on disk under an opaque random key; the DB holds
--    metadata and a checksum only.
--  * audit_log is append-only by convention and enforced by a trigger.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS departments (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id                     SERIAL PRIMARY KEY,
    username               VARCHAR(50)  NOT NULL UNIQUE,
    email                  VARCHAR(255) NOT NULL UNIQUE,
    password_hash          TEXT         NOT NULL,
    role                   VARCHAR(20)  NOT NULL CHECK (role IN ('admin', 'officer')),
    is_active              BOOLEAN      NOT NULL DEFAULT TRUE,
    -- Forces a rotation after an admin-issued initial password.
    must_change_password   BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_login_attempts  INTEGER      NOT NULL DEFAULT 0,
    locked_until           TIMESTAMPTZ,
    last_login_at          TIMESTAMPTZ,
    password_changed_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Case-insensitive uniqueness: "Admin" and "admin" must not be two accounts.
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx    ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS officers (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER      NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    name           VARCHAR(150) NOT NULL,
    department_id  INTEGER      REFERENCES departments(id) ON DELETE SET NULL,
    is_available   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS officers_department_idx ON officers (department_id);

CREATE TABLE IF NOT EXISTS reports (
    id                    SERIAL PRIMARY KEY,
    -- SHA-256 of the normalised tracking code. The plaintext code is shown to
    -- the reporter exactly once and is never persisted.
    tracking_code_hash    CHAR(64)     NOT NULL UNIQUE,
    -- Last 4 characters kept in clear so staff can refer to a case in
    -- conversation without the full code being recoverable.
    tracking_code_last4   CHAR(4)      NOT NULL,
    category              VARCHAR(100) NOT NULL,
    description           TEXT         NOT NULL,
    is_anonymous          BOOLEAN      NOT NULL DEFAULT TRUE,
    -- AES-256-GCM ciphertext, NULL when the report is anonymous.
    reporter_name_enc     TEXT,
    reporter_email_enc    TEXT,
    person_involved       VARCHAR(200),
    status                VARCHAR(50)  NOT NULL DEFAULT 'Submitted'
                          CHECK (status IN ('Submitted', 'Under Review', 'Under Investigation',
                                            'Escalated', 'Resolved', 'Closed')),
    assigned_officer_id   INTEGER      REFERENCES officers(id) ON DELETE SET NULL,
    department_id         INTEGER      REFERENCES departments(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    -- An anonymous report must never carry identifying columns.
    CONSTRAINT anonymous_reports_carry_no_identity
        CHECK (NOT is_anonymous OR (reporter_name_enc IS NULL AND reporter_email_enc IS NULL))
);

CREATE INDEX IF NOT EXISTS reports_officer_idx    ON reports (assigned_officer_id);
CREATE INDEX IF NOT EXISTS reports_status_idx     ON reports (status);
CREATE INDEX IF NOT EXISTS reports_created_idx    ON reports (created_at DESC);
CREATE INDEX IF NOT EXISTS reports_department_idx ON reports (department_id);
-- Supports the officer dashboard's "my cases, newest first" as a single scan.
CREATE INDEX IF NOT EXISTS reports_officer_created_idx
    ON reports (assigned_officer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS report_files (
    id             SERIAL PRIMARY KEY,
    report_id      INTEGER      NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    -- Opaque on-disk name; the original name is metadata only and never used
    -- to build a filesystem path.
    storage_key    VARCHAR(64)  NOT NULL UNIQUE,
    original_name  VARCHAR(255) NOT NULL,
    mime_type      VARCHAR(100) NOT NULL,
    size_bytes     BIGINT       NOT NULL CHECK (size_bytes > 0),
    checksum       CHAR(64)     NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS report_files_report_idx ON report_files (report_id);

CREATE TABLE IF NOT EXISTS status_history (
    id           SERIAL PRIMARY KEY,
    report_id    INTEGER     NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status       VARCHAR(50) NOT NULL,
    note         TEXT,
    -- Kept when the acting user is later deleted, so the trail stays intact.
    updated_by   INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    updated_by_name VARCHAR(150),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS status_history_report_idx ON status_history (report_id, created_at);

-- Refresh tokens are stored hashed, one row per issued token, so a stolen
-- database cannot be replayed and individual sessions can be revoked.
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash   CHAR(64)    NOT NULL UNIQUE,
    -- Rotation chain: set when this token is exchanged for a new one.
    replaced_by  CHAR(64),
    revoked_at   TIMESTAMPTZ,
    expires_at   TIMESTAMPTZ NOT NULL,
    user_agent   VARCHAR(255),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS refresh_tokens_user_idx    ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS refresh_tokens_expiry_idx  ON refresh_tokens (expires_at);

-- Denylist for access-token JTIs revoked before their natural expiry (logout).
CREATE TABLE IF NOT EXISTS revoked_tokens (
    jti        VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS revoked_tokens_expiry_idx ON revoked_tokens (expires_at);

CREATE TABLE IF NOT EXISTS audit_log (
    id           BIGSERIAL PRIMARY KEY,
    action       VARCHAR(60) NOT NULL,
    actor_id     INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    actor_label  VARCHAR(150),
    target_type  VARCHAR(40),
    target_id    VARCHAR(64),
    -- Free-form context. Must never contain report bodies or complainant PII.
    metadata     JSONB       NOT NULL DEFAULT '{}'::jsonb,
    ip_hash      CHAR(64),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_actor_idx   ON audit_log (actor_id);
CREATE INDEX IF NOT EXISTS audit_log_action_idx  ON audit_log (action);

-- An audit trail that can be edited is not an audit trail. Enforce append-only
-- at the database so a compromised application account still cannot rewrite it.
CREATE OR REPLACE FUNCTION audit_log_is_append_only() RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_log is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_log_no_update ON audit_log;
CREATE TRIGGER audit_log_no_update
    BEFORE UPDATE OR DELETE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION audit_log_is_append_only();

-- Keep updated_at honest without relying on every caller remembering to set it.
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reports_touch_updated_at ON reports;
CREATE TRIGGER reports_touch_updated_at
    BEFORE UPDATE ON reports
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS users_touch_updated_at ON users;
CREATE TRIGGER users_touch_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

COMMIT;
