#!/usr/bin/env bash
# Waits until the api container of this compose project is healthy.
# Fails early when the one-shot migrate step failed (for example the gym seed guard).
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly TIMEOUT_SECONDS="${1:-240}"
readonly POLL_SECONDS=5

migrate_failed() {
  local id exit_code
  id=$(find_container migrate)
  [ -n "$id" ] || return 1
  [ "$(docker inspect -f '{{.State.Status}}' "$id")" = "exited" ] || return 1
  exit_code=$(docker inspect -f '{{.State.ExitCode}}' "$id")
  [ "$exit_code" != "0" ]
}

api_health() {
  local id
  id=$(find_container api)
  [ -n "$id" ] || { echo "missing"; return; }
  docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id"
}

main() {
  local waited=0
  while [ "$waited" -lt "$TIMEOUT_SECONDS" ]; do
    if migrate_failed; then
      docker logs --tail 30 "$(find_container migrate)" >&2 || true
      fail "migrate failed (last log lines above). The API was not started."
    fi
    if [ "$(api_health)" = "healthy" ]; then
      log "api is healthy."
      return 0
    fi
    sleep "$POLL_SECONDS"
    waited=$((waited + POLL_SECONDS))
  done
  docker logs --tail 30 "$(find_container api)" >&2 || true
  fail "api not healthy after ${TIMEOUT_SECONDS}s (state: $(api_health))."
}

main "$@"
