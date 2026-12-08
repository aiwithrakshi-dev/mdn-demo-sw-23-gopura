#!/usr/bin/env bash
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
set -u
cd "$(dirname "$0")/.."
PORT=3105 NODE_ENV=production node dist/index.js > docs/stable-server.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT INT TERM
ready=0
for attempt in $(seq 1 45); do
  if curl -fsS http://localhost:3105/api/health >/dev/null; then ready=1; break; fi
  if ! kill -0 "$pid" 2>/dev/null; then echo 'Audit server exited before readiness'; exit 1; fi
  if ((attempt % 5 == 0)); then echo "Waiting for stable audit server: $attempt"; fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then echo 'Audit server readiness timeout'; exit 1; fi
export GOPURA_AUDIT_URL=http://localhost:3105
node scripts/click-audit.mjs > docs/click-audit-progress.log 2>&1
click=$?
echo "Browser-flow audit exit=$click"
node scripts/ui-audit.mjs --quick > docs/ui-audit-quick.log 2>&1
ui=$?
echo "Affected basic geometry exit=$ui"
printf 'click_exit=%s\nui_exit=%s\n' "$click" "$ui" > docs/STABLE_AUDIT_STATUS.txt
if [[ "$click" != 0 || "$ui" != 0 ]]; then exit 1; fi
