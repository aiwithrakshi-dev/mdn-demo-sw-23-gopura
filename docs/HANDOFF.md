<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gopura engineering handoff

Gopura is a working Manus-managed development implementation, not a completed production release. Use the task's Preview to inspect it. No public live URL or original production film is delivered because the master specification requires complete UI and feature acceptance before film production and publication. Publication remains disabled. A saved checkpoint is not acceptance. Latest status: the additional current-demo tutorial passed 37 technical checks and its thirteen-chapter audiovisual review, is persisted in managed storage, and is registered as one master plus thirteen chapters. Actual managed-Preview playback passed 11 checks, including native captions, thirteen measured seeks, mobile720p, retry and HTTP206 range support. Final source and startup rechecks are recorded in the correction handoff.

## Implemented and evidenced

The application includes public reference pages and server-rendered initial HTML, six fictional demo roles, persistent workspaces, a ten-connector/30-tool catalogue, scoped one-time hashed keys, official modern MCP v2 per-request serving, OAuth PKCE/resource binding/refresh rotation, encrypted write-only connections, consent, toolset version/edit/restore, redacted calls/traces, usage/statements, admin views and database jobs. Source-backed postal and IFSC adapters preload full downloaded source archives; source coverage is not claimed as national completeness.

`PERSISTENCE_PROOF.json` records a real controlled production restart, successful vault decryption, 13 invoice tools called over both official modern MCP and REST, 26 persisted calls, a real statement PDF, and five real outbound Tally bridge reads plus offline detection against the fictional XML service. `ATOMIC_METERING.md` records an isolated eight-concurrent-call quota-1 probe with exactly one charged unit, seven recorded refusals and deduplicated 80%/100% alerts. `SEED_KEY_PROOF.json` confirms no active legacy deterministic gateway key remains. Toolset history/restore has its own isolated API proof in `TOOLSET_VERSIONS.md`.

The 32 normal Vitest tests, TypeScript, limited token/aesthetic lint and source/bundle credits have passing runs. The 32-test result is an earlier focused check, not final production acceptance. Exact final affected/browser/HTTP run results are in their timestamped reports; historical failures are preserved and follow-up fixes are documented in `AUDIT_FOLLOWUP.md`. None of these narrower checks constitutes the complete Section 15/16 acceptance.

The blank-loading fix is evidenced by eight focused actual-managed-Preview startup scenarios: normal desktop, blocked storage, phone, no WebGL, failed module download, JavaScript disabled, embedded blocked storage, and slow network. The normal direct blank was not reproduced. Safe storage, an independent public fallback, dynamic `App` recovery, `ErrorBoundary`, and lazy-3D fallback are implemented. These resilience checks do not certify production readiness.

## Demo access and commands

All fictional accounts use `Demo@12345`: `owner@navya.demo`, `admin@navya.demo`, `dev@navya.demo`, `analyst@navya.demo`, `owner@mysuru.demo`, and `admin@gopura.demo`. Roles and setup are in `README.md`. Create a one-time key through the Owner UI; seeded secrets are not recoverable or guessable from source.

Run `GOPURA_URL=http://localhost:3000 GOPURA_TOOLSET=invoice-checker GOPURA_KEY="$YOUR_ONE_TIME_KEY" pnpm exec tsx examples/demo-agent.ts` inside the project environment. After an accepted publication, substitute the actual HTTPS origin for an external MCP client. The README contains the client configuration template; its placeholder is not a live URL.

Run the fake XML service with `pnpm exec tsx examples/fake-tally/server.ts`. Issue a bridge token at `/api/v1/bridge/token`, then run `GOPURA_BRIDGE_URL=ws://localhost:3000/bridge GOPURA_BRIDGE_TOKEN="$YOUR_BRIDGE_TOKEN" TALLY_URL=http://127.0.0.1:9000 pnpm bridge`. Tokens belong in headers/environment, never URLs or files.

## Additional current-demo tutorial status

`tutorial-20261204` is an additional current-demo tutorial version. `tutorial/capture-results.json` records 13/13 real verified chapter captures with no partial chapters, including the selective chapter-4 history-refresh repair. The 13 WAV narrations use `en-in-tutor-12` (`en-IN`); speech is approximately 458.32 seconds and the assembled master timeline is 467.988 seconds (about 7 minutes 48 seconds). One generated music piece is 177.867755 seconds despite a 330-second request and is looped quietly under the voice; no separate generations were stitched.

The cleaner removes uniform loading-only intervals and masks public demo-password helper text. A separate deterministic pass masks only the revoked once-only secret line in clean 05; see KEY_REDACTION.json. The final precise pixel detector has no masks in non-login chapters 03–11 and masks only chapters 01, 02, 12, and 13. Original raw recordings and the login reference must not be delivered. The final asset bundle is to contain cleaned footage, generated narration and music, and STT inputs; the code archive contains fonts and scripts. The final sanitized media passed 37 technical checks and thirteen-chapter audiovisual review. Actual-Preview playback passed 11 checks. All final public media is persisted with immutable managed-storage paths; fourteen same-version tutorial rows are registered. Final asset and source bundles contain only deliverable clean inputs. See tutorial/QA.md and docs/CORRECTION_HANDOFF.md for exact evidence and limits. The tutorial writes only kinds `tutorial` and `tutorial-chapter`, never `product-film`.

## Exact outstanding work and next steps

The full UI inventory still needs every dialog, sheet, menu, toast and loading/empty/error/long/permission state captured at all seven viewports in both themes. Complete computed token/spacing/alignment/sizing/contrast/focus/CLS/long-task checks; worst-case data; the 200% zoom, 320 px reflow, text-spacing and throttled Android passes; manual and expert review; and genuine keyboard/screen-reader accessibility tests. Review every screen and raise every dimension to at least 9/10. The basic capture and selected-control scripts must not be described as this complete audit.

Extend the frontend to satisfy the remaining mandated schema-generated React Hook Form/Zod playground and TanStack Table virtualized million-row logs, consistent read-only CodeMirror views, all empty/error/long states and exhaustive control coverage. Complete supported alert/webhook workflows and remaining plan/key/toolset/IP-policy enforcement. Do not substitute decorative disabled controls or hard-coded business arrays.

Expand the feature matrix to every control and every role/workspace endpoint pair; execute all ten Section 5 flows on desktop and phone; independently assert each job effect, every outcome's exact metering, circuit outage/recovery, all open-data source rows, every vault's tenant-bound decrypt/tamper tests, usage rollups and statements. Repeat create/update/delete/restore proof across reload, API readback and restart. The narrower restart proof does not prove every mutation or the absent film. Maintain the historical report and attach fresh proof rather than relabelling unexecuted checks.

Finish migration journal maintenance: legacy `0001` contains multi-statement SQL without Drizzle breakpoints and must be split/registered safely before replay; register the rate-window migration consistently. Validate clean deployment migrations/import/seed, graceful shutdown and the dedicated runtime `MASTER_KEY`, `SESSION_SECRET`, `APP_URL` and demo-mode configuration. Continue fail-closed secret handling. The current platform-secret KEK fallback is documented, not dedicated-key readiness.

Prove performance on the default managed server. The lazy 3D graph is measured at 257,156 gzip bytes (251.13 KiB), over the 200 KB target. Gateway/open-data p95 budgets, 100 calls/s load, million-row scrolling, first-load dependency totals, Core Web Vitals and Lighthouse/axe targets remain unaccepted. Transactional metering currently holds a workspace lock across adapter work; correctness proof is not throughput proof.

HSN/SAC remains a two-row, no-tax-rate sample. Verify a licensed full source and importer or establish and document the specification's permitted source-download fallback. The requested design skills were cloned/reviewed locally; account Skills-library imports and exhaustive skill application were not completed and must not be claimed.

After all UI and feature gates pass, produce the exact 100–130-second film from the final interface: measured Manus narration beats, audio-first timing, real captures, mix/loudness/true-peak limits, watermark on every frame, captions/chapters/transcript/poster, both resolutions/formats and seven guide clips. Run coverage/sync/QA and persist verified media before enabling playback. No original production-film narration/render/seven-clip set or fabricated `APP_READY` is included. The separate thirteen-chapter narrated tutorial is delivered and does not close this gate.

Only then publish, configure the actual origin, verify external MCP/OAuth/WebSocket behavior and the deployed checklist, and deliver the live URL and ready client configuration. Until that sequence passes, `ACCEPTANCE.md` and `TODO.md` remain open.

## Deliverables in the working tree

`README.md` contains setup, architecture, roles, commands, all tool/reference links and provider boundaries. `DESIGN.md`, `docs/` and `film/` contain the named design, planning, audit, source/provenance and film-source documents. `docs/screenshots/` and capture archives contain actual UI evidence; `docs/samples/sampletrace.json` and `sample-statement.pdf` are real sanitized trace/PDF artifacts. Dataset storage receipts and versions are retained. Film source is explicitly preparation, not delivered media.

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

WhatsApp Contact: +91 8861 241984

## Final reconciliation

Final HTTP audit: **122 passed, 2 failed, 6 open**, generated 2026-12-04T09:08:25.918Z. The failures are the rate-limited burst response and its log: 80 calls sent in sequential batches through the serialized workspace pipeline returned no 429. The exact next step is an isolated measured genuine burst and rate-window/pipeline correction as needed, followed by refusal/log assertions. Specialized restore/quota/bridge/restart proof documents supersede stale implementation descriptions in that harness's OPEN rows, not its unexecuted integrated coverage.

Latest affected browser audit: **53 passes, zero failures**. Latest affected basic geometry: **152 captures, zero failures**. The earlier full basic 532-capture run and six-role 141-pass/4-failure run are historical. The final build, TypeScript, 32 earlier normal Vitest tests, limited design lint and source/bundle credits passed. Every claim is limited to the actual named check; full Section 15/16 gates remain open.

Final real production-built screenshots include the landing hero, gated film-readiness section, Contact us, Admin System with source-row/vault-key metadata, and a valid 360 px end-user consent page. The capture run did not approve consent. The latest source/bundle credit guard covers 161 files, with zero missing headers or bundle failures. Bulk capture evidence is delivered separately rather than inflating the source Git checkpoint.

## Current correction evidence superseding historical counts

Final startup rerun after registration:8/8 PASS. Owner desktop/phone blocked-local-and-session-storage reloads:24/24 routes plus2 uncaught-error checks PASS. Actual tutorial playback:11/11 PASS. Final source:32/32 Vitest,TypeScript,limited design lint,build and180-file source-credit check PASS.37 media checks and13 chapter review rows PASS; managed14-row tutorial registration succeeded. The161-file credit count and gated-film screenshots above describe the earlier checkpoint. Current artifacts and unchanged full-release boundaries are in CORRECTION_HANDOFF.md.

## Screenshot-reported hero correction

The exact near-black live3D tower and stale light-theme scene were reproduced in actual managed Preview and repaired without removing R3F. The concave floor-anchored arch, neutral fill, token-driven matte stone, refreshed theme palette, aligned contact shadow and un-tone-mapped background floor now pass native dark/light/tilt review. The shortened eight-packet trail stays clear of the route caption in the reviewed tilt. Eight focused render/fallback scenarios passed; final TypeScript,32/32 Vitest,limited lint,181 source headers and build passed. All23 approved tutorial artifacts remain byte/hash-identical. See HERO_RENDER_FIX.md and hero-fix/after.json. This is a focused renderer checkpoint, not a new published or production-certified release; original gates above remain open.
