<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Atomic tool metering

Each known tool execution runs inside one MySQL transaction. The transaction acquires a `FOR UPDATE` lock on the workspace row before rate-window updates, cache reads/writes, quota summation, circuit updates, call insertion, stage insertion, and monthly quota-alert insertion. API database helpers use `AsyncLocalStorage` to route all of those queries to the transaction connection.

This prevents concurrent executions for one workspace from observing the same pre-charge monthly sum and overspending the quota. It also means a failed transaction cannot leave a call without its stages (or stages without their call). Known refused executions are recorded once before their response is returned, with the response HTTP status persisted on the call.

The public try endpoint uses workspace `0`, which has no workspace row. Its transaction uses a durable sentinel row in `gopura_rate_windows` as a safe fallback; normal authenticated gateway, MCP, and playground executions use the real workspace row lock. The public endpoint remains bounded by its in-process request limiter.

The transaction intentionally remains open while the deterministic adapter or bridge operation runs. This is a correctness tradeoff: it serializes metering for a workspace and can reduce throughput during slow upstream work, but it keeps quota, cache, circuit, call, stages, and alerts in one atomic decision. No performance improvement is claimed.

Monthly `quota_80` and `quota_100` alerts are inserted only after metered units are persisted. Each threshold is deduplicated by workspace and the current database month while the workspace lock is held, and alerts remain persistent/open for operator review.

## Executed concurrency proof

An isolated quota-1 workspace received eight concurrent distinct gateway calls. The real probe committed exactly one unit-bearing HTTP 200 call and seven recorded `quota_exceeded` HTTP 429 calls. Committed units were 1; all eight calls had stage rows (25 total); exactly one `quota_80` and one `quota_100` alert existed. The disposable fixture and probe files were removed; seeded workspaces were not modified. TypeScript and the 26-test suite passed. This proof is not a throughput or full-role acceptance result.
