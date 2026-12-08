<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Gopura · Playground screen settled review

> **Design & developed by mydesignnexus** — https://www.mydesignnexus.in/

- **Review type:** Independent read-only screen re-audit
- **Screen:** Workspace → Playground (`/app/playground`)
- **Review date:** 2026-12-04
- **Audit target:** Dark theme, populated Playground shell with Analyst-role fixture data
- **No application files were modified.** Only this review file was written.

## Evidence reviewed

- `/home/ubuntu/gopura/docs/screenshots/playground.png` — 1440 × 1000 supplied screen capture
- `/home/ubuntu/gopura/docs/captures/app-playground-360-dark.png` — 360 × 1319 mobile capture
- `/home/ubuntu/gopura/docs/captures/app-playground-390-dark.png` — 390 × 1280 mobile comparison
- `/home/ubuntu/gopura/docs/captures/app-playground-768-dark.png` — 768 × 1209 tablet comparison
- `/home/ubuntu/gopura/docs/captures/app-playground-1280-dark.png` — 1280 × 805 desktop comparison
- `/home/ubuntu/gopura/docs/UI_AUDIT.json` — recorded geometry results for the route
- `/home/ubuntu/gopura/docs/reviews/playground.md` — prior loading-only review
- `/home/ubuntu/gopura/DESIGN.md`
- `/home/ubuntu/gopura/client/src/index.css` and `client/src/styles/tokens.css`
- `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, and `client/src/components/JsonEditor.tsx`
- `workflow-score-to-target` and `ux-accessibility-audit` skills

The previous review is superseded for this screen's loaded state: the supplied 1440 capture now shows the actual Request/Response Playground, not the bootstrap loading branch. The current `Loading` component does expose `role="status"`/`aria-live` and `id="main"`; those older loading-only issues are not carried forward as Playground findings.

## Confirmed findings

### 1. Fixed theme control occludes the JSON editor at the 360px breakpoint — Major responsive defect

The 360px dark capture visibly places the fixed theme button over the right side of the Input JSON editor, around the editor's visible lines 1–3. The same route record in `UI_AUDIT.json` reports `pageOverflow: true`, an out-of-viewport `BUTTON` with `left: 336` and `right: 380`, and failures for both page horizontal overflow and elements outside the viewport. The current CSS confirms the control is `position: fixed; right: var(--s4); bottom: var(--s4); z-index: 35`; the mobile capture is a tall/full-page render, but the collision also occurs in the initial 360 × 740 viewport because the editor begins near the viewport bottom. At 390px the issue is no longer reported and the button sits at the right edge between the stacked panels.

**Action:** At narrow console widths, move theme switching into the top bar or reserve a non-content overlay area; do not let the fixed control sit over editable code. Re-run the route at 360 × 740 and confirm both `pageOverflow: false` and no element outside the viewport.

### 2. The screen promises a runnable call while the captured Analyst state cannot run one — Major task/copy mismatch

The desktop capture and the 360/390/768 comparisons all show the same state: the page description says “Run a real gateway call…”, the Response empty state says “Choose a tool and run the example”, but the Request panel contains no Run tool action and instead shows “Your Analyst role cannot run tools.” The source makes this deterministic: `canEdit` is false for the Analyst role, so `Console.tsx` renders the red paragraph instead of the button. This is not a speculative backend finding; it is the visible state and its source gate.

**Action:** Make the page copy permission-aware for Analysts (for example, explain that this is a read-only preview and provide a concrete access/request path), or render a visibly disabled Run tool control with a nearby explanation. Do not retain an imperative “run” empty-state instruction when the current user cannot do so.

### 3. The editable Input JSON CodeMirror surface has no programmatic accessible name — Major, WCAG 4.1.2

The visual heading “Input JSON” is present, but `Console.tsx` passes `<Code editable ... language="INPUT JSON"/>`; `Code` renders `JsonEditor` as a bare `<div>` and `JsonEditor.tsx` creates CodeMirror without an `aria-label`, `aria-labelledby`, or associated native `<label>`. The visible language strip is not a programmatic label for the editable region. A screen-reader user may therefore encounter an editable surface without a useful name.

**Action:** Give the CodeMirror host an accessible name tied to the “Input JSON” heading (`aria-labelledby` on the editor host, or an explicit `aria-label="Input JSON"`), and preserve that name in the lazy fallback.

### 4. Runtime Playground errors are not exposed as a live error/status announcement — Minor-to-Major conditional source issue, WCAG 4.1.3

When `runError` is set, the Playground renders `ErrorState`. `ErrorState` is a plain `<div className="empty-state">` with heading, message, and retry button; it does not carry `role="alert"`, `role="status"`, or an `aria-live` region. This is source-confirmed for the run-error branch, although that branch is not the state shown in the supplied screenshot.

**Action:** Announce a newly returned run error with `role="alert"` (or a carefully scoped assertive live region), keep the retry button keyboard reachable, and avoid re-announcing unchanged errors on unrelated renders.

## Verified strengths

- The 1440 capture has a clear two-column Request/Response grid with matching top and bottom bounds, a consistent 24px-looking inter-panel rhythm, and a stable sidebar/top-bar shell. The 1280 capture preserves the same relationship.
- The 390px and 768px captures show intentional one-column stacking rather than compressed two-column content. `UI_AUDIT.json` also records no overflow for 390, 768, 1024, 1280, 1440, and 1920 dark captures.
- Request fields have visible labels (`Toolset`, `Tool`) and native selects. The page has one visible `h1`, panel headings use `h2`, and the editor subsection uses `h3`.
- The dark Granite palette is coherent and restrained. Calculated token ratios against the dark background are strong: `--ink` 16.10:1, `--ink-2` 7.56:1, turmeric `--primary` 10.31:1, and error orange 9.46:1. This does not replace testing text over every rendered state, but no contrast failure is confirmed in the evidence reviewed.
- Shared focus styling exists for buttons, links, inputs, selects, textareas, and summaries; the mobile menu, workspace, environment, notification, account, sign-out, and theme controls have source-level accessible names.
- The code editor has line wrapping and bounded scrolling in source, and the current source includes a reduced-motion branch for the trace animation. No active Playground motion is visible in the idle captures.

## Honest scorecard (0–10)

Scores are judgements from the captures and source evidence, not a certification. The score scale follows the requested rubric: 8 is polished with only minor nits; 7 is good with a noticeable flaw; 6 is acceptable with visible rough edges.

| Dimension | Score | Evidence-based reason |
|---|---:|---|
| Layout | 8.0 | Desktop request/response composition is balanced and mobile stacking is deliberate; permission dead-end and the 360 overlay prevent a higher score. |
| Alignment | 8.0 | Sidebar, top bar, page header, panel heads, fields, and editor edges align consistently in desktop and tablet captures. |
| Hierarchy | 8.0 | Page title, Request/Response panels, field labels, status badges, and empty state read in the expected order; the run-language mismatch weakens task hierarchy. |
| Typography | 8.0 | Display/UI/mono roles are distinct and readable; small labels and code text are dense but legible in the supplied captures. |
| Colour | 9.0 | Granite surfaces and turmeric accent are coherent; calculated token contrast is strong and statuses are not dependent on colour alone in the visible UI. |
| Components | 7.0 | Panels, badges, selects, editor, empty state, and shell are coherent, but the visible role gate leaves the primary tool action unavailable without a tailored alternative. |
| Responsiveness | 6.0 | 390/768/1024/1280+ evidence is clean, but 360 has recorded overflow and a visible theme-button/editor collision. |
| Accessibility | 7.0 | Good native labels, focus rule, headings, and named shell controls; the editable editor lacks a programmatic name and runtime errors lack live-region semantics. This is not a WCAG certification. |
| Motion | null | Not evaluated visually: all supplied Playground captures are idle states. Source indicates reduced-motion handling for trace animation, but no settled trace playback was captured. |
| Copy | 5.0 | Most labels are concise, but the page's “run” promise and empty-state instruction directly conflict with the captured Analyst restriction. |

## Scope boundary and gates

This is a Playground-only review. The separate generated film/dead-enabled-film-player concern is not rendered on `/app/playground`, so it is not scored or asserted from this screen; it remains a separate project gate. Backend hardening and successful authorized tool execution are also not validated by these static captures. No full WCAG certification, visual-regression sign-off, or successful response/trace-state sign-off is claimed.

**Highest-value next fixes:** remove the 360px fixed-control collision, make the Playground copy/action permission-aware, and add an accessible name to the editable JSON surface. Then recapture 360px and an authorized success/error run state.
