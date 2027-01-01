#!/usr/bin/env bash
# Checks that this host can run GymBro behind the shared proxy, without changing anything:
# docker and docker compose work for the current user, the external proxy network exists
# and the proxy's publish-site helper is executable. Runs as the normal SSH user.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

main() {
  local network
  network=$(proxy_network_name)
  command -v docker >/dev/null 2>&1 || fail "docker not found."
  docker info >/dev/null 2>&1 || fail "docker is not usable for user $(id -un) (is the user in the docker group?)."
  docker compose version >/dev/null 2>&1 || fail "the docker compose plugin is missing."
  docker network inspect "$network" >/dev/null 2>&1 \
    || fail "the Docker network '$network' does not exist. The shared proxy stack must run first; GymBro does not create it."
  [ -x "$PUBLISH_SITE" ] || fail "$PUBLISH_SITE not found or not executable; GymBro cannot publish its site."
  log "Host check OK: docker, compose, network '$network' and $PUBLISH_SITE are available."
}

main "$@"
