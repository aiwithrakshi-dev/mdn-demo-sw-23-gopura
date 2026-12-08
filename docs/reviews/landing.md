<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Landing screen audit

**Screen:** Public landing (`/`)

**Evidence reviewed:** `/home/ubuntu/gopura/docs/screenshots/landing.png` (1440 × 7733), `/home/ubuntu/gopura/DESIGN.md`, `/home/ubuntu/gopura/client/src/index.css`, `/home/ubuntu/gopura/client/src/styles/tokens.css`, `/home/ubuntu/gopura/client/src/pages/Landing.tsx`, `/home/ubuntu/gopura/client/src/components/FilmPlayer.tsx`, `/home/ubuntu/gopura/client/src/components/GopuraUI.tsx`, and `/home/ubuntu/gopura/client/src/lib/api.ts`

**Audit mode:** Read-only screenshot/source review; no application files changed.

**Audit status:** Incomplete / current evidence only. The supplied capture is a desktop landing render, but the current connector/tool data is visibly inconsistent with the intended expanded seed shape. The expanded seed may still be in flight. This is not a production-complete visual-regression, responsive, accessibility, functional, or WCAG certification.

## Findings

1. **The hero gateway asset is visibly broken.** In the supplied screenshot, the right half of the hero renders a broken-image icon followed by the image alt text, `Five-tier granite gateway tower with a warm arched doorway for agents' calls`, instead of the gateway tower. `Landing.tsx` points the hero image at `/manus-storage/public/async-images/bjngFm6mnCGUA1sokF6GMK/image-1.webp` and does not provide a rendered fallback. This removes the intended right-side visual focal point and leaves the hero composition visibly incomplete. The overlaid `Gateway online` and `Authenticated. Scoped. Logged.` labels remain visible beside the failed asset, so the hero reads as a missing-artifact state rather than a finished editorial split.

2. **The connector section currently presents tool records as connector cards and reports zero tools.** The section heading says `Ten connectors. One gateway.`, but the screenshot shows cards named `gst_validate_gstin`, `gst_search_taxpayer`, `pincode_lookup`, `upi_create_payment_link`, `ondc_search_catalog`, and similar tool-level identifiers. Every visible card also shows `0 tools`. This does not match the intended connector summary hierarchy or the source’s `ConnectorGrid` contract, which expects connector items with grouped `tools` and a meaningful tool count. This is confirmed current-render evidence, not an inference about the final seed: the data shape should be rechecked after the expanded seed/API has settled before treating the landing screen as production-complete.

3. **The visible connector-grid state makes the section substantially denser than its copy promises.** Because tool-level entries are rendered as a long five-column grid under a ten-connector heading, the section reads as an ungrouped catalogue rather than a concise overview of ten business connectors. The screenshot shows repeated cards across many rows before the next section, with no connector grouping or summary labels visible. This is a confirmed hierarchy/content-presentation issue in the supplied capture; do not assume it will remain after the seed/data normalization is complete.

## Strengths observed

- The visible page follows the documented Granite and turmeric direction: dark stone-like surfaces, restrained hairlines, turmeric primary actions, sentence-case headings, and no decorative gradients or glass treatment.
- The hero copy has a clear focal hierarchy, a single primary action (`Try the demo`), and a useful secondary action (`Watch the product film`). The trust statements are concise and the navigation exposes Connectors, Documentation, Status, sign-in, and demo entry points.
- The film poster, try-tool panel, pipeline preview, code sample, FAQ rows, final CTA, WhatsApp contact, and footer are visually aligned to the same tokenized system. The screenshot shows no confirmed clipping, overlap, or horizontal overflow at the captured 1440px width.
- Simulation and open-data states are visibly labelled in the connector cards, and the landing copy explicitly states that UPI links are simulated and no money moves. This is consistent with the design requirement not to manufacture proof.
- Source review confirms visible focus-ring CSS for interactive elements, explicit labels/ARIA for the hero image, film poster, theme toggle, mobile menu, and WhatsApp links, plus reduced-motion gating for the GSAP/Lenis motion path. These source strengths do not certify runtime keyboard, screen-reader, or reduced-motion behavior.

## Evidence boundary and re-audit requirement

Only the supplied desktop screenshot was reviewed. Mobile layout, keyboard/focus traversal, open FAQ states, film playback/captions, try-tool request/error/success states, loading/disabled states, theme switching, image fallback behavior after network failure, and API-backed connector data were not executed. The current screenshot includes enough visible content to record the broken hero asset and the connector/tool mismatch, but the expanded seed may still be in flight. Capture a settled landing page after the catalog seed/API response is stable, with the hero asset available, then re-audit the connector grouping, counts, responsive breakpoints, and interactive states before marking production audit complete. No complete visual-regression or WCAG certification is made.
