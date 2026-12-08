#!/usr/bin/env bash
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
set -u
cd "$(dirname "$0")/.."
PORT=3105 NODE_ENV=production node dist/index.js > docs/affected-server.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT INT TERM
for attempt in $(seq 1 45); do
  curl -fsS http://localhost:3105/api/health >/dev/null 2>&1 && break
  kill -0 "$pid" 2>/dev/null || exit 1
  sleep 1
done
export GOPURA_AUDIT_URL=http://localhost:3105
node scripts/click-audit.mjs --affected > docs/affected-click-progress.log 2>&1
click=$?
echo "Affected flows exit=$click"
node scripts/ui-audit.mjs --quick > docs/ui-audit-quick.log 2>&1
ui=$?
echo "Basic affected geometry exit=$ui"
if [[ "$click" != 0 || "$ui" != 0 ]]; then exit 1; fi
