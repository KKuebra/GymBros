#!/usr/bin/env bash
# Runs bootstrap.sh on the server from the Mac: uploads the scripts to a temporary
# directory, runs them as the SSH user (no sudo) and removes the upload.
# Usage: infra/scripts/bootstrap-remote.sh <domain> [ssh-host]
#        ssh-host defaults to GYMBRO_SSH or the alias "netcup". Optional MAIL_FROM in the environment.
set -euo pipefail

INFRA_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
readonly INFRA_DIR
# shellcheck source=lib/local-tar.sh
. "$INFRA_DIR/scripts/lib/local-tar.sh"
readonly DOMAIN_NAME="${1:-${DOMAIN:-}}"
readonly TARGET="${2:-${GYMBRO_SSH:-netcup}}"

[ -n "$DOMAIN_NAME" ] || { echo "usage: bootstrap-remote.sh <domain> [ssh-host]  (e.g. gymbro.example.org)" >&2; exit 1; }
[[ "$DOMAIN_NAME" =~ ^[a-z0-9.-]+$ ]] || { echo "ERROR: invalid domain." >&2; exit 1; }
[[ "${MAIL_FROM:-}" != *\'* ]] || { echo "ERROR: MAIL_FROM must not contain a single quote." >&2; exit 1; }

remote_dir=$(ssh "$TARGET" 'mktemp -d')
tar_create -C "$INFRA_DIR" scripts .env.example | ssh "$TARGET" "tar -xzf - -C '$remote_dir'"

mail_from_arg=""
[ -z "${MAIL_FROM:-}" ] || mail_from_arg="MAIL_FROM='${MAIL_FROM}'"

status=0
ssh "$TARGET" "env DOMAIN='$DOMAIN_NAME' $mail_from_arg bash '$remote_dir/scripts/bootstrap.sh'" || status=$?
ssh "$TARGET" "rm -rf '$remote_dir'"
exit "$status"
