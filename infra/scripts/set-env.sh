#!/usr/bin/env bash
# Sets a NON-secret value in the server .env (used by deploy.sh for API_IMAGE).
# Secrets go through set-secret.sh so they never appear in argv.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

[ "$#" -eq 2 ] || fail "usage: set-env.sh KEY VALUE"
[ -f "$GYMBRO_DIR/.env" ] || fail "$GYMBRO_DIR/.env not found. Run bootstrap.sh first."
env_set "$GYMBRO_DIR/.env" "$1" "$2"
log "$1 updated."
