<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Live adapter boundaries

The demo requires no upstream key and moves no money. Credential-dependent adapters are deterministic simulations. An encrypted connection alone does not magically turn an upstream integration live. Do not imply provider approval or partnership.

The Tally bridge is the implemented live transport. A workspace Owner or Admin issues a bridge token after password step-up, starts the outbound WebSocket client on the machine running Tally, and calls the five allowlisted read-only operations. The server stores only the token hash and persists last-seen/offline state. The token travels in an Authorization header, never in a URL. Run the fake local Tally XML service with `pnpm exec tsx examples/fake-tally/server.ts`, then use the documented bridge command in README. A live bridge response is labelled live even if its upstream is the fictional fake-Tally test service; that test service is not real accounting books.

GST taxpayer search and filing, PAN name verification, IndiaMART leads, DigiLocker documents and ONDC operations still use simulation adapters. Future adapters must use only workspace-authorized credentials from the vault, validate every request and response, enforce end-user consent where applicable, apply timeout/circuit boundaries, redact before persistence and return provenance/data mode. OAuth refresh credentials must stay encrypted. Never expose connection plaintext to the console or logs.

UPI payment links are permanently simulation-only in this specification. Do not add a bank, checkout, transfer or real-link integration. HSN/SAC outputs must never include tax rates or tax advice.

Directory imports are separate from live credentialed adapters. IFSC and postal source files are available locally for reproducible import into managed storage-backed application datasets; see DATASETS.md for actual imported versions and limitations. No external database, cache or queue is used.
