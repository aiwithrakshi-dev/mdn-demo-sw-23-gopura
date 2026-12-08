/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const base = process.env.GOPURA_AUDIT_URL || "http://localhost:3000";
const affected = process.argv.includes("--affected");
const outputPrefix = affected ? "CLICK_AUDIT_AFFECTED" : "CLICK_AUDIT";
const fixtureSuffix = Date.now();
const fixtureName = `Browser Audit Invoice Tools ${fixtureSuffix}`;
const records = [];
const browser = await chromium.launch({ headless: true });
async function record(name, fn) {
  try {
    await fn();
    records.push({ name, status: "PASS" });
  } catch (e) {
    records.push({ name, status: "FAIL", error: e.message.slice(0, 400) });
  }
  console.log(name, records.at(-1)?.status, records.at(-1)?.error || "");
  await fs.writeFile(
    `docs/${outputPrefix}_PARTIAL.json`,
    JSON.stringify(records, null, 2)
  );
}
async function goto(page, path) {
  for (let i = 0; i < 6; i++) {
    try {
      await page.goto(base + path);
      await page
        .locator(".loading-state")
        .waitFor({ state: "hidden", timeout: 20000 });
      return;
    } catch (e) {
      if (i === 5) throw e;
      await new Promise(r => setTimeout(r, 600));
    }
  }
}
for (const width of [360, 1440]) {
  for (const [email, role] of [
    ["owner@navya.demo", "Owner"],
    ["admin@navya.demo", "Admin"],
    ["dev@navya.demo", "Developer"],
    ["analyst@navya.demo", "Analyst"],
    ["owner@mysuru.demo", "Mysuru owner"],
    ["admin@gopura.demo", "Platform admin"],
  ]) {
    if (affected && !["Owner", "Platform admin"].includes(role)) continue;
    const context = await browser.newContext({
      viewport: { width, height: width === 360 ? 740 : 900 },
      permissions: ["clipboard-read", "clipboard-write"],
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const loginIndex = records.length;
    await record(`${role} ${width} UI sign-in`, async () => {
      await goto(page, "/login");
      await page.getByLabel("Email address").fill(email);
      await page.getByLabel("Password", { exact: true }).fill("Demo@12345");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL(/\/(app|admin)(\/|$)/, { timeout: 20000 });
      await page.locator(".console-content").waitFor({ timeout: 20000 });
    });
    if (records[loginIndex]?.status === "FAIL") {
      await context.close();
      continue;
    }
    const prefix = role === "Platform admin" ? "/admin" : "/app";
    for (const route of role === "Platform admin"
      ? [
          "",
          "workspaces",
          "plans",
          "connectors",
          "datasets",
          "chaos",
          "watermark",
          "users",
          "system",
        ]
      : [
          "",
          "catalog",
          "toolsets",
          "keys",
          "connections",
          "end-users",
          "logs",
          "usage",
          "alerts",
          "settings",
          "about",
        ])
      await record(`${role} ${width} ${route || "overview"}`, async () => {
        await goto(page, prefix + (route ? "/" + route : ""));
        await page.locator(".console-content").waitFor({ timeout: 20000 });
        if (errors.length) throw new Error(errors.join("; "));
        if (
          await page
            .locator(".console-content")
            .getByText("We couldn't load this view", { exact: true })
            .count()
        )
          throw new Error("View API error");
      });
    if (role === "Owner" && (width === 1440 || affected)) {
      await record(
        "Create toolset through dialog and verify after reload",
        async () => {
          await goto(page, "/app/toolsets");
          await page
            .getByRole("button", { name: "Build a toolset", exact: true })
            .click();
          const dialog = page.getByRole("dialog");
          await dialog.getByLabel("Toolset name").fill(fixtureName);
          await dialog
            .getByLabel("Endpoint slug")
            .fill(`browser-audit-invoice-tools-${fixtureSuffix}`);
          await dialog
            .locator(".tool-option")
            .filter({ hasText: "pincode_lookup" })
            .getByRole("checkbox")
            .check();
          await dialog
            .getByRole("button", { name: "Save toolset", exact: true })
            .click();
          await dialog.waitFor({ state: "hidden" });
          await goto(page, "/app/toolsets");
          await page
            .getByRole("heading", {
              name: fixtureName,
              exact: true,
            })
            .last()
            .waitFor();
        }
      );
      await record("Create once-only key through dialog", async () => {
        await goto(page, "/app/keys");
        await page
          .getByRole("button", { name: "Create a key", exact: true })
          .click();
        const d = page.getByRole("dialog");
        await d
          .getByLabel("Toolset", { exact: true })
          .selectOption({ label: fixtureName });
        await d
          .getByRole("button", { name: "Create key", exact: true })
          .click();
        await d
          .getByText("Save your gateway key now", { exact: true })
          .waitFor();
        await d
          .getByRole("button", { name: "I saved it", exact: true })
          .click();
        await goto(page, "/app/keys");
        if (await page.locator(".secret-once").count())
          throw new Error("One-time secret remains");
      });
      await record("Playground real open-data request", async () => {
        await goto(page, "/app/playground");
        await page
          .getByLabel("Toolset", { exact: true })
          .selectOption({ index: 0 });
        await page
          .getByLabel("Tool", { exact: true })
          .selectOption("pincode_lookup");
        await page
          .getByRole("button", { name: "Use example", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Run tool", exact: true })
          .click();
        await page
          .locator(".playground-result")
          .getByText("Logged", { exact: true })
          .waitFor({ timeout: 15000 });
      });
      await record(
        "Settings section keyboard and selection controls",
        async () => {
          await goto(page, "/app/settings");
          for (const name of [
            "Team",
            "Redaction",
            "Retention",
            "IP allowlist",
            "Data",
            "Account",
            "Workspace",
          ])
            await page.getByRole("tab", { name, exact: true }).click();
        }
      );
    }
    await context.close();
  }
}
const c = await browser.newContext({
  viewport: { width: 360, height: 740 },
  reducedMotion: "reduce",
});
const p = await c.newPage();
await record("Public lookup and accordion controls", async () => {
  await goto(p, "/");
  await p.getByRole("button", { name: "Pincode", exact: true }).click();
  await p.locator("#try-input").fill("560001");
  await p.getByRole("button", { name: "Run lookup", exact: true }).click();
  await p
    .locator(".try-response")
    .getByText("560001", { exact: false })
    .first()
    .waitFor({ timeout: 15000 });
  for (const el of await p.locator(".faqs summary").all()) await el.click();
});
await c.close();
await browser.close();
const fails = records.filter(r => r.status === "FAIL");
await fs.writeFile(
  `docs/${outputPrefix}.json`,
  JSON.stringify(
    {
      scope: affected
        ? "Affected Owner/Platform admin routes in both sizes and critical control rerun. Not exhaustive."
        : "Route loading in both sizes for six demo roles plus selected critical UI flows. Not exhaustive all-control coverage, screen-reader certification or all-state crawler.",
      records,
    },
    null,
    2
  )
);
await fs.writeFile(
  `docs/${outputPrefix}_REPORT.md`,
  "<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Browser flow audit\n\n" +
    `${records.length - fails.length} passing checks, ${fails.length} failures. Scope: ${affected ? "affected Owner/Platform admin" : "six roles"}, desktop/phone route loading and selected key/toolset/playground/settings/public interactions. Exhaustive every-control/state coverage remains open.\n\n` +
    "| Check | Result | Finding |\n|---|---|---|\n" +
    records
      .map(r => `| ${r.name} | ${r.status} | ${r.error || "—"} |`)
      .join("\n") +
    "\n"
);
process.exitCode = fails.length ? 1 : 0;
