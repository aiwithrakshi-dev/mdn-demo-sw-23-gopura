<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->

# Landing screen — settled independent re-audit

**Screen:** Public landing (`/`)

**Audit date:** 2026-12-04

**Audit mode:** Read-only independent review. No application files were changed.

**Evidence reviewed:**

- `/home/ubuntu/gopura/docs/screenshots/landing.png` — supplied dark landing capture, 1440 × 6793.
- `/home/ubuntu/gopura/docs/captures/home-1440-dark.png` — settled dark desktop capture, 1440 × 6793.
- `/home/ubuntu/gopura/docs/captures/home-1280-dark.png` — available 1280-labelled capture; the file itself is 1301 × 6793 and its audit metadata reports horizontal overflow.
- `/home/ubuntu/gopura/docs/captures/home-390-dark.png` — 390px dark capture, 390 × 9116.
- `/home/ubuntu/gopura/docs/captures/home-360-dark.png` — 360px dark capture, 360 × 9169.
- `/home/ubuntu/docs/UI_AUDIT.json` — landing entries for 360, 390, 768, 1024, 1280, 1440 and 1920 widths.
- `/home/ubuntu/gopura/DESIGN.md`, `/home/ubuntu/gopura/client/src/index.css`, `/home/ubuntu/gopura/client/src/styles/tokens.css`, `/home/ubuntu/gopura/client/src/pages/Landing.tsx`, `/home/ubuntu/gopura/client/src/components/FilmPlayer.tsx`, `/home/ubuntu/gopura/client/src/components/GopuraUI.tsx`.
- `/home/ubuntu/design-skills/plugins/website-dev-mengto-collection/skills/workflow-score-to-target/SKILL.md` and `/home/ubuntu/design-skills/plugins/website-dev-ux-product/skills/ux-accessibility-audit/SKILL.md`.

## Settled result

The earlier review's two central desktop findings are no longer confirmed by the current evidence. The supplied landing screenshot and the 1440/1280/390/360 captures show the gateway tower rendered, not broken-image alt text. The connector section shows ten named connector cards — GST, PAN, Pincode, IFSC, HSN, UPI, DigiLocker, Tally, IndiaMART and ONDC — with grouped counts (for example 3, 2, 3, 3, 2 tools in the first row), not the previously reported tool-ID catalogue or zero counts. The page's dark visual language, editorial hero split, spacing rhythm and responsive stacking are coherent in the captures reviewed.

## Confirmed findings

1. **Major — The enabled product-film control has no local media fallback in the current source tree.** `FilmPlayer.tsx` renders a live play button and chapter controls, then defaults the video to `/film/gopura-product-film-1080p.mp4` and captions to `/film/captions.en.vtt` when `/videos` does not supply assets. The current `client/public` tree contains the gateway image but no film, captions, or chapters files. `onError` only changes the state back to the poster; it does not show an error, transcript fallback, or disabled state. This leaves the hero's “Watch the product film” action and the whole “See Gopura in 2 minutes” section presenting a playback affordance that is not currently backed by a local asset. **Fix:** do not expose the play/chapter controls until the generated film and caption/chapter files are present, or provide a guaranteed `/videos` response plus an explicit unavailable/error state and transcript-first fallback. This is the requested dead-enabled-film flag; runtime playback was not executed.

2. **Minor/major accessibility semantics — The three Try a tool controls are styled as tabs but are plain buttons without tab semantics.** `Landing.tsx` renders `.tabs` with buttons and a visual `active` class, but there is no `role="tablist"`, `role="tab"`, `aria-selected`, or associated panel relationship. A keyboard user can activate them, but assistive technology is not told that the controls switch a tabbed panel, and the active state is visual-only. **Fix:** either implement the tabs pattern (`tablist`/`tab`/`tabpanel`, `aria-selected`, roving or logical keyboard behavior) or relabel them as a clearly grouped set of mode buttons with an exposed pressed state such as `aria-pressed`. Relevant WCAG: 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value.

3. **Minor — The contact copy says “WhatsApp Contact” while the adjacent number is wired to a telephone URL.** `Landing.tsx` renders `WhatsApp Contact: <a href="tel:+918861241984">…</a>`, while the separate `WhatsApp` component correctly uses the configured WhatsApp link. The number therefore does not have the action promised by its label. **Fix:** use the same WhatsApp URL for the number, or relabel the number as a phone contact and keep the WhatsApp action as a separate link.

4. **Audit-gap, not a confirmed current layout defect — The available 1280 evidence is stale/internally inconsistent.** `UI_AUDIT.json` records `/` at width 1280 as `pageOverflow: true` with failure `Page horizontal overflow`, while the current stylesheet contains a later audit fix (`.hero-art img{width:100%;max-width:100%}`) and the corresponding PNG is 1301px wide rather than 1280px. The 360px and 390px landing entries report no overflow, and 1440px/1920px entries also report no overflow. **Fix:** rerun the landing audit at an actual 1280 CSS viewport after the current hero fix; do not carry this stale result forward as a current responsive score failure without a fresh capture.

## What is now confirmed as working in reviewed evidence

- The hero gateway image is present in the supplied screenshot and the 1440/1280/390/360 dark captures. The source provides meaningful alt text and uses the project-owned `/images/gopura-gateway.webp` asset.
- The connector section now reads as a ten-connector overview and the visible cards expose grouped tool counts and Open data/Simulated badges.
- The dark Granite/turmeric palette, sentence-case section hierarchy, editorial hero split, hairline separators, restrained radii and card treatment match the design direction.
- The 360px and 390px dark captures show a stacked mobile layout with no page-overflow failure in `UI_AUDIT.json`; the mobile CSS also stacks hero actions, the Try a tool panel, story/developer sections, trust items and contact content.
- The source includes visible focus rings for buttons, links, inputs, selects, textareas and summaries; the hero image has alt text; the film video includes controls and caption/chapter track elements when playback is available; FAQ rows use native `details`/`summary`; and GSAP/Lenis are gated for reduced motion.
- No contrast ratio failure was asserted from the supplied evidence. Exact runtime contrast, focus traversal, screen-reader output, playback behavior, API loading/error states, theme switching and open FAQ states were not executed.

## Visual scores (0–10)

Anchors used: 10 = best-in-class; 8 = polished with minor nits; 7 = good with a noticeable flaw; 6 = acceptable with visible rough edges.

| Dimension | Score | Basis |
|---|---:|---|
| Layout | 8 | Strong section rhythm and clear editorial split in the settled desktop captures; film availability prevents a fully finished landing experience. |
| Alignment | 8 | Repeated wrap/grid edges, centered film, aligned card rows and consistent section boundaries are visible at 1440 and mobile widths. |
| Hierarchy | 8 | Hero, section eyebrows, headings, actions and card summaries create a clear scan path; the disabled/dead film affordance interrupts the intended walkthrough path. |
| Typography | 8 | Display/UI/mono roles are coherent and readable in the captures; small metadata and labels are intentionally compact but require runtime zoom/readability validation. |
| Colour | 8 | Granite/turmeric palette is restrained and coherent, with status colours paired to words/icons; no measured contrast failure was confirmed. |
| Components | 7 | Cards, buttons, film poster, FAQ and connector treatments are cohesive, but the enabled film controls lack a current asset and the Try a tool tabs lack proper semantics. |
| Responsiveness | 7 | 360px/390px captures and metadata show clean stacking/no overflow; the 1280 record is stale/inconsistent and needs a fresh exact-viewport rerun. |
| Accessibility | 7 | Good alt/focus/reduced-motion/native-details foundations, offset by the dead-enabled film path, non-semantic tabs, and the WhatsApp/telephone action mismatch. No WCAG certification is claimed. |
| Motion | 7 | Reduced-motion gates exist for GSAP and Lenis and CSS disables animation/transition motion; runtime timing, scroll behavior and playback state transitions were not executed. |
| Copy | 7 | The product proposition and section labels are concise and specific, and “Ten connectors” now matches the visible grouping; “Watch the product film” and “See Gopura in 2 minutes” currently overpromise while media is absent. |

**Unverified dimensions:** `null` / not evaluated. The audit does not infer element pixel measurements, runtime viewport geometry, contrast ratios, keyboard traversal, screen-reader output, film duration, or API response timing from the screenshots alone.

## Re-audit gates before calling landing production-settled

1. Generate and install the film plus English captions/chapters, or make the unavailable state explicit and transcript-first.
2. Correct the Try a tool tab semantics and the contact number URL/label mismatch.
3. Recapture and rerun the exact 1280 CSS viewport; replace the stale 1301px artefact and metadata entry.
4. Execute keyboard/focus, screen-reader, reduced-motion, film error/caption, API loading/error, theme and FAQ interaction checks. This report is an independent visual/source review, not a full WCAG or functional certification.
