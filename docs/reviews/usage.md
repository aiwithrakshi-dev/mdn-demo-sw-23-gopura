<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Usage screen audit

- **Screen:** Usage & statements (`/app/usage`)
- **Evidence reviewed:** `docs/screenshots/usage.png`, `DESIGN.md`, `client/src/index.css`, `client/src/styles/tokens.css`, `client/src/App.tsx`, `client/src/pages/Console.tsx`, and `client/src/components/GopuraUI.tsx`.
- **Audit status:** **Provisional; not production-complete.** The supplied screenshot captures the workspace-loading fallback while the expanded seed/data work is still in flight. It does not show the rendered Usage & statements page, so the usage page's KPI hierarchy, chart, tables, statement cards, controls, responsive behavior, overflow, or data/functional claims remain unverified.

## Confirmed findings

1. **Audit blocker — the supplied capture is not the Usage screen.** The screenshot shows only `Loading your workspace…` and the theme toggle. In the source, `Console` returns the shared `Loading` component while `/bootstrap` is loading, before the console shell and the `segment === 'usage'` branch render. This is valid evidence of the current boot state, but it is not evidence that the Usage & statements screen is visually or functionally complete.

2. **The full-page loading state is top-biased rather than viewport-centered.** `.loading-state` has `min-height: 300px` and centers its contents only within that block; it does not establish a viewport-height loading region. In the supplied 1000-pixel-tall capture, the message sits near the upper portion of the viewport with a large unused area below. That makes the waiting state feel detached from the screen and gives no clear indication that the application is still actively booting.

3. **The loading status has no explicit status semantics.** `Loading()` renders a plain `<div className="loading-state">` with a `Loader2` SVG and a `<span>Loading your workspace…</span>`. There is no `role="status"`, `aria-live`, or equivalent announcement hook, and the decorative spinner is not marked `aria-hidden`. The source therefore does not provide a confirmed accessible status pattern for assistive technology during boot.

4. **The boot fallback has no visible recovery affordance.** The loading component contains only the spinner and message; unlike `ErrorState`, it has no retry or diagnostic action. If the bootstrap request stays pending, the captured state gives the user no actionable recovery path. This is a source-confirmed limitation of the current loading state, not a claim that the request is currently hung.

## Strengths

The visible fallback follows the project's dark granite default: the background uses the `--bg` token and the copy uses the shared secondary-ink treatment. The spinner and message are presented as one compact group, and the copy is specific about what is loading rather than using a generic blank skeleton. The only visible control, the theme toggle, has an explicit `aria-label` and title in `App.tsx`, while the global CSS supplies a visible `:focus-visible` ring. The stylesheet also includes a reduced-motion media rule that shortens the spinner animation and transitions for users who request reduced motion. No decorative gradients, glass effects, provider logos, or other design-slop patterns are visible in this capture.

## Unverified checks

Because the screenshot never reaches the Usage & statements route, this audit does **not** certify the usage page's hierarchy, spacing, alignment, typography, chart readability, table containment, export behavior, statement wording, mobile layout, light theme, keyboard flow, or seeded-data correctness. A fresh screenshot after bootstrap/seed completion is required before calling this screen audit complete.
