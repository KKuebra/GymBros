-- Language of the mails to a user (ADR 2026-12-28): set at sign-up, existing users keep German.
-- A constant default adds the column without a table rewrite (PostgreSQL 11+).

ALTER TABLE "users"
  ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'de',
  ADD CONSTRAINT "users_locale_check" CHECK ("locale" IN ('de', 'en'));
