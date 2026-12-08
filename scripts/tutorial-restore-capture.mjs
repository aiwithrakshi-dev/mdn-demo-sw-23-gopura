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


const old=JSON.parse(await fs.readFile(RESULT_PATH,'utf8'));
const browser=await chromium.launch({headless:true});
const auth=await browser.newContext({baseURL:BASE});const authPage=await auth.newPage();
await authPage.goto('/login');await login(authPage,'Owner',[]);cookieJar=await auth.cookies();await auth.close();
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
        await restore.waitFor({state:"visible", timeout:20000});
        if (await restore.count()) {
          actions.push(await click(page, restore, "Open restore confirmation"));
          assertions.push(await assertText(page, "Restore toolset version", "Restore confirmation"));
          actions.push(await click(page, page.getByRole("button", { name: "Cancel", exact: true }).last(), "Cancel restore"));
        } else unsupported.push("No version Restore control was rendered after editing.");
      }
      await hold(page);
    });


await browser.close();
const repaired=chapters[0];
if(repaired.status!=='verified'||repaired.unsupported.length)throw Error('Chapter04 still incomplete: '+JSON.stringify(repaired.unsupported));
repaired.fixture={...fixture};old.chapters=old.chapters.map(ch=>ch.id==='04'?repaired:ch);old.verifiedChapters=old.chapters.filter(ch=>ch.status==='verified').length;old.partialChapters=13-old.verifiedChapters;old.repairFinished=new Date().toISOString();
await fs.writeFile(RESULT_PATH,JSON.stringify(old,null,2)+'\n');
console.log('Selective repair complete; verified chapters: '+old.verifiedChapters);
