#!/usr/bin/env bash
# One-time (and re-runnable) server setup for GymBro. Run as root, usually through
# bootstrap-remote.sh from the Mac. Idempotent.
#
# It only ever touches what it creates: /opt/gymbro, the gymbro-backup systemd units
# and (if ufw is already active) three allow rules. It never stops, removes or
# reconfigures anything else on the host. Docker is installed only when missing.
#
# Usage: DOMAIN=gymbro.example.org [MAIL_FROM='GymBro <no-reply@example.org>'] bootstrap.sh
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

SOURCE_DIR=$(dirname "$SCRIPT_DIR")
readonly SOURCE_DIR
readonly ENV_FILE="$GYMBRO_DIR/.env"
readonly SYSTEMD_DIR=/etc/systemd/system
readonly GENERATED_SECRETS=(POSTGRES_PASSWORD APP_DB_PASSWORD JWT_SECRET CODE_HMAC_SECRET)

generate_secret() {
  od -An -N32 -tx1 /dev/urandom | tr -d ' \n'
}

resolve_domain() {
  DOMAIN="${DOMAIN:-$(env_get "$ENV_FILE" DOMAIN)}"
  [ -n "$DOMAIN" ] && [ "$DOMAIN" != "example.org" ] || fail "set DOMAIN, e.g. DOMAIN=gymbro.example.org"
  [[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || fail "DOMAIN is not a valid host name: $DOMAIN"
}

port_listener() {
  ss -H -ltnup "sport = :$1" 2>/dev/null | head -n 1
}

our_caddy_is_running() {
  command -v docker >/dev/null 2>&1 || return 1
  [ -n "$(docker ps -q --filter "label=${COMPOSE_LABEL_PROJECT}=${GYMBRO_PROJECT}" \
    --filter "label=${COMPOSE_LABEL_SERVICE}=caddy" 2>/dev/null)" ]
}

check_ports_free() {
  local port listener
  command -v ss >/dev/null 2>&1 || fail "'ss' is needed to check ports 80/443 (apt-get install iproute2)."
  our_caddy_is_running && return 0
  for port in 80 443; do
    listener=$(port_listener "$port")
    [ -z "$listener" ] || fail "port $port is already in use by another program: ${listener}
Nothing was changed. GymBro needs 80 and 443 for Caddy (HTTPS). Either free them
yourself or put GymBro behind the existing reverse proxy (a manual change)."
  done
  log "Ports 80 and 443 are free."
}

install_docker() {
  if command -v docker >/dev/null 2>&1; then
    log "Docker found, not installing."
  else
    command -v curl >/dev/null 2>&1 || fail "curl is required to install Docker (apt-get install curl)."
    log "Installing Docker Engine with the official get.docker.com script..."
    curl -fsSL https://get.docker.com | sh
    systemctl enable --now docker
  fi
  docker info >/dev/null 2>&1 || fail "the Docker daemon is not reachable."
  docker compose version >/dev/null 2>&1 || install_compose_plugin
}

install_compose_plugin() {
  command -v apt-get >/dev/null 2>&1 || fail "docker compose plugin missing and no apt-get; install it manually."
  apt-get install -y docker-compose-plugin
  docker compose version >/dev/null 2>&1 || fail "docker compose plugin could not be installed."
}

install_files() {
  mkdir -p "$GYMBRO_DIR/scripts" "$GYMBRO_DIR/backups"
  chmod 700 "$GYMBRO_DIR/backups"
  if [ "$(cd "$SCRIPT_DIR" && pwd)" != "$(cd "$GYMBRO_DIR/scripts" && pwd)" ]; then
    cp -R "$SCRIPT_DIR/." "$GYMBRO_DIR/scripts/"
  fi
  chmod 755 "$GYMBRO_DIR"/scripts/*.sh
  [ ! -f "$SOURCE_DIR/.env.example" ] || cp "$SOURCE_DIR/.env.example" "$GYMBRO_DIR/.env.example"
}

# Domain "gymbro.example.org" sends mail as no-reply@example.org (the authenticated sender domain).
default_mail_from() {
  printf 'GymBro <no-reply@%s>' "${DOMAIN#*.}"
}

write_env() {
  if [ ! -f "$ENV_FILE" ]; then
    [ -f "$GYMBRO_DIR/.env.example" ] || fail "no .env and no .env.example to start from."
    (umask 077 && cp "$GYMBRO_DIR/.env.example" "$ENV_FILE")
  fi
  chmod 600 "$ENV_FILE"
  env_set "$ENV_FILE" DOMAIN "$DOMAIN"
  [ -n "$(env_get "$ENV_FILE" MAIL_FROM)" ] || env_set "$ENV_FILE" MAIL_FROM "${MAIL_FROM:-$(default_mail_from)}"
  local name
  for name in "${GENERATED_SECRETS[@]}"; do
    [ -n "$(env_get "$ENV_FILE" "$name")" ] || env_set "$ENV_FILE" "$name" "$(generate_secret)"
  done
  log "$ENV_FILE ready (mode 600). Generated secrets are not shown."
}

write_unit() {
  local name="$1"
  cat >"$SYSTEMD_DIR/$name"
}

install_backup_timer() {
  if ! command -v systemctl >/dev/null 2>&1 || [ ! -d /run/systemd/system ]; then
    log "WARNING: systemd not available; schedule $GYMBRO_DIR/scripts/backup.sh yourself (cron)."
    return 0
  fi
  write_unit gymbro-backup.service <<UNIT
[Unit]
Description=GymBro nightly backup (database dump and media)

[Service]
Type=oneshot
ExecStart=$GYMBRO_DIR/scripts/backup.sh
UNIT
  write_unit gymbro-backup.timer <<UNIT
[Unit]
Description=Run the GymBro backup every night

[Timer]
OnCalendar=*-*-* 03:30:00
Persistent=true

[Install]
WantedBy=timers.target
UNIT
  systemctl daemon-reload
  systemctl enable --now gymbro-backup.timer >/dev/null
  log "Backup timer installed (daily 03:30 server time)."
}

configure_firewall() {
  if command -v ufw >/dev/null 2>&1 && grep -q '^Status: active' <<<"$(ufw status)"; then
    ufw allow 80/tcp >/dev/null
    ufw allow 443/tcp >/dev/null
    ufw allow 443/udp >/dev/null
    log "ufw is active: allowed 80/tcp, 443/tcp, 443/udp."
    return 0
  fi
  log "NOTE: no active firewall found; the firewall was NOT changed (it could break your other services)."
  log "      Recommended once you know which ports your bot needs (check: ss -ltn):"
  log "      ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp && ufw enable"
  log "      Note: ports published by Docker bypass ufw rules."
}

print_next_steps() {
  cat <<TEXT

Bootstrap done. Still open (from your Mac):
  1. ssh -t <user>@<host> $GYMBRO_DIR/scripts/set-secret.sh SMTP_USER
  2. ssh -t <user>@<host> $GYMBRO_DIR/scripts/set-secret.sh SMTP_KEY
  3. infra/scripts/deploy.sh <user>@<host>
TEXT
}

main() {
  require_root
  resolve_domain
  check_ports_free
  install_docker
  install_files
  write_env
  install_backup_timer
  configure_firewall
  print_next_steps
}

main "$@"
