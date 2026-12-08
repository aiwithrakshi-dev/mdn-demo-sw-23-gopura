<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gateway scene implementation

`client/src/components/GatewayScene.tsx` is a route-agnostic, default-exported React component for the Section 6 gateway-tower treatment. It is intentionally not mounted on a route in this change; the parent integration can choose only the landing, authentication side panel, or onboarding finish contexts permitted by the specification.

## Geometry and visual language

The scene is a genuine React Three Fiber scene, not an image or logo treatment:

- Five narrowing, low-poly granite tiers are built from the documented `@react-three/drei/core/RoundedBox.js` submodule with restrained bevels.
- The doorway is an extruded arch mesh built from `three.Shape` and `three.ExtrudeGeometry`. A warm emissive arch and a darker inset create the gateway opening without importing a model.
- Ten neutral connector tiles sit in an arc behind the gateway. They are deliberately geometry-only and carry no provider logos or external assets.
- Instanced turmeric packets travel through the arch toward the connector arc. Three packets are placed beyond a thin blue `--limit` line to represent rate limiting and fallback.
- A single warm `--primary` directional key light, token-derived ambient fill, token-derived contact shadow, and simple granite materials provide depth without gradients, neon, or glass.

All rendered colors are read from `client/src/styles/tokens.css` at runtime (`--bg`, `--surface`, `--surface-2`, `--line`, `--ink`, `--primary`, and `--limit`). The fallback SVG uses the same CSS variables directly. No arbitrary color literals or external assets are used.

## Loading and fallback policy

The outer component stays lightweight: it imports React only. R3F, the explicit drei core submodules (`@react-three/drei/core/ContactShadows.js` and `@react-three/drei/core/RoundedBox.js`), and Three are dynamically imported together inside the `React.lazy` module after the scene becomes visible and the environment passes capability checks. The drei barrel is not imported, avoiding its unrelated component graph. The canvas is configured with `dpr={[1, 1.5]}` and `frameloop="demand"`; it is not created on an offscreen mount. `IntersectionObserver` controls visibility, and `ResizeObserver` tracks the stage dimensions while the canvas camera synchronizes its aspect ratio through R3F's measured size.

The built-in SVG fallback is shown when any of these apply:

- the element is offscreen;
- `prefers-reduced-motion: reduce` is active;
- the viewport is mobile-sized (`max-width: 767px`);
- Save-Data is enabled;
- reported device memory is 4 GB or less;
- WebGL/WebGL2 context creation fails; or
- the lazy 3D module is still suspended.

Consumers may supply their own accessible `fallback` node. Otherwise, the SVG has an explicit role, accessible label, title, token-coloured five-tier tower, arch, packets, and rate-limit line, so the scene communicates its concept without WebGL. The wrapper also exposes `data-gateway-scene` state (`loaded`, `fallback-static`, `fallback-webgl`, or `fallback-offscreen`) for diagnostics without making the UI dependent on it.

Pointer tilt is enabled only when motion is allowed and the viewport is non-mobile. It is clamped to six degrees, resets on pointer exit, and is implemented with the scene group's transform only. There is no GSAP or ScrollTrigger dependency in this component. Demand rendering avoids an always-running animation loop; leaving the viewport immediately returns the component to its SVG fallback.

## Performance state and measurement

The Section 6 design target says the lazy 3D experience should be under 200 KB gzip. The explicit drei submodule imports remove the barrel's unrelated libraries, but the real Three runtime remains part of the 3D experience. The current production build is therefore reported as **over** the target rather than presented as a pass.

Measured on 2026-12-04 in this checkout with `pnpm exec vite build --outDir /tmp/gopura-3d-build --manifest .vite/manifest.json` (the active `dist/public` was not overwritten). The Vite manifest graph was rooted at `src/components/GatewayScene.tsx`; the already-loaded `index.html` entry and its app chunks were excluded, while every unique transitive JS chunk needed by the lazy 3D module was included. Gzip values below are per emitted chunk, summed without double-counting shared chunks.

| Item | Measurement | Scope |
| --- | ---: | --- |
| `GatewayScene.tsx` source | 17,406 bytes | UTF-8 source file only |
| `GatewayScene.tsx` gzip | 5,064 bytes | gzip of the source file only; not a bundle estimate |
| `GatewayScene` chunk | 13,163 raw / 4,014 gzip bytes | Lazy scene wrapper and model code |
| `react-three-fiber` chunk | 6,258 raw / 2,603 gzip bytes | R3F runtime |
| `ContactShadows` chunk | 4,378 raw / 1,527 gzip bytes | Explicit drei core submodule |
| `RoundedBox` chunk | 2,321 raw / 1,109 gzip bytes | Explicit drei core submodule |
| `three.module` chunk | 752,388 raw / 190,500 gzip bytes | Three runtime |
| `events` chunk | 179,116 raw / 57,151 gzip bytes | Shared Three/R3F event dependency |
| `extends` chunk | 319 raw / 252 gzip bytes | Shared drei helper dependency |
| **Full unique incremental 3D JS** | **957,943 raw / 257,156 gzip bytes (251.13 KiB)** | **Over 200 KB by 57,156 bytes (28.6%); not a budget pass** |

The source measurement is recorded for change tracking, not presented as a substitute for the generated bundle report. LCP does not wait for the scene because the initial render is the SVG fallback and the 3D imports happen only after visibility and capability checks. Any final route-integrated build should re-run the same manifest-graph measurement because shared-chunk placement can change.

## Integration contract

```tsx
import GatewayScene from '@/components/GatewayScene';

<GatewayScene
  label="Five-tier stylised granite gateway with a warm turmeric doorway"
  aspectRatio="4 / 3"
/>
```

The component owns its stage width and aspect ratio (`width: 100%`, default `4 / 3`) and accepts a `className`, inline `style`, and custom accessible fallback. It does not add a `Canvas` anywhere by itself other than when the parent explicitly renders this component, so routes outside the Section 6 allow-list remain unaffected.
