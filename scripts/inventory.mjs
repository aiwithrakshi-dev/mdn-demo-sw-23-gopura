/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from "node:fs";
const routes = JSON.parse(
  fs.readFileSync("client/public/manus-routes.json")
).routes;
const lines = routes.map(
  (r, i) =>
    `| S-${String(i + 1).padStart(2, "0")} | ${r.path} | ${r.path.startsWith("/admin") ? "Platform admin" : r.path.startsWith("/app") ? "Workspace member, server-authorised" : "Public"} | ${r.title || r.path} | Loading/error/settled where data-backed; full state coverage pending |`
);
fs.writeFileSync(
  "docs/SCREEN_INVENTORY.md",
  "<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Screen inventory\n\n| ID | Route | Role | View | States |\n|---|---|---|---|---|\n" +
    lines.join("\n") +
    "\n\n## Additional interactive surfaces\n\nToolset builder, key creation and once-only display, connection add/rotate, end-user creation, alert creation, team invitation, destructive confirmation, notifications, command palette, mobile navigation, settings sections, catalogue filters, call trace replay, playground editor/output, film player and chapters. The route capture script covers settled routes, not yet every modal/state in seven viewports. These additional surfaces remain tracked for the full acceptance gate.\n"
);
