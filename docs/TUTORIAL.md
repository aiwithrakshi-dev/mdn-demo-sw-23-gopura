<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gopura current-app user tutorial

**Credit:** Design & developed by mydesignnexus — https://www.mydesignnexus.in/  
**Contact:** WhatsApp Contact: +91 8861 241984 — https://wa.me/918861241984

## Read this first

This document and the companion `tutorial/script.json` are a complete user tutorial for the current implemented Gopura app. They are deliberately separate from the original gated 100–130 second product-film release. They do not replace the film pipeline, acceptance ledger, performance evidence, accessibility review, persistence proof, or publication decision. Describe Gopura here as a **current demonstration** or **development implementation**, never as production-ready. Latest status: final tutorial media, managed storage, fourteen tutorial metadata rows, and eleven actual-Preview playback checks passed. Open Preview and choose Watch the tutorial, or open Guides for the thirteen clips. Use fullscreen for dense application text on small screens. One-time secret values are intentionally hidden in the recording; they do appear once during your own local key creation.

Gopura is an India-focused MCP gateway and developer console. A workspace owns toolsets, gateway keys, encrypted connections, end users, logs, usage, alerts, audit events, and settings. The catalogue distinguishes open data, simulated, and live modes. The current demo does not collect payment; UPI tools are simulations and move no money.

## Seeded fictional accounts

The public login screen provides six demo chips. Use the shared fictional password `Demo@12345` only in the local demo session and never record it visibly.

| Email | Role | Workspace |
|---|---|---|
| `owner@navya.demo` | Owner | Navya Agents |
| `admin@navya.demo` | Admin | Navya Agents |
| `dev@navya.demo` | Developer | Navya Agents |
| `analyst@navya.demo` | Analyst | Navya Agents |
| `owner@mysuru.demo` | Owner | Mysuru Exports |
| `admin@gopura.demo` | Platform admin | Platform administration |

Navya Agents is seeded as Builder with historical fictional calls; Mysuru Exports is seeded as Free. The workspace selector is the isolation boundary. Owners and Admins manage connections; Developers create test/read access but cannot enable writes or issue live keys; Analysts are read-only and do not receive call payloads; Platform admin routes are separately authorised.

## Start the app

From `/home/ubuntu/gopura`, use Node.js twenty-two and pnpm ten point eighteen point zero:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The application normally opens at `http://localhost:3000`. It serves the browser, `/api/v1`, `/mcp`, scoped `/mcp/t/:slug`, and the bridge from one origin. Use the provisioned Manus-managed database; do not paste an external DSN or create a second database.

## Blank-loading fix and startup evidence

The user-reported normal direct blank was not reproduced. The implemented safeguards are safe storage access, an independent public fallback outside the React root, dynamic `App` recovery for interrupted imports, an application `ErrorBoundary`, and a lazy-3D fallback that retains the gateway illustration. Focused actual managed-Preview startup scenarios all passed: normal desktop, blocked storage, phone, no WebGL, failed module download, JavaScript disabled, embedded blocked storage, and slow network. These eight checks are resilience evidence only; they do not certify production acceptance.

## Thirteen-chapter walkthrough

1. **Sign in** at `/login` with the fictional Owner chip. Observe the Demo workspace banner and its “no money moves” boundary.
2. **Inspect roles and workspace** from `/app`. Sign out, choose Mysuru owner, then sign out and return to Navya Owner; use the Account view to see the current role.
3. **Browse the public catalogue** at `/catalog`. Filter HSN to Open data; `hsn_search` returns the bundled two-row sample with no tax rates. Filter Simulated and inspect a UPI contract. Public Try it is limited to read-only open-data tools; `pincode_lookup` with `560001` is a useful sample.
4. **Build a toolset** at `/app/toolsets`. Create a disposable Tutorial invoice checker with a unique `tutorial-invoice-...` slug, select read-only GST, PAN, pincode, IFSC, and HSN tools, save, edit, and inspect version history. Restore is a confirmed configuration snapshot operation; credentials are never in the snapshot.
5. **Create and revoke a key** at `/app/keys`. Issue a Test key with `tools:read`, save the once-only secret outside the recording, and confirm that the list later shows only its prefix and last four characters. OAuth discovery is public through `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`; the browser consent screen shows the client, toolset, and scopes before approval.
6. **Protect connections and understand Tally** at `/app/connections`. Add only fictional connection data. The UI is write-only and encrypted; a connection alone does not make an unimplemented provider live. Tally uses an outbound bridge and an allowlist of read operations.
7. **Collect and revoke end-user consent** at `/app/end-users`. Add a fictional end user, create a connect link, open `/connect/:token` in a clean context, review purpose and scopes, approve, then return and revoke. DigiLocker results remain labelled simulated.
8. **Run a playground lookup** at `/app/playground`. Choose your tutorial toolset and `pincode_lookup`, load the example, run it, and observe response, mode, units, and Logged.
9. **Inspect a redacted trace** at `/app/logs`. Search `pincode_lookup`, open the call, read outcome, units, latency, transport, stages, and redacted request/response. Analysts see metadata-only access.
10. **Read usage and statements** at `/app/usage`. Open-data calls use one unit, simulated reads three, simulated writes five, and cache hits zero. Export CSV or PDF and keep “Usage statement: no payment collected” visible.
11. **Review operations signals** at `/app/alerts`, `/status`, and `/app/audit`. Create and resolve a fictional alert, refresh current connector health, and inspect access/configuration events. These are current signals, not uptime or load-test guarantees.
12. **Manage workspace and platform views** at `/app/settings` and `/admin`. Settings includes Workspace, Team, Redaction, Retention, IP allowlist, Data, and Account. The Platform admin console includes Workspaces, Plans, Connectors, Datasets, Chaos controls, Watermark, Users, and System. Chaos controls affect simulated connectors only.
13. **Connect a client** at `/docs` and in a terminal. Use the scoped endpoint and keep the one-time key in an environment variable. The docs show both MCP and REST request shapes.

`tutorial/capture-results.json` records 13/13 real verified chapters with no partial chapters. Chapter 4 includes the selective version-history refresh repair; its repaired capture is evidence of the current demonstration flow, not a claim that the full acceptance ledger is closed.

## Current tutorial media status and reproducibility policy

The additional version is `tutorial-20261204`. It is a current-demo tutorial and tutorial-chapter asset set only, using kinds `tutorial` and `tutorial-chapter`; it is never the original `product-film`. The 13 WAV narrations use voice `en-in-tutor-12` (`en-IN`); spoken narration is approximately 458.32 seconds and the assembled master timeline is 467.988 seconds (about 7 minutes 48 seconds). One Manus-generated music piece is 177.867755 seconds, although 330 seconds were requested; that same piece is looped quietly under the voice, with no stitched separate generations.

The source cleaner removes59.0 seconds of uniform loading-only intervals. Its helper masking applies only to the public demo-password text; a separate pass hides the once-only key line in05: the final precise pixel detector has no masks in non-login chapters 03–11 and masks only chapters 01, 02, 12, and 13. The original raw recordings and login reference must not be delivered. The final asset bundle is intended to contain cleaned footage, generated narration and music, and STT inputs; the code archive contains the fonts and scripts needed to reproduce the process. The sanitized final render passed 37 technical checks and whole-video review of all thirteen chapters. Eleven actual-Preview playback checks passed, including captions, mobile720p, retry and all chapter seeks. Immutable managed paths are in tutorial/assets.json; registration contains one tutorial master and thirteen current-version chapters. Details and limits are in tutorial/QA.md and docs/CORRECTION_HANDOFF.md.

## Exact demo-agent command

Create the `invoice-checker` Test key in the UI first. Then run this exact form, substituting the one-time value through your shell secret mechanism:

```bash
GOPURA_URL=http://localhost:3000 \
GOPURA_TOOLSET=invoice-checker \
GOPURA_KEY="$YOUR_ONE_TIME_KEY" \
pnpm exec tsx examples/demo-agent.ts
```

The official MCP TypeScript client connects to `/mcp/t/invoice-checker`, completes the handshake, lists its scoped tools, and calls each documented fixture over MCP and REST. Capture only the count and status. Never print the key, place it in a URL, or commit it.

## Exact Tally bridge command

The implemented bridge is an outbound WebSocket transport for the machine near Tally. Start the fictional fake XML service, issue a once-only bridge token as Owner/Admin through `/api/v1/bridge/token`, and run:

```bash
pnpm exec tsx examples/fake-tally/server.ts

GOPURA_BRIDGE_URL=ws://localhost:3000/bridge \
GOPURA_BRIDGE_TOKEN="$YOUR_BRIDGE_TOKEN" \
TALLY_URL=http://127.0.0.1:9000 pnpm bridge
```

It performs a version/nonce handshake and accepts only companies, ledgers, balances, vouchers, and stock reads. It records connected/offline state and revocation. The fake service is not proof of a live TallyPrime installation.

## Boundaries to narrate, not hide

Open-data answers come from bundled directories and sample metadata. HSN/SAC currently has only two sample rows and no tax rates. GSTIN and PAN validation use bundled rules; GST taxpayer/filing search, PAN name verification, IndiaMART, DigiLocker and ONDC use deterministic simulations. Pincode uses the downloaded GeoNames postal directory and IFSC the downloaded Razorpay open-source directory, with source metadata rather than provider endorsements. UPI never moves money. An encrypted connection does not turn a provider live. Plans are administrator-set quotas, not subscriptions or checkout. OAuth discovery and consent surfaces are implemented, but keep authorization codes and tokens masked. The acceptance ledger remains unfinished, and the current app should not be represented as a production release.

Before finishing capture, revoke temporary gateway and bridge keys, revoke end-user consent, delete fictional connections, resolve the fictional alert, sign out, and verify that no secret remains in screenshots or terminal output.
