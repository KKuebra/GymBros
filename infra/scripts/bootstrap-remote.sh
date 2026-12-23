#!/usr/bin/env bash
# Runs bootstrap.sh on the server from the Mac: uploads the scripts to a temporary
# directory, runs them (with sudo if you are not root) and removes the upload.
# Usage: infra/scripts/bootstrap-remote.sh <user@host> <domain>
#        (or GYMBRO_SSH and DOMAIN in the environment; optional MAIL_FROM)
set -euo pipefail

INFRA_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
readonly INFRA_DIR
readonly TARGET="${1:-${GYMBRO_SSH:-}}"
readonly DOMAIN_NAME="${2:-${DOMAIN:-}}"

[ -n "$TARGET" ] || { echo "usage: bootstrap-remote.sh <user@host> <domain>" >&2; exit 1; }
[ -n "$DOMAIN_NAME" ] || { echo "ERROR: give the domain, e.g. gymbro.example.org" >&2; exit 1; }
[[ "$DOMAIN_NAME" =~ ^[a-z0-9.-]+$ ]] || { echo "ERROR: invalid domain." >&2; exit 1; }
[[ "${MAIL_FROM:-}" != *\'* ]] || { echo "ERROR: MAIL_FROM must not contain a single quote." >&2; exit 1; }

remote_dir=$(ssh "$TARGET" 'mktemp -d')
COPYFILE_DISABLE=1 tar -C "$INFRA_DIR" -czf - scripts .env.example | ssh "$TARGET" "tar -xzf - -C '$remote_dir'"

mail_from_arg=""
[ -z "${MAIL_FROM:-}" ] || mail_from_arg="MAIL_FROM='${MAIL_FROM}'"

ssh -t "$TARGET" "if [ \"\$(id -u)\" -eq 0 ]; then SUDO=; else SUDO=sudo; fi;
  \$SUDO env DOMAIN='$DOMAIN_NAME' $mail_from_arg bash '$remote_dir/scripts/bootstrap.sh'; status=\$?;
  rm -rf '$remote_dir'; exit \$status"
