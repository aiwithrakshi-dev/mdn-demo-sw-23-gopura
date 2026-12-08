/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const out = "docs/screenshots";
await fs.mkdir(out, { recursive: true });
const b = await chromium.launch({ headless: true });
const c = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await c.newPage();
const errors = [];
p.on("pageerror", e => errors.push(e.message));
await p.goto("http://localhost:3000/");
await p.waitForTimeout(1500);
await p.screenshot({ path: out + "/landing.png", fullPage: true });
await p.goto("http://localhost:3000/login");
await p.getByRole("button", { name: "Owner", exact: true }).click();
await p.getByRole("button", { name: "Sign in", exact: true }).click();
await p.waitForURL("**/app", { timeout: 15000 });
await p.locator(".console-content").waitFor({ timeout: 20000 });
await p.screenshot({ path: out + "/overview.png", fullPage: true });
for (const route of [
  "toolsets",
  "keys",
  "connections",
  "playground",
  "logs",
  "usage",
  "settings",
]) {
  await p.goto("http://localhost:3000/app/" + route);
  await p
    .locator(".loading-state")
    .waitFor({ state: "hidden", timeout: 20000 });
  await p.waitForTimeout(250);
  await p.screenshot({ path: out + "/" + route + ".png", fullPage: true });
}
await p.setViewportSize({ width: 360, height: 740 });
for (const route of ["/", "/app", "/app/logs", "/login"]) {
  await p.goto("http://localhost:3000" + route);
  await p
    .locator(".loading-state")
    .waitFor({ state: "hidden", timeout: 20000 });
  await p.waitForTimeout(250);
  await p.screenshot({
    path:
      out +
      "/" +
      (route === "/" ? "landing" : route.replaceAll("/", "-")) +
      "-mobile.png",
    fullPage: true,
  });
}
await fs.writeFile("docs/SMOKE.json", JSON.stringify({ errors }, null, 2));
console.log(JSON.stringify({ errors }));
await b.close();
