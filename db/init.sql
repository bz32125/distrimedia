-- DistriMedia database schema
-- Runs once, the first time the postgres container starts with an empty volume.

-- Users of the system. role is used for RBAC (admin / user).
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    credits       INTEGER      NOT NULL DEFAULT 0 CHECK (credits >= 0), -- balance can never go negative
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Original videos uploaded by users.
CREATE TABLE videos (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           INTEGER      NOT NULL REFERENCES users(id),
    original_filename VARCHAR(255) NOT NULL,
    storage_path      VARCHAR(500) NOT NULL,
    size_bytes        BIGINT,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- One transcoding job per uploaded video (Saga state lives here).
CREATE TABLE jobs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id    UUID        NOT NULL REFERENCES videos(id),
    user_id     INTEGER     NOT NULL REFERENCES users(id),
    status      VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    cost        INTEGER     NOT NULL,
    outputs     JSONB,               -- e.g. {"720p": "...", "480p": "..."}
    error       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Every change to a user's credits (audit log): TOPUP by admin, RESERVE on upload, REFUND on failure.
CREATE TABLE credit_transactions (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id),
    job_id     UUID        REFERENCES jobs(id),
    amount     INTEGER     NOT NULL, -- positive = added, negative = taken
    type       VARCHAR(10) NOT NULL CHECK (type IN ('TOPUP', 'RESERVE', 'REFUND')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotency-Key: the same key from the same user returns the saved response instead of creating a second job.
CREATE TABLE idempotency_keys (
    user_id       INTEGER      NOT NULL REFERENCES users(id),
    key           VARCHAR(255) NOT NULL,
    status_code   INTEGER      NOT NULL,
    response_body JSONB        NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, key)
);

-- Transactional Outbox: events are written in the SAME transaction as the job,
-- then a relay publishes them to RabbitMQ and sets published_at.
CREATE TABLE outbox (
    id           BIGSERIAL PRIMARY KEY,
    aggregate_id UUID         NOT NULL,  -- the job id
    event_type   VARCHAR(100) NOT NULL,  -- e.g. 'TranscodeRequested'
    payload      JSONB        NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ             -- NULL = not published yet
);

CREATE INDEX idx_jobs_user ON jobs(user_id);
CREATE INDEX idx_outbox_unpublished ON outbox(id) WHERE published_at IS NULL;
