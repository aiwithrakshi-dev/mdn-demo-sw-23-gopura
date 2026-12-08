<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
<!-- WhatsApp Contact: +91 8861 241984 -->

# Overview screen — independent settled audit

**Screen:** `/app` — Workspace overview
**Review mode:** Read-only independent re-audit; no application files modified.
**Primary evidence:** `docs/screenshots/overview.png` (1440 × 1564, dark, resolved dashboard).
**Supporting evidence:** `docs/captures/app-360-dark.png`, `docs/captures/app-1280-dark.png`, `docs/UI_AUDIT.json`, `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, and `client/src/App.tsx`.
**Benchmark:** the project’s Granite and turmeric specification in `DESIGN.md`; scores use the score-to-target anchors where 8 means polished with only minor nits.

## Evidence boundary

The supplied overview image is a resolved dashboard, not the loading fallback described in the older `docs/reviews/overview.md`. It visibly contains the sidebar, top bar, demo banner, KPI cards, time-series chart, most-used-tools panel, alert, recent-calls table, and next-step card. The old loading-only findings are therefore not carried forward as findings about this settled overview render.

The available 360px dark capture and `UI_AUDIT.json` are supporting historical evidence, not a fresh render of the current source. The audit record reports horizontal overflow at 360px, while the current CSS contains later “narrow-screen toolbar geometry” fixes. That responsive defect must be re-captured before it can be called fixed; it is scored conservatively below. The supplied screenshot does not provide reliable evidence for keyboard traversal, screen-reader output, or runtime motion timing.

## Confirmed findings

### Major — mobile next-step card collapses its copy into an unusably narrow column

In `docs/captures/app-360-dark.png`, the bottom “Your agent’s next step” card places the action button beside the copy while the mobile `.alert-inline` rule also wraps and adds `margin-left: var(--s8)` to the button. The result forces the heading and description into a very narrow vertical strip (`Your / agent’s / next / step` and nearly one word per line), while the button occupies a large share of the card width. This is a confirmed 360px visual/readability issue, not a claim about the 1440px layout. On mobile, stack the icon/content/action or let the button take a full-width row; remove the forced left margin and preserve a useful minimum width for the text block.

### Major — fixed theme control overlays dashboard content

The overview uses `.theme-toggle { position: fixed; right: var(--s4); bottom: var(--s4); z-index: 35; }`. In the supplied long overview capture and the 1280px supporting capture, the floating square theme control appears over the dashboard’s content rather than in a reserved toolbar slot. A fixed control at the viewport edge can obscure the chart/tool panel or table while the user scrolls. Move the theme control into the top bar, or reserve a non-overlapping safe area and verify it at the supported viewport heights.

### Major — the chart has no non-visual data alternative and differentiates series by colour

`UsageChart` renders a Recharts SVG with “Calls” and “Errors” represented by two similarly styled lines/areas and a colour-only legend. There is no text summary, accessible chart label/data table, or non-colour line treatment in the current source. A screen-reader user cannot obtain the time-series values from the overview, and users who cannot distinguish the colours cannot reliably separate the series. Add an accessible name plus a concise text summary or data table, and pair colour with a dash pattern, point marker, or direct series labels. This maps to WCAG 2.1 **1.3.1 Info and Relationships** and **1.4.1 Use of Color**; severity is Major because it removes meaningful chart information for some users.

### Minor — recent-calls action column has an empty header

`CallTable` ends its header row with `<th/>` for the “view call” chevron column. The row action has an accessible label (`View call …`), but the table’s final column has no header/name in the source. Give the column a scoped header such as `<th scope="col"><span className="sr-only">Open</span></th>` (or an equivalent visually-hidden label). This is a source-confirmed semantics issue under WCAG 2.1 **1.3.1 Info and Relationships**; it does not make the table visually unreadable.

### Verification gate — the recorded 360px overflow is not yet proven fixed

`docs/UI_AUDIT.json` records `/app` at 360 × 740 dark with `pageOverflow: true` and an empty button bounding box extending from `left: 336` to `right: 380`; the same record passes at 390px and larger widths. The current `index.css` has a later toolbar-fix block, so this is stale supporting evidence rather than a current-source assertion. Re-run the 360px dark capture and geometry check before declaring responsive behavior settled. Do not treat the 390px+ passes as proof for 360px.

## What is working

- The supplied desktop render has a clear product-dashboard hierarchy: navigation and workspace context first, page title and time control second, KPIs third, then trend/ranking, alert, recent calls, and next action.
- Desktop alignment is consistent: the content column begins after the 232px console rail, the KPI cards share a row, and the chart/ranking pair shares a common top and bottom edge.
- The component language is coherent: dark stone surfaces, subtle hairlines, restrained radii, one turmeric primary action, and consistent panel headers.
- The dark token palette is not a confirmed contrast problem. Calculated source-token ratios are approximately 7.56:1 for `--ink-2` on `--bg`, 7.01:1 on `--surface`, and 6.37:1 on `--surface-2`; primary/link/status colours also exceed AA for the sampled dark surfaces.
- The source provides a `main#main`, labelled workspace/environment controls, labelled icon buttons, visible `:focus-visible` rules, semantic tables, status text plus icons, and reduced-motion CSS. These are source-confirmed strengths, not a substitute for a keyboard or assistive-technology run.
- The static evidence shows no need to invent a motion defect. `UsageChart` disables chart animation and the trace animation checks `prefers-reduced-motion`; runtime motion timing was not evaluated from this static review.

## Scores

| Dimension | Score | Evidence basis |
|---|---:|---|
| Layout | 8/10 | Strong desktop grouping and sequence; mobile next-step card is a confirmed exception. |
| Alignment | 8/10 | Desktop rails, cards, chart, table, and actions align consistently. |
| Hierarchy | 8/10 | Page title/KPIs/trend/table progression is clear; no major desktop hierarchy break observed. |
| Typography | 7/10 | Desktop type is coherent, but compact labels/table metadata and the 360px card wrap reduce readability. |
| Colour | 9/10 | Granite/turmeric palette is restrained and token contrast is strong; chart series still rely on colour distinction. |
| Components | 8/10 | Panels, badges, status pills, buttons, and table treatment are consistent; fixed theme control intrudes on content. |
| Responsiveness | 6/10 | The 360px historical capture fails geometry checks and visibly collapses one card; later CSS fixes are not freshly verified. |
| Accessibility | 7/10 | Good landmarks, labels, focus CSS, semantic table, and status text in source; chart alternative/colour-only series and empty table header remain. This is not a full WCAG certification. |
| Motion | null | Not evaluated from a static capture; source indicates reduced-motion handling and disabled chart animation. |
| Copy | 8/10 | Dashboard labels and next actions are direct and product-specific; mobile wrapping makes one otherwise-clear message hard to scan. |

## Bottom line

The resolved desktop overview is visually solid and substantially more complete than the prior loading-only evidence allowed it to be. The highest-value confirmed fixes are: make the mobile next-step card stack cleanly, stop the fixed theme control from covering dashboard content, and provide a non-colour accessible representation of the chart. Re-capture 360px after the existing toolbar CSS changes before treating responsiveness as settled.
