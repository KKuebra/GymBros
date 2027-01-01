#!/usr/bin/env bash
# Publishes the GymBro site config to the shared Caddy: renders proxy/site.caddy with the
# literal domain (the shared Caddy has no DOMAIN variable), adds the static privacy site and
# hands the directory to the proxy's publish-site helper, which validates the config and
# rolls back on failure. Safe to re-run. Runs as the normal SSH user, no sudo.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly STAGING_DIR="$GYMBRO_DIR/proxy-publish"
readonly PROXY_PROJECT_NAME=gymbro

stage_site() {
  local domain="$1"
  [ -f "$GYMBRO_DIR/proxy/site.caddy" ] || fail "$GYMBRO_DIR/proxy/site.caddy missing. Run deploy.sh."
  [ -d "$GYMBRO_DIR/site" ] || fail "$GYMBRO_DIR/site missing. Run deploy.sh."
  rm -rf "$STAGING_DIR"
  mkdir -p "$STAGING_DIR"
  sed "s/__DOMAIN__/$domain/g" "$GYMBRO_DIR/proxy/site.caddy" >"$STAGING_DIR/site.caddy"
  cp -R "$GYMBRO_DIR/site" "$STAGING_DIR/site"
  # The proxy container runs as another user and must be able to read everything.
  chmod -R u=rwX,go=rX "$STAGING_DIR"
}

main() {
  local domain
  domain=$(env_get "$GYMBRO_DIR/.env" DOMAIN)
  [[ "$domain" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || fail "DOMAIN in $GYMBRO_DIR/.env is not a valid host name."
  "$SCRIPT_DIR/check-host.sh" >/dev/null
  stage_site "$domain"
  "$PUBLISH_SITE" "$PROXY_PROJECT_NAME" "$STAGING_DIR"
  log "Site published for $domain and api.$domain."
}

main "$@"
