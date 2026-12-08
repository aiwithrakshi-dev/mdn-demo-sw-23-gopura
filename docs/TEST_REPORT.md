<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Test report

HTTP integration audit: 2026-12-04T09:08:25.918Z

- Base URL: http://localhost:3106
- 122 passed, 2 failed, 6 open
- Requests measured: 217
- Browser use: none (reserved for the main deterministic browser audit).
- Retry policy: network errors and HTTP 503 retry up to six attempts with exponential backoff.
- Secret policy: no full key, token, cookie, or connection secret is persisted in evidence.

## Performance observations

- Median request latency: 3661 ms
- p95 request latency: 48932 ms
- These timings are audit-client observations, not a load-test claim and do not prove the Section 17 p95 budget.

## Scope exclusions

- UI layout, accessibility, visual regression, and click-every-control crawler are excluded from this HTTP-only pass.
- Restart persistence, quota exhaustion, and chaos circuit recovery are reported OPEN unless directly observable without unsafe mutation.

## Additional executed checks

The latest integrated verification passed 26 tests across five Vitest files, TypeScript, limited design lint, build and source/emitted-bundle credits. The final post-bootstrap/admin build also passed; credit coverage was 160 source files with no missing headers or bundle failures. Affected browser coverage passed 53 checks with zero failures; affected basic geometry completed 152 captures with zero failures. Historical broader runs are preserved separately and are not rewritten as full post-change passes.

`PERSISTENCE_PROOF.json` records eleven passing controlled-proof stages, including a production server restart, decrypted persisted connection, all 13 invoice tools called through the official modern MCP client and REST, real persisted calls, a statement PDF, five bridge reads and offline detection. `ATOMIC_METERING.md` records the isolated eight-concurrent-call quota-1 result (one charged unit, seven refusals, deduplicated threshold alerts). `TOOLSET_VERSIONS.md` records isolated restore/isolation/role API proof. Those complementary proofs do not replace the full required mutation/role/control matrix, unexecuted exhaustive manual/a11y/performance tests, or absent film evidence.

The final HTTP burst/log failures remain unresolved. Its observed p95 of 48,932 ms is not an accepted performance result. No full UI/feature acceptance, production readiness, film readiness or deployed checklist pass is claimed.
