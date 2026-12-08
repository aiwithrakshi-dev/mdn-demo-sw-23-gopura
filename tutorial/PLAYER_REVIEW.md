<!-- Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Tutorial player integration review

**Scope:** read-only review of `TutorialPlayer.tsx`, the Landing tutorial section, public `GuidesPage`, tutorial metadata/timing contract, and `scripts/tutorial-register.ts`. No browser, database, secrets, edits to render outputs, commits, or publication were used.

## Concrete defects before handoff

### 1. Chapter seek silently falls back to the master start (blocker)

- **Location:** `client/src/components/TutorialPlayer.tsx:128-132`
- **Problem:** chapter buttons calculate their seek time from `script.chapters[].start`, defaulting to `0` when absent. The current `tutorial/script.json` has no `start` fields. The measured timing producer writes starts later in `scripts/tutorial-render.py:46-47,62-63`, but the player has no direct timeline input and no validation that the bundled script starts exist or match the measured timeline. At the current checkout, every chapter button therefore requests `play(0)`.
- **Impact:** selecting any chapter starts at the beginning instead of its measured source start; this violates accurate chapter seek and can remain silent if a stale/partial script is bundled.
- **Required handoff fix:** make the measured timeline the single seek source (or validate/copy its starts into the shipped metadata), and fail registration/build when any of the 13 chapter starts is missing or differs from the measured timeline.

### 2. Landing “Watch the tutorial” focus target is missing

- **Locations:** `client/src/pages/Landing.tsx:369-372`; `client/src/components/TutorialPlayer.tsx:100-114`
- **Problem:** the landing CTA scrolls to `#film`, then attempts to focus `#film-play`. `TutorialPlayer`’s poster button has no `id="film-play"` (the ID exists only on the legacy `FilmPlayer`). When the verified tutorial master is available, `TutorialPlayer` replaces the fallback, so the timeout finds nothing.
- **Impact:** keyboard/focus handoff after activating “Watch the tutorial” does not work; the user is left at the section rather than on the tutorial’s play control.
- **Required handoff fix:** give the tutorial poster button the shared focus ID or replace the fragile timeout lookup with a ref/focus handoff owned by the tutorial component.

### 3. Play is deferred outside the click activation task and can be rejected by autoplay policy

- **Location:** `client/src/components/TutorialPlayer.tsx:46-57`
- **Problem:** both poster and chapter clicks call `play()`, but the actual `HTMLMediaElement.play()` is deferred by `setTimeout(..., 100)`. The video is not `muted` and has no `autoPlay`; the implementation relies on a sound-producing `play()` after a delayed task. Browsers can reject this as no longer being user-activated, producing the generic “Press Play” error even though the user just clicked the poster/chapter.
- **Impact:** first playback and chapter playback can fail on autoplay-policy-compliant browsers, with no deterministic start path.
- **Required handoff fix:** preserve the click activation path for the initial `play()` call (or render the video and use a controlled, user-initiated start without the delayed call), while keeping sound off until an explicit user action if that is the policy requirement.

### 4. Media-error recovery is not actionable and does not recreate the failed player

- **Locations:** `client/src/components/TutorialPlayer.tsx:73-76,121-124`
- **Problem:** `onError` only sets text saying “Reload or choose a chapter below.” There is no reload/retry button, and `playing` remains `true`, so the poster cannot return. Clicking a chapter calls `play()` against the same mounted failed `<video>` and does not change its source or remount it.
- **Impact:** a failed managed media URL, interrupted download, or source decode error leaves the user with a broken player and no reliable recovery path; the advertised “Reload” action does not exist.
- **Required handoff fix:** expose an actual retry/reset control that clears the failed media element and returns to the poster or remounts the source; ensure retry can select the requested chapter start.

### 5. Mobile 720 delivery is optional in registration and silently falls back to the 1080 master

- **Locations:** `client/src/components/TutorialPlayer.tsx:79-85`; `scripts/tutorial-register.ts:11-15`; current `tutorial/assets.json:3`
- **Problem:** on a small viewport the player uses `assets.mp4_720` only when truthy, otherwise it silently uses `item.mp4_path` (the 1080 master). The register validation requires `mp4_1080` but does not require or validate `mp4_720`; `tutorial-persist.py` is the only step that uploads and writes that URL. The current assets file still has `"mp4_720": null` while render/persist is in progress.
- **Impact:** registration can succeed without a managed mobile source, and a mobile browser can download the 1080 master while the UI gives no indication that the 720 contract is missing.
- **Required handoff fix:** require `assets.mp4_720` to be a durable `/manus-storage/public/` path before registration, or add an explicit API field for a registered 720 source and validate it. Do not silently claim mobile-ready delivery when it is absent.

### 6. Public Guides can show stale chapters from another tutorial app version

- **Location:** `client/src/pages/Public.tsx:817-823`
- **Problem:** `GuidesPage` filters rows only by `kind === "tutorial-chapter"` and `sync_passed === 1`; it does not filter `app_version === filmScriptRaw.metadata.appVersion`. `TutorialPlayer` does apply the app-version filter at `TutorialPlayer.tsx:15-17,41-44`, so the two public surfaces use different version contracts.
- **Impact:** if `/api/v1/videos` retains a prior verified tutorial or the original tutorial chapter rows, Guides can list/open stale clips while labeling them with current script chapter titles/order. This is especially risky during the current-demo handoff because the endpoint contains multiple generations of media.
- **Required handoff fix:** filter Guides entries to `script.metadata.appVersion` and use the same current-demo master/version contract as `TutorialPlayer`.

## Contract checks that did not reveal a defect

- `client/src/index.css:495-508` reserves a stable `16/9` `.film-player` box before video metadata loads.
- The player has no `autoPlay` attribute and only calls `play()` after a poster/chapter click; the sound issue above is the delayed-activation failure, not unsolicited autoplay.
- Captions and chapter tracks are wired from the registered master row (`captions_path` and `chapters_path`), with an English default captions track when returned.
- The transcript is rendered from the same chapter script and includes the current-demo limitation language from the narration; the UI labels the tutorial as a current demonstration rather than the original product-film release.
- The original product-film fallback remains separate; no finding here treats this tutorial as passing or replacing the original production gates.

## Closure for tutorial-20261204

All six confirmed defects were corrected: measured starts validated at registration; film-play focus ID; synchronous user-gesture mount/play; real retry/load and MP4 fallback; mandatory managed720; exact-version Guides filtering. Actual managed-Preview PLAYBACK_QA.json reports11/11 PASS, including all13 actual seeks, caption-track loading, desktop/mobile playback, interrupted-source recovery, transcript/Guides and zero uncaught page errors. This closes this player integration review, not full Section15/16 or original-film acceptance.
