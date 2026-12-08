<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Complete current-demonstration tutorial

This workspace is the long-form educational tutorial requested after the loading defect report. It is separate from `film/`, the original gated 100–130-second production product film. It does not grant production acceptance or publication approval. The current media, managed persistence, registration and actual-Preview playback status is PASS; see QA.md and PLAYBACK_QA.json. Original full-release gates remain open.

The thirteen chapters use real Chromium recordings of the fictional seeded application, Manus-generated Indian-English narration (`en-in-tutor-12`, `en-IN`, “warm and clear”), and one original Manus-generated instrumental. The spoken narration is approximately 458.32 seconds; the assembled master timeline is 467.988 seconds (about 7 minutes 48 seconds). The instrumental requested 330 seconds but returned 177.867755 seconds; that same single piece is looped quietly beneath the long tutorial, with no stitched separate generations. Narration is not retimed. Long waits in screen footage are compressed. Captions derive from actual measured sentence timestamps, with proportional subdivision of long sentences; no word-level ±250 ms synchronization certificate is claimed.

## Reproduction

Keep the platform-managed `pnpm dev` service running. Private preparation inputs are the raw recordings under `tutorial/raw/01.webm`…`13.webm`, the 13 WAVs under `tutorial/audio/01.wav`…`13.wav`, the corresponding measured transcription JSON files, and `tutorial/audio/tutorial-bed.mp3`. Raw recordings and the login reference are source material and must not be delivered. The final asset bundle contains cleaned footage, generated narration and music, and STT inputs; the code archive carries the fonts and scripts. Raw media and output files are intentionally excluded from Git.

```bash
node scripts/tutorial-capture.mjs
# Only if necessary, repair the asynchronous version-history capture:
node scripts/tutorial-restore-capture.mjs
python3 scripts/tutorial-clean-footage.py
python3 scripts/tutorial-redact-key.py
python3 scripts/tutorial-render.py
# Reuse successfully rendered chapter parts after a final assembly failure:
python3 scripts/tutorial-render.py --resume
python3 scripts/tutorial-finalize.py
python3 scripts/tutorial-qa.py
# Review native frames and the entire video before setting tutorial/QA.json PASS.
python3 scripts/tutorial-persist.py
pnpm exec tsx scripts/tutorial-register.ts
```

When reproducing from the delivered clean-input bundle, start at `tutorial-render.py`; do not rerun the cleaner, which requires the intentionally withheld unredacted raw footage and login reference. Finalization adds clip title metadata, exports VP9/Opus WebM from the sanitized master, and positions native captions clear of the persistent credit and badge. The final precise cleanup removes 59.0 seconds of uniform loading-only footage across the source captures.

`--resume` assumes unchanged narration, screen recordings, fonts and chapter composition. Use the full render after any of those inputs change. Never mark QA PASS solely from stream checks. Before finalizing, review native frames and the entire sanitized render, then run playback, managed-storage persistence, and database-registration checks. The public player registration must verify all thirteen measured chapter starts and both managed MP4 resolutions. It only writes kinds `tutorial` and `tutorial-chapter`; it never writes or passes the original `product-film` gate. Those final checks passed for this version:37 technical checks,13 chapter content checks,14 tutorial database records and11 actual-Preview playback checks. A new render requires fresh approval.

The local render targets 1080p and 720p MP4s, H.264/AAC at 30 fps and 48 kHz. Chapter MP4s include a three-second contact outro. The master also includes the contact outro, full credit and a persistent badge. A narration-only MP3, English captions, chapter track, actual spoken transcript and poster accompany the intended bundle. Playback, managed storage and database registration passed for the current verified artifacts; `assets.json` must record immutable managed-storage paths, not local files or temporary signed URLs, only after persistence succeeds.

## Evidence and limits

`capture-results.json` records 13/13 real verified chapters with no partial chapters, including official pinned MCP and REST proof, revocation, and the selective chapter-four history-refresh repair. `CAPTURE_REPORT.md` documents the initial recorder errors rather than erasing them. `PLAYER_REVIEW.md` is the independent pre-handoff defect report; fixes and pending final verification are recorded in the QA report. See `docs/TUTORIAL.md` for the complete written instructions and `docs/HANDOFF.md` for unresolved production gates.

Some advanced operations, notably live-provider setup and a full OAuth/bridge terminal walkthrough, are explained rather than represented as production-provider transactions. Tally evidence uses the fictional fake service; DigiLocker and other credential-dependent adapters remain clearly simulated. UPI moves no money, and statements collect no payment.

The blank-loading fix is separately evidenced in `docs/BLANK_SCREEN_FIX.md`: the normal direct blank was not reproduced, and eight focused actual-managed-Preview startup scenarios passed (desktop, blocked storage, phone, no WebGL, failed module, JavaScript disabled, embedded blocked storage, and slow network). Safe storage, independent public fallback, dynamic `App` recovery, `ErrorBoundary`, and lazy-3D fallback are implemented. This evidence does not change the original acceptance decision.

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

WhatsApp Contact: +91 8861 241984
