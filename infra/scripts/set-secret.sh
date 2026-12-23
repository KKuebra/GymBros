#!/usr/bin/env bash
# Sets one value (e.g. SMTP_KEY) in the server .env. The value is read with hidden
# input, never from argv or a pipe, so it stays out of history and process lists.
# Usage on the server: /opt/gymbro/scripts/set-secret.sh SMTP_KEY
#        from the Mac: ssh -t root@<host> /opt/gymbro/scripts/set-secret.sh SMTP_KEY
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

main() {
  local key="${1:-}" value confirmation env_file="$GYMBRO_DIR/.env"
  [ -n "$key" ] || fail "usage: set-secret.sh KEY   (for example SMTP_KEY or SMTP_USER)"
  [ -f "$env_file" ] || fail "$env_file not found. Run bootstrap.sh first."
  [ -t 0 ] || fail "needs a terminal (use ssh -t); the value is never read from a pipe."

  read -r -s -p "Value for $key (input is hidden): " value
  printf '\n'
  read -r -s -p "Repeat: " confirmation
  printf '\n'
  [ -n "$value" ] || fail "empty value, nothing changed."
  [ "$value" = "$confirmation" ] || fail "the two inputs differ, nothing changed."

  env_set "$env_file" "$key" "$value"
  log "$key saved in $env_file (mode 600)."
}

main "$@"
