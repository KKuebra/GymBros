#!/usr/bin/env bash
# Shared helpers for the GymBro server scripts. Sourced, never executed.
# Nothing here prints secret values.

readonly GYMBRO_DIR="${GYMBRO_DIR:-$HOME/apps/gymbro}"
readonly GYMBRO_PROJECT="${GYMBRO_PROJECT:-gymbro}"
# The shared reverse proxy of the host (compose project `proxy`, never edited by GymBro).
# shellcheck disable=SC2034  # used by the scripts that source this file
readonly PUBLISH_SITE="${GYMBRO_PUBLISH_SITE:-/opt/proxy/bin/publish-site}"
readonly COMPOSE_LABEL_PROJECT="com.docker.compose.project"
readonly COMPOSE_LABEL_SERVICE="com.docker.compose.service"

log() { printf '%s\n' "$*"; }
fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

# Prints the value of KEY from an env file without its surrounding single quotes.
env_get() {
  local file="$1" key="$2"
  [ -f "$file" ] || return 0
  awk -v k="$key" 'BEGIN { q = sprintf("%c", 39) }
    index($0, k "=") == 1 {
      v = substr($0, length(k) + 2)
      if (substr(v, 1, 1) == q && substr(v, length(v), 1) == q) v = substr(v, 2, length(v) - 2)
      print v; exit
    }' "$file"
}

# Sets KEY to VALUE in an env file (single-quoted, so compose does not interpolate it).
# The value travels in the environment, never in argv. The file keeps mode 600.
env_set() {
  local file="$1" key="$2" value="$3" tmp
  [[ "$key" =~ ^[A-Z][A-Z0-9_]*$ ]] || fail "invalid key name: $key"
  case "$value" in
    *\'* | *$'\n'*) fail "the value for $key must not contain a single quote or a newline." ;;
  esac
  tmp=$(umask 077 && mktemp "${file}.XXXXXX")
  [ ! -f "$file" ] || cat "$file" >"$tmp"
  ENV_NEW_VALUE="$value" awk -v k="$key" 'BEGIN { q = sprintf("%c", 39); line = k "=" q ENVIRON["ENV_NEW_VALUE"] q }
    index($0, k "=") == 1 { if (!done) print line; done = 1; next }
    { print }
    END { if (!done) print line }' "$tmp" >"${tmp}.new"
  rm -f "$tmp"
  chmod 600 "${tmp}.new"
  mv "${tmp}.new" "$file"
}

# Prints the id of the running or stopped container of one service of OUR compose project.
find_container() {
  docker ps -aq \
    --filter "label=${COMPOSE_LABEL_PROJECT}=${GYMBRO_PROJECT}" \
    --filter "label=${COMPOSE_LABEL_SERVICE}=$1" | head -n 1
}

# Prints the id of the newest file matching a glob in a directory, or nothing.
newest_file() {
  local dir="$1" pattern="$2"
  find "$dir" -maxdepth 1 -type f -name "$pattern" | sort | tail -n 1
}

# Name of the external proxy network: PROXY_NETWORK from the environment or .env, default "proxy".
proxy_network_name() {
  local name="${PROXY_NETWORK:-$(env_get "$GYMBRO_DIR/.env" PROXY_NETWORK)}"
  printf '%s' "${name:-proxy}"
}
