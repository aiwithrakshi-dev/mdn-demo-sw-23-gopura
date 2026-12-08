<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Usage screen — settled independent audit

- **Screen:** Usage & statements (`/app/usage`)
- **Audit date:** 2026-12-04
- **Audit mode:** Read-only independent re-audit; no app or source changes made.
- **Evidence:** `docs/screenshots/usage.png` (1440 × 2321), `docs/captures/app-usage-360-dark.png`, `app-usage-390-dark.png`, `app-usage-768-dark.png`, `app-usage-1024-dark.png`, `app-usage-1280-dark.png`, `app-usage-1440-light.png`, `docs/UI_AUDIT.json`, `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/pages/Console.tsx`, and `client/src/components/GopuraUI.tsx`.
- **Important status:** The supplied screenshot is a populated Usage & statements screen, not the loading fallback described in the previous `usage.md`. The current film-player state is not relevant to this route; the product film remains gated elsewhere and is not scored here.

## Confirmed findings

1. **[Major · responsive] The 360px Usage capture has a documented page-level horizontal overflow.** `docs/UI_AUDIT.json` records `/app/usage` at 360px in both themes with `pageOverflow: true`, an empty `BUTTON` extending from `left: 336` to `right: 380`, and failures for both “Page horizontal overflow” and “Elements outside viewport.” This is a confirmed geometry failure at the narrowest audited width, even though 390px, 768px, 1024px, 1280px, 1440px, and 1920px records pass. **Fix:** identify the empty fixed toolbar/control that extends past the viewport, constrain its containing box and right offset at ≤360px, then rerun the 360px dark and light geometry checks.

2. **[Minor · responsive/data presentation] The 360px dark capture visibly clips the right side of the Usage by tool table’s Units column in the initial viewport.** The table is inside `.table-wrap { overflow: auto }`, so the data can be reached by horizontal scrolling, but the initial view cuts values and provides no visible scroll cue or alternate compact presentation. The 390px capture is readable, so this is a narrow-width usability issue rather than a claim that the table is broken at every mobile width. **Fix:** at ≤360px, use a stacked row/card representation or a deliberate scroll affordance with the first column pinned; keep numeric values fully legible without relying on an undiscoverable gesture.

3. **[Minor · layout] On the 1440px desktop capture, the Workspace usage statement card stretches to the height of the much longer Usage by tool table, leaving a large unused blank region.** This follows from the two-column `.detail-grid` and the statement card’s flex footer (`margin-top: auto`); the action row sits at the bottom while the card body is otherwise empty. The resulting right column looks visually unfinished beside the dense left table. **Fix:** let the statement card size to its content and align it to the start of the grid, or add a genuinely useful summary/metadata block that earns the available height; do not use a stretched empty panel as the balancing mechanism.

4. **[Major · accessibility] The Units over time chart has no programmatic accessible name or text alternative.** `UsageChart` renders a Recharts `AreaChart` with axes, tooltip, and an area, but the chart wrapper/SVG has no `aria-label`, `aria-labelledby`, `<title>`, or hidden data summary. The visual heading “Units over time” is not associated with the chart as an accessible name, and the tooltip is not an equivalent non-pointer summary. **Fix:** associate the chart with a visible heading via `aria-labelledby`, add an accessible summary of the date range and values, or provide a visually-hidden data table/list that exposes the same units-by-day information. This is a confirmed source issue under WCAG 2.1 AA 1.1.1 and 1.3.1.

5. **[Major · accessibility] The Usage by tool data table has no `<caption>` and its header cells do not declare `scope`.** The Usage branch renders `<table className="data-table">` with `<th>Tool</th>`, `<th>Calls</th>`, and `<th>Units</th>`, but no caption and no `scope="col"`. The table is visually understandable, but its purpose and header relationships are less robust for assistive technology. **Fix:** add a concise caption such as “Recorded calls and units by tool” and `scope="col"` to each column header (or equivalent header associations for a more complex table). This is a confirmed source issue under WCAG 2.1 AA 1.3.1.

6. **[Minor · copy/data consistency] The Payload retention KPI contains a latent source-level mismatch.** Its value is dynamic (`data?.settings?.retentionDays || 7`), while the supporting copy is hard-coded to “Metadata retained for 90 days.” The supplied capture currently shows 90 in both places, so the mismatch is not visible in this particular state; it will become contradictory when the setting is changed to 7, 14, or 30 days. **Fix:** derive both the value and supporting sentence from the same retention-days value, and use wording that distinguishes payload retention from metadata retention if those are intentionally different policies.

7. **[Minor · typography/accessibility] The project’s global body token is 15px (`--text-body: 15px`), with extensive 12px label and table metadata text.** This is consistent with the project’s `DESIGN.md` specification, but it falls below the accessibility skill’s 16px base-body guideline and makes the already dense tool table harder to scan. This is not asserted as an automatic WCAG AA failure from the screenshot alone. **Fix:** consider 16px body text for ordinary UI copy and reserve 12px mono labels for genuinely secondary metadata; validate the result against the existing desktop density target.

## Strengths confirmed by the evidence

- The populated page has a clear, consistent structure: page title and description, export action, four KPI cards, a full-width chart, then a data table paired with a statement card.
- The desktop grid aligns its major left edges and uses the project’s granite surfaces, hairlines, turmeric accent, and restrained radii consistently. The 1440px supplied capture is visually coherent and substantially more useful than the stale loading-state review.
- The 390px capture shows the intended mobile stacking: two-column KPI cards, a full-width chart, a readable table region, and the statement card below it. The 390px and larger automated records report no page overflow.
- Export/download actions are text-labelled, the table uses a real `<table>`, and controls inherit the project’s visible `:focus-visible` rule. The global reduced-motion rule is present, but motion itself was not independently evaluated from these static captures.

## Scores

Scores use the requested 0–10 scale: 10 = best-in-class, 8 = polished with minor nits, 7 = good with a noticeable flaw, 6 = acceptable with visible rough edges. Scores are judgements from the listed captures and source evidence, not a WCAG certification.

| Dimension | Score | Evidence basis |
|---|---:|---|
| Layout | 8 | Strong desktop grouping and a clear sequence; statement card stretch is the main visible defect. |
| Alignment | 8 | Major edges and grid columns align consistently in the supplied desktop capture. |
| Hierarchy | 8 | Page title, KPIs, chart, table, and statement card read in a sensible order. |
| Typography | 7 | Display hierarchy is clear, but dense 12px/mono metadata and 15px body copy reduce scan comfort. |
| Colour | 8 | Granite/turmeric system is restrained and coherent in dark and light captures; tiny secondary text remains visually quiet. |
| Components | 8 | Cards, panels, tags, buttons, chart, and table form a consistent system; the statement card lacks enough content for its stretched height. |
| Responsiveness | 7 | 390px and larger captures pass, but 360px has documented page overflow and visible table clipping. |
| Accessibility | 5 | Focusable controls and real table markup help, but chart semantics and table caption/header associations are missing; no full keyboard or screen-reader run was performed. |
| Motion | null | Not evaluated from static screenshots; source contains reduced-motion rules and the chart disables animation, but interactive motion was not tested. |
| Copy | 7 | Page wording is direct and product-specific; the retention copy can contradict its dynamic value, and “no payment collected” is repeated across the page. |

## Not evaluated / not claimed

I did not certify keyboard order, focus traversal, contrast ratios by computed pixel sampling, tooltip keyboard behavior, browser download headers for PDF/CSV, backend statement correctness, live API state, or any interaction/motion behavior. Those dimensions remain unverified rather than being rounded into a score. The film player is not generated and remains gated elsewhere; that does not block this Usage screen’s visual audit.
