#!/usr/bin/env bash
set -euo pipefail

BASELINE_COMMIT="c79e35d8cb2d4aa5715e98347dbf5890dc345570"
BASELINE_DIR="${RUNNER_TEMP:-/tmp}/baraaction-visual-baseline"
EVIDENCE_DIR=".arena-handoff/visual-refinement-v5/evidence"
SERVER_PID=""
SERVER_LOG=""
SERVER_STAGE=""

cleanup() {
  if [[ -n "$SERVER_LOG" && -f "$SERVER_LOG" && -n "$SERVER_STAGE" ]]; then
    cp "$SERVER_LOG" "$EVIDENCE_DIR/server-${SERVER_STAGE}.log" 2>/dev/null || true
  fi
  if [[ -n "$SERVER_PID" ]]; then
    kill -- "-$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    SERVER_PID=""
  fi
  git worktree remove --force "$BASELINE_DIR" 2>/dev/null || true
}
trap cleanup EXIT

mkdir -p "$EVIDENCE_DIR"
git worktree add --detach "$BASELINE_DIR" "$BASELINE_COMMIT"

install_and_build() {
  local app_dir="$1"
  npm ci --prefix "$app_dir"
  npm ci --prefix "$app_dir/e2e-harness"
  (
    cd "$app_dir"
    BARAACTION_PG_STUB=1 DATABASE_URL=postgresql://test:test@localhost/test npm run build
  )
}

start_server() {
  local app_dir="$1"
  local log_path="$2"
  local stage="$3"
  SERVER_LOG="$log_path"
  SERVER_STAGE="$stage"
  (
    cd "$app_dir"
    exec setsid env \
      BARAACTION_PG_STUB=1 \
      DATABASE_URL=postgresql://test:test@localhost/test \
      SETUP_TOKEN=harness-token \
      NODE_OPTIONS=--max-old-space-size=2048 \
      npm run start -- --port 3000 --hostname 0.0.0.0
  ) >"$log_path" 2>&1 &
  SERVER_PID=$!
  for _ in $(seq 1 90); do
    if curl --silent --max-time 2 --output /dev/null http://localhost:3000/api/health; then
      return 0
    fi
    sleep 2
  done
  echo "Production server failed to become ready: $app_dir" >&2
  tail -80 "$log_path" >&2
  return 1
}

capture_stage() {
  local stage="$1"
  local source="$2"
  ROUTE_EVIDENCE_STAGE="$stage" \
  ROUTE_EVIDENCE_SOURCE="$source" \
  ROUTE_EVIDENCE_BASE_URL=http://localhost:3000 \
  ROUTE_EVIDENCE_DIR="$EVIDENCE_DIR" \
  SETUP_TOKEN=harness-token \
  EVIDENCE_ADMIN_PASSWORD='V5-Evidence-Admin-2026!' \
  EVIDENCE_RESIDENT_PASSWORD='V5-Evidence-Resident-2026!' \
  EVIDENCE_BARANGAY_PASSWORD='V5-Evidence-Barangay-2026!' \
  CHROMIUM_PATH="${CHROMIUM_PATH:?Chromium path must be provided by CI}" \
  node .arena-handoff/capture-route-evidence.mjs 2>&1 \
    | tee "$EVIDENCE_DIR/capture-${stage}.log"
}

# Capture the actual base commit against a fresh, isolated PGlite process.
install_and_build "$BASELINE_DIR"
start_server "$BASELINE_DIR" "${RUNNER_TEMP:-/tmp}/baraaction-visual-before.log" before
capture_stage before "$BASELINE_COMMIT"
cleanup

# Capture the current PR worktree against another fresh database and build.
install_and_build "$PWD"
start_server "$PWD" "${RUNNER_TEMP:-/tmp}/baraaction-visual-after.log" after
capture_stage after "${GITHUB_SHA:-$(git rev-parse HEAD)}"
cleanup

