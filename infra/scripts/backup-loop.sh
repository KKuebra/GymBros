#!/usr/bin/env bash
# Entrypoint of the `backup` compose service: runs backup.sh every day at GYMBRO_BACKUP_TIME
# (container time, UTC; default 03:30). A failed run is logged and retried the next day;
# it never stops the loop. Runs inside the container, which has GNU date.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly BACKUP_TIME="${GYMBRO_BACKUP_TIME:-03:30}"

seconds_until_next_run() {
  local now next
  now=$(date +%s)
  next=$(date -d "today $BACKUP_TIME" +%s)
  [ "$next" -gt "$now" ] || next=$(date -d "tomorrow $BACKUP_TIME" +%s)
  printf '%s' $((next - now))
}

main() {
  local wait_seconds
  # Without a trap, PID 1 ignores SIGTERM and `docker stop` waits for the kill timeout.
  trap 'exit 0' TERM INT
  while true; do
    wait_seconds=$(seconds_until_next_run)
    log "next backup in ${wait_seconds}s (daily at $BACKUP_TIME container time)."
    sleep "$wait_seconds" &
    wait $!
    "$SCRIPT_DIR/backup.sh" || log "ERROR: backup failed, see above. Trying again at the next run."
  done
}

main "$@"
