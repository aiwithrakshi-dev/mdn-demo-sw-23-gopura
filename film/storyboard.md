<!--
 Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Gopura product film storyboard

## Plan review status

**Prepared; full render intentionally deferred.** This storyboard is the plan-review artifact required before the full motion-graphics render. The app capture, Manus WAV files, and final audio-first timeline are not yet available in this sandbox. No mocked screen will be promoted to final output.

## Composition contract

- Canvas: 1920 × 1080, 30 fps; derive 1280 × 720 with ffmpeg after 1080p validation.
- Intro and chapters: light `#F7F6F2` background, pale turmeric circle at top right, pale granite circle at bottom left; copy left and a dark real-app BrowserFrame right.
- Chapters: left x 80–620, BrowserFrame x 660 y 132 width 1180 height 808; hard cuts or six-frame crossfade only.
- Persistent: Gopura mark/name top left, chapter counter top right, `mydesignnexus` badge at 24 px from the right/bottom edges.
- Outro: dark `#0E0F11`; exact WhatsApp line, credit line, and rail list from `script.json`.

## Reading-hold frames

| Scene | Hold frame / proof to inspect | Real app source | Pending condition |
|---|---|---|---|
| 01 intro | Headline, three chips, overview frame, turmeric callout | `/app` seeded workspace | Real app ready + intro screenshot/clip |
| 02 | Catalog list and selected schema with mode badge | `/app/catalog` | Capture `clips/02-catalog.mp4` |
| 03 | Toolset builder and client snippet | `/app/toolsets` | Capture `clips/03-toolsets.mp4` |
| 04 | Create-key once-only state then OAuth consent | `/app/keys` | Capture `clips/04-keys-oauth.mp4` |
| 05 | Connections, vault status, Tally bridge, consent link | `/app/connections` | Capture `clips/05-vault.mp4` |
| 06 | Live calls then tiered CallTrace and redacted value | `/app/logs` | Capture `clips/06-trace.mp4` |
| 07 | Rate-limited burst, quota, usage chart, statement | `/app/usage` | Capture `clips/07-usage.mp4` |
| 08 | Upstream outage on status, alert, audit event | `/status` | Capture `clips/08-health.mp4` |
| Outro | Exact contact pill and credit line | none | Audio and contact validation |

## Motion beats

The renderer binds each script beat to the measured WAV duration. Headline entrance is 0.4 s; bullets enter at their word start with a 12 px slide; highlight cards enter on the final clause; BrowserFrame eases from scale 0.98 to 1.0; outro holds through the final 1.5 s fade. Reduced-motion inspection seeks directly to the final state.
