<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Gateway keys — independent settled audit

**Screen:** `/app/keys`
**Audit date:** 2026-12-04
**Independent review:** Visual/code re-audit; no app changes made.
**Evidence:** `docs/screenshots/keys.png` (1440×1576), `docs/captures/app-keys-1440-dark.png` (1440×900), `docs/captures/app-keys-1280-dark.png`, `docs/captures/app-keys-360-dark.png` (360×1570), `docs/captures/app-keys-390-dark.png` (390×1023), `docs/UI_AUDIT.json`, `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/pages/Console.tsx`, and `client/src/components/GopuraUI.tsx`.
**Method:** Scores use the workflow-score-to-target anchors (10 = best-in-class; 8 = polished with minor nits; 6 = acceptable with visible rough edges). Accessibility findings use WCAG 2.1 AA as the target. Scores are judgements of the supplied evidence, not certification.

## Confirmed findings

1. **Major — the fixed theme toggle intrudes into the screen content at narrow widths and in the supplied tall desktop shot.** In `app-keys-360-dark.png` the floating sun control sits over the right side of the key-table area; in `app-keys-390-dark.png` it overlaps the right side of the MCP authentication panel; in `keys.png` it floats over a table row. The implementation confirms a fixed `right: var(--s4); bottom: var(--s4)` control with a higher stacking order (`.theme-toggle`, `z-index:35`), without reserving content space. Fix by moving theme switching into the top bar/sidebar, or reserve a safe bottom-right inset and keep the control outside cards/tables; recapture after the change.

2. **Major — the mobile key table hides the status, expiry, and action columns behind an unannounced horizontal scroll.** At 360px and 390px, only `Gateway key` and `Toolset` are fully visible; `Environment` is clipped and the remaining columns are off-screen. Source confirms the table is only wrapped in a generic `.table-wrap { overflow: auto }`, with no visible scroll cue or explanatory text. This is consistent with the design's contained-scroll rule, but it makes important state and revoke actions undiscoverable on first view. Fix with a visible “Swipe horizontally to see status, expiry and actions” cue (and an accessible label for the scroll region), or use a mobile stacked-row/card representation that keeps status and the row action visible.

3. **Minor — the action column has an empty table header.** `Console.tsx` renders the keys table's final header as `<th/>` while each body cell contains the `Revoke` action. Add a named `Actions` header with `scope="col"` (or an equivalent accessible label). This is a source-confirmed WCAG 2.1 1.3.1 table-structure issue, even though the visible desktop layout is understandable.

4. **Minor — the keys table has no caption or programmatic table context.** The route uses a semantic `<table>` but does not render a `<caption>`. Add a visually-hidden caption such as “Gateway keys for the current workspace,” retaining the visible `Gateway key` column label. This improves screen-reader orientation under WCAG 2.1 1.3.1; it is not a claim that the visible table is unusable.

5. **Evidence inconsistency to resolve — the aggregate 360px run records page overflow, but the current screenshot cannot fully establish the same defect.** `docs/UI_AUDIT.json` records `/app/keys` at 360px dark and light with `pageOverflow: true` and a button extending to `right: 380`, while the supplied 360px image visually shows the theme control within the captured canvas. Treat this as a stale/capture-state discrepancy after the temporary toolbar fixes, not as proof of a current page-wide overflow. Re-run the 360px geometry gate against the current source; retain the fixed-control finding above because the visual overlap itself is confirmed.

## What is working

- The supplied desktop screenshot shows a complete, coherent screen: workspace chrome, active `Gateway keys` navigation, clear `Gateway keys` heading, one primary `Create a key` action, write-only security notice, populated key table, and a separate MCP authentication panel.
- Hierarchy is strong: page title and description lead into the security notice, then the data table, then supporting authentication guidance.
- The dark granite/turmeric system is applied consistently. Statuses pair words with icons (`active`, `revoked`), and environment values are labelled rather than color-only.
- The table is genuinely semantic in source (`table`, `thead`, `tbody`, `th`, `td`), and row actions are text-labelled `Revoke` buttons rather than icon-only controls.
- `Button` and `Modal` use native button semantics/Radix dialog primitives, and the global stylesheet defines a visible `:focus-visible` ring. These source-level strengths do not substitute for a live keyboard/focus pass.
- The desktop table and authentication panel fit the available content width in the 1280px and 1440px captures; the documented geometry results for 390px, 768px, 1024px, 1280px, 1440px and 1920px report no page overflow.

## Scores

| Dimension | Score | Evidence basis |
|---|---:|---|
| Layout | 7.5 | Clear desktop grouping and spacing; fixed theme control overlaps content and the mobile table is not self-explanatory. |
| Alignment | 8 | Sidebar, top bar, content inset, notice, table and auth panel share a consistent grid. |
| Hierarchy | 8 | Heading → security notice → keys → authentication sequence is immediately legible. |
| Typography | 8 | Strong sentence-case hierarchy and readable IBM Plex/Bricolage pairing; mobile table labels are necessarily compressed. |
| Colour | 8 | Granite surfaces, hairlines, turmeric action, and word-plus-icon statuses are cohesive and appear readable in the supplied dark captures. No measured contrast failure is asserted. |
| Components | 7 | Reusable panels, badges, statuses and buttons are coherent; empty action header and floating toggle reduce polish. |
| Responsiveness | 6 | Desktop/intermediate widths are stable, but narrow screens conceal four table columns and the fixed control collides with content. |
| Accessibility | 6 | Semantic table, labelled buttons, native controls, dialog primitives and focus-ring CSS are positives; missing caption, empty action header, absent mobile scroll cue, and no live focus/keyboard verification remain. |
| Motion | null | Not evaluated: supplied evidence is static and contains no interaction or animation recording. |
| Copy | 8 | “Gateway keys,” write-only explanation, expiry labels, and authentication reference are concise and specific. |

## Verification limits

This is not a production functional certification or complete WCAG certification. The supplied evidence does not verify the create-key secret-once flow, revoke confirmation, focus order, keyboard operation, screen-reader announcements, reduced-motion behavior, empty state, error state, or light-theme parity. The current film-player and backend hardening notes are unrelated to this screen; no film-player issue is scored here.

**Bottom line:** the populated desktop keys screen is visually strong and substantially settled, but the fixed theme control and mobile table discovery are confirmed user-facing defects. Fix those first, then rerun the 360px geometry and keyboard/accessibility gates before calling the screen production-complete.
