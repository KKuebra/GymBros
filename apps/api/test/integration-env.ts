// Secrets for integration runs; DATABASE_URL comes from the environment
// (validation: per-ticket database, local: see docs/shared/prototype/run-locally.md).
process.env.JWT_SECRET ??= "integration-test-jwt-secret-0123456789";
process.env.CODE_HMAC_SECRET ??= "integration-test-code-secret-0123456789";
process.env.MAIL_OUTBOX_DIR ??= ".mail-outbox-test";
process.env.MEDIA_ROOT ??= ".media-test";
