/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from "node:fs";
import path from "node:path";
const source = fs.readFileSync("shared/credits.ts", "utf8");
const line = source.match(/line:\s*['"]([^'"]+)/)?.[1];
if (!line) throw new Error("Shared credit line missing");
const fix = process.argv.includes("--fix");
const directories = [
  "client/src",
  "server",
  "shared",
  "drizzle",
  "scripts",
  "film",
  "examples",
];
const extensions = [
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".css",
  ".html",
  ".md",
  ".sql",
  ".py",
  ".sh",
];
const missing = [];
let checked = 0;
function visit(dir) {
  if (!fs.existsSync(dir)) return;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      ["node_modules", "output", "assets", "clips", "audio", "stills"].includes(
        d.name
      )
    )
      continue;
    const p = path.join(dir, d.name);
    if (d.isDirectory()) visit(p);
    else if (
      extensions.includes(path.extname(p)) &&
      !p.includes("drizzle/meta")
    ) {
      let s = fs.readFileSync(p, "utf8");
      checked++;
      if (!s.slice(0, 350).includes(line)) {
        if (fix) {
          const ext = path.extname(p);
          const header =
            ext === ".md" || ext === ".html"
              ? `<!-- Gopura · ${line} -->\n`
              : ext === ".sql"
                ? `-- Gopura · ${line}\n`
                : ext === ".py" || ext === ".sh"
                  ? `# Gopura · ${line}\n`
                  : `/*! Gopura · ${line} */\n`;
          const shebangEnd = s.startsWith("#!") ? s.indexOf("\n") + 1 : 0;
          fs.writeFileSync(
            p,
            s.slice(0, shebangEnd) + header + s.slice(shebangEnd)
          );
        } else missing.push(p);
      }
    }
  }
}
directories.forEach(visit);
for (const p of [
  "client/index.html",
  "vite.config.ts",
  "README.md",
  "DESIGN.md",
  "plan.md",
  "TODO.md",
  "Dockerfile",
]) {
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, "utf8");
  if (!s.slice(0, 350).includes(line)) {
    if (fix) {
      const h =
        p === "Dockerfile"
          ? `# Gopura · ${line}\n`
          : p.endsWith(".html") || p.endsWith(".md")
            ? `<!-- Gopura · ${line} -->\n`
            : `/*! Gopura · ${line} */\n`;
      fs.writeFileSync(p, h + s);
    } else missing.push(p);
  }
}
const bundles = [];
if (process.argv.includes("--bundles"))
  for (const f of fs.readdirSync("dist/public/assets"))
    if (
      /\.(css|js)$/.test(f) &&
      !fs.readFileSync("dist/public/assets/" + f, "utf8").includes(line)
    )
      bundles.push(f);
console.log(
  JSON.stringify(
    {
      checked,
      missing,
      bundles,
      scope:
        "Source attribution" +
        (process.argv.includes("--bundles") ? " and built chunks" : ""),
      fullAudit:
        "Route and film evidence is checked independently; this command does not certify absent media.",
    },
    null,
    2
  )
);
if (missing.length || bundles.length) process.exitCode = 1;
