#!/usr/bin/env bash
# Proves that the newest database dump can be restored: loads it into a throwaway
# postgres container (no network, no volume on disk) and runs sanity queries.
# Removes only that container. Usage: restore-check.sh [path/to/db-*.dump]
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly BACKUP_DIR="${GYMBRO_BACKUP_DIR:-$GYMBRO_DIR/backups}"
readonly CHECK_NAME="${GYMBRO_PROJECT}-restore-check-$$"
readonly CHECK_DB=restorecheck
readonly CHECK_USER=restorecheck

cleanup() {
  docker rm -f -v "$CHECK_NAME" >/dev/null 2>&1 || true
}

query() {
  docker exec "$CHECK_NAME" psql -U "$CHECK_USER" -d "$CHECK_DB" -tA -c "$1"
}

start_throwaway() {
  local image="$1" tries=0
  docker run -d --name "$CHECK_NAME" --network none --tmpfs /var/lib/postgresql:rw,size=1g \
    -e POSTGRES_USER="$CHECK_USER" -e POSTGRES_PASSWORD=throwaway -e POSTGRES_DB="$CHECK_DB" \
    "$image" >/dev/null
  until docker exec "$CHECK_NAME" pg_isready -U "$CHECK_USER" -d "$CHECK_DB" >/dev/null 2>&1; do
    tries=$((tries + 1))
    [ "$tries" -lt 60 ] || fail "throwaway database did not start."
    sleep 1
  done
  # The first start restarts once after initdb; wait for a real query to succeed.
  until query 'select 1' >/dev/null 2>&1; do sleep 1; done
}

# Restore errors are real failures here; only the owner/privilege noise is skipped by flags.
restore() {
  docker exec -i "$CHECK_NAME" pg_restore -U "$CHECK_USER" -d "$CHECK_DB" --no-owner --no-privileges --exit-on-error <"$1"
}

verify() {
  local tables migrations
  tables=$(query "select count(*) from information_schema.tables where table_schema='public'")
  migrations=$(query "select count(*) from _prisma_migrations")
  [ "$tables" -gt 0 ] || fail "restored database has no tables."
  [ "$migrations" -gt 0 ] || fail "restored database has no applied migrations."
  log "OK: $tables tables in schema public, $migrations applied migrations."
  query "select 'rows in gyms: ' || count(*) from gyms" || true
}

main() {
  local dump="${1:-$(newest_file "$BACKUP_DIR" 'db-*.dump')}" image
  [ -n "$dump" ] && [ -f "$dump" ] || fail "no dump found in $BACKUP_DIR."
  command -v docker >/dev/null 2>&1 || fail "docker not found."
  image="${GYMBRO_RESTORE_IMAGE:-postgres:18}"
  trap cleanup EXIT
  log "Restoring $(basename "$dump") into a throwaway container..."
  start_throwaway "$image"
  restore "$dump"
  verify
}

main "$@"
