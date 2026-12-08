<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Screen inventory

| ID | Route | Role | View | States |
|---|---|---|---|---|
| S-01 | / | Public | / | Loading/error/settled where data-backed; full state coverage pending |
| S-02 | /catalog | Public | /catalog | Loading/error/settled where data-backed; full state coverage pending |
| S-03 | /docs | Public | /docs | Loading/error/settled where data-backed; full state coverage pending |
| S-04 | /status | Public | /status | Loading/error/settled where data-backed; full state coverage pending |
| S-05 | /connect/:token | Public | /connect/:token | Loading/error/settled where data-backed; full state coverage pending |
| S-06 | /oauth/authorize | Public | /oauth/authorize | Loading/error/settled where data-backed; full state coverage pending |
| S-07 | /login | Public | /login | Loading/error/settled where data-backed; full state coverage pending |
| S-08 | /signup | Public | /signup | Loading/error/settled where data-backed; full state coverage pending |
| S-09 | /forgot-password | Public | /forgot-password | Loading/error/settled where data-backed; full state coverage pending |
| S-10 | /reset-password/:token | Public | /reset-password/:token | Loading/error/settled where data-backed; full state coverage pending |
| S-11 | /invite/:token | Public | /invite/:token | Loading/error/settled where data-backed; full state coverage pending |
| S-12 | /guides | Public | /guides | Loading/error/settled where data-backed; full state coverage pending |
| S-13 | /privacy | Public | /privacy | Loading/error/settled where data-backed; full state coverage pending |
| S-14 | /terms | Public | /terms | Loading/error/settled where data-backed; full state coverage pending |
| S-15 | /app | Workspace member, server-authorised | /app | Loading/error/settled where data-backed; full state coverage pending |
| S-16 | /app/catalog | Workspace member, server-authorised | /app/catalog | Loading/error/settled where data-backed; full state coverage pending |
| S-17 | /app/catalog/:tool | Workspace member, server-authorised | /app/catalog/:tool | Loading/error/settled where data-backed; full state coverage pending |
| S-18 | /app/toolsets | Workspace member, server-authorised | /app/toolsets | Loading/error/settled where data-backed; full state coverage pending |
| S-19 | /app/toolsets/:id | Workspace member, server-authorised | /app/toolsets/:id | Loading/error/settled where data-backed; full state coverage pending |
| S-20 | /app/keys | Workspace member, server-authorised | /app/keys | Loading/error/settled where data-backed; full state coverage pending |
| S-21 | /app/connections | Workspace member, server-authorised | /app/connections | Loading/error/settled where data-backed; full state coverage pending |
| S-22 | /app/end-users | Workspace member, server-authorised | /app/end-users | Loading/error/settled where data-backed; full state coverage pending |
| S-23 | /app/playground | Workspace member, server-authorised | /app/playground | Loading/error/settled where data-backed; full state coverage pending |
| S-24 | /app/logs | Workspace member, server-authorised | /app/logs | Loading/error/settled where data-backed; full state coverage pending |
| S-25 | /app/logs/:id | Workspace member, server-authorised | /app/logs/:id | Loading/error/settled where data-backed; full state coverage pending |
| S-26 | /app/usage | Workspace member, server-authorised | /app/usage | Loading/error/settled where data-backed; full state coverage pending |
| S-27 | /app/alerts | Workspace member, server-authorised | /app/alerts | Loading/error/settled where data-backed; full state coverage pending |
| S-28 | /app/audit | Workspace member, server-authorised | /app/audit | Loading/error/settled where data-backed; full state coverage pending |
| S-29 | /app/design-system | Workspace member, server-authorised | /app/design-system | Loading/error/settled where data-backed; full state coverage pending |
| S-30 | /app/about | Workspace member, server-authorised | /app/about | Loading/error/settled where data-backed; full state coverage pending |
| S-31 | /app/settings | Workspace member, server-authorised | /app/settings | Loading/error/settled where data-backed; full state coverage pending |
| S-32 | /admin | Platform admin | /admin | Loading/error/settled where data-backed; full state coverage pending |
| S-33 | /admin/workspaces | Platform admin | /admin/workspaces | Loading/error/settled where data-backed; full state coverage pending |
| S-34 | /admin/plans | Platform admin | /admin/plans | Loading/error/settled where data-backed; full state coverage pending |
| S-35 | /admin/connectors | Platform admin | /admin/connectors | Loading/error/settled where data-backed; full state coverage pending |
| S-36 | /admin/datasets | Platform admin | /admin/datasets | Loading/error/settled where data-backed; full state coverage pending |
| S-37 | /admin/chaos | Platform admin | /admin/chaos | Loading/error/settled where data-backed; full state coverage pending |
| S-38 | /admin/watermark | Platform admin | /admin/watermark | Loading/error/settled where data-backed; full state coverage pending |
| S-39 | /admin/users | Platform admin | /admin/users | Loading/error/settled where data-backed; full state coverage pending |
| S-40 | /admin/system | Platform admin | /admin/system | Loading/error/settled where data-backed; full state coverage pending |

## Additional interactive surfaces

Toolset builder, key creation and once-only display, connection add/rotate, end-user creation, alert creation, team invitation, destructive confirmation, notifications, command palette, mobile navigation, settings sections, catalogue filters, call trace replay, playground editor/output, film player and chapters. The route capture script covers settled routes, not yet every modal/state in seven viewports. These additional surfaces remain tracked for the full acceptance gate.
