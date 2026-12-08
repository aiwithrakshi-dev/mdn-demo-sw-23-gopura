# Gopura · Logs screen settled review

> **Design & developed by mydesignnexus** — https://www.mydesignnexus.in/

- **Review type:** Independent read-only re-audit of one screen
- **Screen:** Logs / Call logs (`/app/logs`)
- **Review date:** 2026-12-04
- **Evidence:** `/home/ubuntu/gopura/docs/screenshots/logs.png` (1440×6089 populated dark capture); `/home/ubuntu/gopura/docs/captures/app-logs-360-dark.png` (360×6699 responsive dark capture); `/home/ubuntu/gopura/docs/captures/app-logs-1280-dark.png`; current source in `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, `client/src/App.tsx`, `client/src/index.css`, `client/src/styles/tokens.css`; `docs/UI_AUDIT.json`; previous `docs/reviews/logs.md`.
- **Guidance applied:** `workflow-score-to-target` and `ux-accessibility-audit`.
- **Scope note:** This report judges the supplied populated screen and source-confirmed semantics. It does not certify live keyboard behavior, screen-reader output, backend correctness, or WCAG conformance. The film-player state is not part of the `/app/logs` render and was not evaluated here.

## Settled result

The current `logs.png` is a real populated Call logs screen, so the earlier review's loading-only conclusion is superseded for this artifact. Desktop composition is clear and consistent: fixed workspace navigation, top utility bar, demo notice, page title, refresh action, filters, and a contained data table. The strongest remaining problems are narrow-screen behavior and table semantics rather than the desktop visual system.

## Confirmed findings

1. **[Major · responsive] The 360px Logs route is recorded with page-level horizontal overflow.** `docs/UI_AUDIT.json` records `/app/logs` at 360px in both themes with `pageOverflow: true`, an empty button reported outside the viewport (`left: 336`, `right: 380`), and the failure `Page horizontal overflow`. The matching `app-logs-360-dark.png` also shows the compact route operating at the edge of the viewport. Fix the out-of-viewport control and add a 360px regression assertion that `document.documentElement.scrollWidth <= innerWidth`; do not hide overflow globally because the table's intentional contained scroll still needs to work.

2. **[Minor · responsive] The fixed theme toggle sits over the first table viewport on mobile.** In the 360px dark capture, the sun control is visibly drawn over the right side of the table rows rather than in unused chrome. The control is globally fixed by `.theme-toggle`/`.console-theme`, while the mobile table begins immediately below the filters. Move the theme control into the top bar or reserve a non-overlapping safe area; a fixed control must not obscure row content or the row's action affordance.

3. **[Minor · responsive/copy] The table footer's two messages collide at 360px.** The bottom of the supplied mobile capture reads `Most recent 100 calls · payloads redactedAll times IST` with no separating space or usable breathing room. `.table-footer` is a single non-wrapping flex row with `justify-content: space-between` and no mobile stacking rule. On narrow screens, stack the two spans or allow them to wrap with a gap and explicit alignment; preserve both messages as separate readable items.

4. **[Major · accessibility] The Logs data table does not expose explicit table-caption and header-scope semantics.** `CallTable` renders a `<table>` with seven header cells, but there is no `<caption>`, no `scope="col"` on the named `<th>` elements, and the final action column is an empty `<th/>`. This is a source-confirmed WCAG 2.1 AA structure risk under 1.3.1 (Info and Relationships), even though the visual header row is understandable. Add a caption such as `Recent call logs`, add `scope="col"` to each named header, and give the action column a meaningful accessible header (or hide it from assistive technology only if its links are otherwise fully discoverable).

5. **[Minor · typography] The mobile table is materially denser than the surrounding UI.** The capture uses 12px technical identifiers/status text and 13px table body text; at 360px only the Tool and Outcome columns are visible at once, with Transport, Latency, Units, Time, and the action column available only through horizontal scrolling. The table is legible in the supplied crop, but scanability is weak. Raise the mobile row text/status treatment toward 13–14px and/or provide a deliberate compact-row alternative that exposes the primary fields without requiring users to discover horizontal scrolling.

## Confirmed strengths

- The desktop hierarchy is coherent: `Call logs` is the only page heading, the explanatory sentence sits directly below it, and the refresh action is aligned to the header.
- Search, outcome filtering, refresh, and per-row call navigation are labelled in source (`aria-label` on the inputs/select/button and `View call {id}` on the row action).
- Outcomes are not color-only: `Status` renders an icon plus a word such as `ok` or `unauthorised`.
- The table is wrapped in `.table-wrap { overflow: auto; max-width: 100%; }`, which is a sound containment strategy for the many columns; the problem is the lack of mobile affordance/priority treatment, not the existence of a scroll container itself.
- Global `:focus-visible` rules provide a visible turmeric outline for buttons, links, inputs, and selects. The loaded console has a real `<main id="main">` landmark.
- Token contrast is strong in the dark theme: the declared muted text `#A3A39C` is approximately 6.37–7.56:1 against the declared dark surfaces, and the primary/status colors are higher. This is a token-level check, not a substitute for rendered contrast testing in every state.

## Visual scores (0–10)

Scale used: 10 = best-in-class; 8 = polished with minor nits; 7 = good but a noticeable flaw; 6 = acceptable with visible rough edges; 5 = mediocre/distracting. Scores are judgments from the supplied captures, with source used only to verify implementation details.

| Dimension | Score | Evidence basis |
|---|---:|---|
| Layout | 7 | Desktop shell and content grouping are clear, but the very long dense table and mobile overlay reduce compositional quality. |
| Alignment | 8 | Sidebar, top bar, page header, filter controls, and table columns share consistent edges and spacing in the desktop capture. |
| Hierarchy | 8 | Title → description → refresh/filter controls → table reads immediately; row density is the main limitation. |
| Typography | 6 | Strong type-family separation, but 12–13px mono/table text is dense on mobile and the footer loses separation. |
| Colour | 8 | Granite/turmeric palette is restrained and status colors are paired with labels/icons; token contrast is strong. |
| Components | 8 | Consistent panel, input, select, tag, status, button, and table treatments; the fixed theme control is poorly placed on mobile. |
| Responsiveness | 5 | 360px has recorded page overflow, a table that exposes only two columns at once, a fixed overlay, and footer collision. |
| Accessibility | 6 | Good labels, focus styles, landmark, and icon+text statuses; missing caption/scope/action-header semantics are confirmed structural gaps. |
| Motion | null | Not evaluated: the evidence is static and contains no interaction or motion recording. |
| Copy | 7 | Page copy is concise and plain; the mobile footer collision makes one important status line read as concatenated text. |

## Highest-value fixes

1. Eliminate the 360px page overflow and keep the theme control out of the table's content area.
2. Stack or wrap the table footer on narrow screens.
3. Add `<caption>`, `scope="col"`, and a meaningful action-column header.
4. Make the table's mobile overflow intentional and discoverable, or switch to a priority/card row treatment at the narrowest breakpoint.

**Overall status:** visually solid on desktop but not settled for mobile or full WCAG AA review; the four fixes above are the shortest path to a materially stronger screen without redesigning the established Gopura system.
