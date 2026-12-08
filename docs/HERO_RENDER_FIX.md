<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gopura hero renderer correction

**Status: focused correction PASS, 4 December 2026.** The screenshot-reported near-black live 3D tower and malformed doorway were reproduced in the actual managed Preview on a normal-motion, WebGL-capable desktop with an 8 GB device-memory hint. A successful Canvas mount in the earlier startup audit had not established visual quality.

## What changed

The existing panel token was too dark for physically lit stone. The model now uses the existing secondary-ink token as matte granite, with neutral ambient and hemisphere fill and the original warm turmeric key light. No new hard-coded colors or gradients were introduced.

The old centered doorway penetrated the floor and used overlapping filled faces. Its replacement is a concave, extruded U-shaped arch with a floor-relative base, separated inset, and no coplanar gold face. The opening and both legs remain visible in the reviewed neutral and tilted views.

Inbound packets were largely hidden behind opaque tiers. Eight instanced cubes now form a visible trail in front of the doorway. Duplicated stray stop packets were removed and the remaining blue packets aligned with the rate line. The inbound trail is shortened so it stays above the route caption in the reviewed tilted view.

Three materials previously retained resolved dark colors after the real application switched its root `.light` class. The renderer now observes that class and refreshes background, material, fill-light and shadow tokens together; the unused ThemeContext was not treated as the runtime source.

The floor and contact shadow were at different world heights. They now share the model-base coordinate. Native review then caught a remaining black/gray rectangular floor artifact: the background-matched unlit floor still underwent tone mapping. Disabling tone mapping on that floor removes the rectangle while preserving contact shadows. The floor remains outside the tilted model group.

## Actual Preview evidence

All **8 focused functional scenarios passed**: high-capability dark WebGL desktop; live switch to light; pointer tilt; 360 px phone; reduced motion; unavailable WebGL; 4 GB device memory; and Save-Data. The auditor checks Canvas versus fallback selection, theme/background synchronization, horizontal overflow and page errors. It is not an automatic aesthetic certificate.

Native visual review separately approved the dark/light/tilted tower and doorway, ground blending, and route-caption clearance. The unchanged supplied WebP remains readable in the reviewed phone and restricted-device fallback frames. R3F, lazy loading, demand rendering, DPR 1–1.5, limited pointer tilt, offscreen gating and isolated failure recovery are retained; the landing was not converted to static-only imagery.

- Functional results and native review: `hero-fix/after.json`
- Reproduced baseline: `hero-fix/before.json` and `before-desktop-dark.png`
- Independent diagnosis: `hero-fix/TECHNICAL_REVIEW.md`
- Final source checks: `hero-fix/SOURCE_CHECKS.txt`
- Unchanged tutorial fingerprints: `hero-fix/TUTORIAL_UNCHANGED.json`

### Corrected dark scene

![Actual Preview dark WebGL hero](hero-fix/after-desktop-dark.png)

### Corrected light scene

![Actual Preview light WebGL hero](hero-fix/after-desktop-light.png)

### Tilt and phone

![Actual Preview tilted WebGL hero](hero-fix/after-desktop-tilt.png)

![Actual Preview phone fallback](hero-fix/after-phone.png)

## Source and tutorial checks

The final affected run passed TypeScript, **32/32 Vitest tests**, limited design lint, the **181-file source-credit check**, production build and Git whitespace checks. The build still reports large dependency chunks; neither its success nor this correction closes the original 200 KB lazy-3D graph/performance gate.

All **23 approved tutorial artifact fingerprints** match their existing byte counts and SHA-256 values. No narration, video, captions, registration or tutorial storage object was replaced by the hero correction. The delivered 13-chapter, approximately 7m48s narrated developer tutorial remains available through Watch the tutorial and Guides, with its prior technical/playback evidence unchanged.

## Release boundary and next step

This closes only the screenshot-reported hero correction. Full Section 15/16 UI and feature acceptance, rate/throughput and other release requirements remain open in `RELEASE_GATES.md`, `FEATURE_AUDIT_REPORT.md` and `CORRECTION_HANDOFF.md`. The required original 100–130-second production film is still gated; the longer tutorial does not substitute for it. This renderer version is saved as a checkpoint, not published or certified production-ready.

Refresh the task's Preview to inspect the corrected renderer. Continue the exact outstanding work in `HANDOFF.md`, complete all original UI/feature gates, then produce the original product film and validate a published release.

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

WhatsApp Contact: +91 8861 241984
