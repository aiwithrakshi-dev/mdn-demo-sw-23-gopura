<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
<!-- mydesignnexus -->
# Backend status

Implemented in `server/gopura` and integrated under `/api/v1`:

- Persistent MySQL tables via Drizzle-compatible schema plus additive migration; startup uses idempotent DDL so an empty managed database can boot safely.
- Email/password login, signup, logout, password reset token flow, 12-hour hashed cookie sessions, lockout, workspace membership checks, role gates, and `gp_session` cookie behavior (`SameSite=None; Secure` for HTTPS `APP_URL`, `Lax` locally).
- Public catalogue/status, 30 catalog tools (the specification's ten connector rows enumerate 30), pure validators, deterministic open-data sample and simulated adapters.
- Workspace-scoped CRUD for toolsets, gateway keys (secret shown only in create response), encrypted write-only connections, end users, alerts, settings, notifications, audit, logs, usage, and statements (CSV/PDF-lite output).
- Call pipeline validates input, enforces key/toolset/write scope and quota, redacts before persistence, and records refused calls exactly once.
- `GET /api/v1/bootstrap` provides the authenticated app shell payload.

The official SDK v2 package availability was checked on 2026-12-04: `@modelcontextprotocol/server@2.4.0` and `@modelcontextprotocol/express@2.0.2` are available. This pass does not claim full 2026-07-28 MCP SDK wiring, OAuth PKCE, WebSocket bridge, or 30k-row seed completeness; those are intentionally called out rather than silently emulated. REST gateway calls and the persisted data path are the reliable backend surface for the frontend.
