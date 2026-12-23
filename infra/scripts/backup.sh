#!/usr/bin/env bash
# Nightly backup on the server: PostgreSQL dump (custom format, as the database owner)
# and a tar of the media volume, into $GYMBRO_DIR/backups. Keeps the newest 7 of each.
# Started by the gymbro-backup systemd timer; safe to run by hand.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly BACKUP_DIR="${GYMBRO_BACKUP_DIR:-$GYMBRO_DIR/backups}"
readonly KEEP="${GYMBRO_BACKUP_KEEP:-7}"
readonly MEDIA_VOLUME="${GYMBRO_PROJECT}_media"
STAMP=$(date +%Y%m%d-%H%M%S)
readonly STAMP

dump_database() {
  local postgres out="$BACKUP_DIR/db-$STAMP.dump"
  postgres=$(find_container postgres)
  [ -n "$postgres" ] || fail "no postgres container in project '$GYMBRO_PROJECT'. Is GymBro deployed?"
  # The owner role and database come from the container's own environment.
  docker exec "$postgres" sh -c 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >"$out.partial"
  mv "$out.partial" "$out"
  log "database dump: $(basename "$out")"
}

archive_media() {
  local image out="$BACKUP_DIR/media-$STAMP.tar.gz"
  docker volume inspect "$MEDIA_VOLUME" >/dev/null 2>&1 || { log "no media volume yet, skipping media."; return 0; }
  image=$(docker inspect -f '{{.Config.Image}}' "$(find_container postgres)")
  docker run --rm --network none -v "$MEDIA_VOLUME:/media:ro" -v "$BACKUP_DIR:/out" \
    --entrypoint tar "$image" -czf "/out/media-$STAMP.tar.gz.partial" -C /media .
  mv "$out.partial" "$out"
  log "media archive: $(basename "$out")"
}

rotate() {
  local pattern="$1"
  find "$BACKUP_DIR" -maxdepth 1 -type f -name "$pattern" | sort -r | tail -n "+$((KEEP + 1))" | while read -r old; do
    rm -f -- "$old"
  done
}

main() {
  mkdir -p "$BACKUP_DIR"
  chmod 700 "$BACKUP_DIR"
  umask 077
  dump_database
  archive_media
  rotate 'db-*.dump'
  rotate 'media-*.tar.gz'
  log "backup done; kept the newest $KEEP of each kind in $BACKUP_DIR."
}

main "$@"
