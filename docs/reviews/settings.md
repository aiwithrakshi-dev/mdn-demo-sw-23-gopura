<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Settings screen audit

**Screen:** Settings (`/app/settings`)

**Evidence reviewed:** `/home/ubuntu/gopura/docs/screenshots/settings.png` (1440 × 1000), `/home/ubuntu/gopura/DESIGN.md`, `/home/ubuntu/gopura/client/src/index.css`, `/home/ubuntu/gopura/client/src/pages/Console.tsx`, `/home/ubuntu/gopura/client/src/components/GopuraUI.tsx`, and the app route/loading implementation.

**Audit status:** Incomplete / blocked by current evidence. The supplied screenshot does not show the settings screen. It shows the application-wide loading state: a spinner and “Loading your workspace…” on the dark canvas, with the theme toggle at bottom right. `Console.tsx` returns `<Loading />` while the bootstrap query is loading, before the settings markup is rendered. This is not a production-complete settings audit and no complete visual-regression or accessibility certification is made.

## Findings

1. **Blocking evidence gap — the settings UI is not rendered in the supplied capture.** The screenshot contains no sidebar, top bar, “Settings” heading, settings navigation, form fields, save action, or settings panel. Therefore hierarchy, spacing, alignment, typography, readability, overflow, responsive behavior, control states, and the settings-specific functional claims cannot be confirmed from this artifact. This should be re-audited from a loaded settings capture at the intended desktop and mobile viewports.

2. **Loading-state status semantics are not explicit.** The shared `Loading` component renders a bare `<div className="loading-state">` containing a spinner SVG and text; it has no `role="status"`, `aria-live`, or equivalent announcement semantics. The visible state is understandable to sighted users, but assistive technology is not explicitly given a status region while the settings view is blocked. This is a source-confirmed accessibility issue in the observed state, not a claim about untested screen-reader behavior.

3. **Settings section selection is visual-only in the source.** The settings selector is rendered as a row/column of plain `<button>` elements with a CSS `.active` class. The implementation does not expose tablist/tab semantics, `aria-selected`, or another current-section state attribute. Keyboard users can reach the buttons, but the selected settings section is not explicitly conveyed in the control semantics. This is source-confirmed; the visual result could not be checked because the screenshot remains on loading.

4. **Functional claims remain unverified.** The settings copy includes claims such as sensitive values being masked before storage, payload expiration behavior, workspace-only scope, and export/reset behavior. The static loading capture provides no evidence that these claims work at runtime, and this read-only pass did not execute settings interactions or API calls. They must remain un-certified until a loaded, interactive audit is available.

## Strengths

The captured loading state has a clear, concise visible message paired with a spinner and strong contrast against the dark background. The theme-toggle control is icon-only but has an `aria-label` and title in `App.tsx`. In the settings implementation, editable controls use the shared `Field` component, which wraps controls with visible labels, and the global stylesheet defines visible `:focus-visible` rings for buttons, links, inputs, selects, textareas, and summaries. The design guidance is also consistent with the implementation’s dark-by-default granite-and-turmeric direction and explicitly avoids claiming certification without evidence.

## Re-audit requirement

Capture `/app/settings` after bootstrap data has loaded, including the default Workspace section and each settings section at desktop and mobile widths. Verify the save, export, reset, sign-out, checkbox, select, textarea, and tab/section interactions with keyboard and assistive technology before closing this audit.
