-- GB-035: tables of the `safety` module (design §4.3, ADR 2026-12-28 report-storage-hiding-retention).
-- New tables only, no data. `reports` and `report_messages` are filled by GB-036.
-- CHECKs and the partial index `reports_open_created_at_idx` exist only here (not in the Prisma schema).

BEGIN;

-- 1. Blocks: one row per direction, kept until unblock or account deletion.
CREATE TABLE "blocks" (
    "blocker_id" UUID NOT NULL,
    "blocked_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("blocker_id", "blocked_id"),
    CONSTRAINT "blocks_not_self_check" CHECK ("blocker_id" <> "blocked_id")
);

CREATE INDEX "blocks_blocked_id_idx" ON "blocks"("blocked_id");

ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 2. What one person hid for themselves. subject_id has no FK: stale ids are harmless.
CREATE TABLE "personal_hides" (
    "viewer_id" UUID NOT NULL,
    "subject_type" TEXT NOT NULL,
    "subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "personal_hides_pkey" PRIMARY KEY ("viewer_id", "subject_type", "subject_id"),
    CONSTRAINT "personal_hides_subject_type_check" CHECK ("subject_type" IN ('user', 'post', 'message'))
);

ALTER TABLE "personal_hides" ADD CONSTRAINT "personal_hides_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 3. Global hold until the operator decides. subject_id has no FK.
CREATE TABLE "auto_hides" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "subject_type" TEXT NOT NULL,
    "subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auto_hides_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "auto_hides_subject_type_check" CHECK ("subject_type" IN ('user', 'post'))
);

CREATE UNIQUE INDEX "auto_hides_subject_type_subject_id_key" ON "auto_hides"("subject_type", "subject_id");

-- 4. Reports: the moderation record. It outlives both accounts (SET NULL = anonymised).
CREATE TABLE "reports" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "client_report_id" UUID NOT NULL,
    "reporter_id" UUID,
    "type" TEXT NOT NULL,
    "subject_id" UUID NOT NULL,
    "reported_user_id" UUID,
    "reason" TEXT NOT NULL,
    "comment" TEXT,
    "status" TEXT NOT NULL,
    "decision" TEXT,
    "decided_at" TIMESTAMPTZ,
    "evidence_purged_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reports_type_check" CHECK ("type" IN ('user', 'post', 'message', 'chat')),
    CONSTRAINT "reports_reason_check" CHECK ("reason" IN ('harassment', 'sexual', 'spam_fake', 'underage', 'other')),
    CONSTRAINT "reports_comment_check" CHECK ("comment" IS NULL OR char_length("comment") <= 300),
    CONSTRAINT "reports_status_check" CHECK ("status" IN ('open', 'closed')),
    CONSTRAINT "reports_decision_check" CHECK ("decision" IN ('dismissed', 'content_removed', 'photo_removed', 'user_deleted')),
    -- Open = nothing decided; closed = decision and time both set.
    CONSTRAINT "reports_status_decision_check" CHECK (
        ("status" = 'open' AND "decision" IS NULL AND "decided_at" IS NULL)
        OR ("status" = 'closed' AND "decision" IS NOT NULL AND "decided_at" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "reports_reporter_id_client_report_id_key" ON "reports"("reporter_id", "client_report_id");
CREATE INDEX "reports_type_subject_id_idx" ON "reports"("type", "subject_id");
CREATE INDEX "reports_reported_user_id_idx" ON "reports"("reported_user_id");
CREATE INDEX "reports_reporter_id_idx" ON "reports"("reporter_id");
CREATE INDEX "reports_open_created_at_idx" ON "reports"("created_at") WHERE "status" = 'open';

ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reported_user_id_fkey" FOREIGN KEY ("reported_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 5. Evidence snapshot of a report; no user ids.
CREATE TABLE "report_messages" (
    "report_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "author_role" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sent_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "report_messages_pkey" PRIMARY KEY ("report_id", "position"),
    CONSTRAINT "report_messages_position_check" CHECK ("position" BETWEEN 1 AND 10),
    CONSTRAINT "report_messages_author_role_check" CHECK ("author_role" IN ('reporter', 'reported')),
    CONSTRAINT "report_messages_body_check" CHECK (char_length("body") <= 1000)
);

ALTER TABLE "report_messages" ADD CONSTRAINT "report_messages_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
