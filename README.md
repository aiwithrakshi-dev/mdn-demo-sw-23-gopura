# Gopura

**MDN-DEMO-SW-23** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-23 |
| Live demo | https://gopura-efbftgan.manus.space/ |
| Prompt | https://drive.google.com/file/d/1UEDge_RH9HJW_IX11QiOvDN7mnz24PBJ/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1EkulBmItFT5e5WoPRhmVLxEngyHQ31Na/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gopura — India's business tools. One key.

Gopura is an India-focused MCP gateway and developer console built with React, TypeScript, Vite, Express and Drizzle on the Manus-managed MySQL database. It has ten connectors, 30 deterministic tools, scoped toolsets, hashed one-time gateway keys, a write-only encrypted vault, redacted traces and per-call usage statements. No payment is collected. UPI tools are simulations and move no money.

**Release state:** working development implementation, not an accepted production release. The full Section 15/16 audits and performance/manual accessibility gates remain incomplete. The product-film source is prepared but narration, rendered film, captions and verified media are not delivered. Publication is withheld under the specification's audit-first condition. Read `docs/RELEASE_GATES.md`, `docs/ACCEPTANCE.md` and the audit reports rather than interpreting a build or checkpoint as acceptance.

## Start the project

Use Node.js 22 and pnpm 10.18.0. In the Manus project environment:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The application listens on `PORT` (default 3000), serves the browser, `/api/v1`, `/mcp`, `/mcp/t/:slug` and `/bridge` from one origin, and uses the provisioned `DATABASE_URL`. Do not create an external database or paste an external DSN. Production builds use `pnpm build` and `pnpm start`; the Dockerfile installs Chromium and its OS dependencies for statement PDFs.

Runtime private values stay server-side. `DATABASE_URL` and `MANUS_JWT_SECRET` are platform-provided in this environment. Dedicated `MASTER_KEY` and `SESSION_SECRET` configuration/validation is still an outstanding production-hardening requirement; the implemented vault uses the platform signing secret as a fail-closed KEK fallback when no dedicated master key is present. Do not print or commit these values. `APP_URL` should be an explicitly configured actual public HTTPS origin before publication; canonical/social absolute URLs are omitted rather than guessed while it is absent. Demo reset links are intentionally shown only in the demo response, never as plaintext notification records.

The database and storage are Manus-managed. Development and publication share the database. Tests create fictional audit fixtures there; do not run destructive resets against records you need to retain.

## Demo accounts

The fictional seed contains Navya Retail (Builder, 28,000 historical calls) and Mysuru Foods (Free, 2,000 historical calls), spread across 45 days. Additional test fixtures can increase current totals; they are not counted as part of the original 30,000-call seed.

| Email | Role |
|---|---|
| owner@navya.demo | Owner |
| admin@navya.demo | Admin |
| dev@navya.demo | Developer |
| analyst@navya.demo | Analyst |
| owner@mysuru.demo | Mysuru Owner |
| admin@gopura.demo | Platform admin |

The shared demo password is `Demo@12345`. These credentials are deliberately public fictional demo credentials, not private upstream secrets. Owners/Admins manage connections. Developers issue test/read keys only and cannot enable writes or issue live keys. Analysts are read-only and receive no call payloads. Platform-admin endpoints are separately authorized.

## Connect a demo agent

Sign in as a Navya Owner, create a key for the Invoice checker toolset, and save the one-time secret. It is stored hashed and cannot be read again. Do not use a seeded secret guessed from source.

```bash
GOPURA_URL=http://localhost:3000 GOPURA_TOOLSET=invoice-checker \
GOPURA_KEY="$YOUR_ONE_TIME_KEY" pnpm exec tsx examples/demo-agent.ts
```

The example uses the official `@modelcontextprotocol/client@2.4.0` client, connects to the scoped Streamable HTTP endpoint, lists its tools, and exercises each listed tool over both MCP and REST with the documented fixture. The default invoice toolset is read-only. An all-tools demo requires explicit write-enabled toolsets, `tools:write`, password step-up, and approved DigiLocker end-user consent. Set `GOPURA_END_USER_ID` to that user's external ID for those fixtures.

Ready client configuration, substituting your actual gateway origin and one-time key through your client's secret/environment mechanism:

```json
{
  "mcpServers": {
    "gopura": {
      "url": "https://YOUR_ACTUAL_GATEWAY_ORIGIN/mcp/t/invoice-checker",
      "headers": { "Authorization": "Bearer ${GOPURA_KEY}" }
    }
  }
}
```

The placeholder is not a published URL. Never put a key in a URL. The official v2 server, Express adapter and Node transport handle stateless Streamable HTTP. OAuth discovery, S256 PKCE, consent, resource-bound access tokens, refresh rotation and grant revocation are implemented; use the authorized toolset resource, not a different discovery endpoint, when presenting a resource-bound token.

## Definitions and call processing

A workspace is one customer's team and records. A connector is one business rail; a tool is an operation with schemas, data mode, unit cost and read/write semantics. A toolset is a focused bundle with its own MCP endpoint. A gateway key is a hashed, scoped agent credential shown once. A connection is an encrypted workspace-owned upstream credential. An end user is a person whose document access requires explicit consent. A tool call is a recorded request, including refusals. A unit is metered usage, and a plan is an administrator-assigned quota rather than a subscription or checkout.

The pipeline authenticates the key or OAuth context, authorizes toolset/scopes/write permissions and end-user consent, validates Zod input, applies database-backed rate windows and monthly quota, checks the cache/circuit, calls a source-backed or deterministic simulated adapter, redacts payloads, and inserts the call and actual stage timings. Cache hits use zero units. Open-data requests use 1 unit, simulated reads 3 and writes 5. Known tool executions are transactionally recorded with workspace locking; an isolated eight-call quota-1 fixture proved one charged unit, seven recorded refusals and deduplicated threshold alerts. Target gateway-overhead performance remains unverified; see ATOMIC_METERING.md and the feature report.

Secrets use AES-256-GCM with workspace-bound associated data and random wrapped data-encryption keys. Connections are write-only, passwords are hashed, and sessions/key/token records use hashes. Public HTTPS Preview cookies use `SameSite=None; Secure` to support the cross-site embedded Preview; local HTTP handling is separate.

## Tally bridge

First run the fictional fake XML service:

```bash
pnpm exec tsx examples/fake-tally/server.ts
```

As a workspace Owner/Admin, issue an outbound bridge token using the password-step-up API at `/api/v1/bridge/token`. Save that once-only token. Use the variable names accepted by the example:

```bash
GOPURA_BRIDGE_URL=ws://localhost:3000/bridge \
GOPURA_BRIDGE_TOKEN="$YOUR_BRIDGE_TOKEN" \
TALLY_URL=http://127.0.0.1:9000 pnpm bridge
```

The client reconnects outbound, authenticates in a header, performs the version/nonce handshake and accepts only companies, ledgers, balances, vouchers and stock read operations. Responses have correlation IDs, size/time limits and XML validation. Disconnect/revocation closes pending requests and reports offline. `scripts/bridge-smoke.mjs` exercises the real bridge with the fake service; its artifact is not proof of a live TallyPrime installation.

## Data imports and provider boundaries

`datasets/source/` contains downloaded GeoNames India postal and Razorpay/RBI-derived IFSC source archives. `scripts/import-open-data.py` validates and normalizes them into gzip JSON under `datasets/normalized/` with hashes, source URLs, licenses, dates and counts. The server preloads these read-only files and does not call a third-party lookup API at runtime. HSN/SAC remains a two-row classification sample with no tax rates; its full source/license verification is still open. See `docs/DATASETS.md` for actual versions and storage receipts.

`docs/LIVE_ADAPTERS.md` describes the implemented Tally transport and the unimplemented credential-dependent providers. Adding a vault credential does not turn an unimplemented provider live. Simulated responses must remain explicitly labelled. No bank/provider logo, regulatory approval or partnership is claimed.

## Architecture and maintenance

`client/src/pages` contains landing, authentication, public reference and console routes. `client/src/components` holds accessible shared controls, the admin UI, lazy JSON editor and lazy gateway scene. `shared/credits.ts` is the product/credit/contact source. `shared/catalog.ts` defines tools and simulations. `server/gopura` contains scoped REST/MCP execution, schema bootstrapping, vault, bridge, jobs, PDF and source-backed lookup support. `drizzle/` contains checked-in migrations. `film/` contains GSAP scene source, the script/storyboard and strict render/audit pipeline. `docs/` contains specification coverage and evidence.

Idempotent database jobs expire payloads and cache records and check integrity; the platform admin can trigger supported jobs manually. Public initial HTML includes content-bearing catalogue/docs/guides/legal pages and route-specific metadata without private records. Missing public routes and tools return real 404 responses; private app/consent/auth pages are noindex.

## Commands and evidence

| Command | Purpose |
|---|---|
| `pnpm check` | TypeScript check |
| `pnpm test` | Vitest fixtures and contracts |
| `pnpm build` | Production browser/server output |
| `pnpm db:migrate` | Checked-in Drizzle migrations |
| `pnpm lint:design` | Limited design-token/forbidden-aesthetic guard |
| `pnpm check:credits -- --bundles` | Source and emitted JS/CSS attribution |
| `pnpm audit:ui` | Basic route geometry matrix; not full WCAG/state coverage |
| `pnpm audit:ui -- --quick` | Affected phone/desktop basic captures |
| `pnpm audit:click` | Six-role route loading plus selected critical controls; not exhaustive crawler |
| `pnpm audit:features` | Real HTTP contract/permission execution report |
| `pnpm bridge` | Outbound Tally client |
| `pnpm film` | Strict film pipeline, which fails closed until readiness/evidence inputs exist |

The film requires a clean full app audit, real app screen clips, 27 measured Manus narration beats, word timestamps, sync/coverage evidence and `film/APP_READY`. It must be 100–130 seconds with the specified audio levels, credit on every frame, captions/chapters/transcript and seven guide clips. That work has not been bypassed with placeholder video or falsely verified metadata. Read `film/README.md`, `film/storyboard.md`, `film/SYNC_REPORT.md` and `film/QA.md` for the prepared pipeline and pending evidence.

## Credits and contact

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

WhatsApp Contact: +91 8861 241984 — https://wa.me/918861241984

The required full credit/contact is retained on owned surfaces; consent uses the specified smaller attribution. Source headers, NOTICE, humans.txt and build banners preserve attribution. A source guard does not certify an absent film.
