<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Acceptance ledger

This is an unfinished development checkpoint, not a completed release. The source checklist below is preserved verbatim. Its items remain unchecked because full deployed acceptance, all-state UI/manual/performance proof and film delivery are not yet complete. Component or API tests do not imply the entire outcome passes.

## 20. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All six demo accounts sign in; a sixth wrong password locks the account; Developers cannot create live keys and Analysts see no payloads; a toolset endpoint lists exactly its tools; a key is shown once and works, and fails on its next call once revoked.
- [ ] The demo agent connects to `/mcp/t/invoice-checker` with a key and calls each of its tools; an MCP client connects through OAuth discovery, PKCE and consent, and its token works only on its toolset.
- [ ] Validators pass every fixture; open-data answers match their source rows with source, licence and date shown; HSN results carry no tax rates; everything simulated is badged, UPI tools say "No money moves", and write tools need the scope and a toolset with writes on.
- [ ] Every outcome code appears correctly in the logs; bursts are rate-limited with a retry time; an exhausted quota returns `quota_exceeded`; alerts fire at 80 % and 100 %.
- [ ] Connections are added, used, rotated and deleted without the secret reappearing; DigiLocker consent is given and revoked; the bridge works against the fake Tally server and reports going offline.
- [ ] An IndiaMART outage opens the circuit, shows on `/status` and in alerts, and recovers; traces show every stage; payloads are redacted before storage and expire on time.
- [ ] Usage rollups and statements match the calls exactly; statements say "Usage statement: no payment collected"; gateway overhead is under 30 ms at p95 under load.
- [ ] **Product film:** 100 to 130 seconds in the Section 13 layouts; Manus voiceover in sync (`film/SYNC_REPORT.md` all passing, every feature in `film/coverage.md`); sound within limits; the badge on every frame; directly after the landing introduction with poster, captions, chapters and transcript; clips on `/guides`; no sound autoplay or layout shift.
- [ ] **Credits and contact:** `check:credits` passes; the full credit and the WhatsApp contact show on Gopura's own pages and in the app; consent screens carry only the small credit; tool results stay clean.
- [ ] `docs/UI_AUDIT_REPORT.md`: the layout checks pass at all seven viewports in both themes, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data and secrets survive a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; reduced motion is respected; 3D only on the three allowed screens with fallbacks; performance targets met; all tests pass; zero serious or critical axe violations.
- [ ] The repository contains no Supabase, payment, analytics or third-party database code or dependency, and no secret in any file or log.

---

## Evidence and next gate

`FEATURE_AUDIT_REPORT.md` is the recorded HTTP run, not all Section 16 proof. `UI_AUDIT_REPORT.md` preserves the earlier 532 basic captures; the newer affected report is `UI_AUDIT_QUICK_REPORT.md`. The full six-role browser result is in `CLICK_AUDIT_REPORT.md`; affected reruns are separate evidence. `PERSISTENCE_PROOF.json`, when present, records actual controlled production restarts and their results, including any failed stage. `SEED_KEY_PROOF.json` confirms four legacy deterministic seed-key rows exist and none remains active. Dataset provenance is in `DATASETS.md` and managed-storage receipts in `DATASET_STORAGE_RECEIPTS.txt`.

The exact release sequence remains: finish implementation gaps; close all Section 15 findings and manual/performance/expert-score gates; prove every Section 16 matrix/control/role/persistence outcome; then produce, synchronize, audit and embed the specified film; only then publish and verify the deployed checklist. No readiness sentinel or video has been fabricated.
