<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
<!-- WhatsApp Contact: +91 8861 241984 -->

# Console and platform-admin UI fixes

**Scope:** `client/src/pages/Console.tsx`, `client/src/components/AdminConsole.tsx`, and this evidence note only. The backend, shared styles, `App.css`, `index.css`, and scripts were not changed for this work.

## Implemented fixes

- **Playground tool permission filtering:** the selected toolset is read from the bootstrap toolset records; its `tool_names` list is intersected with the catalogue response before rendering the Playground tool select. A URL `tool` value cannot escape that permitted list. The active tool, example JSON, and run request follow the filtered selection.
- **Analyst role behavior:** Analysts see a disabled `Run tool` control with the truthful reason that their access is read-only and gateway execution requires Developer, Admin, or Owner access. The response empty-state copy no longer instructs an Analyst to run a call.
- **Catalogue-derived connector options:** the connection modal derives connector names from the catalogue response instead of maintaining a business-name array in the client.
- **Admin workspaces:** `/admin/workspaces` now renders a scoped, captioned tenant table with workspace ID, slug, plan, quota, and created date.
- **Admin plans:** `/admin/plans` now renders supported plan cards from the plans endpoint and a workspace assignment table. The assignment action calls the supported `PATCH /api/v1/admin/plans/:workspaceId` contract with `{plan}`.
- **Admin connectors:** `/admin/connectors` now renders connector mode, tool count, and supported operations from the API.
- **Admin datasets:** `/admin/datasets` now renders dataset source metadata and row counts. It explicitly explains that refresh/upload controls are omitted because no matching backend endpoints exist.
- **Admin chaos:** `/admin/chaos` now derives connector choices from the connectors/rules API data, shows rule and circuit state tables, and uses the confirmed `PATCH /api/v1/admin/chaos/:connector` contract with `{latencyMs,errorRate,untilAt}`. The prior unsupported POST form is removed.
- **Admin system:** `/admin/system` now combines public connector health from `/api/v1/status` with `/api/v1/admin/jobs` records and supported `POST /api/v1/admin/jobs/:job/run` actions for the three backend-supported job names.
- **Admin watermark/users:** these views no longer show generic JSON. Watermark presents the shared `Credit`/WhatsApp attribution policy and records that no platform-admin watermark endpoint is exposed. Users presents the signed-in platform-admin identity from bootstrap and records that no `/api/v1/admin/users` directory endpoint is exposed. No unsupported controls are fabricated.
- **Table semantics:** Console and admin tables have contextual captions, scoped column headers, named action columns where actions exist, and labeled scroll regions.
- **Loading/error states:** the admin resource, plan, chaos, overview-status, and system-status/job queries use the shared accessible loading and alert error states with retry actions.

## Exact evidence

- `pnpm check` passed in `/home/ubuntu/gopura` after the implementation and again after the final refinements (`tsc --noEmit`, no diagnostics).
- Source scan confirmed no remaining generic `JSON.stringify(q.data)` admin renderer in the owned Console/admin sources.
- Source scan confirmed no `/admin/chaos` POST call remains in the owned Console/admin sources.
- Source scan confirmed the new admin connector/chaos choices are API-derived; the connection modal connector list is catalogue-derived.
- The new admin source retains the required mydesignnexus credit header. The existing Console source credit header and shared `Credit`/`CREDIT` usage were preserved.

## Remaining gaps and verification limits

- No browser work was performed while the parent click audit was active. I did not recapture desktop/mobile screens, run keyboard traversal, run a screen reader, or run the click audit.
- I did not claim a full UI audit, visual-regression pass, WCAG certification, runtime admin acceptance, or end-to-end authenticated mutation acceptance.
- The platform-admin `/users` and `/watermark` backend read/write APIs are absent in the inspected `server/gopura/api.ts`; the UI intentionally reports those boundaries rather than inventing routes.
- Runtime database state, authenticated platform-admin responses, plan mutation persistence, chaos injection behavior, job execution results, and selected-toolset execution were not exercised here. The TypeScript check verifies source contracts only.
- The shared `Code`/JSON editor accessibility and the fixed theme-control responsive findings from settled Playground/Console reviews remain outside this targeted change because they require shared component/style or browser verification work.
