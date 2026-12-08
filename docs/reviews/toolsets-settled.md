<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Toolsets — independent settled audit

**Screen:** Workspace → Toolsets (`/app/toolsets`)
**Date:** 2026-12-04
**Audit mode:** Read-only independent visual/source review. No application files were changed.
**Benchmark:** The supplied Granite and turmeric console direction in `DESIGN.md`, scored against the workflow-score-to-target anchors (10 = best-in-class, 8 = polished with minor nits, 6 = usable with visible rough edges).

## Evidence reviewed

- Primary supplied capture: `docs/screenshots/toolsets.png` — populated 1440 × 1810 full-page capture.
- Route captures: `docs/captures/app-toolsets-1440-dark.png` (1440 × 900), `docs/captures/app-toolsets-360-dark.png` (360 × 4007), and the alternate `docs/captures/app-toolsets-2-360-dark.png` (380 × 1428).
- `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/pages/Console.tsx`, `client/src/components/GopuraUI.tsx`, `client/src/App.tsx`, and the Toolsets seed in `server/gopura/api.ts`.
- `docs/UI_AUDIT.json` was used only as context for the automated-audit boundary; it does not contain a Toolsets-specific result.

The supplied full-page capture and the route captures are not the same data state. The primary capture shows ten cards with repeated `Invoice checker`, `Sales desk`, and `Books` records plus one `Audit Fixture Toolset`; the current seed source defines the canonical Navya set as three toolsets (`Invoice checker`, `Sales desk`, `Books`). I treat that discrepancy as a confirmed evidence/data-state issue, not as proof of a backend defect.

## Confirmed findings

### 1. Duplicate-looking toolset records make the primary screen read as test data rather than a trustworthy workspace list — Major product/data-quality issue
`docs/screenshots/toolsets.png` visibly repeats the same names and endpoints: `Invoice checker` appears four times, `Sales desk` three times, and `Books` three times. The source seed defines one canonical record per those three names, so the supplied primary capture and current source-backed route capture are inconsistent. Inspect the capture fixture/workspace response and either remove duplicate records, give each intentional variant a unique name/description, or label the screen as a fixture state before using this capture as a release reference.

### 2. The fixed theme toggle can sit on top of Toolsets content — Minor visual/operability issue
`App.tsx` renders the theme button globally, and `index.css` fixes `.theme-toggle`/`.console-theme` to the bottom-right with `z-index:35`. In the mobile Toolsets capture it appears inside the card content area rather than in a reserved control zone; the desktop capture also places it over the page’s lower-right content region. Reserve bottom-right safe space for the control or move it into the console top bar/sidebar so it never obscures an endpoint, tag, or card action.

### 3. Repeated card actions are not uniquely named to assistive technology — Minor accessibility issue
Every card renders the same link name, `Configure toolset`, and every copy control exposes the same `aria-label`, `Copy` (`Console.tsx` and `GopuraUI.tsx`). The visual card heading supplies context, but a screen-reader links/buttons list still receives indistinguishable action names. Use contextual names such as `Configure Invoice checker toolset` and `Copy Invoice checker endpoint`, or programmatically associate each action with its card heading. This is a WCAG 2.4.4 link-purpose improvement and should also be applied to the repeated copy buttons.

### 4. Card headings skip from the page `h1` to `h3` — Minor semantic accessibility issue
`PageHeader` renders `Toolsets` as `h1`, while each `resource-card` title is rendered as `h3`; there is no `h2` for the collection. Change card titles to `h2` (or add a meaningful `h2` collection heading and retain `h3`) so the document outline reflects the visible hierarchy. This is a WCAG 1.3.1 structure/semantics issue, not a claim that the visual hierarchy is unreadable.

### 5. Compact tool tags hide operation identity by truncating every name to its first token — Minor copy/information issue
The card source renders `n.split('_')[0]`, so multiple tools collapse to repeated chips such as `gst`, `upi`, `digilocker`, and `tally`. The screenshots confirm that these chips repeat within individual cards and do not identify which operations are included. Keep the compact treatment, but render unique connector labels with a count, or expose full operation names in a tooltip/accessible label; do not imply that four identical chips are four distinguishable tools.

### 6. The product film remains enabled outside this screen while its media files are absent — Release caveat, not a Toolsets visual defect
Toolsets does not render a film player, so this is not included in the Toolsets visual scores. However, `Landing.tsx` still imports/renders `FilmPlayer`, whose default source is `/film/gopura-product-film-1080p.mp4` with `/film/captions.en.vtt` and `/film/chapters.vtt`; no corresponding MP4/WebM/VTT assets exist in the repository. Keep the film section and “Watch the product film” CTA disabled or gated until the generated film and captions pass the full gates; otherwise the enabled player is a dead interaction.

## Confirmed strengths / passed checks

- Desktop layout is a clear three-column card grid with consistent card edges, gutters, endpoint blocks, and footer action rows in the route capture.
- The supplied 360px dark Toolsets capture collapses the grid to one column; visible cards remain contained, and no horizontal clipping is visible in the capture. This supports a good responsive score, but it is not a substitute for live keyboard/touch testing.
- The sidebar, top bar, demo banner, page title, description, primary build action (when the role can edit), card count tags, endpoint block, configure action, and copy action form a coherent console hierarchy.
- The dark token contrast is strong in the tested theme: `--ink-2` against `--surface` is approximately 7.01:1 and against `--surface-2` approximately 6.37:1; primary turmeric against the dark surface is approximately 9.56:1. No confirmed dark-theme text contrast failure was found from the supplied tokens.
- The global focus-visible rule is present in `index.css`, and the Toolsets actions are native links/buttons rather than click-only noninteractive containers.
- No motion score is asserted: the supplied evidence is static, and Toolsets itself has no captured transition/interaction sequence to judge. Reduced-motion CSS exists globally, but that does not prove the screen’s runtime motion quality.

## Scores

| Dimension | Score | Basis |
|---|---:|---|
| Layout | 8.0 | Strong desktop grid and contained mobile stack; repeated data state weakens the page as a workspace list. |
| Alignment | 8.5 | Sidebar, top bar, content inset, card edges, and footer rows align consistently in the captures. |
| Hierarchy | 7.5 | Page title and card structure are clear, but repeated records and repetitive connector chips reduce scanability. |
| Typography | 8.0 | Display/UI/mono roles are coherent and readable; card metadata is intentionally compact. |
| Colour | 8.5 | Granite/turmeric palette is restrained and contrast is strong in the dark evidence. |
| Components | 8.0 | Cards, tags, endpoint blocks, and actions are consistent; fixed theme control is misplaced over content. |
| Responsiveness | 8.5 | The 360px route capture visibly uses a single-column layout without clipping; live interaction and other widths were not re-run. |
| Accessibility | 6.5 | Focus styling and native controls are present, but repeated accessible names and the h1→h3 skip remain. |
| Motion | null | Not evaluated from static captures; no interaction recording was supplied. |
| Copy | 6.5 | The page promise is concise, but repeated card content and first-token-only tool chips obscure distinct tool identity. |

**Unverified dimensions:** runtime motion timing, keyboard traversal order, screen-reader announcement behavior, touch target testing, and live light-theme rendering were not evaluated from these read-only artifacts and are intentionally not scored as confirmed successes.

## Bottom line

The Toolsets composition is visually solid and responsive in the supplied route captures, but the primary full-page capture is not release-trustworthy until its duplicate-looking data state is resolved. The highest-value fixes are to clean or label the fixture records, remove the bottom-right overlay collision, make repeated actions uniquely accessible, and preserve full tool identity in the compact tags. WCAG AA should not be certified from this review alone.
