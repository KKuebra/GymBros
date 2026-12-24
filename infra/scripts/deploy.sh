#!/usr/bin/env bash
# Deploys the current commit to the server. Run on the Mac, from anywhere in the repo.
# Usage: infra/scripts/deploy.sh [ssh-host]      (default: GYMBRO_SSH or the alias "netcup")
#
# Builds the API image for linux/amd64, ships it with `docker save | ssh docker load`,
# copies the compose file and scripts to ~/apps/gymbro, starts the fixed compose project
# "gymbro", waits until the API is healthy and publishes the site to the shared Caddy.
# Only that project is touched; other containers and the proxy stack are left alone.
# No root and no sudo: the SSH user needs docker (group) and write access to its home.
set -euo pipefail

REPO_ROOT=$(git rev-parse --show-toplevel)
# shellcheck source=lib/local-tar.sh
. "$REPO_ROOT/infra/scripts/lib/local-tar.sh"
readonly REPO_ROOT
readonly TARGET="${1:-${GYMBRO_SSH:-netcup}}"
readonly PROJECT=gymbro
readonly SSH_OPTIONS=(-o ServerAliveInterval=30)
REMOTE_DIR=""

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
remote() { ssh "${SSH_OPTIONS[@]}" "$TARGET" "$@"; }

resolve_remote_dir() {
  # Single quotes: $HOME must expand on the server, not on the Mac.
  REMOTE_DIR="${GYMBRO_REMOTE_DIR:-$(remote 'printf %s "$HOME/apps/gymbro"')}"
  [ -n "$REMOTE_DIR" ] || fail "could not resolve the target directory on $TARGET."
}

check_preconditions() {
  [ -z "$(git -C "$REPO_ROOT" status --porcelain)" ] || fail "git tree is not clean. Commit or stash first, so the image matches a commit."
  resolve_remote_dir
  remote "test -f '$REMOTE_DIR/.env' && test -x '$REMOTE_DIR/scripts/check-host.sh'" \
    || fail "$REMOTE_DIR/.env or the scripts are missing on the server. Run bootstrap-remote.sh first."
  # Aborts with a clear message when the proxy network or publish-site is missing.
  remote "'$REMOTE_DIR/scripts/check-host.sh'"
}

check_remote_env() {
  local missing
  missing=$(remote "cd '$REMOTE_DIR' && for k in SMTP_USER SMTP_KEY; do
    grep -q \"^\$k='.\" .env || printf '%s ' \$k; done")
  [ -z "$missing" ] || fail "missing in the server .env: $missing
Set them: ssh -t $TARGET apps/gymbro/scripts/set-secret.sh <NAME>"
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
  echo "Copying compose file, site and scripts..."
  # Only directories of this project are replaced; .env and backups stay.
  remote "rm -rf '$REMOTE_DIR/site' '$REMOTE_DIR/proxy'"
  tar_create -C "$REPO_ROOT/infra" \
    docker-compose.prod.yml .env.example proxy site postgres-init scripts \
    | remote "tar -xzf - --no-same-owner -C '$REMOTE_DIR'"
  remote "chmod 755 '$REMOTE_DIR'/postgres-init/*.sh '$REMOTE_DIR'/scripts/*.sh"
}

start_stack() {
  echo "Starting project '$PROJECT'..."
  remote "cd '$REMOTE_DIR' && scripts/set-env.sh API_IMAGE '$1' && docker compose -p $PROJECT -f docker-compose.prod.yml up -d"
  remote "'$REMOTE_DIR/scripts/wait-healthy.sh'"
}

publish_site() {
  echo "Publishing the site to the shared proxy..."
  remote "'$REMOTE_DIR/scripts/publish-site.sh'"
}

# DNS or the certificate may not be ready yet; this only reports, it never fails the deploy.
report_public_health() {
  local url="https://api.$1/v1/health" _attempt
  for _attempt in 1 2 3 4 5 6; do
    if curl -fsS -o /dev/null --max-time 10 "$url" 2>/dev/null; then
      echo "Public health check OK: $url"
      return 0
    fi
    sleep 5
  done
  echo "NOTE: $url is not reachable yet (DNS records, certificate?). Check it by hand."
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
  publish_site
  domain=$(remote "awk -F= '/^DOMAIN=/{gsub(/\x27/,\"\",\$2); print \$2}' '$REMOTE_DIR/.env'")
  echo "Deployed $image."
  report_public_health "$domain"
}

main
