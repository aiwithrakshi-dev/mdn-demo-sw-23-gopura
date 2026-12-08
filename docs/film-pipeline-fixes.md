<!--
 Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Film pipeline fixes

This note records reusable repairs made in the film workspace. It does not alter `film/script.json` narration, create production media, or claim that the film is ready.

## Renderer and timeline

- `scripts/film-render.mjs` now uses `@playwright/test` and blocks `--render` unless `film/APP_READY`, every per-beat 48 kHz WAV, `audio/word-timestamps.json`, every real app clip, and measured chapter timings are present.
- Beat durations come from `ffprobe` on the individual WAV files. The timeline stores absolute scene and beat start/end times, per-beat word timestamps, and explicit 0.8-second chapter gaps (configurable only within the required 0.5–1.2-second range). No word-count or fixed half-second estimate is used.
- Chapter durations are checked against the 11–15 second requirement before rendering; the complete measured duration must remain 100–130 seconds.
- `film/scene.html` consumes the measured timeline and builds one paused GSAP master timeline per scene. `renderAt()` seeks the GSAP timeline and each embedded clip, awaiting `seeked` before frame capture. Gaps hold the preceding scene frame rather than cutting early to the next scene.
- The renderer captures JPEG screenshots into an MJPEG pipe at 1920×1080/30 fps and prints progress every 60 frames. The poster is captured as PNG and converted to WebP with ffmpeg; it no longer asks Playwright for an unsupported WebP screenshot type.

## Audio mix

- Voice is concatenated in beat order with gaps only between scenes; no gap is inserted after every beat and no trailing gap is added.
- `muxWithTwoPassLoudnorm()` performs a first-pass `ebur128` measurement on the voice/music mix, then applies a second-pass `loudnorm` graph. The graph includes the final 1.5-second fade and keeps all audio processing inside `-filter_complex`; it does not combine `-filter_complex` with a conflicting `-af` option.
- The final target is −16 to −17 LUFS integrated and no higher than −1.5 dBTP true peak. The audit independently measures the finished master instead of trusting the requested filter settings.

## Scene source and assets

- The HTML scene uses local Google-downloaded Bricolage Grotesque and IBM Plex Sans font files under `film/assets/fonts/`; there is no font CDN dependency.
- The intro now uses the required 60 px tier mark, x=110 left column, real `intro-overview.mp4`, and timed callout card. Feature chapters retain the specified x/y browser frame, badge geometry, tier SVG, light layout, and real clip-only browser content.
- The source never renders `Real app capture pending`. Missing media is a preflight blocker, so a placeholder cannot reach a production frame.
- `FilmScene.tsx` mirrors the measured beat anchors and paused GSAP timeline for typed React usage. Browser content is rendered only when a real clip URL is supplied.

## Capture and audit gates

- `scripts/film-capture.mjs` uses `@playwright/test`, a seeded route, optional storage state, and real login fields (`FILM_EMAIL`/`FILM_PASSWORD`) when redirected to `/login`. It records actual navigation, login, visible anchor, click, route, expected time, and measured time.
- Capture hides only known demo-banner selectors, adds a cursor dot and click ripples, and freezes the browser clock. Playwright `recordVideo` is used as the documented fallback when no headed display is available; the capture method is written to `film/capture-log.json`. Missing anchors or failed login/clicks fail capture rather than producing a fake clip.
- `scripts/film-audit.mjs` now checks the measured timeline, beat word timestamps, chapter/gap limits, real clip dimensions and codecs, route/action evidence, output codecs and pixel format, 30 fps, integrated loudness, true peak, required files, and a non-pending `SYNC_REPORT.md`.

## Deferred production sequence

1. Main supplies the final Manus WAVs at `film/audio/<beat-id>.wav` and measured `film/audio/word-timestamps.json` without changing narration until claims are verified.
2. Main completes the real frontend audit and creates `film/APP_READY` only at its approved gate.
3. Run the capture script against the live seeded app and inspect `film/capture-log.json` for real routes and anchors.
4. Run `node scripts/film-render.mjs --check`; resolve every blocker before `--render`.
5. Render only after the gate passes, then run `node scripts/film-audit.mjs`, transcribe/inspect the final mix, and write an evidence-backed `film/SYNC_REPORT.md` and `film/QA.md`.

Current repository status remains intentionally non-production: the workspace has no real clips or Manus WAVs yet, so no render or audit pass is claimed.
