<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Gopura current demonstration tutorial storyboard

**Credit:** Design & developed by mydesignnexus — https://www.mydesignnexus.in/  
**Contact:** WhatsApp Contact: +91 8861 241984 — https://wa.me/918861241984

## Scope

This storyboard is for a complete user tutorial of the current implemented app. It is **not** the original gated 100–130 second product-film release, does not replace the film pipeline, and must not be presented as a production-readiness film. The tone is warm Indian English, with a calm operator-led pace. Narration is in `tutorial/script.json`; this board only maps the demonstration beats and capture intent.

| Ch. | Route / surface | Story beat | Capture result |
|---|---|---|---|
| 01 | `/login` | Choose the fictional Owner chip, sign in, and establish the demo boundary. | Workspace overview, demo banner, no secrets visible. |
| 02 | `/app` | Switch Mysuru Exports and back to Navya Agents; show the Test environment choice and six seeded roles. | Workspace isolation and role framing, not a role-permission claim beyond the UI. |
| 03 | `/catalog` | Filter HSN to Open data, inspect `hsn_search`, then run the public `pincode_lookup` example. | Source/sample label, no HSN tax rates, and a real returned sample row. |
| 04 | `/app/toolsets` and detail | Build Invoice checker, select read tools, save, edit once, and show version history and Restore confirmation. | Scoped MCP endpoint and configuration-only snapshots. |
| 05 | `/app/keys` and OAuth discovery | Create a Test read key, display it once, mask it, then show revoke and public OAuth discovery. | One-time secret handling, visible prefix/last four only, no tokens or codes. |
| 06 | `/app/connections` | Add a fictional encrypted connection and open the Tally bridge guidance. | Masked suffix, Simulated badge, allowlisted bridge boundary. |
| 07 | `/app/end-users` and `/connect/:token` | Add a fictional end user, create a single-use link, approve scopes in a clean context, then revoke. | Real consent interaction and changed consent status; link token hidden. |
| 08 | `/app/playground` | Select Invoice checker and `pincode_lookup`, load the example, and run. | Response, mode, units, and Logged state. |
| 09 | `/app/logs/:id` | Search the new call, open its trace, replay stages, and show redacted request/response. | Outcome, stages, latency, metadata and masking note. |
| 10 | `/app/usage` | Read metered usage and open CSV/PDF statement. | Units and exact “Usage statement: no payment collected” language. |
| 11 | `/app/alerts`, `/status`, `/app/audit` | Create and resolve a fictional alert, refresh public status, and inspect the audit trail. | Current health signal, alert lifecycle, configuration/access event. |
| 12 | `/app/settings`, `/admin/system` | Visit settings tabs, create a fictional invitation, then sign in as Platform admin and run one supported job. | Workspace/team/admin separation; invitation and credentials masked. |
| 13 | `/docs` and terminal | Show Quickstart, MCP and REST references, then run the exact demo-agent command with a masked environment variable. | Scoped tool count and MCP/REST statuses; limitations remain on screen or in narration. |

## Continuity and edit rules

Start as `owner@navya.demo`, keep the Invoice checker toolset read-only, and use only fictional values. If a key, bridge token, OAuth code, connect-link token, invitation link, password, or connection secret appears, pause capture, mask it, and resume only after the value is hidden. Revoke temporary access before the final sign-out.

The tutorial should feel like a user completing tasks: every chapter contains a selection, click, input, result, or permission boundary. Avoid static screen montages, unsupported “live provider” language, payment language other than the explicit no-payment boundary, and any claim that the implementation is accepted or production-ready.
