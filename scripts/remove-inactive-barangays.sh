#!/usr/bin/env bash
# Deliberate, confirmation-gated cleanup of the seven retired legacy barangays.
# This permanently deletes their dependent records; it does not run on boot.
set -euo pipefail

if [[ $# -ne 1 || "${1:-}" != "--confirm-delete-inactive-barangays" ]]; then
  echo "Refusing to delete records without explicit confirmation." >&2
  echo "Re-run with --confirm-delete-inactive-barangays after reviewing the cleanup." >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required to run this cleanup." >&2
  exit 1
fi

db_url="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
if [[ -z "$db_url" ]]; then
  echo "Set DATABASE_URL or DATABASE_URL_UNPOOLED before running the cleanup." >&2
  exit 1
fi

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
psql "$db_url" -v ON_ERROR_STOP=1 -f "$script_dir/remove-inactive-barangays.sql"
