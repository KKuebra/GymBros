#!/usr/bin/env bash
# One-time (and re-runnable) setup of GymBro on the shared server, as the normal SSH user
# (no root, no sudo). Usually run through bootstrap-remote.sh from the Mac. Idempotent.
#
# It only creates $GYMBRO_DIR (default ~/apps/gymbro) with its .env and checks that docker
# and the external `proxy` network are there. It installs nothing, never touches the
# firewall, the proxy stack or any other container.
#
# Usage: DOMAIN=gymbro.example.org [MAIL_FROM='GymBro <no-reply@example.org>'] bootstrap.sh
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

SOURCE_DIR=$(dirname "$SCRIPT_DIR")
readonly SOURCE_DIR
readonly ENV_FILE="$GYMBRO_DIR/.env"
readonly GENERATED_SECRETS=(POSTGRES_PASSWORD APP_DB_PASSWORD JWT_SECRET CODE_HMAC_SECRET)

generate_secret() {
  od -An -N32 -tx1 /dev/urandom | tr -d ' \n'
}

resolve_domain() {
  DOMAIN="${DOMAIN:-$(env_get "$ENV_FILE" DOMAIN)}"
  [ -n "$DOMAIN" ] && [ "$DOMAIN" != "example.org" ] || fail "set DOMAIN, e.g. DOMAIN=gymbro.example.org"
  [[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || fail "DOMAIN is not a valid host name: $DOMAIN"
}

install_files() {
  mkdir -p "$GYMBRO_DIR/scripts" "$GYMBRO_DIR/backups"
  chmod 700 "$GYMBRO_DIR/backups"
  if [ "$(cd "$SCRIPT_DIR" && pwd)" != "$(cd "$GYMBRO_DIR/scripts" && pwd)" ]; then
    cp -R "$SCRIPT_DIR/." "$GYMBRO_DIR/scripts/"
  fi
  chmod 755 "$GYMBRO_DIR"/scripts/*.sh
  [ ! -f "$SOURCE_DIR/.env.example" ] || cp "$SOURCE_DIR/.env.example" "$GYMBRO_DIR/.env.example"
}

# Domain "gymbro.example.org" sends mail as no-reply@example.org (the authenticated sender domain).
default_mail_from() {
  printf 'GymBro <no-reply@%s>' "${DOMAIN#*.}"
}

# The backup container runs as this user, so the dumps belong to the SSH user.
set_backup_user() {
  env_set "$ENV_FILE" BACKUP_UID "$(id -u)"
  env_set "$ENV_FILE" BACKUP_GID "$(id -g)"
}

write_env() {
  if [ ! -f "$ENV_FILE" ]; then
    [ -f "$GYMBRO_DIR/.env.example" ] || fail "no .env and no .env.example to start from."
    (umask 077 && cp "$GYMBRO_DIR/.env.example" "$ENV_FILE")
  fi
  chmod 600 "$ENV_FILE"
  env_set "$ENV_FILE" DOMAIN "$DOMAIN"
  set_backup_user
  [ -n "$(env_get "$ENV_FILE" MAIL_FROM)" ] || env_set "$ENV_FILE" MAIL_FROM "${MAIL_FROM:-$(default_mail_from)}"
  local name
  for name in "${GENERATED_SECRETS[@]}"; do
    [ -n "$(env_get "$ENV_FILE" "$name")" ] || env_set "$ENV_FILE" "$name" "$(generate_secret)"
  done
  log "$ENV_FILE ready (mode 600). Generated secrets are not shown."
}

print_next_steps() {
  cat <<TEXT

Bootstrap done. Still open (from your Mac):
  1. ssh -t <host> $GYMBRO_DIR/scripts/set-secret.sh SMTP_USER
  2. ssh -t <host> $GYMBRO_DIR/scripts/set-secret.sh SMTP_KEY
  3. infra/scripts/deploy.sh [<host>]
TEXT
}

main() {
  [ "$(id -u)" -ne 0 ] || fail "run as the normal SSH user, not root: the files must belong to that user."
  resolve_domain
  "$SCRIPT_DIR/check-host.sh"
  install_files
  write_env
  print_next_steps
}

main "$@"
