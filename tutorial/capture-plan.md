<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Current-app tutorial capture plan

**Credit:** Design & developed by mydesignnexus — https://www.mydesignnexus.in/  
**Contact:** WhatsApp Contact: +91 8861 241984 — https://wa.me/918861241984

## What this is

This is the capture plan for the complete current-app tutorial in `tutorial/script.json`. It is separate from the original gated 100–130 second product-film release. Do not run `pnpm film`, do not create media assets, and do not imply that this tutorial closes the release or acceptance gates.

## Seed and safe setup

The app contains fictional seeded workspaces and accounts:

| Account chip | Email | Role / workspace |
|---|---|---|
| Owner | `owner@navya.demo` | Owner / Navya Agents |
| Admin | `admin@navya.demo` | Admin / Navya Agents |
| Developer | `dev@navya.demo` | Developer / Navya Agents |
| Analyst | `analyst@navya.demo` | Analyst / Navya Agents |
| Mysuru owner | `owner@mysuru.demo` | Owner / Mysuru Exports |
| Platform admin | `admin@gopura.demo` | Platform admin |

The shared fictional demo password is `Demo@12345`. It is public demo data, not an upstream secret. Never type or retain it in a visible recording. Use `owner@navya.demo` for the main walkthrough and the Platform admin chip only for Chapter 12. Do not use real company data, real GST or PAN details, real provider credentials, or a real end-user identity.

## Start and commands

From `/home/ubuntu/gopura`, use Node.js twenty-two and pnpm ten point eighteen point zero:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The browser is served on `http://localhost:3000` unless `PORT` is set. For the terminal chapter, first create the one-time Test key in the UI and put it in a local masked environment variable. Never put the key in a URL.

```bash
GOPURA_URL=http://localhost:3000 \
GOPURA_TOOLSET=invoice-checker \
GOPURA_KEY="$YOUR_ONE_TIME_KEY" \
pnpm exec tsx examples/demo-agent.ts
```

The bundled agent uses the official MCP TypeScript client, connects to `/mcp/t/invoice-checker`, lists the scoped tools, and calls each documented fixture over MCP and REST. Capture tool count and HTTP status only; suppress the key and any full result that could contain sensitive values.

For the fictional Tally bridge demonstration, start the fake XML service in a separate terminal, issue the once-only bridge token as Owner/Admin through the password-step-up API, then run the outbound client:

```bash
pnpm exec tsx examples/fake-tally/server.ts

GOPURA_BRIDGE_URL=ws://localhost:3000/bridge \
GOPURA_BRIDGE_TOKEN="$YOUR_BRIDGE_TOKEN" \
TALLY_URL=http://127.0.0.1:9000 pnpm bridge
```

The bridge is outbound from the machine near Tally, uses an Authorization header and a version/nonce handshake, and allows only companies, ledgers, balances, vouchers, and stock reads. The fake service is not a live TallyPrime installation. Credential-dependent GST, PAN, IndiaMART, DigiLocker, and ONDC adapters remain simulations; adding an encrypted connection does not make them live. UPI is simulation-only and moves no money. HSN/SAC is a two-row sample without tax rates.

## Capture order and selectors

Run the chapters in numeric order. Prefer role/name and label selectors from the implementation, for example:

- `getByRole('button', {name: 'Owner'})`, `getByLabel('Password')`, `getByRole('button', {name: /Sign in/})`.
- `getByLabel('Workspace')`, `getByLabel('Environment')`, and `getByRole('link', {name: 'Toolsets'})`.
- `getByPlaceholder('Search tools or connectors')`, `getByLabel('Filter by data mode')`, and `getByRole('link', {name: /hsn_search/})`.
- `getByLabel('Toolset name')`, `getByLabel('Endpoint slug')`, `getByRole('button', {name: 'Save toolset'})`, and `getByRole('button', {name: 'Restore'})`.
- `getByRole('button', {name: /Create a key/})`, `getByRole('button', {name: 'I saved it'})`, and `getByRole('button', {name: 'Revoke'})`.
- `getByRole('button', {name: /Add connection/})`, `getByLabel('Connection label')`, and `getByLabel('Write-only secret')`.
- `getByRole('button', {name: /Add end user/})`, `getByLabel('Display name')`, `getByLabel('External ID')`, `getByRole('button', {name: 'Create connect link'})`, and `getByRole('button', {name: 'Approve access'})`.
- `getByLabel('Toolset')`, `getByLabel('Tool')`, `getByRole('button', {name: 'Use example'})`, and `getByRole('button', {name: 'Run tool'})`.
- `getByLabel('Search call logs')`, `getByRole('button', {name: /Replay trace/})`, `getByText('Redacted request and response')`, and `getByText('Usage statement: no payment collected')`.
- `getByRole('tab', {name: 'Team'})`, `getByRole('button', {name: /Invite member/})`, and `getByRole('button', {name: /Run integrity check/})`.

If a selector fails because seeded rows changed, use the visible accessible name from the current UI rather than a CSS class or generated React structure. Do not modify the frontend or backend to add selectors for this tutorial.

## Redaction and recording rules

Before every chapter, verify that password inputs, connection secret inputs, one-time key displays, bridge token values, OAuth authorization codes, refresh/access tokens, connect-link tokens, invitation links, and bearer headers are hidden or replaced with `[masked]`. Capture only prefixes and last four characters where the UI intentionally exposes them. Use fictional names and IDs such as `Demo accounting`, `eu_demo_01`, and `Demo Person`.

Keep the app's own demo banner, Simulated/Open data/Live badges, source labels, sample-dataset labels, and “no payment collected” copy in frame. Do not crop away limitations. Do not show a real provider logo, upstream confirmation, payment transfer, tax rate, identity document, or production-readiness language.

## Cleanup and acceptance boundary

After the terminal demonstration, revoke the temporary gateway key and bridge token, revoke end-user consent, delete any fictional connection created for capture, resolve or remove the fictional alert, sign out, and leave no secret in screenshots, terminal scrollback, or downloaded artifacts. The tutorial documents the current development implementation only; full acceptance, performance, accessibility, persistence, and the gated film remain separate work.
