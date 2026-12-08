# Toolset versions

Gopura keeps an append-only configuration history for each toolset. A version is a workspace-scoped snapshot of the toolset name, endpoint slug, selected catalogue tool names, and `write_enabled` flag. Credentials, gateway keys, encrypted connection material, and any other secret are not copied into version history.

## Persistence

Migration [`drizzle/0003_toolset_versions.sql`](../drizzle/0003_toolset_versions.sql) creates `gopura_toolset_versions` with `workspace_id`, `toolset_id`, a per-toolset `version` number, decomposed configuration fields, a JSON `snapshot`, and `created_at`. The `(workspace_id, toolset_id, version)` index supports tenant-safe history reads. New toolsets write version 1; every successful toolset update appends the next version. Existing seeded toolsets begin accumulating history after their next create/update operation.

The Drizzle journal registers `0003_toolset_versions`. The older `0001_gopura_backend.sql` and `0002_rate_windows.sql` files remain unregistered because `0001` contains multiple DDL statements without `statement-breakpoint` markers, while the MySQL pool does not enable `multipleStatements`; registering them would make `drizzle-kit migrate` replay an unsafe multi-statement migration. Those legacy tables are already provisioned by the existing bootstrap path. A follow-up migration-maintenance task should split `0001` safely before registering the legacy entries.

## API

All endpoints require the authenticated workspace context. Every history query filters by both the current `workspace_id` and the requested toolset ID; a version ID from another workspace is treated as not found.

- `GET /api/v1/toolsets/:id/versions` returns `{ items: [...] }` in newest-first order. Each item contains safe configuration metadata only: `id`, `workspace_id`, `toolset_id`, `version`, `name`, `slug`, `tool_names`, `write_enabled`, `snapshot`, and `created_at`.
- `POST /api/v1/toolsets/:id/restore` accepts `{ "versionId": <positive integer> }`. `versionId` is validated with Zod. A matching snapshot updates the existing toolset or recreates a deleted toolset with the original ID, then returns the restored item and selected version.

Restore behavior is role-aware. Owners and admins may restore read-only or write-enabled snapshots. Developers may restore only read-only snapshots; attempting to restore a write-enabled snapshot returns `403`. Analysts cannot restore. Invalid IDs, malformed bodies, unknown tools, and invalid snapshots fail closed without changing the toolset.

Create, update, delete, and restore operations write audit records. Restore metadata includes only the toolset ID, version ID, and write-enabled state; it never includes credentials or key material.

## Console behavior

The Toolset detail page fetches the real versions endpoint and displays a safe version table with snapshot count, configuration summary, timestamp, and role-aware Restore controls. Restore opens the existing confirmation dialog, submits the selected `versionId` to the real restore endpoint, refreshes workspace data, and reloads the detail and history. Owners/admins can edit toolsets from the detail page; the existing create/update API then appends a snapshot. Developer edits preserve an existing write state but cannot enable writes.

The UI does not display or request secrets as part of version history. The existing endpoint/client snippets continue to use the `GOPURA_KEY` placeholder rather than exposing a credential.

## Verification

- `pnpm check` passes after the route, migration, and Console changes.
- Sanitized live HTTP proof against the source-based dev server on port 3001: `{ "list1": 1, "list2": 2, "restoreTools": 1, "restoreId": 120008, "badVersion": 400, "crossWorkspace": 404, "developerWrite": 403, "status": "PASS" }`. The fixture created disposable rows, exercised existing and deleted-toolset restore, and deleted its fixtures afterward. No cookies, keys, passwords, or connection secrets were written to the proof output.
- Open requirement: split the legacy multi-statement `0001_gopura_backend.sql` with MySQL-safe breakpoints before registering `0001`/`0002` in the Drizzle journal; this task deliberately registers only the safe single-statement `0003_toolset_versions` migration.

Credit preserved: Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
