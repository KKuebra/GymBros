#!/usr/bin/env bash
# Helper for the scripts that run on the Mac and stream a tar archive to the server.
# Sourced, never executed.

# Creates a gzip tar archive on stdout without macOS metadata. bsdtar would otherwise add
# extended attributes (e.g. com.apple.provenance) that GNU tar on the server warns about
# for every file. COPYFILE_DISABLE drops AppleDouble files, --no-xattrs the xattrs; tar
# versions without --no-xattrs fall back to plain options.
tar_create() {
  if tar --no-xattrs --version >/dev/null 2>&1; then
    COPYFILE_DISABLE=1 tar --no-xattrs -czf - "$@"
  else
    COPYFILE_DISABLE=1 tar -czf - "$@"
  fi
}
