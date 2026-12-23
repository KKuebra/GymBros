#!/usr/bin/env bash
# Deploys the current commit to the server. Run on the Mac, from anywhere in the repo.
# Usage: infra/scripts/deploy.sh <user@host>      (or GYMBRO_SSH=<user@host>)
#
# Builds the API image for linux/amd64, ships it with `docker save | ssh docker load`,
# copies the compose files, then starts the fixed compose project "gymbro".
# Only that project is touched; other containers on the host are left alone.
# The SSH user must be able to write /opt/gymbro and use docker (root on a fresh VPS).
set -euo pipefail

REPO_ROOT=$(git rev-parse --show-toplevel)
readonly REPO_ROOT
readonly TARGET="${1:-${GYMBRO_SSH:-}}"
readonly REMOTE_DIR="${GYMBRO_DIR:-/opt/gymbro}"
readonly PROJECT=gymbro
readonly SSH_OPTIONS=(-o ServerAliveInterval=30)

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
remote() { ssh "${SSH_OPTIONS[@]}" "$TARGET" "$@"; }

check_preconditions() {
  [ -n "$TARGET" ] || fail "usage: deploy.sh <user@host>"
  [ -z "$(git -C "$REPO_ROOT" status --porcelain)" ] || fail "git tree is not clean. Commit or stash first, so the image matches a commit."
  remote "test -f '$REMOTE_DIR/.env'" || fail "$REMOTE_DIR/.env missing on the server. Run bootstrap-remote.sh first."
}

check_remote_env() {
  local missing
  missing=$(remote "cd '$REMOTE_DIR' && for k in SMTP_USER SMTP_KEY; do
    grep -q \"^\$k='.\" .env || printf '%s ' \$k; done")
  [ -z "$missing" ] || fail "missing in the server .env: $missing
Set them: ssh -t $TARGET $REMOTE_DIR/scripts/set-secret.sh <NAME>"
}

build_image() {
  local image="$1"
  echo "Building $image (linux/amd64)..."
  docker build --platform linux/amd64 -f "$REPO_ROOT/apps/api/Dockerfile" -t "$image" "$REPO_ROOT"
}

ship_image() {
  echo "Transferring $1 ..."
  docker save "$1" | gzip | remote "gunzip | docker load" >/dev/null
}

copy_files() {
  echo "Copying compose files..."
  COPYFILE_DISABLE=1 tar -C "$REPO_ROOT/infra" -czf - \
    docker-compose.prod.yml Caddyfile .env.example site postgres-init scripts \
    | remote "tar -xzf - --no-same-owner -C '$REMOTE_DIR'"
  remote "chmod 755 '$REMOTE_DIR'/postgres-init/*.sh '$REMOTE_DIR'/scripts/*.sh"
}

start_stack() {
  echo "Starting project '$PROJECT'..."
  remote "cd '$REMOTE_DIR' && scripts/set-env.sh API_IMAGE '$1' && docker compose -p $PROJECT -f docker-compose.prod.yml up -d"
  remote "'$REMOTE_DIR/scripts/wait-healthy.sh'"
}

main() {
  check_preconditions
  check_remote_env
  local image domain
  image="gymbro-api:$(git -C "$REPO_ROOT" rev-parse --short HEAD)"
  build_image "$image"
  ship_image "$image"
  copy_files
  start_stack "$image"
  domain=$(remote "awk -F= '/^DOMAIN=/{gsub(/\x27/,\"\",\$2); print \$2}' '$REMOTE_DIR/.env'")
  echo "Deployed $image. Health check: https://api.$domain/v1/health"
}

main
