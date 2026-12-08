# Rate windows

This note records the focused rate-window migration and cleanup changes.

## Persistence

`drizzle/0002_rate_windows.sql` mirrors the boot-created table definition in
`server/gopura/api.ts` for `gopura_rate_windows`: workspace, subject, Unix-second
window start, hit count, creation timestamp, and the composite primary key on
`workspace_id`, `subject`, and `window_start`. The migration is idempotent with
`CREATE TABLE IF NOT EXISTS`.

## Cleanup

`server/gopura/jobs.ts` adds the platform-wide `rate_window_cleanup` job. It
deletes rows whose `window_start` is more than two days before the current Unix
timestamp, so retention follows the rate-limit window itself rather than a
possibly delayed insert time. The job is scheduled nightly at 02:24 and uses the
existing job lock and run-status flow. The scheduled cleanup is global, while
each row remains keyed by `workspace_id`; no tenant data is joined or returned.

This file documents only the migration and cleanup scope described above.
