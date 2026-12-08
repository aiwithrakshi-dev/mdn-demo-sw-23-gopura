# MASTER PROMPT: Build "Gopura", a production-ready MCP gateway that gives AI agents India's business tools behind one key

You are the full engineering, product, design, motion, video and QA team. Read this whole prompt before writing code. Then plan, build and test; **apply the mydesignnexus credit, watermark and WhatsApp contact everywhere (Section 14)**; **audit the UI screen by screen (Section 15) and every feature against the backend and database (Section 16)**; **produce the narrated product film in the exact format of Section 13 and place it right after the landing introduction**; fix, and repeat until every item in the Final Acceptance Checklist (Section 20) passes. This is production code: no placeholder screens, dead buttons, "coming soon", lorem ipsum, TODOs, hard-coded demo arrays in the UI or leftover mocks.

**Product:** Gopura (ಗೋಪುರ / गोपुर, the gateway tower of a South Indian temple). Keep the name in one constant (`APP_NAME`).

**Pitch:** AI agents cannot easily check a GSTIN, find the branch behind an IFSC, read a shop's Tally books, pull IndiaMART leads or fetch a DigiLocker document; each rail has its own format, login and limits. Gopura is one hosted, authenticated **MCP gateway**: ten Indian business connectors behind one key, grouped into **toolsets** so each agent sees only the tools it needs, with an encrypted credential vault, rate limits, per-call metering, redacted logs and an audit trail. Credential security is the product: one leak ends trust.

**Credits and contact:** Design & developed by mydesignnexus (https://www.mydesignnexus.in/); contact on WhatsApp +91 8861 241984. Section 14 says exactly where these must appear.

---

## 0. How to work

1. Read Sections 1 to 21 fully. Do Section 2 (skills), Section 6 (design system) and Section 14 (credits) before any feature code.
2. Write `docs/PLAN.md` mapping each phase in Section 18 to tasks; tick them off as you go.
3. Build in the Section 18 order. After each phase, run the app, click through it, run the design conformance check (Section 6.9), the credits check (Section 14) and the quick UI audit (Section 15), fix what is broken, then continue.
4. When feature-complete, run the full UI audit (Section 15) and the feature execution audit (Section 16) until both are clean, then produce the product film (Section 13) on the final interface, pass its sync check, embed it after the introduction, and deliver Section 21.
5. When something is ambiguous, choose what a careful platform security engineer would (least privilege, never expose a secret, log every call), log it in `docs/DECISIONS.md`, and keep going.

---

## 1. Non-negotiable constraints

These win over anything else in this prompt.

1. **Frontend:** React 18+ with TypeScript and Vite, Tailwind CSS driven only by the Section 6 tokens, shadcn/ui (Radix) restyled to the tokens, React Router, TanStack Query and Table (virtualised), React Hook Form with Zod, Recharts, CodeMirror 6 (read-only JSON views and the playground editor), lucide-react, **GSAP 3 with `@gsap/react`** (ScrollTrigger, Flip, SplitText, DrawSVG; all free in the standard `gsap` package) for motion and the product film, **React Three Fiber with drei** for 3D, and Lenis on the landing page only.
2. **Backend:** Node.js 20+, Express with TypeScript, REST under `/api/v1`, and the **MCP servers built with the official MCP TypeScript SDK v2** (`@modelcontextprotocol/server` with the `@modelcontextprotocol/express` adapter), implementing the **2026-07-28 MCP specification** (stateless, Streamable HTTP; Section 9.2). Zod on every input, pino, node-cron, `rate-limiter-flexible`, a database-backed job queue, Node's `crypto` (AES-256-GCM, HMAC, hashing), `ws` for the Tally bridge, Playwright's Chromium for PDFs and the film, and `ffmpeg-static` for the film.
3. **Database: use the database that Manus provisions and manages for this web app (Manus's built-in database).** Do not use Supabase. Do not use Firebase, MongoDB Atlas, PlanetScale, Neon, Redis or any other external database, cache or queue service. Never ask the user to create a database account, paste a connection string or connect anything. Use Drizzle ORM with the dialect matching the SQL engine Manus provides, with real migrations and a real seed script. Store files and datasets in Manus's built-in file storage.
4. **Works with dummy data from the first minute:** two seeded workspaces with keys, toolsets, connections, end users, 30,000 tool calls over 45 days, statements and alerts (Section 8), plus a runnable demo agent and a fake Tally server, so every screen is meaningful and every button does something real.
5. **Working login:** email-and-password authentication built into this app (Section 10) with seeded demo accounts; agents authenticate with Gopura gateway keys or Gopura-issued OAuth tokens (Section 9.1).
6. **No payments:** no Stripe, Razorpay, payment gateway or checkout. Plans are **quotas set by the platform admin**; usage is metered in units and shown as monthly statements labelled "Usage statement: no payment collected". The UPI payment-link connector is **simulated only**: it never creates a real link, never touches a bank or UPI app and moves no money.
7. **No API keys required:** GSTIN and PAN validation, pincodes, IFSC and HSN run on **real open data and rules bundled with the app**; GST taxpayer search, UPI links, DigiLocker, Tally, IndiaMART and ONDC run on **deterministic simulated adapters**, badged "Simulated" everywhere, plus a real Tally bridge that needs no key (Section 9.8). Live adapters are documented and off until a workspace adds its own credentials.
8. **Least privilege and nothing leaks:** a key reaches only its toolsets' tools; secrets are encrypted and never returned, logged or shown again; payloads are redacted before storage; every call is recorded, refused ones included.
9. **Production quality:** strict TypeScript, no console errors, responsive from 360 px to 1920 px, keyboard accessible, WCAG 2.2 AA, dark and light themes, loading, empty and error states everywhere, 60 fps motion, good Core Web Vitals, and a clean Section 15 audit.
10. **Multi-tenant, one repository:** every customer is a workspace, every row carries `workspace_id`, every query is scoped on the server. npm workspaces `client/`, `server/`, `film/` (Section 13), `shared/` (schemas, tool definitions, validators, redaction rules), `connectors/` (one folder per connector) and `examples/` (demo agent, fake Tally server, Tally bridge); Express serves client, API and MCP from one origin.
11. **Product film:** a narrated 100 to 130 second product video in the exact layout, pacing and audio standard of Section 13, voiced by Manus, with picture and sound checked against each other, stored in the app and embedded on the landing page directly after the introduction.
12. **mydesignnexus credit, watermark and contact:** "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in all code and on every page, the "mydesignnexus" watermark badge on every frame of every video, and "WhatsApp Contact: +91 8861 241984" on the landing page, public pages and videos (Section 14).

---
## 2. Install and use the design skills (first)

Use the open-source skill library **https://github.com/aiwithrakshi-dev/claude-design-skills**. Each skill is a folder with a `SKILL.md`, at `plugins/<plugin>/skills/<skill>/SKILL.md`.

### 2.1 Install into the Manus Skills library

1. On the Skills page, click **+ Add → Import from GitHub** and paste each skill folder URL: `https://github.com/aiwithrakshi-dev/claude-design-skills/tree/main/plugins/<plugin>/skills/<skill>`
2. If a folder URL is not accepted, clone the repository, zip each skill folder on its own (with `SKILL.md` at the top of the zip), and add it with **+ Add → Upload a Skill**.
3. Review each `SKILL.md` and any scripts before use; never run a script you have not read.
4. Also clone the repo into your sandbox and read each listed `SKILL.md` in full before the phase that uses it.

### 2.2 Skills to install, by phase (paths relative to `plugins/`)

**Design foundations:** `website-dev-ux-product/skills/ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` (all in `website-dev-ux-product/skills/`), `website-dev-design-taste/skills/design-taste-frontend`, `website-dev-mengto-collection/skills/no-ai-design-slop` (a quality gate on every screen), `website-dev-mengto-collection/skills/beautiful-shadows`.

**Motion and 3D:** from `website-dev-gsap/skills/`: `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`; from `website-dev-mengto-collection/skills/`: `animation-systems`, `cinematic-gsap-lenis-motion-system`, `gsap-scrolltrigger-storytelling`, `masked-reveal`, `3d-feature-objects`, `build-threejs-scroll-worlds`, `optimize-web-animations`; from `website-dev-emil-motion/skills/`: `emil-design-eng`, `animation-performance`, `choreograph`, `remove-animations`.

**Screens and components** (in `website-dev-ux-product/skills/`): `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-selection-controls`, `ux-buttons`, `ux-navigation`, `ux-menus`, `ux-search`, `ux-modals-and-dialogs`, `ux-tooltips`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-notifications-and-toasts`, `ux-activity-feed`, `ux-settings`, `ux-microcopy`, `ux-contact-support`, `ux-landing-page`; plus `website-dev-mengto-collection/skills/product-proof-saas`.

**Audit and verification (used in Sections 15 and 16):** `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-aesthetics-audit`, `ux-mobile-responsiveness-audit`, `ux-microcopy-audit`, `ux-information-architecture-audit`, `ux-dark-patterns-audit`, `ux-design-review` (in `website-dev-ux-product/skills/`); `website-dev-interface-guidelines/skills/web-interface-guidelines`; `improve-ui`, `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance` (in `website-dev-ui-polish/skills/`); `website-dev-emil-motion/skills/break-ui`; and from `website-dev-mengto-collection/skills/`: `audit-ai-design-slop`, `stitched-full-page-capture` (reliable full-page screenshots), `workflow-score-to-target` (score every screen out of 10 and raise it), `audit-verify-explain-grade-5` (prove every claim with evidence) and `iterate-until-verified` (the final loop).

Skip `ux-checkout-payment`. Record in `docs/SKILLS_USED.md` each skill, how it was installed, and which screens or systems it shaped.

---

## 3. The product

**Problem:** a developer building an accounting agent for shops in Hubballi spends weeks wiring GSTIN checks, pincodes, IFSC lookups and Tally exports, keeps everyone's keys in environment files, and cannot tell which call failed or what it cost, while the agent sees forty tools when it needs five.

### 3.1 Key definitions (use these exact meanings everywhere)

- **Workspace:** one customer (a team building agents) with members, keys, toolsets, connections, end users, usage and a plan.
- **Connector and tool:** a connector is one Indian business rail (Section 9.4); a tool is one operation on it (for example `gst_validate_gstin`) with input and output schemas, annotations (read-only, destructive, idempotent, open world), a unit cost and a data mode.
- **Data mode:** **Open data** (real bundled public datasets, with source and date), **Simulated** (deterministic demo responses, badged everywhere) or **Live** (a documented adapter using the workspace's own credentials; off by default).
- **Toolset:** a named bundle of tools with its own MCP endpoint (`/mcp/t/:slug`), so an agent sees only what it needs; write tools are off unless switched on.
- **Gateway key:** a secret (`gpr_test_…` or `gpr_live_…`) shown once, stored hashed, limited to toolsets, scopes, IP ranges, an expiry and optional rate overrides.
- **Connection:** a workspace's credential for one upstream (API key, OAuth tokens or a Tally bridge token), kept in the vault (Section 9.6).
- **End user:** a person in the customer's own app who has consented, through a Gopura connect link, to an agent using their DigiLocker documents; calls name the end user they act for.
- **Tool call:** one request with its outcome (`ok`, `tool_error`, `invalid_input`, `rate_limited`, `quota_exceeded`, `unauthorised`, `upstream_error`, `timeout`), latency, units and redacted payloads.
- **Unit and plan:** 1 unit per open-data lookup, 3 per simulated or live read, 5 per write; cache hits cost 0. Plans (Free, Builder, Scale) are quotas set by the platform admin: monthly units, requests per minute, keys, toolsets and payload retention. No payment is taken.

### 3.2 Roles and permissions (enforce on the server for every endpoint)

| Permission | Platform admin | Owner | Admin | Developer | Analyst |
|---|---|---|---|---|---|
| Admin console, plans, connector catalogue, datasets, watermark | Yes | No | No | No | No |
| Workspace settings, team, redaction and retention | No | Yes | Yes | No | No |
| Create and revoke gateway keys | No | Yes | Yes | Test keys only | No |
| Build toolsets and switch on write tools | No | Yes | Yes | Yes (write tools: no) | View |
| Add, rotate and delete connections (secrets are write-only for everyone) | No | Yes | Yes | No | No |
| End users and connect links | No | Yes | Yes | Yes | View |
| Playground | No | Yes | Yes | Yes | No |
| Logs with redacted payloads | No | Yes | Yes | Yes | Metadata only |
| Usage, statements and alerts | No | Yes | Yes | View | Yes |
| Audit log | No | Yes | Yes | No | Yes |
| Reset demo data, delete workspace | No | Yes | No | No | No |

Hide controls a role cannot use, or disable them with a tooltip saying why.

---

## 4. Routes

**Public:** `/` landing (Section 12.1) with the product film right after the introduction (Section 13), `/catalog` (public tool catalogue), `/docs` (quickstart, MCP and REST reference generated from the tool schemas), `/status` (connector health), `/connect/:token` (end-user consent page), `/oauth/authorize` (MCP client consent), `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/invite/:token`, `/guides` (feature clips), `/privacy`, `/terms`, `/humans.txt`, 404. **Machine endpoints:** `/mcp` and `/mcp/t/:slug` (MCP), `/api/v1/tools/:tool/call` (REST), `/bridge` (Tally bridge WebSocket), `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/token`, `/oauth/register`.

**App:** `/app` (overview), `/app/catalog` and `/app/catalog/:tool` (schema, examples, try it), `/app/toolsets` and `/app/toolsets/:id` (builder and connection snippets), `/app/keys`, `/app/connections`, `/app/end-users` (connected accounts and connect links), `/app/playground`, `/app/logs` and `/app/logs/:id` (call trace), `/app/usage` (charts, quota, statements), `/app/alerts` (rules, webhooks), `/app/audit`, `/app/design-system`, `/app/about`, and settings (workspace, team, redaction, retention, IP allowlists, data, account).

**Platform admin:** `/admin`, `/admin/workspaces`, `/admin/plans`, `/admin/connectors` (versions, modes, deprecations), `/admin/datasets` (sources, refresh, upload), `/admin/chaos` (inject latency and errors into simulated adapters), `/admin/watermark`, `/admin/users`, `/admin/system` (health, latency, job runs, vault key versions, simulated outbox).

**App shell:** collapsible sidebar (bottom bar on phones): Overview, Catalog, Toolsets, Keys, Connections, Logs, Usage, Settings; top bar with workspace and environment switchers, command menu (Ctrl or Cmd + K), notifications, user menu and a dismissible demo banner; the Section 14 credit at the foot of the sidebar.

---

## 5. Core flows that must work end to end

1. **Demo sign-in** with "Try a demo account" chips, landing on the overview.
2. **Find and try tools** in the catalogue: schemas, examples, unit cost, data mode.
3. **Build a toolset** and copy its MCP endpoint and client configuration; **create a key** for it (shown once).
4. **Agent connects:** the demo agent in `examples/` uses `/mcp/t/invoice-checker` to validate a GSTIN and look up a pincode and an IFSC; an MCP client connects instead through OAuth and consent.
5. **Connections:** add an IndiaMART key or start the Tally bridge; the secret is never shown again; rotate it.
6. **End-user consent:** a connect link lets an end user approve DigiLocker access (simulated); the agent fetches their documents; access is revoked.
7. **Limits:** a burst gets `rate_limited` with a retry time; an exhausted quota gets `quota_exceeded`; alerts fire at 80 % and 100 %.
8. **Investigate:** filter logs to a failed call, open its trace, replay it in the playground.
9. **Upstream trouble:** the admin injects an IndiaMART outage; the circuit opens, `/status` and alerts show it, and it recovers.
10. **Usage** by tool, key and end user, with the month's statement as PDF and CSV; **invite, password reset and reset demo data** work in demo mode (Section 10, item 3).
---

## 6. Design system (follow it exactly)

The source of truth for every pixel and motion. Write it into `DESIGN.md` before feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log it in `docs/DECISIONS.md` and update `DESIGN.md` first.

### 6.1 Theme: "Granite and turmeric"

A developer console with the calm weight of carved stone: granite surfaces, warm off-white text, one turmeric accent for action, and plain status colours for what happened to each call. Dense but never cramped. Dark is the default; light is a full theme. No surface gradients, glass, neon, purple, emoji icons or stock photos.

### 6.2 Colour tokens

| Token | Dark (default) | Light | Use |
|---|---|---|---|
| `--bg` | `#0E0F11` | `#F7F6F2` | App background |
| `--surface` | `#16181B` | `#FFFFFF` | Panels, cards, code blocks |
| `--surface-2` | `#1E2125` | `#EFEDE7` | Hover, inputs at rest, table stripes |
| `--line` | `#2C3036` | `#DEDBD2` | Hairlines |
| `--ink` | `#EDEBE6` | `#17181A` | Text |
| `--ink-2` | `#A3A39C` | `#5F6066` | Secondary text |
| `--primary` | `#F2B33D` | `#F2B33D` | Primary buttons, focus ring, active tab |
| `--on-primary` | `#241800` | `#241800` | Text on primary |
| `--link` | `#F2C46A` | `#7A4F00` | Links and inline actions |
| `--ok` | `#4FD18F` | `#1E7A4C` | `ok`, healthy, open data |
| `--client-err` | `#FF9F5A` | `#B4560F` | `invalid_input`, `tool_error`, `unauthorised` |
| `--limit` | `#86AEEA` | `#2F5E9E` | `rate_limited`, `quota_exceeded`, cache hit |
| `--server-err` | `#F47067` | `#B42318` | `upstream_error`, `timeout`, revoke and delete actions |

Rules: text meets WCAG 2.2 AA and graphics 3:1 in both themes; statuses always show their word and an icon, never colour alone; the **Simulated** badge uses `--ink-2` with a dashed outline, so it can never be mistaken for a status; secrets are never coloured, only masked.

### 6.3 Typography

**Bricolage Grotesque** (600 to 800) for display lines; **IBM Plex Sans** (400 to 600) for the interface; **IBM Plex Mono** (400, 500) for code, tool names, JSON, IDs and keys; **Noto Sans Kannada** and **Noto Sans Devanagari** (400, 600) for place names and documents in those scripts. Only these weights, `font-display: swap`.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 64 / 68 (clamp 40 to 64) | 800 | Landing hero only |
| `h1` | 28 / 34 | 700 | Page titles (Bricolage) |
| `h2` | 20 / 28 | 600 | Section titles |
| `h3` | 16 / 24 | 600 | Card titles |
| `body` | 15 / 24 | 400 | Default text |
| `body-sm` | 13 / 20 | 400 | Tables, meta |
| `code` | 13 / 20 | 400 | Code, JSON, tool names |
| `label` | 12 / 16 | 600 | Labels, pills (sentence case) |
| `figure-xl` | 40 / 44 | 700, tabular | KPIs |

Formats: "12,480 units", "p95 182 ms", keys as prefix and last four ("gpr_live_7Qx…a91c"), "14:02:31 IST", tool names in mono; sentence case everywhere.

### 6.4 Space, layout, shape and depth

- Spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Page padding 24 (16 on phones); 24 between page header and content; 32 between sections; 16 inside cards; 8 between an icon and its label.
- 12-column grid, 24 px gutters (16 on phones), max width 1440 px; logs and traces use a list plus detail split on desktop and a full-screen detail on phones; docs use a 72-character measure.
- Control heights 32, 40 and 48; touch targets at least 44 × 44 on phones. Radius 6 (inputs, pills, code), 10 (buttons, cards), 16 (dialogs, browser frames). Shadows from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs, browser frames).
- **Tier motif:** the logo is five narrowing tiers with an arched doorway; the call trace stacks the gateway's stages as tiers; landing section markers use one small tier mark. No other decorative shapes.

### 6.5 Components and states

Build once in `client/src/components/ui/`: the standard set (Button in four variants and three sizes, form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable, PageHeader, CodeBlock, JsonView) plus **ConnectorCard**, **ModeBadge** (Open data, Simulated, Live), **ToolRow**, **SchemaView**, **SchemaForm** (generated from an input schema), **ToolsetBuilder**, **ClientSnippet**, **SecretOnce** (shown once, copy, "I saved it"), **MaskedSecret**, **ConnectionCard**, **ConsentCard**, **CallRow**, **CallTrace** (tiered stages with timings), **RedactedValue** (masked chip naming its rule), **QuotaMeter**, **HealthBar** (90 days), **AlertCard**, **SimulatedBanner**, **BrowserFrame** (film), **Credit** and **WhatsAppButton** (Section 14). Every interactive component has hover, active, focus-visible (2 px `--primary` ring, 2 px offset), disabled and loading states.

### 6.6 Motion system (GSAP)

Motion is quick and precise, like a well-built CLI. Tokens in `client/src/motion/tokens.ts` (the film uses `film/tokens.ts`): durations `xs` 0.1 s, `sm` 0.18 s, `md` 0.3 s, `lg` 0.5 s, `hero` 0.9 to 1.2 s (landing only); eases `power3.out` (enter) and `power2.in` (exit); stagger 0.03 s (max 20 items); entrance offsets 8 to 12 px.

**Primitives** in `client/src/motion/` (scoped `useGSAP`): `<Reveal>`, `<Stagger>`, `usePageTransition`, `useFlipList`, `<DrawLine>`, `useCountTo`.

**Signature moments:** (1) **Through the gate:** in the call trace each tier lights in order with its timing, ending in the status pill (replayable). (2) **Toolset assembly:** chosen tools Flip from the catalogue column into the toolset and the count ticks. (3) **Secret shown once:** the new key types out in mono (0.4 s), then masks itself once copied and confirmed. (4) **Live logs:** new rows slide in at the top, paused while hovered or scrolled.

**Rules:** animate only `transform`, `opacity` and SVG strokes; nothing in the app over 0.5 s; final values always in the DOM immediately for screen readers; `gsap.matchMedia()` makes everything instant under reduced motion; kill ScrollTriggers on route change.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in and sign-up side panel, and the onboarding finish screen; never in working screens.

- **"The gateway tower":** a low-poly stepped gopura in warm granite with a glowing arched doorway; light packets (agents' calls) pass through it to ten connector tiles in an arc behind; a few stop at a thin blue line (rate limits) and fall back. Scrubbed on the landing page, a slow pointer-tilted drift (up to 6°) on sign-in, settling once at onboarding finish.
- **Build and fallbacks:** bevelled geometry, instanced packets, one warm key light, a contact shadow, token colours; lazy (under 200 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`, paused off screen; a WebP poster without WebGL, under reduced motion or Save-Data, or with 4 GB of memory or less. LCP never waits for 3D.

### 6.8 Icons and imagery

lucide-react at 1.5 px stroke, 16 or 20 px. Connectors get a neutral icon and their name in plain text, never a provider's or bank's logo. Demo businesses and people are fictional.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales; CodeMirror and Recharts themes read the same tokens; the film reads them through `film/tokens.ts`.
2. **Lint:** `npm run lint:design` fails on colour literals and pixel font sizes outside the token files, on Tailwind arbitrary values, and on `gsap` calls that skip the motion tokens.
3. **Living style guide** at `/app/design-system`: tokens with contrast ratios, every component in every state (each outcome, data mode and connection status), motion with replay, the 3D scene, the film layouts and the Credit component.
4. **Visual regression:** Playwright screenshots of the style guide, twelve key screens and one frame of each film layout in both themes, locked after the Section 15 audit.
5. **Design conformance check** after every phase, logged in `docs/DESIGN_CONFORMANCE.md`.

---

## 7. Data model (Manus database through Drizzle ORM)

Tables in `server/src/db/schema/`, migrations with drizzle-kit applied on boot. Every tenant table has `id`, indexed `workspace_id`, `created_at`, `updated_at`; tool calls and the audit log are append-only.

**Identity:** `users` (email unique, password_hash, platform_role, theme, failed_logins, locked_until), `sessions` (token_hash, expires_at), `workspaces` (plan_id, quota overrides, retention, redaction settings, ip_allowlist, watermark_on), `memberships` (role), `invites` and `password_resets` (token_hash, expires_at, used_at), `plans` (monthly_units, requests_per_minute, max_keys, max_toolsets, payload_retention_days).

**Catalogue:** `connectors` (slug, version, default_mode, live_available, status), `tools` (connector_id, name, schemas, annotations, units, write, mode, version, deprecated_at), `datasets` (source_url, licence, version_date, rows, checksum, file_path).

**Access:** `toolsets` (slug, tool_ids, write_enabled), `gateway_keys` (prefix, last_four, key_hash, environment, scopes, toolset_ids, ip_allowlist, rate_override, expires_at, last_used_at, revoked_at), `oauth_clients`, `oauth_grants` (user, client, toolset, scopes, revoked_at), `oauth_codes` and `oauth_tokens` (hashes, audience, scopes, expires_at, rotated_from).

**Vault:** `data_keys` (version, wrapped_key, kek_version, retired_at), `connections` (connector_id, kind (api_key, oauth, bridge), label, ciphertext, iv, auth_tag, data_key_version, last_four, status, expires_at, last_used_at), `end_users` (external_id, display_name), `connected_accounts` (end_user_id, connector_id, encrypted tokens, scopes, consented_at, revoked_at), `connect_links` (token_hash, expires_at, used_at), `bridges` (connection_id, status, last_seen_at).

**Calls and usage:** `tool_calls` (key or OAuth token, toolset, tool, end user, transport, outcome, http_status, latency_ms, upstream_ms, cache_hit, units, input_hash; indexed by workspace and time), `call_payloads` (redacted input and output, redactions, expires_at), `call_stages` (stage, duration_ms, result), `usage_rollups` (tool, key, end user, hour, calls, units, errors, p50, p95), `statements`, `upstream_health` (connector, minute, errors, p95, circuit_state), `cache_entries`.

**System:** `alert_rules`, `alerts`, `webhooks_out`, `webhook_deliveries`, `outbox`, `notifications`, `audit_log`, `jobs`, `job_runs`, `chaos_rules` (connector, latency_ms, error_rate, until), `videos` (kind, chapter, file paths, captions, chapters, poster, duration_s, app_version, sync_passed).

**Invariants (unit-tested):** every gateway request writes exactly one `tool_calls` row, refused ones included; a credential reaches only its toolsets and scopes; no secret is stored in plain text or appears in any payload, log, error, export or page; payloads are redacted before writing; rollups equal the sum of their calls; limits are checked before any connector runs; anything revoked fails on its next call; cross-workspace access is impossible.

---

## 8. Seed data

`npm run seed` is idempotent (demo workspaces only), deterministic (`faker.seed(21)`) and dates everything relative to today; Settings → Data → "Reset demo data" re-runs it for one workspace. Simulated businesses, people, GSTINs, PANs, documents and leads are fictional (valid in format, marked as demo values); open-data results are real public records.

**Workspace 1: Navya Agents (demo), Bengaluru,** on the Builder plan, building an accounting assistant for small shops:
- Toolsets: **Invoice checker** (GST, PAN, HSN, pincode, IFSC), **Sales desk** (IndiaMART, ONDC, UPI links with writes on), **Books** (Tally, DigiLocker).
- Keys: live, test, one expiring in 5 days, and a revoked key still being tried (refused calls in the logs).
- Connections: IndiaMART, a Tally bridge (with the fake Tally server) and a DigiLocker app, all simulated; 14 end users, 9 consented, 1 revoked.
- 28,000 tool calls over 45 days: about 88 % `ok`, the rest across every outcome, including a 3-hour IndiaMART outage, a looping agent's `rate_limited` burst and a day at 82 % of quota; last month's statement; alerts and a webhook.

**Workspace 2: Mysuru Exports (demo)** on the Free plan, with one toolset, one key and 2,000 calls, used to prove isolation.

**Demo accounts (password `Demo@12345` for all):**

| Email | Role | Workspace |
|---|---|---|
| `owner@navya.demo` | Owner | Navya Agents |
| `admin@navya.demo` | Admin | Navya Agents |
| `dev@navya.demo` | Developer | Navya Agents |
| `analyst@navya.demo` | Analyst | Navya Agents |
| `owner@mysuru.demo` | Owner | Mysuru Exports |
| `admin@gopura.demo` | Platform admin | All (admin console) |

With `DEMO_MODE=true` the sign-in page shows "Try a demo account" chips, and the playground offers ready-made example inputs for every tool.

---

## 9. The gateway: authentication, MCP, the call pipeline, connectors and the vault

### 9.1 How agents authenticate

- **Gateway keys:** `Authorization: Bearer gpr_live_…`; 32 random bytes with a readable prefix, stored as SHA-256 hashes, limited to toolsets, scopes (`tools:read`, `tools:write`), environment, IP ranges and expiry.
- **OAuth 2.1 for MCP clients:** Gopura is both the protected resource and the authorization server. Serve Protected Resource Metadata (RFC 9728) for `/mcp` and every `/mcp/t/:slug` and Authorization Server Metadata (RFC 8414); answer unauthenticated requests with `401` and a `WWW-Authenticate` header pointing to the resource metadata. Require PKCE (S256); support Client ID Metadata Documents (fetched with the Section 10 SSRF guard) and optional Dynamic Client Registration (RFC 7591); bind tokens to their endpoint with resource indicators (RFC 8707). The consent screen lets a signed-in member pick one toolset and scopes. Access tokens last 1 hour, refresh tokens rotate on use, both stored hashed and revocable from Keys.

### 9.2 MCP servers (2026-07-28 specification)

- Build with `@modelcontextprotocol/server` and `@modelcontextprotocol/express` (SDK v2), following its documentation and migration guide; never the v1 `@modelcontextprotocol/sdk` package.
- **Stateless:** no session IDs or sticky state; each request carries its protocol version, client information and capabilities in `_meta`, so any instance can serve it. Implement `server/discover`. Use the `MCP-Protocol-Version`, `Mcp-Method` and `Mcp-Name` headers to authenticate, route and rate-limit **before** parsing the body; reject header and body mismatches and unsupported versions with the errors the specification defines.
- `/mcp` exposes every tool the credential may use, `/mcp/t/:slug` one toolset; `tools/list` is built per caller, paginated, cacheable as the specification allows, and invalidated when a toolset changes.
- Every tool declares `inputSchema`, `outputSchema` (shared Zod), annotations and a description written by Gopura, never by an upstream. Results return `structuredContent` plus a short text summary; failures are tool results with `isError: true`, a Section 3.1 outcome code, a message and, for limits, `retry_after_s`. The same tools answer over REST at `POST /api/v1/tools/:tool/call`.

### 9.3 The call pipeline (each stage timed into `call_stages` and shown as a tier in the trace)

1. **Authenticate** the key or token (constant-time comparison, IP allowlist, expiry, revocation).
2. **Authorise:** the tool is in the toolset; writes need `tools:write` and a toolset with writes on; end-user tools need an active connected account for `end_user_id`.
3. **Validate input** against the schema (`invalid_input` with field messages).
4. **Limits:** per-key and per-workspace token buckets (`rate-limiter-flexible` with a store in the Manus database, or its memory store with periodic checkpoints if unsupported), per-connector concurrency caps and the monthly unit quota, all before any connector runs.
5. **Cache** by input hash (open data 24 hours, simulated reads 5 minutes); hits cost 0 units.
6. **Vault:** decrypt only the one credential this call needs (Section 9.6).
7. **Connector:** timeout 3 s (configurable), one jittered retry for idempotent reads, a circuit breaker per connector and workspace (opens at 50 % errors over 20 calls, half-opens after 30 s).
8. **Validate output**; cap it at 64 KB with a `truncated` flag.
9. **Redact and record** the call, stages, payloads and usage in one transaction (Section 9.10).
10. **Respond.** Gateway overhead before the connector stays under 30 ms at p95, shown on `/admin/system`.

### 9.4 Connectors and data modes

| Connector | Tools | Data mode |
|---|---|---|
| GST | `gst_validate_gstin` (format, checksum, state, embedded PAN), `gst_search_taxpayer` (names, status, type, registration date), `gst_filing_status` | Open data for validation; simulated otherwise |
| PAN | `pan_validate` (format, holder type), `pan_verify_name` (masked match) | Open data; simulated |
| Pincode | `pincode_lookup` (post offices, district, state, delivery status), `pincode_search_place`, `pincode_check_address` | Open data: India Post's all-India pincode directory on data.gov.in (Government Open Data Licence – India) |
| IFSC | `ifsc_lookup` (bank, branch, address, MICR, payment systems listed), `ifsc_search_branches`, `ifsc_validate` | Open data: the RBI's bank-wise IFSC lists, or the MIT-licensed open-source dataset built from them |
| HSN and SAC | `hsn_search` (words to codes), `hsn_describe` (code to description and chapter) | Open data: the GST portal's downloadable HSN directory. No tax rates; it points to the official rate notifications |
| UPI links | `upi_create_payment_link` (write), `upi_get_link_status`, `upi_list_links`, `upi_cancel_link` (write) | **Simulated only**; every result carries `"simulated": true` and "No money moves" |
| DigiLocker | `digilocker_list_documents`, `digilocker_fetch_document` (for a consenting end user) | Simulated |
| Tally | `tally_list_companies`, `tally_list_ledgers`, `tally_ledger_balance`, `tally_list_vouchers`, `tally_stock_summary` (read-only) | Simulated, or real through the bridge (Section 9.8) |
| IndiaMART | `indiamart_list_leads` (time window), `indiamart_get_lead` | Simulated |
| ONDC | `ondc_search_catalog` (item and pincode), `ondc_get_item`, `ondc_order_status`, `ondc_lookup_participant` | Simulated |

- **Open data:** importers in `connectors/<name>/import/` record source, licence, version date, rows and checksum, shown and replaceable in Admin → Datasets. If the sandbox cannot download a file, ship a marked sample plus the importer and show "Sample dataset: import the full file in Admin → Datasets".
- **Simulated adapters:** deterministic, realistic, 80 to 400 ms latency, and the admin's chaos rules (latency, error rate, outage window).
- **Live adapters:** typed interfaces documented in `docs/LIVE_ADAPTERS.md` with what each provider requires (for example GST Suvidha Provider access, DigiLocker partner registration, an IndiaMART CRM key, ONDC network participation); off until a workspace adds its own credentials.

### 9.5 Validation rules (pure functions in `shared/validators/`, property-tested)

- **GSTIN:** 15 characters: a state code from the bundled GST state-code table, a 10-character PAN, an entity number, `Z` by default, and a check character. Over the first 14 characters (alphabet `0–9A–Z`, values 0 to 35) multiply by 1 and 2 alternately, add the quotient and remainder of each product divided by 36; the check value is `(36 − sum mod 36) mod 36`. Special-format registrations are reported as "special format, not checked".
- **PAN:** five letters, four digits, one letter; the fourth letter is the holder type (P, C, H, F, A, T, B, L, J or G, returned as words). No checksum is claimed.
- **IFSC:** four letters, `0`, six letters or digits. **Pincode:** six digits, first 1 to 9. Both are "known" only if found in the dataset.

### 9.6 The vault

Envelope encryption: each workspace has an AES-256 data key wrapped by the key-encryption key from `MASTER_KEY` (versioned); each secret uses AES-256-GCM with a fresh IV and the workspace and connection IDs as associated data. Secrets are write-only: the UI shows kind, label, last four, status and dates. Plain text exists only inside the executor for one upstream call, never in logs, errors, payloads, caches, jobs or the client. Connection rotation, data-key rotation (re-wrapping in a job) and key-encryption-key versions are audit-logged.

### 9.7 End-user consent (DigiLocker, simulated)

A connect link (single use, 30 minutes) opens `/connect/:token`, which shows the asking app, the documents and the purpose; the end user signs in to a clearly labelled simulated DigiLocker with demo documents (PAN card, driving licence, vehicle registration, Class 12 marksheet) and approves. Tokens go into the vault as a connected account; agents pass `end_user_id`; revocation by the end user or workspace makes the next call fail with `unauthorised`.

### 9.8 Tally bridge (real, no key)

`examples/tally-bridge/` is a small Node command-line tool run on the PC where TallyPrime is open. It connects **outbound** to `wss://<app>/bridge` with a bridge token and forwards only an allowlist of read-only XML requests (companies, ledgers, balances, vouchers in a date range, stock summary) to TallyPrime's local HTTP server (port 9000 by default). `examples/fake-tally/` serves realistic Tally XML for tests and demos. When the bridge is offline, Tally tools fail fast with "Tally bridge offline since 14:02".

### 9.9 Metering, quotas, statements and alerts

Usage rolls up hourly by tool, key and end user; quotas reset monthly. Statements (PDF and CSV, formula injection escaped) list units by connector and tool and say "Usage statement: no payment collected". Alerts: quota 80 % and 100 %, error rate or p95 over a threshold, keys expiring within 7 days, failing connections, an offline bridge; in the app, by simulated email and by HMAC-signed webhooks with retries.

### 9.10 Logs and redaction

Before storage, rules mask PANs, Aadhaar-like 12-digit numbers, phone numbers, emails, bank account numbers, document contents and end-user names, keeping a safe hint (`ABCPX••••F`) and recording which rule fired; GSTINs stay visible unless the workspace masks them. Payloads expire after the plan's retention (7 days by default); metadata stays 90 days. "Replay in playground" re-runs a call with masked values left for the user to fill in.

### 9.11 Jobs (database queue and node-cron, logged in `job_runs`; idempotent and locked)

Usage rollups, statements, alerts, webhook delivery, payload expiry, cache cleanup, dataset update checks, expiry warnings, data-key re-wrapping and the nightly integrity check (rollups match calls; no plain-text secrets anywhere).

---

## 10. Authentication and security

1. **Passwords and sessions:** bcrypt (cost 12) or argon2id, at least 10 characters with a letter and a number, common passwords rejected; random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie `gp_session` (Lax so the OAuth consent redirect works), 12 hours sliding; only its hash is stored. Lockout for 15 minutes after 5 failed attempts; sign-ins audit-logged.
2. **Step-up:** live keys, connections, write tools and data-key rotation ask for the password again (valid 10 minutes).
3. **Reset and invites:** hashed, single-use tokens (reset 30 minutes, invites 7 days) sent to the simulated outbox; with `DEMO_MODE=true` the link also shows on screen, labelled "Demo mode: this link would be emailed."
4. **Isolation:** `requireWorkspace` scopes every user query and `requireCredential` every gateway call; tests try cross-workspace access with every key, token, toolset, connection and end user and expect 404; every key, connection, toolset, consent and plan change is audit-logged.
5. **Outbound and agent safety:** only Client ID Metadata Documents and webhook URLs are fetched (HTTPS only, private addresses blocked after DNS resolution, 5 s, 64 KB); no tool fetches an arbitrary URL; upstream text is returned as data, never as instructions.
6. **Headers:** strict CSP; `X-Requested-With` on browser writes; rate limits on sign-in, OAuth and connect endpoints; `Cache-Control: no-store` wherever a secret is shown; no secrets or personal data in logs or URLs.
7. **Privacy:** follow the principles of India's Digital Personal Data Protection Act: collect only what a tool needs, record each end user's consent and purpose, honour revocation at once, and offer workspace export and deletion.

---

## 11. API (`/api/v1`)

REST JSON with shared Zod schemas; errors as `{ error: { code, message, fields? } }`; cursor pagination (max 100); live logs over Server-Sent Events (`GET /logs/stream`); the gateway at `/mcp`, `/mcp/t/:slug` and `/api/v1/tools/:tool/call`.

Resource groups: `auth`, `workspaces`, `catalog`, `toolsets`, `keys`, `oauth`, `connections` (create, rotate, test, delete; a secret is never readable), `bridges`, `end-users`, `connect-links`, `playground`, `logs`, `usage`, `statements`, `alerts`, `webhooks`, `team`, `notifications`, `audit`, `status`, `videos` and `admin/*`.

---

## 12. Screens

Every screen has loading skeletons, an empty state with one clear next action, an error state with retry, and works at 360 px.

- **Overview:** calls by outcome, units on a QuotaMeter, error rate, p95, top tools, recent calls, open alerts and a "Get started" checklist.
- **Catalog:** ConnectorCards filtered by mode and read or write; tool detail with description, SchemaView for input and output, annotations, unit cost, data source and date, examples and "Try it".
- **Toolsets:** ToolsetBuilder, a write switch with a warning, and ClientSnippets (endpoint, MCP client JSON configuration, `curl`, TypeScript with the v2 client).
- **Keys:** keys with prefix, last four, toolsets, environment, last used and expiry; create with SecretOnce; revoke with confirmation; OAuth grants by client.
- **Connections:** ConnectionCards (kind, status, last used, expiry, rotate, test, delete); the Tally bridge with its status and download instructions.
- **End users:** connected accounts, consent dates and scopes, connect links (create, copy, expire), revoke.
- **Playground:** pick a toolset and tool, fill the SchemaForm or edit JSON, run as a chosen key or end user, see the response, the trace and the log entry it created.
- **Logs:** a virtualised CallRow list with filters and saved views; the call page with CallTrace, RedactedValues, timings, units and replay.
- **Usage:** units and calls over time by connector, tool, key and end user; quota; statements.
- **Alerts and webhooks, audit log, status, docs, settings, admin, about and design system:** as in Sections 4, 6.9 and 14.

### 12.1 Landing page (for developers building agents in India)

Sections in order:

1. **Introduction (hero):** "India's business tools for your AI agents. One key." with the gateway-tower 3D scene, a one-line explanation, "Try the demo" and "Watch the product film" (smooth-scrolls to the film and focuses its play button).
2. **Product film, immediately after the introduction** (Section 13.8). Nothing may be placed between the hero and this section.
3. The problem in three short statements.
4. The pinned scroll story: create a key, build a toolset, the agent asks, the gateway checks, the connector answers, the call is logged.
5. "Try a tool": validate a GSTIN or look up a pincode or an IFSC against the real open data, rate-limited and labelled.
6. The ten connectors with their data modes, honestly badged.
7. For developers: the MCP configuration and a `curl` call.
8. Trust: the vault, least privilege, redaction, limits, the audit log and the status page.
9. FAQ; final call to action.
10. Contact us: WhatsApp +91 8861 241984 (Section 14.3).
11. Footer with the mydesignnexus credit and contact (Section 14).

Use SplitText for the hero line once and Lenis for smooth scroll. No invented customer logos, testimonials, statistics or brand logos.

---

## 13. Product film (professional narrated SaaS video)

Make one polished product film that explains every main feature: narrated, chapter by chapter, with the message on the left and the real app in a browser frame on the right, in the format of mydesignnexus's product videos. **If a reference video (for example `swagata-desk-demo.mp4`) is attached to this task, study it frame by frame and match its layout, pacing and sound; this section describes it.** Produce the film after the Section 15 and 16 audits pass. Everything lives in the `film/` workspace; `npm run film` runs the whole pipeline, sync check included.

### 13.1 Format

| Property | Requirement |
|---|---|
| Size and rate | 1920 × 1080, 30 fps (plus a 1280 × 720 version) |
| Length | 100 to 130 seconds |
| Structure | Introduction, seven feature chapters numbered "02 / 08" to "08 / 08", then a contact outro |
| Chapter length | 11 to 15 seconds, cut on the first word of the chapter's narration |
| Narration | Generated by Manus, about 140 words a minute, about 250 to 300 words in total |
| Sound | Voice over a soft royalty-free music bed, mixed continuously from first frame to the fade-out |
| Persistent elements | Logo and product name top left, chapter counter top right, the "mydesignnexus" badge bottom right on every frame |

### 13.2 Layouts (pixel positions at 1920 × 1080; build them as React scenes in `film/`)

**Introduction (01, about 12 seconds):** like the reference, the introduction and chapters use the light theme and the outro uses the dark theme. Light `--bg` background with two large soft circles (pale turmeric cut off at the top right, pale granite grey at the bottom left). Left column from x 110: logo tile (60 px, the tier mark) and "Gopura" in Bricolage Grotesque 44 px extra-bold; an uppercase eyebrow pill ("MCP GATEWAY FOR INDIA"); a 68 px Bricolage Grotesque extra-bold headline, at most four lines ("India's business tools for your AI agents."); a 30 px subline in `--ink-2`; outlined chips ("10 connectors · 30 tools", "One key, many toolsets", "Open data and simulated demo"). Right: a BrowserFrame (about 860 × 620, radius 16, `shadow-2`, window dots, URL pill "gopura.app/app") showing the overview in the dark theme. At about 4 seconds a `--primary` callout card with `--on-primary` text pops in over the frame's lower left corner ("Every call checked and logged" / "Secrets never leave the vault").

**Feature chapter (02 to 08):** same background without circles. Logo tile (40 px) and name at x 80, y 44; counter pill "03 / 08" top right. Left column x 80 to 620: eyebrow pill; a 50 px Bricolage Grotesque extra-bold headline, at most three lines; three 26 px bullets with 28 px filled `--primary` check circles (dark check marks), each at most two lines; at y 840 a highlight card (525 × 110, white, 2 px `--primary` border, 8 px accent bar inside the left edge, 26 px bold title in the light theme's `--link`, 20 px subline). Right: a BrowserFrame from x 660, y 132 to x 1840, y 940, URL pill showing the real route, playing the chapter's screen clip in the app's dark theme.

**Contact outro (about 10 seconds):** full-bleed dark `--bg` (`#0E0F11`) with two large, slightly lighter circles. Centred: white logo tile (76 px) and "Gopura" in white Bricolage Grotesque 60 px extra-bold; the two-line tagline "One key. / India's business rails." (52 px, white, bold); a 26 px line "GST · PAN · Pincode · IFSC · HSN · UPI · DigiLocker · Tally · IndiaMART · ONDC"; a white pill (about 980 × 78): "WhatsApp Contact: +91 8861 241984 · Start Free Today" in `#7A4F00` IBM Plex Sans 30 px bold; below it "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in 24 px bold turmeric.

**Badge:** 192 × 52, radius 8, 24 px from the bottom and right edges, `--on-primary` (`#241800`), "mydesignnexus" in white 20 px bold over "mydesignnexus.in" in 14 px, on every frame (semi-transparent white outline on the outro).

### 13.3 Chapters

| # | Eyebrow | Headline | Highlight card | Screen clip (real route) |
|---|---|---|---|---|
| 02 | ONE KEY, TEN RAILS | India's business tools, ready for agents | Open data and simulated, clearly badged | Catalog, then a tool's schema and "Try it" |
| 03 | TOOLSETS | Give each agent only what it needs | Its own MCP endpoint | ToolsetBuilder, then the client snippet |
| 04 | KEYS & OAUTH | Connect any MCP client safely | Secrets shown once | Creating a key, then the OAuth consent screen |
| 05 | THE VAULT | Credentials locked away | Encrypted, write-only, rotated | Connections, the Tally bridge and an end-user consent link |
| 06 | EVERY CALL TRACED | See each step of every call | Personal data redacted | The demo agent's calls arriving in Logs, then a CallTrace |
| 07 | LIMITS & USAGE | Quotas, rate limits and metering | No surprises at month end | A rate-limited burst, then Usage and a statement |
| 08 | HEALTH & ALERTS | Know before your agent breaks | Circuit breakers and a status page | An upstream outage on `/status`, then alerts and the audit log |

Write three bullets per chapter from the real features in Sections 3 to 12 (each under 60 characters). Every feature in the feature matrix (Section 16) must appear in a headline, bullet, highlight or narration line; record this in `film/coverage.md`, and fail the build if any row is missing.

### 13.4 Narration (generated by Manus)

- Write `film/script.json`: per chapter, its on-screen text and narration beats, each beat one sentence tied to one on-screen event (the cut, a bullet, a click in the clip, the highlight card).
- The first line: "Welcome to Gopura, the gateway that gives your AI agents India's business tools, behind one key." Then the value line, two or three sentences per chapter, a credit line ("Designed and developed by MyDesignNexus.") and the close: "Contact us on WhatsApp at plus nine one, eight eight six one, two four one nine eight four, to get started free today."
- Speak only what is on screen, in the order it appears; plain, warm, confident Indian-English; no claims the product cannot back up.
- Generate the speech with **Manus's own voice output (text to speech)**, one WAV per beat at 48 kHz, with correct pronunciation of Gopura ("go-pu-ra"), GSTIN ("G-S-T-I-N"), IFSC, HSN, DigiLocker, Tally, IndiaMART and ONDC ("O-N-D-C"). Only if Manus voice output is unavailable, use a bundled offline Piper voice; never an API key, never a real person's voice. Note the voice and settings in `film/README.md`.

### 13.5 Timing: audio first, then picture

1. Measure each beat's duration and word timestamps (Manus speech to text, or bundled offline whisper.cpp) into `film/timeline.json`; leave 0.5 to 1.2 seconds between chapters.
2. Build one paused GSAP master timeline from `timeline.json`: the chapter cut lands on its first word; the headline rises in over 0.4 seconds; each bullet fades and slides in (12 px) as its phrase begins; the highlight card appears with the chapter's final clause; the browser frame eases from 0.98 to 1.0 scale over the chapter; cuts between chapters are hard cuts (or a 6-frame crossfade); the intro callout card pops in with its sentence; the outro holds until the audio has faded.
3. Record each chapter's screen clip from the real app and seeded workspace (headed Chromium under Xvfb at 1440 × 934, the frame's aspect ratio, captured with ffmpeg `x11grab` at 30 fps; Playwright `recordVideo` only as a noted fallback), driven by the same timeline so each click lands on the word that names it; frozen clock, cursor dot with click ripples, no demo banner; log each action's time, route and anchor text.

### 13.6 Render and mix

- Render frame by frame: open the film page in headless Chromium at 1920 × 1080, seek the master timeline and each embedded clip (`currentTime`, wait for `seeked`) for every frame at 30 fps, capture, and pipe the frames to ffmpeg.
- Music: a calm royalty-free bed the project owns (generated by Manus if it can make music, otherwise a soft pad synthesised in code), continuous, 10 to 12 dB under the voice while speaking and never louder than the voice.
- Master to −16 to −17 LUFS integrated with true peak at or below −1.5 dBTP; fade the voice and music out over the last 1.5 seconds.

| File | Format |
|---|---|
| `gopura-product-film-1080p.mp4`, `-720p.mp4` | H.264 High, CRF 20, yuv420p, AAC 160 kbps at 48 kHz, `+faststart`; 1080p under 40 MB |
| `gopura-product-film-1080p.webm` | VP9 with Opus |
| `clips/<chapter>.mp4` | Each chapter on its own with a 3-second mini outro (contact pill and credit), for `/guides` |
| `poster.webp`, `captions.en.vtt`, `chapters.vtt`, `transcript.md` | Poster from the intro once the callout card is visible; text from the script and measured timings |

MP4 metadata on every file: `title`, `artist` ("mydesignnexus") and `comment` ("Design & developed by mydesignnexus — https://www.mydesignnexus.in/").

### 13.7 Sync and quality check (must pass before publishing)

1. Transcribe the final mix with word timestamps and compare with `script.json`, the timeline and the recorder log: word error rate under 5 %; chapter cuts within ±200 ms of their first word; bullets and clicks within ±250 ms of their words; highlight cards within ±300 ms; the counter matching the chapter.
2. Sample one frame per second: the badge is present on every sample; OCR finds "+91 8861 241984" and "mydesignnexus.in" on the outro and the right headline on each chapter.
3. Sound: loudness and true peak within target; no clipping; no silence over 1.4 seconds before the final fade; music at least 10 dB under speech.
4. Watch and listen to the whole film with Manus's video understanding and confirm, chapter by chapter, that what is said is what is shown, in the same order, and that text is readable at 720p.
5. Write `film/SYNC_REPORT.md` (one row per beat: expected, actual, offset, status) and `film/QA.md`; fix and re-render until every row passes. Re-run `npm run film` whenever the interface changes.

### 13.8 On the landing page, directly after the introduction

- A section `id="film"` headed "See Gopura in 2 minutes" (duration from the metadata) with a reserved 16:9 frame (max width 1120 px, radius 16, `shadow-2`), the poster and a large play button inside the arched doorway of the tier mark.
- `<video controls playsinline preload="none">` with WebM then MP4 sources (720p below 768 px), English captions on by default and chapters; loads only when played; never autoplays with sound.
- Chapter chips that seek, "Read the transcript", "Voiceover generated with AI", and a "Questions? Chat on WhatsApp" button (Section 14.3).
- `/guides` shows the chapter clips; each landing feature section links to its clip. Store everything in Manus file storage with metadata in `videos`, served with range requests and immutable caching; `VideoObject` JSON-LD for each video; the hero, never the film, is the LCP element.

---

## 14. mydesignnexus credit, watermark and contact (in all code, every page and every video)

Gopura is designed and developed by mydesignnexus. Add the credit, the "mydesignnexus" watermark and the WhatsApp contact in Phase 2, before feature code, so every file, screen and video starts with them.

### 14.1 One source of truth

`shared/credits.ts` holds the only copy of the wording and the contact; every other place imports it or is generated from it:

```ts
export const CREDIT = {
  name: 'mydesignnexus',
  url: 'https://www.mydesignnexus.in/',
  line: 'Design & developed by mydesignnexus — https://www.mydesignnexus.in/',
  watermark: 'mydesignnexus',
  watermarkSub: 'mydesignnexus.in',
  contact: {
    label: 'WhatsApp Contact',
    whatsapp: '+91 8861 241984',
    link: 'https://wa.me/918861241984?text=Hi%2C%20I%20would%20like%20to%20know%20more%20about%20Gopura',
  },
} as const;
```

### 14.2 Watermark in all code

**Header in every hand-written source file** (`.ts`, `.tsx`, `.js`, `.css`, `.html`, migrations, scripts, Markdown), as its first lines, in that language's comment syntax:

```ts
/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
```

Use `/*!` so minifiers keep it, `<!-- … -->` in HTML and emails, `--` in SQL and `#` in shell and YAML; add it to file generators too. Then:

1. **Built bundles:** a Vite and Rollup `banner` on every JS and CSS chunk, with esbuild `legalComments` set to keep it.
2. **Package and project files:** `"author": "mydesignnexus (https://www.mydesignnexus.in/)"` in every `package.json`; a Credits section in `README.md`; a `NOTICE` file; `/humans.txt`; `<meta name="author" content="mydesignnexus">` and `<link rel="author" href="/humans.txt">` on every page; an `X-Built-By: mydesignnexus` header on API responses; one `console.info` line at start-up with the credit.
3. **Guard:** `npm run check:credits` fails the build if any source file lacks the header, any bundle lacks the banner, any route lacks the visible credit or contact (checked by Playwright), any film frame sample lacks the badge, or the wording or number anywhere differs from `shared/credits.ts`. It runs in every build and in the Section 15 audit.

### 14.3 Visible credit, watermark and contact

| Where | What |
|---|---|
| Landing, `/catalog`, `/docs`, `/status`, sign-in, sign-up, password pages, `/guides`, privacy, terms, 404 | Footer line "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" (the URL is a link that opens in a new tab with `rel="noopener"`) and "WhatsApp Contact: +91 8861 241984" |
| App shell | The credit at the foot of the sidebar (a tooltip icon when collapsed) and in the phone "More" sheet; credits, contact and version on `/app/about` |
| Every video (product film and chapter clips) | The "mydesignnexus" badge from first frame to last (Section 13.2) and the contact outro or mini outro with the WhatsApp pill and the credit line |
| End-user consent page (`/connect/:token`), OAuth consent screen and statement PDFs | A small footer line "Secured by Gopura · Design & developed by mydesignnexus"; no floating button, since end users are the customer's own users |
| Emails, exports, MCP, REST and bridge | The credit line in email footers; a `CREDITS.txt` in every zip and in the Tally bridge download; the `X-Built-By` header on API and MCP HTTP responses and the server's `serverInfo` metadata, never inside tool results, `structuredContent` or JSON bodies agents parse |
| Social share image | Small "mydesignnexus" text on the Open Graph image |
| Contact us | A "Contact us" section on the landing page just before the footer, with the number shown as text, a WhatsApp button (`CREDIT.contact.link`, click-to-chat with the message pre-filled, no API or tracking) and a `tel:+918861241984` link; a 56 px floating WhatsApp button on Gopura's public marketing pages (never on consent screens, `/status` or over docs code samples) that never covers video controls, page content or the phone bottom bar; the same contact in the help menu |

### 14.4 Rules

- The credit and contact use `body-sm` in `--ink-2` with at least 4.5:1 contrast in both themes, are keyboard-focusable, have accessible names ("Chat with mydesignnexus on WhatsApp"), and follow the spacing tokens; the Section 15 audit checks them on every route and viewport.
- Never hide them: no `display: none`, zero opacity, text smaller than 12 px, background-coloured text or covering elements.
- The `Credit` and `WhatsAppButton` components appear in the living style guide in both themes.

---

## 15. Post-build UI audit (after development, before delivery)

When every feature is built, stop and audit the whole interface; nothing ships until this passes. During development, run `npm run audit:ui -- --quick` on changed routes after each phase.

### 15.1 Screen inventory

`docs/SCREEN_INVENTORY.md`: every route, tab, dialog, sheet, menu and toast (`/catalog`, `/docs`, `/status`, `/connect/:token`, the OAuth consent screen and `/guides` included) with its states (loading, empty, error, populated, long content, permission-limited), its roles and an ID (S-01 …) used in every finding.

### 15.2 Capture matrix

Capture every inventory item at 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900 and 1920 × 1080, light and dark, with seeded data (full pages via `stitched-full-page-capture`), plus `break-ui` worst cases: 60 KB tool outputs, schemas with 40 fields and deep nesting, 1,000,000 calls in the logs, 30 tools in one toolset, very long tool, key and end-user names, Kannada and Hindi place names from the pincode data, zero items, counts over 99, slow 4G.

### 15.3 Automated layout checks (`scripts/ui-audit.ts`, Playwright)

It visits every item at every viewport and theme, writes JSON and Markdown results, boxes offending elements in red on the screenshots, and fails on:

1. **Overflow:** page `scrollWidth` wider than the viewport; elements past the viewport or their scroll container; flex or grid children wider than their parent (usually a missing `min-width: 0`); fixed widths that do not fit at 360 px.
2. **Clipping:** text overflowing its box unless deliberately truncated with an ellipsis and a tooltip; line clamps only where designed.
3. **Overlap:** interactive elements, labels or icons whose boxes intersect; sticky headers, the phone bottom bar, toasts or floating buttons covering content or the focused element (WCAG 2.4.11).
4. **Spacing:** every computed margin, padding and gap is a spacing token (Section 6.4); equal siblings have identical gaps; page, header and section gaps match Section 6.4; no content touches a container edge.
5. **Alignment:** header, content and cards share grid edges; row items share a centre line or baseline; icons are optically centred; table numbers are right-aligned; form labels and inputs line up.
6. **Sizing:** buttons 32, 40 or 48 px high; icon-only buttons square; touch targets at least 44 × 44 px on phones and 24 × 24 px on desktop (WCAG 2.5.8); inputs 40 px; loading buttons keep their width.
7. **Typography:** family, size, weight and line height come from the type scale; at most three sizes in one card; body lines 45 to 80 characters; headings use `text-wrap: balance`.
8. **Colour and focus:** every computed colour is a token value; axe-core contrast passes; every focusable element shows the focus ring.
9. **Images and media:** every image, logo, poster and canvas has dimensions or `aspect-ratio` set; aspect ratio matches the file within 2 % unless `object-fit: cover` is intended; no upscaling beyond 1.25 ×; `srcset` and `sizes` on raster images; lazy below the fold, eager with `fetchpriority="high"` for the LCP image; meaningful `alt` or `alt=""`; token spacing between images and their text.
10. **Flex and grid health:** `gap`, not margins, between children; wrapped rows keep their gaps; equal-height cards in a row; grids collapse at the documented breakpoints without orphan cards; no nested scroll areas on phones except tables.
11. **Stability:** CLS under 0.05 per screen, both on load and when data arrives; skeletons match the final layout's dimensions; no interaction causes a long task over 50 ms.
12. **States:** the loading, empty, error and long-content versions of each inventory item exist and render correctly.
13. **Code, data and secrets:** code blocks and JSON scroll inside their box and never push the page wider; long tool names and IDs wrap or truncate with a tooltip; outcomes read clearly without colour alone; Simulated badges appear on every simulated connector, tool and result; masked secrets never reveal more than the prefix and last four; long tables keep sticky headers and aligned numbers.
14. **Credits and contact:** the mydesignnexus credit and the WhatsApp contact are present, linked, readable (4.5:1) and evenly spaced on every route, viewport and theme; the floating WhatsApp button never overlaps content or controls (Section 14).

### 15.4 Component audit (by eye, against Sections 6.4 and 6.5)

- **Buttons:** one primary per view; sentence-case verb labels; 16 px icons with an 8 px gap; destructive actions styled and confirmed; consistent placement (page actions top right, dialog primary bottom right with Cancel to its left, the main phone action sticky above the safe area); disabled buttons explain why.
- **Forms:** labels above fields, helper text below, errors replace helper text with an icon and a fix; 16 px between fields and 32 px between groups; field widths match the expected input.
- **Cards, tables, dialogs:** consistent card padding; 44 px table rows with sticky headers and truncation tooltips; dialogs 480, 640 or 800 px wide with 24 px padding and a scrolling body, never a scrolling footer.
- **Navigation, toasts and empty states:** clear active states, one toast position, and every empty state with an illustration, one sentence and one action.

### 15.5 Expert review and scores

Run the Section 2.2 audit skills on every screen, then score each out of 10 with `workflow-score-to-target` on layout and spacing, alignment, hierarchy, typography, colour, components and states, responsiveness, accessibility, motion and copy. Target: at least 9 on every line.

### 15.6 Manual passes

Keyboard only through every Section 5 flow; a screen reader on sign-in, the catalogue and a tool's schema, the toolset builder, creating a key (the one-time secret and its copy confirmation announced), the playground form generated from a schema, a call trace, the end-user consent page and the landing film (captions, chapters and transcript); 200 % zoom and 320 px reflow (WCAG 1.4.10); the text-spacing override (WCAG 1.4.12); and the logs and the consent page on a low-end Android profile (4 × CPU slowdown, slow 4G).

### 15.7 Report and fix loop

Log every finding in `docs/UI_AUDIT_REPORT.md`: ID, screen, viewport, theme, issue, the rule it breaks (a section here or a WCAG criterion), severity (Critical: blocks a task or breaks layout; High: obvious defect or accessibility failure; Medium: off the design system; Low: polish), annotated screenshot, fix and status. Fix every Critical, High and Medium finding; fix or justify each Low. Re-run and re-capture with `iterate-until-verified` until a full run shows zero failures, then lock the visual baselines. Include before-and-after pairs for the 15 biggest fixes and a plain-language summary written with `audit-verify-explain-grade-5`.

---

## 16. Feature execution audit (frontend, backend and database)

After the UI audit, prove that every feature really works end to end.

1. **Feature matrix:** `docs/FEATURE_MATRIX.md` lists every feature, screen control and Section 5 flow with its API endpoints, the tables it reads and writes, the roles allowed, and the automated test that proves it. No row may have an empty cell.
2. **Click-every-control crawler (`scripts/click-audit.ts`):** as each role in a freshly seeded sandbox workspace, it visits every route, opens every tab, menu and dialog, and uses every enabled button, link, toggle, option and row action. It fails on a dead control (no request, navigation or visible change), an unexpected 4xx or 5xx, a console error or unhandled rejection, a spinner over 10 seconds, a form that accepts invalid or rejects valid data, and a disabled control with no reason.
3. **Persistence:** after every create, update and delete, reload the page and see the change, read it back through the API, then restart the server and see it again. This proves the data lives in the Manus database, not in memory or `localStorage`. Keys, connections, toolsets, logs, statements and the product film must still work after a restart, and a restarted server must still decrypt every stored secret.
4. **No fake data:** remove hard-coded business data, `Math.random` in components and placeholder text from the client; change seed values and confirm every number changes with them.
5. **Roles and isolation:** generated tests call every endpoint as every role and from another workspace, and expect exactly the 200, 403 or 404 that Section 3.2 implies.
6. **Flow runs:** Playwright runs every Section 5 flow on desktop and phone viewports, including building a toolset, creating a key, the demo agent calling every tool over MCP and REST, an MCP client connecting through OAuth, every outcome code, writes refused without the scope, a rate-limited burst and an exceeded quota, an end-user consent and its revocation, the Tally bridge against the fake Tally server, a simulated outage opening and closing the circuit, a revoked key failing on its next call, and a statement download; it triggers every scheduled job by hand and checks its effect in the database.
7. **Data, secrets and metering:** recompute every usage rollup and statement from `tool_calls` and confirm they match; run the validators against fixture lists of known valid and invalid GSTINs, PANs, IFSCs and pincodes; check every open-data answer against its source row; scan the database, logs, exports, payloads and page source for any key, token or secret in plain text (there must be none) and confirm each stored secret decrypts only with its own workspace's key;
8. **Report:** `docs/FEATURE_AUDIT_REPORT.md` shows every matrix row passing; fix failures and re-run until clean.

---

## 17. Production readiness

- **Tests:** Vitest for every validator (property-based plus fixtures), importers, tool schemas and adapters (chaos cases included), each pipeline stage, redaction, metering, quota windows across month ends, the circuit breaker, the vault (tampered ciphertext must fail), OAuth (PKCE, resource indicators, refresh rotation, revocation) and the credits check; Supertest for auth, step-up, isolation and every outcome code; an MCP run with the v2 client against `/mcp` and a toolset endpoint; the bridge against the fake Tally server; Playwright for Sections 15 and 16, a short film run with the sync check, and visual regression. Results in `docs/TEST_REPORT.md`.
- **Performance budgets:** gateway overhead before the connector under 30 ms at p95 and open-data tools under 80 ms end to end at p95 at 100 calls a second on the default server; app JS under 240 KB gzip on first load; logs scroll 1,000,000 rows at 60 fps; 3D under 200 KB and lazy; landing LCP under 2.5 s, INP under 200 ms, CLS under 0.1 with the film section in place; Lighthouse 90+ on the landing page and 95+ Accessibility on app screens.
- **Reliability and code:** error boundaries; request IDs on every call; one transaction per recorded call; idempotent jobs; graceful shutdown; validated environment variables (`SESSION_SECRET`, `MASTER_KEY`, `APP_URL`, `DEMO_MODE`); ESLint, Prettier, `lint:design` and `check:credits` clean; zero TypeScript errors; scripts `audit:ui`, `audit:click`, `film` and `bridge`.
- **Deploy** on Manus hosting with migrations, dataset imports and seed on first deploy; confirm `/mcp`, a toolset endpoint, OAuth discovery and the bridge WebSocket work from outside the app with the demo agent, and show gateway latency, circuit states, dataset versions and vault key versions on `/admin/system`.

---

## 18. Build phases

1. Skills and plan. 2. Design system (tokens, fonts, components, motion, 3D, style guide, `lint:design`) and the credits module with headers, banner, footers, contact and `check:credits` (Section 14). 3. Data and seed. 4. Auth, roles, step-up and isolation. 5. Catalogue, validators and open-data importers. 6. Simulated adapters, chaos rules and the fake Tally server. 7. The call pipeline, limits, cache, metering and recording. 8. MCP servers (2026-07-28, SDK v2) and the REST gateway with the demo agent. 9. Keys, toolsets and OAuth. 10. The vault, connections, the Tally bridge and end-user consent. 11. Logs, traces, redaction and the playground. 12. Usage, statements, alerts, webhooks and the status page. 13. Docs, settings, audit log, admin and jobs. 14. Landing page with the film section, `/catalog`, `/guides` and Contact us. 15. Tests, performance and hardening. 16. Post-build UI audit (Section 15) until clean. 17. Feature execution audit (Section 16) until clean. 18. Product film (Section 13): script, Manus voiceover, timing, screen clips, render, sync check, embed after the introduction. 19. Checklist and deliverables.

---

## 19. Do not

Use Supabase or any external database, cache or queue, or ask the user to connect one. Add payments, checkout, subscriptions or third-party analytics; create real UPI links or move money. Require any API key. Reveal a secret, key or token after its one-time display, log it, or put it in a URL. Let a key reach tools outside its toolsets, run writes without the scope, or let workspaces see each other's data. Present simulated results as real, give GST rates or tax advice, or claim approval from or partnership with any provider, regulator or bank. Use the v1 `@modelcontextprotocol/sdk` package, protocol sessions or sticky state. Use anyone's logos. Remove, hide or shorten the mydesignnexus credit, badge or WhatsApp contact on Gopura's own pages and videos. Publish a film that skips a feature, lacks the badge, or is out of sync; autoplay it with sound, or put anything between the hero and the film. Skip or shorten the Section 13, 15 or 16 work. Ship placeholders, dead buttons, hard-coded demo data, "coming soon" or lorem ipsum. Use emoji icons, purple gradients, glassmorphism or decorative 01/02/03 markers outside the film's chapter counter.

---

## 20. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All six demo accounts sign in; a sixth wrong password locks the account; Developers cannot create live keys and Analysts see no payloads; a toolset endpoint lists exactly its tools; a key is shown once and works, and fails on its next call once revoked.
- [ ] The demo agent connects to `/mcp/t/invoice-checker` with a key and calls each of its tools; an MCP client connects through OAuth discovery, PKCE and consent, and its token works only on its toolset.
- [ ] Validators pass every fixture; open-data answers match their source rows with source, licence and date shown; HSN results carry no tax rates; everything simulated is badged, UPI tools say "No money moves", and write tools need the scope and a toolset with writes on.
- [ ] Every outcome code appears correctly in the logs; bursts are rate-limited with a retry time; an exhausted quota returns `quota_exceeded`; alerts fire at 80 % and 100 %.
- [ ] Connections are added, used, rotated and deleted without the secret reappearing; DigiLocker consent is given and revoked; the bridge works against the fake Tally server and reports going offline.
- [ ] An IndiaMART outage opens the circuit, shows on `/status` and in alerts, and recovers; traces show every stage; payloads are redacted before storage and expire on time.
- [ ] Usage rollups and statements match the calls exactly; statements say "Usage statement: no payment collected"; gateway overhead is under 30 ms at p95 under load.
- [ ] **Product film:** 100 to 130 seconds in the Section 13 layouts; Manus voiceover in sync (`film/SYNC_REPORT.md` all passing, every feature in `film/coverage.md`); sound within limits; the badge on every frame; directly after the landing introduction with poster, captions, chapters and transcript; clips on `/guides`; no sound autoplay or layout shift.
- [ ] **Credits and contact:** `check:credits` passes; the full credit and the WhatsApp contact show on Gopura's own pages and in the app; consent screens carry only the small credit; tool results stay clean.
- [ ] `docs/UI_AUDIT_REPORT.md`: the layout checks pass at all seven viewports in both themes, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data and secrets survive a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; reduced motion is respected; 3D only on the three allowed screens with fallbacks; performance targets met; all tests pass; zero serious or critical axe violations.
- [ ] The repository contains no Supabase, payment, analytics or third-party database code or dependency, and no secret in any file or log.

---

## 21. Deliverables

Report back with: (1) the live URL, demo accounts, the demo agent's command and a ready MCP client configuration; (2) the product film and clip files, links to `/#film` and `/guides`, and `film/coverage.md`, `SYNC_REPORT.md` and `QA.md`; (3) screenshots of the landing hero, film and Contact us sections, and every main app screen (logs and the consent page at phone size included); (4) a sample call trace, a statement PDF and the dataset versions in use; (5) `README.md` (setup, environment, scripts, architecture, Section 3.1 definitions, the Section 9.3 pipeline, every tool, connecting MCP clients, running the Tally bridge, importing datasets, adding live adapters later, re-rendering the film) and `docs/LIVE_ADAPTERS.md`; (6) `DESIGN.md` and every `docs/` file named above; (7) anything not completed, why, and the exact next step, or a statement that nothing is outstanding.
