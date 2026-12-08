<!--
 Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Film coverage matrix

This matrix maps the Section 13.3 chapter requirements and the major Section 3–12 feature families to a visible headline, bullet, highlight, clip route, or narration beat. Coverage is a source-level plan only until real app captures are supplied.

| Feature family / proof | Scene | Visible evidence | Status |
|---|---:|---|---|
| One key, ten connectors, 30 tools | 02 | Headline, catalog clip | Scripted; capture pending |
| GSTIN, PAN, pincode, IFSC, HSN open data | 02 | Bullet 02-01, catalog/schema | Scripted; capture pending |
| UPI, DigiLocker, Tally, IndiaMART, ONDC simulated modes | 02 | Bullet 02-02, mode badges | Scripted; capture pending |
| Tool schemas and Try it | 02 | Bullet 02-03, catalog clip | Scripted; capture pending |
| Toolsets and least privilege | 03 | Headline and bullets 03-01/03-02 | Scripted; capture pending |
| Dedicated MCP endpoint and client snippet | 03 | Highlight and clip | Scripted; capture pending |
| Scoped gateway keys, expiry, once-only secret | 04 | Bullets 04-01, highlight | Scripted; capture pending |
| OAuth client consent and explicit scopes | 04 | Bullet 04-02, OAuth clip | Scripted; capture pending |
| Workspace vault and AES-256-GCM | 05 | Bullet 05-01 | Scripted; capture pending |
| Write-only rotation history | 05 | Bullet 05-02 | Scripted; capture pending |
| Tally bridge and DigiLocker consent | 05 | Bullet 05-03, connections clip | Scripted; capture pending |
| Authenticate, authorise, validate, limits | 06 | Bullet 06-01, CallTrace clip | Scripted; capture pending |
| Stage timing, latency, outcome | 06 | Bullet 06-02 | Scripted; capture pending |
| Redaction and payload safety | 06 | Highlight 06-03 | Scripted; capture pending |
| Rate limits and quota checks before work | 07 | Bullet 07-01, usage clip | Scripted; capture pending |
| Metering by tool/key/end user | 07 | Bullet 07-02 | Scripted; capture pending |
| Statements, no payment collected | 07 | Highlight 07-03 | Scripted; capture pending |
| Circuit breakers and upstream status | 08 | Bullet 08-01, status clip | Scripted; capture pending |
| Latency, errors, recovery | 08 | Bullet 08-02 | Scripted; capture pending |
| Alerts and audit log | 08 | Highlight 08-03 | Scripted; capture pending |
| mydesignnexus badge every frame | All | Persistent badge | Renderer audit pending |
| Exact WhatsApp and credit outro | Outro | Contact pill + credit line | Renderer/OCR audit pending |

**Strict gate:** `scripts/film-audit.mjs` fails if any required scene lacks a real clip, measured audio, or the persistent credit/contact evidence. This file does not claim final coverage pass.
