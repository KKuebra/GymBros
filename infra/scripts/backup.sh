#!/usr/bin/env bash
# PostgreSQL dump (custom format, as the database owner) and a tar of the media volume,
# into the backup directory. Keeps the newest 7 of each.
# Runs inside the `backup` compose service (started daily by backup-loop.sh); run it by
# hand with: docker exec gymbro-backup-1 /scripts/backup.sh
# Connection settings come from the PG* variables of that service.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
. "$SCRIPT_DIR/lib/common.sh"

readonly BACKUP_DIR="${GYMBRO_BACKUP_DIR:-$GYMBRO_DIR/backups}"
readonly MEDIA_DIR="${GYMBRO_MEDIA_DIR:-/media}"
readonly KEEP="${GYMBRO_BACKUP_KEEP:-7}"
STAMP=$(date +%Y%m%d-%H%M%S)
readonly STAMP

dump_database() {
  local out="$BACKUP_DIR/db-$STAMP.dump"
  pg_dump -Fc >"$out.partial"
  mv "$out.partial" "$out"
  log "database dump: $(basename "$out")"
}

archive_media() {
  local out="$BACKUP_DIR/media-$STAMP.tar.gz"
  [ -d "$MEDIA_DIR" ] || { log "no media directory, skipping media."; return 0; }
  tar -czf "$out.partial" -C "$MEDIA_DIR" .
  mv "$out.partial" "$out"
  log "media archive: $(basename "$out")"
}

rotate() {
  local pattern="$1"
  find "$BACKUP_DIR" -maxdepth 1 -type f -name "$pattern" | sort -r | tail -n "+$((KEEP + 1))" | while read -r old; do
    rm -f -- "$old"
  done
}

remove_partial_files() {
  find "$BACKUP_DIR" -maxdepth 1 -type f -name '*.partial' -delete
}

main() {
  mkdir -p "$BACKUP_DIR"
  umask 077
  trap remove_partial_files EXIT
  dump_database
  archive_media
  rotate 'db-*.dump'
  rotate 'media-*.tar.gz'
  log "backup done; kept the newest $KEEP of each kind in $BACKUP_DIR."
}

main "$@"
