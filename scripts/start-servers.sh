#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DB_PORT=54329
API_PORT="${PORT:-3000}"

DB_PID=""
SERVER_PID=""
STARTED_DB=0
DB_LOG=""
CLEANED_UP=0

is_port_open() {
  local port="$1"
  if command -v nc >/dev/null 2>&1; then
    nc -z 127.0.0.1 "$port" >/dev/null 2>&1
  else
    lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
  fi
}

cleanup() {
  if [[ "$CLEANED_UP" -eq 1 ]]; then
    return
  fi
  CLEANED_UP=1

  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi

  if [[ "$STARTED_DB" -eq 1 ]]; then
    pnpm db:stop >/dev/null 2>&1 || true
    if [[ -n "$DB_PID" ]]; then
      wait "$DB_PID" 2>/dev/null || kill "$DB_PID" 2>/dev/null || true
    fi
  fi

  if [[ -n "$DB_LOG" ]]; then
    rm -f "$DB_LOG"
  fi
}

trap cleanup EXIT INT TERM

if is_port_open "$DB_PORT"; then
  echo "PostgreSQL is already running on 127.0.0.1:${DB_PORT}; reusing it."
else
  DB_LOG="$(mktemp -t vplan-db.XXXXXX)"
  echo "Starting PostgreSQL on 127.0.0.1:${DB_PORT}..."
  pnpm db:start >"$DB_LOG" 2>&1 &
  DB_PID=$!
  STARTED_DB=1

  db_ready=0
  for _ in $(seq 1 60); do
    if grep -q "PostgreSQL ready" "$DB_LOG"; then
      grep "PostgreSQL ready" "$DB_LOG"
      db_ready=1
      break
    fi
    if ! kill -0 "$DB_PID" 2>/dev/null; then
      echo "PostgreSQL exited before becoming ready:" >&2
      cat "$DB_LOG" >&2
      exit 1
    fi
    sleep 0.5
  done

  if [[ "$db_ready" -ne 1 ]]; then
    echo "Timed out waiting for PostgreSQL to become ready:" >&2
    cat "$DB_LOG" >&2
    exit 1
  fi
fi

if is_port_open "$API_PORT"; then
  echo "Backend API is already running on port ${API_PORT}; reusing it."
else
  echo "Starting backend API on 0.0.0.0:${API_PORT}..."
  pnpm server &
  SERVER_PID=$!

  api_ready=0
  for _ in $(seq 1 40); do
    if curl -sf "http://127.0.0.1:${API_PORT}/api/health" >/dev/null 2>&1; then
      api_ready=1
      break
    fi
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
      echo "Backend API exited before becoming healthy." >&2
      exit 1
    fi
    sleep 0.5
  done

  if [[ "$api_ready" -ne 1 ]]; then
    echo "Timed out waiting for backend API health check on port ${API_PORT}." >&2
    exit 1
  fi
fi

if [[ "$STARTED_DB" -eq 0 && -z "$SERVER_PID" ]]; then
  echo "Both servers are already running."
  exit 0
fi

echo "Both servers are running (PostgreSQL 127.0.0.1:${DB_PORT}, API 0.0.0.0:${API_PORT}). Press Ctrl+C to stop."

wait_pids=()
if [[ -n "$DB_PID" ]]; then
  wait_pids+=("$DB_PID")
fi
if [[ -n "$SERVER_PID" ]]; then
  wait_pids+=("$SERVER_PID")
fi
wait "${wait_pids[@]}"
