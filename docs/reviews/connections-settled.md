<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Connections screen — independent settled audit

- **Screen:** Connections (`/app/connections`)
- **Audit mode:** Read-only independent re-audit; no app changes or browser interaction
- **Audit date:** 2026-12-04
- **Primary evidence:** `docs/screenshots/connections.png` (1440×1000)
- **Supplemental route evidence:** `docs/captures/app-connections-360-dark.png`, `app-connections-390-dark.png`, `app-connections-768-dark.png`, `app-connections-1024-dark.png`, `app-connections-1280-dark.png`, `app-connections-1440-dark.png`, plus the corresponding `UI_AUDIT.json` route records
- **Source reviewed:** `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, and `client/src/App.tsx`
- **Scope note:** The supplied primary capture is not a settled Connections render. Scores below use the available route captures only where the dimension is visually observable; they are not a full visual-regression, keyboard, or WCAG certification.

## Evidence conclusion

The supplied primary screenshot is a failed bootstrap/API state: it shows “We couldn't load this view”, “Failed to fetch”, and “Try again” on the dark background, with the theme control at the lower right. It does not show the Connections heading, connection cards, Add connection action, Tally bridge panel, sidebar, or top bar. `Console.tsx` confirms that `boot.error` returns the shared `ErrorState` before the Connections branch can render. A production Connections visual review must therefore be recaptured after the workspace bootstrap succeeds.

The supplemental authenticated-looking captures do show the intended populated route: three connection cards, a separate Tally bridge setup panel, responsive sidebar/header behavior, and dark/light variants. Because these captures may predate the current source, source-only observations are marked as such rather than treated as current visual proof.

## Confirmed findings

1. **Primary evidence is an error state, not the Connections screen (P0 evidence blocker).** The exact supplied capture contains only the bootstrap failure message and retry action. Re-run the authenticated capture with `/bootstrap` healthy, then replace or supplement `docs/screenshots/connections.png` with a settled populated render and an empty-state render. Do not use the current primary image to claim that the Connections production UI has passed.

2. **The error state is not explicitly announced as an error.** `GopuraUI.tsx` renders `ErrorState` as a plain `.empty-state` container, while the loading state has `role="status"` and `aria-live="polite"`. On the supplied failed capture, the visible “Failed to fetch” message therefore has no corresponding `role="alert"`/live-region semantics or focus handoff in source. Add `role="alert"` (or an assertive live region) to the error message container and move focus to the error heading when the error replaces the page; verify with a screen reader. This is a source-confirmed WCAG 2.1 AA concern under **4.1.3 Status Messages** (Major friction), not a claim that every user is blocked.

3. **The 360px route record contains a confirmed horizontal-overflow failure, but its currentness is not proven.** `docs/UI_AUDIT.json` records `/app/connections` at 360×740 in both themes with `pageOverflow: true`; the measured offending element is a `BUTTON` extending from x=336 to x=380, and the recorded failure is “Page horizontal overflow / Elements outside viewport.” The 390px dark and light records pass, and `index.css` contains an appended narrow-toolbar audit fix after the capture. Re-run the 360px route against the current source and identify the actual button in the DOM; if it still exceeds the viewport, constrain the toolbar’s flex sizing or control width so every interactive control stays within 360px. Until re-run, responsiveness is below full confidence rather than marked fixed.

4. **The populated mobile capture uses compact 12–13px metadata and code text; it remains legible but deserves a minimum-size check.** The visible 360px dark capture keeps the card titles and status readable, while labels such as “Simulated,” masked credentials, and update dates are materially smaller. The design tokens intentionally define 12px labels and 13px small text, so this is not a WCAG violation by itself. Keep the current hierarchy, but validate zoom/reflow and a 200% text-size pass before shipping; do not solve this by adding unbounded card width.

## What is confirmed working in the available route captures

- Desktop cards align into a three-column grid at 1024–1440px; the Tally bridge setup is separated into a full-width panel below the cards.
- At 768px, the cards use two columns and the bridge panel remains contained without visible clipping.
- At 390px, the route stacks connection cards and bridge content in one column with no recorded page overflow; the 360px record is the exception requiring revalidation.
- The visual system is consistent with `DESIGN.md`: dark granite surfaces, turmeric primary accents, restrained hairlines, dashed neutral “Simulated” badges, and explicit word-plus-icon connection status.
- `index.css` provides a visible `:focus-visible` outline for buttons, links, fields, and summaries. The theme toggle, mobile menu, notification, account, sign-out, dismiss-banner, copy, rotate, and delete controls have accessible names in the reviewed source. This was not interactively keyboard-tested.
- The visible dark-theme token pairs used by the route are strong enough for the observed text/status treatment: for example, `--ok` on `--surface-2` is approximately 8.35:1 and `--ink-2` on `--bg` approximately 7.56:1. This is a token calculation, not a substitute for an automated or manual whole-page contrast audit.

## Honest visual scorecard (0–10)

Scale anchor: 10 = best-in-class; 8 = polished with minor nits; 7 = good with a noticeable flaw; 6 = acceptable with visible rough edges. These are judgments from the supplemental static route captures, not scores of the failed primary screenshot.

| Dimension | Score | Evidence / reason |
|---|---:|---|
| Layout | 8 | Clear page header, three-card desktop grouping, and dedicated bridge panel; primary capture itself is unusable as Connections evidence. |
| Alignment | 8 | Card edges, internal icon/badge rows, status bars, and bridge panel align consistently in desktop/tablet/mobile captures. |
| Hierarchy | 8 | H1, description, card titles, credential metadata, status, and bridge instructions read in a sensible order. |
| Typography | 8 | Display/UI/mono roles are consistent and readable; mobile metadata is compact but intentional. |
| Colour | 8 | Granite/turmeric palette is restrained and high-contrast in observed dark and light captures; status is not color-only because it includes icon and word. |
| Components | 8 | Cards, badges, status pills, code block, copy control, and responsive shell feel coherent and reusable. |
| Responsiveness | 6 | 390px, 768px, and larger captures pass visually, but the 360px UI_AUDIT record confirms horizontal overflow and needs a current-source rerun. |
| Accessibility | 6 | Good source-level naming/focus foundations and strong token contrast; `ErrorState` lacks explicit alert/live semantics and no interactive keyboard/screen-reader run was performed. |
| Motion | null | Not evaluated from still images. Source includes short transitions and a reduced-motion media rule, but no transition or motion behavior was observed in this audit. |
| Copy | 8 | “Your upstream credentials, locked away…” and the Tally bridge explanation are concise and specific; the failed primary state is generic because it is a bootstrap error, not Connections copy. |

## Deferred / not evaluated

- Populated primary capture at the requested 1440×1000 viewport: blocked by `Failed to fetch`.
- Empty Connections state, Add connection modal, rotate/delete confirmation, validation, permission variants, and retry success: not observable in the supplied evidence.
- Keyboard traversal, focus order, screen-reader output, and actual contrast rendering under browser font settings: not interactively tested.
- Film/player: no film/player is part of the Connections screen evidence. The current film is not generated pending full gates; do not treat a dead enabled film player elsewhere in the product as a validated feature or as evidence for this screen.

## Priority next actions

1. Repair or fixture the bootstrap/API dependency for the capture environment and recapture a settled populated Connections screen at 1440px, plus an empty state.
2. Add alert/live semantics and focus handling to `ErrorState`; verify the failed-bootstrap path with assistive technology.
3. Re-run the current source at exactly 360×740 in dark and light themes. If the recorded x=336–380 button overflow remains, fix the actual toolbar control and update `UI_AUDIT.json` with a fresh capture.
4. Keep the existing card/bridge hierarchy and palette; no broad visual redesign is justified by the available evidence.
