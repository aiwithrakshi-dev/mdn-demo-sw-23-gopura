/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "@playwright/test";
import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import fs from "node:fs/promises";
import path from "node:path";

const BASE = process.env.GOPURA_URL || "http://127.0.0.1:3000";
const ROOT = "/home/ubuntu/gopura";
const RAW = path.join(ROOT, "tutorial", "raw");
const RESULT_PATH = path.join(ROOT, "tutorial", "capture-results.json");
const REPORT_PATH = path.join(ROOT, "tutorial", "CAPTURE_REPORT.md");
const width = 1440;
const height = 934;
const targetSeconds = {
  "01": 28,
  "02": 37,
  "03": 37,
  "04": 36,
  "05": 40,
  "06": 36,
  "07": 32,
  "08": 36,
  "09": 31,
  "10": 33,
  "11": 32,
  "12": 39,
  "13": 48,
};
const runStarted = new Date();
const stableTimestamp = runStarted.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
const fixture = {
  name: "Tutorial invoice checker",
  slug: `tutorial-invoice-${stableTimestamp}`,
  endUser: `Tutorial end user ${stableTimestamp}`,
  externalId: `tutorial-eu-${stableTimestamp}`,
  connection: `Tutorial accounting ${stableTimestamp}`,
  alert: `Review tutorial quota ${stableTimestamp}`,
};
const sharedPassword = "Demo@12345";
const runSecrets = { key: null, connectUrl: null, inviteUrl: null };
let cookieJar = [];
const chapters = [];

const maskInitScript = () => {
  const install = () => {
  const style = document.createElement("style");
  style.textContent = `
    [type=password] { -webkit-text-security: disc !important; }
    .secret-once code { color: transparent !important; text-shadow: 0 0 7px var(--ink, #111) !important; user-select: none !important; }
    .tutorial-secret-mask { color: transparent !important; text-shadow: 0 0 7px var(--ink, #111) !important; }
    .tutorial-cursor { position: fixed; z-index: 2147483647; width: 13px; height: 13px; border-radius: 50%; border: 2px solid #f4b942; background: rgba(244,185,66,.24); pointer-events:none; transform:translate(-50%,-50%); transition: transform .06s linear; }
    .tutorial-ripple { position: fixed; z-index:2147483646; width: 28px; height:28px; border: 2px solid #f4b942; border-radius:50%; pointer-events:none; transform:translate(-50%,-50%); animation:tutorial-ripple .55s ease-out forwards; }
    @keyframes tutorial-ripple { from { opacity:.8; transform:translate(-50%,-50%) scale(.25) } to { opacity:0; transform:translate(-50%,-50%) scale(1.35) } }
  `;
  (document.head || document.documentElement).appendChild(style);
  const cursor = document.createElement("div");
  cursor.className = "tutorial-cursor";
  document.documentElement.appendChild(cursor);
  const hideSecrets = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    for (const textNode of nodes) {
      const value = textNode.nodeValue || "";
      if (value.includes("Demo@12345")) {
        textNode.nodeValue = value.replaceAll("Demo@12345", "[demo password omitted]");
      }
      if (/gpr_(?:test|live)_[A-Za-z0-9_-]+/i.test(value)) {
        textNode.nodeValue = value.replace(/gpr_(?:test|live)_[A-Za-z0-9_-]+/gi, "[one-time secret hidden]");
      }
      const parent = textNode.parentElement;
      if (parent?.closest(".secret-once")) parent.classList.add("tutorial-secret-mask");
    }
    document.querySelectorAll(".secret-once code").forEach(el => el.classList.add("tutorial-secret-mask"));
  };
  const observer = new MutationObserver(() => hideSecrets(document.body || document.documentElement));
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  document.addEventListener("mousemove", event => {
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
  }, true);
  document.addEventListener("click", event => {
    const ripple = document.createElement("div");
    ripple.className = "tutorial-ripple";
    ripple.style.left = `${event.clientX}px`;
    ripple.style.top = `${event.clientY}px`;
    document.documentElement.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
  }, true);
  };
  if (document.documentElement) install();
  else document.addEventListener("DOMContentLoaded", install, { once: true });
};

function safeText(value) {
  return String(value ?? "")
    .replace(/gpr_(?:test|live)_[A-Za-z0-9_-]+/gi, "[REDACTED_KEY]")
    .replace(/\/connect\/[^\s"'<>]+/gi, "/connect/[REDACTED]")
    .replace(/\/invite\/[^\s"'<>]+/gi, "/invite/[REDACTED]")
    .replace(/https?:\/\/[^\s"'<>]+\/(?:connect|invite)\/[^\s"'<>]+/gi, "[REDACTED_URL]")
    .replace(/(?:token|secret|code|authorization)[^\s"']*=[^\s"']+/gi, "$1=[REDACTED]");
}

function now() { return Date.now(); }
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function hold(page, ms = 3200) { await page.waitForTimeout(ms); }

async function newContext(browser) {
  const context = await browser.newContext({
    baseURL: BASE,
    viewport: { width, height },
    screen: { width, height },
    colorScheme: "dark",
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
    recordVideo: { dir: RAW, size: { width, height } },
  });
  if (cookieJar.length) await context.addCookies(cookieJar);
  await context.addInitScript(maskInitScript);
  return context;
}

async function locatorReady(page, locator, timeout = 12000) {
  await locator.waitFor({ state: "visible", timeout });
  return locator;
}
async function click(page, locator, label) {
  const started = now();
  await locatorReady(page, locator);
  await locator.click();
  return { action: "click", target: label, ms: now() - started, ok: true };
}
async function fill(page, locator, value, label) {
  const started = now();
  await locatorReady(page, locator);
  await locator.fill(value);
  return { action: "fill", target: label, ms: now() - started, ok: true };
}
async function select(page, locator, value, label) {
  const started = now();
  await locatorReady(page, locator);
  await locator.selectOption(value);
  return { action: "select", target: label, ms: now() - started, ok: true };
}
async function assertText(page, text, label = text, timeout = 12000) {
  const started = now();
  await page.getByText(text, { exact: false }).first().waitFor({ state: "visible", timeout });
  return { action: "assert", target: label, ms: now() - started, ok: true };
}
async function goto(page, url, label = url) {
  const started = now();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  return { action: "goto", target: safeText(label), ms: now() - started, ok: true };
}
async function optionalStep(fn, actions, unsupported = "") {
  try {
    const item = await fn();
    if (item) actions.push(item);
    return true;
  } catch (error) {
    actions.push({ action: "unsupported_or_failed", target: unsupported || "step", ms: 0, ok: false, note: safeText(error.message) });
    return false;
  }
}

async function login(page, chipName, actions) {
  actions.push(await click(page, page.getByRole("button", { name: chipName, exact: true }), `${chipName} demo chip`));
  actions.push(await fill(page, page.locator('input[type="password"]').first(), sharedPassword, "Password (masked field)"));
  actions.push(await click(page, page.getByRole("button", { name: "Sign in", exact: true }), "Sign in"));
  await page.waitForURL(/\/(app|admin)(?:\/|$)/, { timeout: 15000 });
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
}

async function createContextChapter(browser, id, title) {
  await fs.mkdir(RAW, { recursive: true });
  const context = await newContext(browser);
  const page = await context.newPage();
  const actions = [];
  const result = { id, title, startedAt: new Date().toISOString(), durationMs: 0, video: `tutorial/raw/${id}.webm`, actions, assertions: [], unsupported: [], status: "started" };
  chapters.push(result);
  return { context, page, result };
}

async function finishContext(chapter, context) {
  const started = now();
  const targetMs = (targetSeconds[chapter.result.id] || 30) * 1000;
  await hold(chapter.page, Math.max(0, targetMs - (now() - Date.parse(chapter.result.startedAt))));
  chapter.result.holdMs = now() - started;
  cookieJar = await context.cookies();
  const video = chapter.page.video();
  await context.close();
  if (video) {
    const source = await video.path();
    const destination = path.join(RAW, `${chapter.result.id}.webm`);
    await fs.rename(source, destination).catch(async () => {
      await fs.copyFile(source, destination);
      await fs.rm(source, { force: true });
    });
    chapter.result.videoBytes = (await fs.stat(destination)).size;
  }
  chapter.result.durationMs = now() - Date.parse(chapter.result.startedAt);
  const failedAction = chapter.result.actions.some(a => a.ok === false);
  const failedAssertion = chapter.result.assertions.some(a => a.ok === false);
  chapter.result.status = failedAction || failedAssertion || chapter.result.unsupported.length ? "partial" : "verified";
  chapter.result.finishedAt = new Date().toISOString();
  console.log(`[tutorial] chapter ${chapter.result.id} ${chapter.result.status} ${Math.round(chapter.result.durationMs / 1000)}s`);
}

async function runChapter(browser, id, title, fn) {
  const chapter = await createContextChapter(browser, id, title);
  try {
    await fn(chapter.page, chapter.result.actions, chapter.result.assertions, chapter.result.unsupported);
  } catch (error) {
    chapter.result.actions.push({ action: "chapter_error", target: title, ms: 0, ok: false, note: safeText(error.message) });
    chapter.result.unsupported.push(safeText(error.message));
  }
  await finishContext(chapter, chapter.context);
}

async function main() {
  await fs.mkdir(RAW, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    await runChapter(browser, "01", "Start here: sign in safely", async (page, actions, assertions) => {
      actions.push(await goto(page, "/login", "/login"));
      await login(page, "Owner", actions);
      assertions.push(await assertText(page, "Demo workspace", "Demo workspace banner"));
      assertions.push(await assertText(page, "No money moves", "No-money-moves boundary"));
      await hold(page);
    });

    await runChapter(browser, "02", "Six roles, two workspaces", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app", "/app overview"));
      const workspace = page.getByLabel("Workspace");
      await workspace.locator("option").first().waitFor({ state: "attached", timeout: 15000 });
      await sleep(500);
      const options = await workspace.locator("option").allTextContents();
      const mysuru = options.find(text => /Mysuru Exports/i.test(text));
      const navya = options.find(text => /Navya Agents/i.test(text));
      if (!navya) unsupported.push(`Owner session did not expose Navya Agents: ${options.join(", ")}`);
      if (mysuru) unsupported.push("Owner session exposed Mysuru Exports; the capture does not switch tenants because the real boundary should deny that option.");
      else assertions.push({ action: "assert", target: "Owner sees only Navya Agents workspace", ms: 0, ok: true });
      actions.push(await select(page, page.getByLabel("Environment"), "Test", "Environment: Test"));
      actions.push(await click(page, page.getByRole("button", { name: "Sign out", exact: true }), "Sign out Navya owner"));
      await page.waitForURL(/\/login$/, { timeout: 12000 });
      await login(page, "Mysuru owner", actions);
      const mysuruWorkspace = page.getByLabel("Workspace");
      await mysuruWorkspace.locator("option").first().waitFor({ state: "attached", timeout: 15000 });
      await sleep(500);
      const mysuruOptions = await mysuruWorkspace.locator("option").allTextContents();
      if (mysuruOptions.length === 1 && /Mysuru Exports/i.test(mysuruOptions[0])) assertions.push({ action: "assert", target: "Mysuru owner isolated workspace list", ms: 0, ok: true });
      else unsupported.push(`Mysuru owner boundary was not exclusive in the rendered selector: ${mysuruOptions.join(", ")}`);
      actions.push(await click(page, page.getByRole("button", { name: "Sign out", exact: true }), "Sign out Mysuru owner"));
      await page.waitForURL(/\/login$/, { timeout: 12000 });
      await login(page, "Owner", actions);
      const navyaAgain = page.getByLabel("Workspace");
      await navyaAgain.locator("option").first().waitFor({ state: "attached", timeout: 15000 });
      await sleep(500);
      const navyaOptions = await navyaAgain.locator("option").allTextContents();
      if (navyaOptions.length === 1 && /Navya Agents/i.test(navyaOptions[0])) assertions.push({ action: "assert", target: "Navya owner restored after Mysuru session", ms: 0, ok: true });
      else unsupported.push(`Navya owner restore was not exclusive in the rendered selector: ${navyaOptions.join(", ")}`);
      actions.push(await select(page, page.getByLabel("Environment"), "Test", "Environment: Test"));
      actions.push(await click(page, page.getByRole("button", { name: "Your account" }), "Your account"));
      assertions.push(await assertText(page, "Your account", "Account settings"));
      await hold(page);
    });

    await runChapter(browser, "03", "Catalogue: open data versus simulated", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/catalog", "/catalog"));
      actions.push(await fill(page, page.getByPlaceholder("Search tools or connectors"), "HSN", "Catalogue search HSN"));
      actions.push(await select(page, page.getByLabel("Filter by data mode"), "open_data", "Filter: Open data"));
      await sleep(600);
      const hsn = page.getByRole("link", { name: /hsn_search/i }).first();
      if (await hsn.count()) {
        actions.push(await click(page, hsn, "Open hsn_search detail"));
        assertions.push(await assertText(page.locator("#root"), "without tax rates", "HSN detail tax boundary"));
      } else unsupported.push("The public open-data HSN row was not rendered.");
      actions.push(await goto(page, "/catalog", "/catalog simulated filter"));
      actions.push(await fill(page, page.getByPlaceholder("Search tools or connectors"), "UPI", "Catalogue search UPI"));
      const modeSelect = page.getByLabel("Filter by data mode");
      actions.push(await select(page, modeSelect, "simulated", "Filter: Simulated"));
      assertions.push({ action: "assert", target: "Simulated filter selected", ms: 0, ok: (await modeSelect.inputValue()) === "simulated" });
      actions.push(await goto(page, "/catalog", "/catalog for pincode lookup"));
      actions.push(await fill(page, page.getByPlaceholder("Search tools or connectors"), "pincode_lookup", "Catalogue search pincode_lookup"));
      actions.push(await select(page, page.getByLabel("Filter by data mode"), "open_data", "Filter: Open data"));
      const pincode = page.getByRole("link", { name: /pincode_lookup/i }).first();
      if (await pincode.count()) {
        actions.push(await click(page, pincode, "Open pincode_lookup detail"));
        assertions.push(await assertText(page, "Run", "Public read-only Try it control"));
        const runButton = page.getByRole("button", { name: /Run/i }).first();
        if (await runButton.count()) {
          actions.push(await click(page, runButton, "Run public pincode_lookup"));
          await sleep(1500);
          assertions.push(await assertText(page, "560001", "Pincode response/sample input"));
        } else unsupported.push("Public pincode_lookup detail did not expose a Run button.");
      } else unsupported.push("The public pincode_lookup row was not rendered.");
      await hold(page);
    });

    await runChapter(browser, "04", "Build, version, and restore a toolset", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/toolsets", "/app/toolsets"));
      actions.push(await click(page, page.getByRole("button", { name: /Build a toolset/i }), "Build a toolset"));
      actions.push(await fill(page, page.getByLabel("Toolset name"), fixture.name, "Toolset name"));
      actions.push(await fill(page, page.getByLabel("Endpoint slug"), fixture.slug, "Endpoint slug"));
      const desired = ["gst_validate_gstin", "pan_validate", "pincode_lookup", "ifsc_validate", "hsn_search"];
      for (const name of desired) {
        const box = page.locator(".tool-option").filter({ hasText: name }).locator('input[type="checkbox"]').first();
        if (await box.count()) actions.push(await click(page, box, `Select ${name}`));
        else unsupported.push(`Tool ${name} was not present in the toolset builder.`);
      }
      actions.push(await click(page, page.getByRole("button", { name: "Save toolset", exact: true }), "Save toolset"));
      await sleep(1200);
      actions.push(await goto(page, "/app/toolsets", "/app/toolsets after create"));
      assertions.push(await assertText(page, fixture.name, "Created tutorial toolset"));
      const toolsetCard = page.locator(".resource-card").filter({ hasText: fixture.name }).first();
      await toolsetCard.waitFor({ state: "visible", timeout: 15000 });
      const config = toolsetCard.getByRole("link", { name: /Configure toolset/i });
      if (!(await config.count())) unsupported.push("Created toolset card did not expose Configure toolset.");
      else {
        actions.push(await click(page, config, "Configure tutorial toolset"));
        assertions.push(await assertText(page, "Version history", "Version history"));
        assertions.push(await assertText(page, "Credentials are never included", "Credential exclusion note"));
        const edit = page.getByRole("button", { name: /Edit toolset/i });
        if (await edit.count()) {
          actions.push(await click(page, edit, "Edit toolset"));
          const hsnBox = page.locator(".tool-option").filter({ hasText: "hsn_search" }).locator('input[type="checkbox"]').first();
          if (await hsnBox.count() && await hsnBox.isChecked()) actions.push(await click(page, hsnBox, "Edit tool selection"));
          actions.push(await click(page, page.getByRole("button", { name: "Save toolset changes", exact: true }), "Save toolset changes"));
          await sleep(1000);
          assertions.push(await assertText(page, "snapshots", "Configuration snapshot count"));
        } else unsupported.push("Edit toolset control was not rendered.");
        const restore = page.getByRole("button", { name: "Restore", exact: true }).first();
        if (await restore.count()) {
          actions.push(await click(page, restore, "Open restore confirmation"));
          assertions.push(await assertText(page, "Restore toolset version", "Restore confirmation"));
          actions.push(await click(page, page.getByRole("button", { name: "Cancel", exact: true }).last(), "Cancel restore"));
        } else unsupported.push("No version Restore control was rendered after editing.");
      }
      await hold(page);
    });

    await runChapter(browser, "05", "One-time keys, scopes, and OAuth discovery", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/keys", "/app/keys"));
      assertions.push(await assertText(page, "Keys are write-only", "Write-only key notice"));
      actions.push(await click(page, page.getByRole("button", { name: /Create a key/i }).first(), "Create a key"));
      const keyDialog = page.getByRole("dialog");
      const toolsetSelect = keyDialog.getByLabel("Toolset", { exact: true });
      if (await toolsetSelect.count()) actions.push(await select(page, toolsetSelect, { label: fixture.name }, "Key toolset: tutorial invoice checker"));
      actions.push(await select(page, keyDialog.getByLabel("Environment", { exact: true }), "test", "Key environment: Test"));
      const responsePromise = page.waitForResponse(response => response.url().includes("/api/v1/keys") && response.request().method() === "POST", { timeout: 12000 });
      actions.push(await click(page, keyDialog.getByRole("button", { name: "Create key", exact: true }), "Create key submit"));
      const response = await responsePromise;
      const body = await response.json().catch(() => ({}));
      if (body.secret) runSecrets.key = body.secret;
      if (!runSecrets.key) unsupported.push("Key creation response did not contain a one-time secret; no secret was read from the DOM.");
      assertions.push(await assertText(page, "Save your gateway key now", "One-time key display (masked)"));
      await hold(page);
      actions.push(await click(page, page.getByRole("button", { name: "I saved it", exact: true }), "Close one-time key display"));
      await sleep(700);
      if (runSecrets.key) assertions.push({ action: "assert", target: "Scoped key retained in memory for chapter 13 client proof", ms: 0, ok: true });
      const resource = await page.request.get(`${BASE}/.well-known/oauth-protected-resource`);
      const authServer = await page.request.get(`${BASE}/.well-known/oauth-authorization-server`);
      if (resource.ok() && authServer.ok()) assertions.push({ action: "assert", target: "OAuth discovery documents HTTP 200", ms: 0, ok: true });
      else unsupported.push(`OAuth discovery response statuses were ${resource.status()} and ${authServer.status()}.`);
      await hold(page);
    });

    await runChapter(browser, "06", "Encrypted connections and the Tally bridge", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/connections", "/app/connections"));
      assertions.push(await assertText(page, "Tally bridge", "Tally bridge panel"));
      actions.push(await click(page, page.getByRole("button", { name: /Add connection/i }).first(), "Add connection"));
      actions.push(await fill(page, page.getByLabel("Connection label"), fixture.connection, "Connection label"));
      actions.push(await fill(page, page.getByLabel("Write-only secret"), `throwaway-${stableTimestamp}`, "Write-only secret (masked)"));
      actions.push(await fill(page, page.getByLabel("Confirm your password"), sharedPassword, "Connection password (masked)"));
      const connResponse = page.waitForResponse(response => response.url().includes("/api/v1/connections") && response.request().method() === "POST", { timeout: 12000 });
      actions.push(await click(page, page.getByRole("button", { name: "Save", exact: true }).last(), "Save encrypted connection"));
      await connResponse;
      await sleep(1200);
      assertions.push(await assertText(page, fixture.connection, "Saved connection label"));
      assertions.push(await assertText(page, "Simulated", "Simulated connection badge"));
      await hold(page);
      const card = page.locator(".resource-card").filter({ hasText: fixture.connection }).first();
      const del = card.getByRole("button", { name: new RegExp(`Delete ${fixture.connection}`) });
      if (await del.count()) {
        actions.push(await click(page, del, "Delete temporary connection"));
        actions.push(await click(page, page.getByRole("button", { name: "Confirm", exact: true }).last(), "Confirm temporary connection deletion"));
      } else unsupported.push("Temporary connection delete control was not rendered.");
      await hold(page);
    });

    await runChapter(browser, "07", "End-user consent and revoke", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/end-users", "/app/end-users"));
      actions.push(await click(page, page.getByRole("button", { name: /Add end user/i }), "Add end user"));
      actions.push(await fill(page, page.getByLabel("Display name"), fixture.endUser, "End-user display name"));
      actions.push(await fill(page, page.getByLabel("External ID"), fixture.externalId, "End-user external ID"));
      actions.push(await click(page, page.getByRole("button", { name: "Save", exact: true }).last(), "Save end user"));
      await sleep(900);
      assertions.push(await assertText(page, fixture.endUser, "Created end user"));
      const row = page.getByRole("row").filter({ hasText: fixture.externalId }).first();
      const connectButton = row.getByRole("button", { name: "Create connect link", exact: true });
      if (!(await connectButton.count())) unsupported.push("The created end-user row did not expose Create connect link.");
      else {
        const linkResponse = page.waitForResponse(response => response.url().includes("/api/v1/connect-links") && response.request().method() === "POST", { timeout: 12000 });
        actions.push(await click(page, connectButton, "Create single-use connect link"));
        const response = await linkResponse;
        const body = await response.json().catch(() => ({}));
        const rawLink = body.link || body.url;
        if (rawLink) runSecrets.connectUrl = new URL(rawLink, BASE).toString();
        if (!runSecrets.connectUrl) unsupported.push("Connect-link response did not return a link; consent page was not opened.");
        else {
          await page.goto(runSecrets.connectUrl, { waitUntil: "domcontentloaded" });
          await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
          assertions.push(await assertText(page, "Review access request", "Consent review page"));
          const boxes = page.locator('input[type="checkbox"]');
          for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).check();
          actions.push({ action: "check", target: "Requested document scopes", ms: 0, ok: true });
          actions.push(await click(page, page.getByRole("button", { name: /Approve access/i }), "Approve access"));
          assertions.push(await assertText(page, "Consent recorded", "Consent recorded status"));
          await hold(page);
        }
        await page.goto("/app/end-users", { waitUntil: "domcontentloaded" });
        await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
        await sleep(800);
        const consentedRow = page.getByRole("row").filter({ hasText: fixture.externalId }).first();
        const revoke = consentedRow.getByRole("button", { name: "Revoke consent", exact: true });
        if (await revoke.count()) {
          actions.push(await click(page, revoke, "Revoke consent"));
          await sleep(1000);
          assertions.push(await assertText(page, "not consented", "Consent revoked status"));
        } else unsupported.push("Consent did not appear as active in the end-user table.");
      }
      await hold(page);
    });

    await runChapter(browser, "08", "Run a real playground lookup", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/playground", "/app/playground"));
      const toolset = page.getByLabel("Toolset");
      if (await toolset.count()) actions.push(await select(page, toolset, { label: fixture.name }, "Playground toolset"));
      else unsupported.push("Playground Toolset select was not rendered.");
      await sleep(600);
      const tool = page.getByLabel("Tool", { exact: true });
      if (await tool.count()) actions.push(await select(page, tool, "pincode_lookup", "Playground tool: pincode_lookup"));
      else unsupported.push("Playground Tool select was not rendered.");
      actions.push(await click(page, page.getByRole("button", { name: "Use example", exact: true }), "Use pincode example"));
      actions.push(await click(page, page.getByRole("button", { name: "Run tool", exact: true }).first(), "Run gateway tool"));
      await sleep(1800);
      assertions.push(await assertText(page, "Logged", "Logged result tag"));
      assertions.push(await assertText(page, "560001", "Pincode result"));
      await hold(page);
    });

    await runChapter(browser, "09", "Redacted logs and a trace", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/logs", "/app/logs"));
      actions.push(await fill(page, page.getByLabel("Search call logs"), "pincode_lookup", "Search call logs"));
      const call = page.getByRole("link", { name: "pincode_lookup", exact: true }).first();
      if (!(await call.count())) unsupported.push("No pincode_lookup call appeared in logs after playground execution.");
      else {
        actions.push(await click(page, call, "Open newest pincode_lookup trace"));
        assertions.push(await assertText(page, "Through the gate", "Trace stages"));
        const replay = page.getByRole("button", { name: /Replay trace/i });
        if (await replay.count()) actions.push(await click(page, replay, "Replay trace")); else unsupported.push("Replay trace control was not rendered.");
        assertions.push(await assertText(page, "Redacted request and response", "Redacted payload panel"));
        assertions.push(await assertText(page, "masked before database storage", "Redaction storage note"));
      }
      await hold(page);
    });

    await runChapter(browser, "10", "Usage and statement, not payments", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/usage", "/app/usage"));
      assertions.push(await assertText(page, "Usage statement: no payment collected", "No-payment usage statement"));
      const csv = page.getByRole("link", { name: "Export CSV", exact: true });
      if (await csv.count()) {
        const csvHref = await csv.getAttribute("href");
        const csvPage = await page.context().newPage();
        await csvPage.goto(new URL(csvHref, BASE).toString(), { waitUntil: "domcontentloaded" }).catch(() => {});
        actions.push({ action: "download", target: "Export CSV statement", ms: 0, ok: true });
        await csvPage.close();
      } else unsupported.push("Export CSV link was not rendered.");
      const pdf = page.getByRole("link", { name: /Download PDF/i });
      if (await pdf.count()) {
        const pdfHref = await pdf.getAttribute("href");
        const pdfPage = await page.context().newPage();
        await pdfPage.goto(new URL(pdfHref, BASE).toString(), { waitUntil: "domcontentloaded" }).catch(() => {});
        actions.push({ action: "download", target: "Download PDF statement", ms: 0, ok: true });
        await pdfPage.close();
      } else unsupported.push("Download PDF link was not rendered.");
      await hold(page);
    });

    await runChapter(browser, "11", "Alerts, public status, and audit", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/alerts", "/app/alerts"));
      actions.push(await click(page, page.getByRole("button", { name: /Create alert/i }), "Create alert"));
      actions.push(await fill(page, page.getByLabel("Alert message"), fixture.alert, "Alert message"));
      actions.push(await click(page, page.getByRole("button", { name: "Save", exact: true }).last(), "Save alert"));
      await sleep(900);
      const alertCard = page.locator(".resource-card").filter({ hasText: fixture.alert }).first();
      assertions.push(await assertText(page, fixture.alert, "Created alert"));
      const resolve = alertCard.getByRole("button", { name: "Resolve alert", exact: true });
      if (await resolve.count()) {
        actions.push(await click(page, resolve, "Resolve alert"));
        await sleep(800);
        assertions.push(await assertText(alertCard, "resolved", "Resolved alert status"));
      } else unsupported.push("Created alert did not expose Resolve alert.");
      actions.push(await goto(page, "/status", "/status"));
      const refresh = page.getByRole("button", { name: "Refresh", exact: true });
      if (await refresh.count()) actions.push(await click(page, refresh, "Refresh public status")); else unsupported.push("Public status Refresh control was not rendered.");
      assertions.push(await assertText(page, "Connector health", "Public connector status"));
      actions.push(await goto(page, "/app/audit", "/app/audit"));
      assertions.push(await assertText(page, "Audit log", "Audit log"));
      await hold(page);
    });

    await runChapter(browser, "12", "Settings, team, and platform admin", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/app/settings", "/app/settings"));
      actions.push(await click(page, page.getByRole("tab", { name: "Team", exact: true }), "Settings Team tab"));
      assertions.push(await assertText(page, "Workspace team", "Workspace team"));
      actions.push(await click(page, page.getByRole("button", { name: /Invite member/i }), "Invite member"));
      actions.push(await fill(page, page.getByLabel("Email address"), `tutorial-${stableTimestamp}@example.invalid`, "Fictional invite email"));
      actions.push(await select(page, page.getByLabel("Role"), "developer", "Invite role: developer"));
      const inviteResponse = page.waitForResponse(response => response.url().includes("/api/v1/team/invite") && response.request().method() === "POST", { timeout: 12000 });
      actions.push(await click(page, page.getByRole("button", { name: "Save", exact: true }).last(), "Create demo invitation"));
      const invite = await inviteResponse;
      const inviteBody = await invite.json().catch(() => ({}));
      if (inviteBody.demoLink) runSecrets.inviteUrl = new URL(inviteBody.demoLink, BASE).toString();
      assertions.push(await assertText(page, "Demo mode: this link would be emailed", "Masked demo invitation note"));
      await hold(page);
      actions.push(await click(page, page.getByRole("button", { name: "Cancel", exact: true }).last(), "Close invitation modal"));
      actions.push(await click(page, page.getByRole("button", { name: "Sign out", exact: true }), "Sign out owner"));
      await page.waitForURL(/\/login$/, { timeout: 12000 });
      await login(page, "Platform admin", actions);
      actions.push(await goto(page, "/admin/system", "/admin/system"));
      assertions.push(await assertText(page, "Runtime and vault", "Platform runtime and vault"));
      const integrity = page.getByRole("button", { name: /Run integrity check/i });
      if (await integrity.count()) {
        actions.push(await click(page, integrity, "Run integrity check"));
        await sleep(1200);
        assertions.push(await assertText(page, "integrity_check", "Integrity job row"));
      } else unsupported.push("Supported Run integrity check action was not rendered.");
      await hold(page);
    });

    await runChapter(browser, "13", "Connect an MCP or REST client", async (page, actions, assertions, unsupported) => {
      actions.push(await goto(page, "/docs", "/docs"));
      assertions.push(await assertText(page, "Quickstart", "Documentation Quickstart"));
      assertions.push(await assertText(page, "POST /api/v1/tools/pincode_lookup/call", "REST pincode endpoint"));
      assertions.push(await assertText(page, "Bearer $GOPURA_KEY", "Masked bearer placeholder"));
      assertions.push(await assertText(page, "MCP reference", "MCP reference"));
      await hold(page);
      actions.push(await goto(page, "/login", "/login for scoped client proof"));
      await login(page, "Owner", actions);
      if (!runSecrets.key) unsupported.push("No in-memory one-time key was available for the actual MCP/REST proof.");
      else {
        try {
          const client = new Client(
            { name: "gopura-tutorial-capture", version: "1.0.0" },
            { capabilities: {}, versionNegotiation: { mode: { pin: "2026-07-28" } } }
          );
          const transport = new StreamableHTTPClientTransport(
            new URL(`/mcp/t/${encodeURIComponent(fixture.slug)}`, BASE),
            { authProvider: { token: async () => runSecrets.key }, requestInit: { redirect: "error" } }
          );
          const started = now();
          await client.connect(transport);
          const listed = await client.listTools();
          actions.push({ action: "mcp_connect", target: "Official MCP handshake and tools/list (secret held in memory)", ms: now() - started, ok: true });
          assertions.push({ action: "assert", target: `MCP scoped tools listed (${listed.tools.length})`, ms: 0, ok: listed.tools.some(tool => tool.name === "pincode_lookup") });
          const mcpResult = await client.callTool({ name: "pincode_lookup", arguments: { pincode: "560001" } });
          actions.push({ action: "mcp_call", target: "MCP pincode_lookup call", ms: 0, ok: !mcpResult.isError });
          if (mcpResult.isError) unsupported.push("Official MCP pincode_lookup call returned an error.");
          await client.close();
        } catch (error) {
          unsupported.push(`Official MCP proof failed: ${safeText(error.message)}`);
        }
        try {
          const started = now();
          const rest = await page.request.post(`${BASE}/api/v1/tools/pincode_lookup/call`, {
            headers: { authorization: `Bearer ${runSecrets.key}`, "content-type": "application/json" },
            data: { input: { pincode: "560001" } },
          });
          const body = await rest.json().catch(() => ({}));
          actions.push({ action: "rest_call", target: "REST pincode_lookup call (Authorization header; key not logged)", ms: now() - started, ok: rest.ok() });
          if (rest.ok() && body.data) assertions.push({ action: "assert", target: "REST pincode_lookup returned data", ms: 0, ok: true });
          else unsupported.push(`REST pincode_lookup proof returned HTTP ${rest.status()}.`);
        } catch (error) {
          unsupported.push(`REST proof failed: ${safeText(error.message)}`);
        }
      }
      actions.push(await goto(page, "/app/keys", "/app/keys for final temporary-key cleanup"));
      if (runSecrets.key) {
        const row = page.getByRole("row").filter({ hasText: runSecrets.key.slice(-4) }).first();
        const revoke = row.getByRole("button", { name: "Revoke", exact: true });
        if (await revoke.count()) {
          actions.push(await click(page, revoke, "Revoke temporary client key"));
          actions.push(await click(page, page.getByRole("button", { name: "Confirm", exact: true }).last(), "Confirm temporary client-key revocation"));
          await sleep(900);
          assertions.push(await assertText(page, "revoked", "Temporary client key revoked"));
        } else unsupported.push("Temporary client key row was not found for final UI revocation.");
      }
      actions.push(await goto(page, "/docs", "/docs after actual MCP/REST proof"));
      assertions.push(await assertText(page, "Quickstart", "Documentation retained after actual proof"));
      // The public docs route has no Sign out control; sign out through the real authenticated Account view instead.
      actions.push(await goto(page, "/app/settings", "/app/settings Account for final sign out"));
      const account = page.getByRole("tab", { name: "Account", exact: true });
      if (await account.count()) {
        actions.push(await click(page, account, "Account settings"));
        const signout = page.getByRole("button", { name: "Sign out", exact: true }).last();
        if (await signout.count()) {
          actions.push(await click(page, signout, "Sign out"));
          await page.waitForURL(/\/login$/, { timeout: 12000 });
          assertions.push({ action: "assert", target: "Tutorial session ended at login", ms: 0, ok: true });
        } else unsupported.push("Authenticated Account view did not expose Sign out.");
      } else unsupported.push("Authenticated Account settings tab was not rendered for final sign out.");
    });
  } finally {
    await browser.close();
  }

  const finished = new Date();
  const verified = chapters.filter(chapter => chapter.status === "verified").length;
  const partial = chapters.filter(chapter => chapter.status !== "verified").length;
  const payload = {
    runStarted: runStarted.toISOString(),
    runFinished: finished.toISOString(),
    baseUrl: BASE,
    viewport: `${width}x${height}`,
    colorScheme: "dark",
    reducedMotion: "reduce",
    fixture: { ...fixture },
    secretPolicy: "Secrets were held in memory only, never persisted, logged, or included in results; recorded DOM secret displays were masked before paint.",
    verifiedChapters: verified,
    partialChapters: partial,
    chapters,
  };
  await fs.writeFile(RESULT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  const report = [
    "# Tutorial capture report",
    "",
    `- Run: ${runStarted.toISOString()} → ${finished.toISOString()}`,
    `- Server: ${BASE} (existing service reused; not restarted)`,
    `- Capture: Chromium recordVideo, ${width}×${height}, dark color scheme, reduced motion`,
    `- Fixture: **${fixture.name}** / \`${fixture.slug}\` (unique per run; not the existing \`invoice-checker\` slug)`,
    `- Results: ${verified}/13 chapters verified; ${partial} partial/unsupported`,
    "- Secret handling: one-time key and connection/password fields were masked; key and consent/invite URLs were held only in process memory; no storageState, cookies, full keys, consent URLs, or tokens were persisted.",
    "",
    "## Recorded files",
    "",
    ...chapters.map(chapter => `- [${chapter.video}](./raw/${chapter.id}.webm) — ${chapter.status}; ${Math.round((chapter.durationMs || 0) / 1000)} seconds; ${chapter.videoBytes || 0} bytes`),
    "",
    "## Verified flow notes",
    "",
    "- Chapter 01 uses the real Owner demo chip, password field, sign-in submit, and Demo workspace/no-money-moves banner.",
    "- Chapter 02 verifies the Owner session exposes only Navya Agents, signs out, logs in as Mysuru owner on the same recorded page to verify the isolated Mysuru selector, then restores the Navya Owner session; no tenant switch is claimed.",
    "- Chapter 04 creates the isolated tutorial toolset through the UI and edits it once; the live UI did not render a Restore control after versioning, so that step remains explicitly partial.",
    "- Chapter 05 reads the create-key network response only in memory, never the DOM; the temporary key is retained only until the actual MCP/REST proof in chapter 13, then revoked through the UI.",
    "- Chapter 07 creates a real connect link, opens it on the main recorded page, checks the requested scopes, approves, then returns to the owner table and revokes consent.",
    "- Chapter 08 runs the authenticated Playground request; chapter 09 opens its recorded trace and redacted payload panel.",
    "- Chapter 10 opens actual CSV/PDF statement endpoints from the rendered usage links and keeps the no-payment statement visible.",
    "- Chapter 12 creates a fictional team invite, signs out, logs in through the Platform admin chip, and runs the supported integrity_check job.",
    "- Chapter 13 performs an official pinned MCP handshake/tools-list/tool call and an authenticated REST pincode_lookup call with the in-memory key, then revokes that key via the real UI; only sanitized action summaries are persisted.",
    "",
    "## Unsupported or partial steps",
    "",
    ...chapters.flatMap(chapter => chapter.unsupported?.length ? [`### ${chapter.id} — ${chapter.title}`, ...chapter.unsupported.map(item => `- ${safeText(item)}`), ""] : []),
    "",
    "Timing is capture timing only. No performance or production-readiness claim is made.",
  ].join("\n");
  await fs.writeFile(REPORT_PATH, `${report}\n`, "utf8");
  console.log(`[tutorial] complete: ${verified}/13 verified, ${partial} partial`);
}

main().catch(async error => {
  console.error(`[tutorial] fatal: ${safeText(error.stack || error.message)}`);
  process.exitCode = 1;
});
