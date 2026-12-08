/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from "node:fs";
const files = ["client/src/index.css", "client/src/styles/tokens.css"];
const css = files.map(p => fs.readFileSync(p, "utf8")).join("\n");
const issues = [];
for (const pattern of ["linear-gradient", "backdrop-filter", "box-shadow:0 0"])
  if (css.includes(pattern)) issues.push(pattern);
for (const token of [
  "--bg",
  "--surface",
  "--line",
  "--ink",
  "--ink-2",
  "--primary",
  "--on-primary",
])
  if (!css.includes(token)) issues.push("Missing " + token);
if (!css.includes("prefers-reduced-motion"))
  issues.push("Reduced motion rule absent");
console.log(
  JSON.stringify(
    {
      issues,
      scope:
        "Token availability and forbidden aesthetic check. Full computed spacing/typography and WCAG checks are tracked separately.",
    },
    null,
    2
  )
);
if (issues.length) process.exitCode = 1;
