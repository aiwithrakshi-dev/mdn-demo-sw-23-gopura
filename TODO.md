<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Required outcomes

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

## Latest requested corrections

- [x] After loading, Gopura must not show a blank page: its landing and demo routes remain visible and recoverable under blocked storage, failed lazy modules, normal/reduced motion, mobile, embedded Preview and slow loading. Verify the actual managed Preview and record evidence; do not substitute a successful local screenshot.
- [x] Provide a complete narrated demo tutorial with real working application visuals, covering sign-in, roles, catalogue, toolsets, keys/OAuth, vault/bridge, consent, playground, logs, usage/statements, alerts/status, settings/admin and MCP/REST use. Include audio, playable video, captions, chapters and transcript; accurately mark simulations, samples and unaccepted production requirements. This demonstration does not certify the original production product-film/release checklist.

Evidence: docs/CORRECTION_HANDOFF.md;8 startup scenarios,24 Owner route reloads plus2 uncaught-error checks,11 actual player checks and37 media checks passed. These are scoped correction outcomes, not full original production acceptance or every role/state permutation.

## Screenshot-reported gateway hero correction

- [x] The five-tier3D Gopura must be clearly visible against both themes, the arch must sit above the floor without intersection artifacts, decorative packets must not appear as stray broken fragments, and theme changes must update the scene. Verify an actual high-capability WebGL desktop plus phone/reduced-motion/no-WebGL fallbacks, without replacing the required landing3D with a static-only image.

Evidence: docs/HERO_RENDER_FIX.md and docs/hero-fix/after.json;8 focused actual-Preview checks plus native dark/light/tilt/fallback review PASS. Final TypeScript,32/32 tests,limited design lint,181 source credits and build PASS;23 tutorial artifact fingerprints unchanged. Full original acceptance remains open.
