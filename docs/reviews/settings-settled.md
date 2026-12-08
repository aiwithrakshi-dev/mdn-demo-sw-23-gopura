<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Settings screen — settled independent re-audit

**Screen:** `/app/settings`

**Audit date:** 2026-12-04

**Evidence reviewed:**

- Supplied screen: `/home/ubuntu/gopura/docs/screenshots/settings.png` (1440 × 1000, dark)
- Matching captures: `docs/captures/app-settings-360-dark.png`, `app-settings-390-dark.png`, `app-settings-1024-dark.png`, and `app-settings-1440-dark.png`
- Previous review: `docs/reviews/settings.md`
- Design guidance: `DESIGN.md`
- Current implementation: `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, `client/src/App.tsx`, `client/src/index.css`, and `client/src/styles/tokens.css`
- Automated geometry record: `docs/UI_AUDIT.json`
- Required scoring and accessibility guidance: `workflow-score-to-target/SKILL.md` and `ux-accessibility-audit/SKILL.md`

**Scope and evidence boundary:** This is a read-only visual/source re-audit. No app code, capture, or runtime state was changed. The supplied 1440 × 1000 image is a loaded Settings view and supersedes the previous review's statement that the artifact only showed a loading spinner. The supplied image shows a save-capable owner/admin state; the corresponding generated captures show an analyst/read-only state, so the presence/absence of `Save changes` is treated as role data, not a visual regression. No live interaction, keyboard traversal, screen reader session, API call, or contrast-meter measurement was run.

## Scorecard

Scores use the requested 0–10 scale: 10 = best-in-class, 8 = polished with minor nits, 7 = good but a noticeable flaw, 6 = acceptable with visible rough edges. These are judgements from the evidence above, not a certification.

| Dimension | Score | Evidence-based rationale |
|---|---:|---|
| Layout | 8 | The desktop composition has a stable sidebar/top bar, clear page header, narrow section rail, and contained panel. The 360 capture collapses the sidebar and stacks the content correctly. |
| Alignment | 8 | Page heading, section rail, panel, labels, inputs, and primary action share a coherent grid. The mobile panel and controls keep consistent 16px insets. |
| Hierarchy | 8 | “Settings” is a clear page title, “Workspace details” is a clear panel title, and the active section is visually distinct. The semantic heading level is wrong in source (see findings), which prevents a higher score. |
| Typography | 8 | Bricolage/IBM Plex tokens, sentence case, readable labels, and concise descriptions match `DESIGN.md`. The 12px section labels and helper copy are legible in the captures. |
| Colour | 8 | Dark granite surfaces, hairlines, and turmeric active/primary states are consistent with the design tokens. No obvious text or control contrast failure is confirmed from the supplied images; a numeric contrast meter was not run. |
| Components | 7 | Inputs, tabs, panel, button, sidebar, banner, and theme control are visually coherent. The disabled plan field is visually too similar to the editable name field, and the mobile section rail is clipped/scrollable without a strong affordance. |
| Responsiveness | 6 | 390px and wider captures are composed cleanly, but at 360px the horizontal settings rail visibly clips after “Retention”; later sections are only available through horizontal scrolling. The automated record also reports a 360px overflow, although its only reported offending box is the fixed toolbar button and current CSS/capture place that button inside the viewport. |
| Accessibility | 7 | Labels are persistent, controls are native, focus rings are defined globally, the page has a skip link/main landmark, and the theme/menu icon buttons have labels. The settings section buttons expose `aria-current` but not tab semantics/`aria-selected`, and the panel heading skips from h1 to h3. |
| Motion | null | Not evaluated visually from static captures. Source evidence is positive: transitions are transform/opacity-oriented and `@media(prefers-reduced-motion:reduce)` collapses animation/transition durations and disables smooth scrolling. |
| Copy | 8 | “Manage your workspace, team and data boundaries.”, “Workspace details”, and the permission note are direct and understandable. The read-only plan could be represented as non-editable metadata rather than an input, but the wording itself is clear. |

## Confirmed findings

### Major — settings section rail is clipped at 360px

`app-settings-360-dark.png` visibly shows the horizontal section control row ending partway through the `Retention` item at the right edge. The current CSS intentionally changes `.settings-tabs` to `flex-direction:row; overflow:auto` below 640px, so `IP allowlist`, `Data`, and `Account` are not visible without horizontal scrolling. This is usable but not discoverable enough for a primary settings navigation. Fix by making the scroll affordance explicit (visible scrollbar or edge fade plus keyboard/scroll guidance), or replace the row with a labeled native select/menu at narrow widths; preserve a clear selected state and focus visibility.

### Major — subsection controls do not expose tab semantics

`Console.tsx` renders the seven settings section controls as plain `<button>` elements and adds `aria-current="true"` to the active one. These buttons switch the adjacent settings panel rather than navigate to a location. The source does not expose `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, or a `tabpanel` relationship. Assistive technology can identify buttons, but not reliably that they are a set of tabs or which panel is selected. Fix with a proper tab pattern (or a labeled navigation pattern if the product intentionally treats them as navigation), including selection, controlled panel, and keyboard behavior. This is a WCAG 2.1 AA semantic/relationship issue under 1.3.1 (Major: significant state/structure friction, not a total keyboard block).

### Minor — heading hierarchy skips h2

`PageHeader` supplies the page `h1` (“Settings”), while the active settings panel uses `<h3>` for “Workspace details” and the other section titles. There is no intervening `h2` in this screen. The visual hierarchy is understandable, but the source skips from h1 to h3, contrary to the audit guidance's heading hierarchy requirement and WCAG 2.1 1.3.1. Change the panel title to `h2` (and keep any lower-level headings beneath it) or add an intentional `h2` structure.

### Minor — read-only plan is styled like an editable field

The supplied 1440px capture presents “Workspace name” and “Current plan” as two visually similar dark input boxes. Source confirms that the plan control is `disabled`, but the shared input CSS gives disabled inputs no distinct visual treatment; only buttons have a generic disabled opacity rule. A user can infer the meaning from the label and inability to edit, but the read-only state is not immediately distinguishable from an editable field. Prefer plain text/metadata for the current plan, or add a clearly perceivable read-only/disabled treatment and, if needed, explanatory text. Do not rely on opacity alone for the state.

## Passed / strengths

- The loaded screen has a clear page title, concise description, stable desktop grid, and a single obvious turmeric primary action in the supplied owner/admin state.
- The 360 and 390 captures show the sidebar collapsing into a labeled menu button, the top bar becoming compact, the banner wrapping without truncating its message, and the content panel remaining within the viewport.
- `Field` wraps visible labels around the controls; this is stronger than placeholder-only labeling.
- The page uses native input/select/textarea/button controls and global `:focus-visible` rings for buttons, links, inputs, selects, textareas, and summaries.
- The theme toggle has an accessible label/title, and the mobile navigation trigger exposes `aria-label` and `aria-expanded`.
- Current source includes a skip link and `main id="main"`; the loaded settings route is no longer blocked by the stale previous-review loading evidence.
- The design tokens and implementation agree on dark granite surfaces, turmeric primary, hairlines, spacing, radii, and the specified display/UI type families.

## Evidence caveats and non-findings

- `docs/UI_AUDIT.json` records page horizontal overflow at 360px for both themes and reports a button box at left 336/right 380. This is an automated historical geometry result, not a confirmed current settings-content overflow: the current `.console-theme` uses `right:var(--s4)` and the current 360px screenshot shows the control inside the viewport. It should be re-run after the toolbar CSS fixes before treating it as a live defect.
- The matching 390px and all wider settings records report no page overflow. The only confirmed mobile Settings issue from the visible evidence is the clipped horizontally scrollable section rail at 360px.
- The film player, pending generated film, backend hardening, and any dead enabled film-player state are outside the `/app/settings` screen and were not scored or certified here.
- No claim of complete visual regression coverage or WCAG certification is made.

## Recommended fix order

1. Give the settings section control group a proper tab/select pattern and an explicit narrow-screen affordance; re-capture at 360px.
2. Correct the h1 → h2 heading hierarchy.
3. Distinguish the non-editable current plan from the editable workspace-name field.
4. Re-run the automated 360px geometry check after the toolbar fixes and perform a real keyboard/screen-reader pass before calling the screen AA-ready.
