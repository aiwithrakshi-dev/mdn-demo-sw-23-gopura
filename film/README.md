<!--
 Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Gopura product film source

This directory owns the 1920×1080 React/HTML GSAP scene source and the audio-first render pipeline. It does not alter the client, server, package manifest, or app routes.

## Source and render contract

- `script.json` is the single scene/beat copy source. It contains 250–300 words of narration, on-screen text, routes, clip names, and required pronunciation.
- `FilmScene.tsx` is the typed React scene source. `scene.html` is the self-contained headless render surface used when the film workspace is rendered outside the Vite app.
- `tokens.ts` keeps the film dimensions, layout, palette, motion values, badge geometry, credit, and contact aligned with Sections 6, 13, and 14.
- `timeline.json` is generated from measured 48 kHz per-beat WAV durations and `audio/word-timestamps.json`. It remains pending until Manus supplies one WAV for every beat.
- `clips/` must contain real seeded-app browser captures named by `script.json`; a missing clip is a hard error, not a mocked screen.

## Commands

From the repository root after Playwright/Chromium is available:

```sh
node scripts/film-render.mjs --check
node scripts/film-capture.mjs --base-url http://127.0.0.1:3000 --ready-file film/APP_READY
node scripts/film-render.mjs --render
node scripts/film-audit.mjs
```

The renderer first probes the readiness sentinel, per-beat WAVs, word timestamps, and real clips. `--check` never renders. `--render` emits MP4/WebM/poster/captions/transcript and seven guide clips only after all gates pass. The 1080p master is rendered at 30 fps and downscaled to 720p after validation.

## Audio settings

Manus voice output is expected at 48 kHz WAV, warm/confident Indian-English, approximately 140 words per minute. The pipeline measures each beat with `ffprobe`, consumes measured word timestamps, concatenates in beat order, inserts 0.5–1.2 second chapter gaps, and writes `timeline.json`. Music is optional at source-prep time; when supplied as `film/audio/music.wav`, the mix target is 10–12 dB below voice, −16 to −17 LUFS integrated, ≤ −1.5 dBTP true peak, with a 1.5 second final fade.

## Current honest status

- Scene source, script, storyboard, coverage map, renderer, capture logger, and audit scripts: prepared.
- Real app readiness sentinel: **pending parent signal**.
- Real seeded-app clips/screenshots: **pending parent capture**.
- Manus WAV files: **pending parent supply**.
- Final render, sync report, poster, captions, and QA pass: **not claimed and intentionally not generated**.

Any renderer warning or difference from the specification is recorded in `SYNC_REPORT.md`; no “pass” is written without evidence.
