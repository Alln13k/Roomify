#!/usr/bin/env bash
# Run only inside a clean CI user's session.
set -euo pipefail
binary=$1
db=$2
test ! -e "$db" || { echo "Expected a fresh profile"; exit 1; }
"$binary" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for attempt in {1..90}; do
  kill -0 "$pid" || { echo "Roomify exited during startup"; exit 1; }
  if test -s "$db"; then
    sleep 8
    kill -0 "$pid"
    test -s "$db"
    echo "Roomify created SQLite storage and remained running"
    exit 0
  fi
  sleep 1
done
echo "SQLite startup timed out"
exit 1
