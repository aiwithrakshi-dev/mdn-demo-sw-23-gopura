<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Audit follow-up

Historical runs remain evidence of the exact code and fixtures tested at their timestamps. They are not silently rewritten after a fix. The stable HTTP report recorded 123 PASS, 1 FAIL and 6 OPEN. Its single remaining failure was a quote-sensitive source predicate after Prettier changed quotation style. The predicate now handles either quote style; a direct managed-database read confirms four deterministic legacy seed-key rows and zero active legacy rows (`SEED_KEY_PROOF.json`). A complete updated HTTP run is still required before those report totals change.

The six-role browser run recorded 141 passing checks and four failures. Two control failures identified select accessible names that included option text. Shared native fields now have explicit label and helper-text associations. The two admin-users failures identified a query selecting a nonexistent `platform_role` column; it now returns the real safe `role` column under the expected alias. Affected browser reruns, rather than the historical totals, establish whether those fixes are successful.

The new basic geometry run captured 152 route/theme/viewport states and found four mobile page-overflow failures on overview and logs. A settled browser probe traced them to absolute screen-reader labels in the final table column escaping a static table scroll wrapper. That wrapper now has relative positioning. The new affected geometry result must prove containment; the earlier 532-capture pass does not supersede this regression.

Toolset versions and restore are now implemented and passed an isolated API fixture covering existing/deleted restoration, malformed version IDs, cross-workspace isolation and Developer write restrictions (`TOOLSET_VERSIONS.md`). UI, audit-table and restart assertions for restore are separate proof gaps. Historical report text saying restore is not implemented predates this change.

A real official-v2-client test exposed that the v2 client and server default to the legacy era. The client now explicitly pins modern `versionNegotiation` and the server explicitly restricts supported versions to `2026-07-28`. Earlier raw initialize acceptance is not valid evidence of the modern MCP flow. The modern client/discovery and OAuth tests must actually pass; their failures, if any, stay in `PERSISTENCE_PROOF.json` and the new feature report.

The controlled restart proof has already verified toolsets survive restart and stored connections remain decryptable. Its remaining stages must finish successfully before claiming complete demo-agent/bridge/statement proof. No absent film persistence is certified. Transactional metering and threshold-alert changes are checked separately in their implementation/proof documentation.

These follow-ups do not satisfy the full Section 15/16 gate. All-state captures, exhaustive every-control/role coverage, accessibility/manual passes, expert scores, performance and film evidence remain required before publication.

## Verified affected rerun

The 2026-12-04 affected Owner/Platform-admin desktop/phone browser run completed with 53 passing checks and zero failures (`CLICK_AUDIT_AFFECTED_REPORT.md`). It proved real toolset/key dialogs, one-time secret dismissal, open-data playground requests, settings tabs, public lookup/accordion behavior and admin-users route loading after the fixes. The affected basic geometry matrix then completed 152 captures with zero failures (`UI_AUDIT_QUICK_REPORT.md`). These results supersede the earlier four browser and four mobile geometry regressions for their tested scope; they do not turn the selected-control/basic scripts into the full required crawler or manual/design audit.

The official modern MCP proof now passes all 13 invoice tools over MCP and REST, restart decryption, persisted logs, statement generation, five bridge reads and offline detection (`PERSISTENCE_PROOF.json`). The isolated transactional quota proof committed one unit across eight concurrent requests, recorded seven quota refusals and emitted each threshold alert once (`ATOMIC_METERING.md`). Those are genuine executed follow-ups, not film or full-release acceptance.

## Final HTTP run, 2026-12-04 09:08:25Z

The final real HTTP report is **122 PASS, 2 FAIL, 6 OPEN**. The process exited zero because the script writes its report without returning a failure code; exit zero is not acceptance. All 30 tool fixtures were accepted, and the actual pinned modern OAuth-client check passed. LIMIT-001 and LIMIT-002 failed: the 80 requests, sent in four sequential batches of 20 through a workspace-serialized pipeline, produced no 429 and no recent rate-limited log. The test did not demonstrate the required burst refusal. Measure request-arrival and bucket timing, repair the rate-test/pipeline behavior as appropriate, and execute a genuine isolated burst with exactly-once refusal/log assertions. Do not mark these failures passed based on source inspection or the distinct quota proof.

The verifier retains stale OPEN descriptions for toolset restore, quota, bridge and restart because those specialized proofs are separate from this HTTP harness. Implemented restore is evidenced in `TOOLSET_VERSIONS.md`; executed atomic quota/alerts in `ATOMIC_METERING.md`; real bridge and restart in `PERSISTENCE_PROOF.json`. Those historical “not implemented/no route” descriptions are not current implementation facts. They remain outside the integrated harness coverage and are not silently converted into passes. Full chaos recovery and the exhaustive every-control crawler remain unproved.

The HTTP runner has now been corrected to return a nonzero process exit code whenever FAIL or OPEN rows remain. Its last recorded 122/2/6 result is unchanged. This is a checked script correction, not a new integrated audit run or a passing acceptance result.
