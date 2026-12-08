/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";

const root = process.cwd();
const film = path.join(root, "film");
const script = JSON.parse(
  await fs.readFile(path.join(film, "script.json"), "utf8")
);
const args = parseArgs(process.argv.slice(2));
const baseUrl =
  args["base-url"] || process.env.FILM_BASE_URL || "http://127.0.0.1:3000";
const readyFile = args["ready-file"] || path.join(film, "APP_READY");
if (!(await exists(readyFile)))
  throw new Error(
    `FILM_NOT_READY: ${readyFile} is missing; capture only after the parent audit gate signals the real frontend.`
  );

let playwright;
try {
  playwright = await import("@playwright/test");
} catch {
  throw new Error(
    "Playwright is required for real app capture; install it in the existing project environment, do not mock the browser."
  );
}
const timeline = await readTimeline();
const displayAvailable = Boolean(process.env.DISPLAY);
const captureMethod = displayAvailable
  ? "playwright-recordVideo-headed-display"
  : "playwright-recordVideo-fallback-no-display";
const browser = await playwright.chromium.launch({
  headless: !displayAvailable,
});
const log = [];
const captureScenes = script.scenes.filter(scene => scene.type !== "outro");
try {
  for (const scene of captureScenes) {
    const clipName =
      scene.clip || (scene.type === "intro" ? "intro-overview.mp4" : null);
    if (!clipName) continue;
    const outDir = path.join(film, "capture-tmp", scene.id);
    await fs.rm(outDir, { recursive: true, force: true });
    await fs.mkdir(outDir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 934 },
      storageState: process.env.FILM_STORAGE_STATE || undefined,
      recordVideo: { dir: outDir, size: { width: 1440, height: 934 } },
    });
    await context.addInitScript({ content: freezeClockScript() });
    const page = await context.newPage();
    await installFilmCaptureChrome(page);
    const startedAt = Date.now();
    const entry = {
      scene: scene.id,
      route: scene.route || "/app",
      anchor: clipName,
      captureMethod,
      startedAt: new Date().toISOString(),
      actions: [],
      errors: [],
    };
    try {
      await gotoWithLogin(
        page,
        scene.route || "/app",
        baseUrl,
        entry,
        startedAt
      );
      const measuredScene = timeline?.scenes?.find(
        item => item.id === scene.id
      );
      const localStart = Date.now();
      entry.captureStartedAt = new Date().toISOString();
      entry.actions.push({
        ms: 0,
        seconds: 0,
        route: page.url(),
        anchor: "capture-start",
        event: "route-ready",
      });
      for (const beat of scene.beats) {
        const measuredBeat = measuredScene?.beats?.find(
          item => item.id === beat.id
        );
        const expectedSeconds = measuredBeat
          ? measuredBeat.start - measuredScene.start
          : 0;
        const waitMs = Math.max(
          0,
          expectedSeconds * 1000 - (Date.now() - localStart)
        );
        if (waitMs) await page.waitForTimeout(waitMs);
        if (scene.type === "intro") {
          entry.actions.push({
            ms: Date.now() - startedAt,
            seconds: (Date.now() - localStart) / 1000,
            expectedSeconds,
            route: new URL(page.url()).pathname,
            anchor: beat.anchor,
            beat: beat.id,
            event: "overview-hold",
          });
        } else {
          await performBeatAction(
            page,
            scene,
            beat,
            baseUrl,
            entry,
            startedAt,
            localStart,
            expectedSeconds
          );
        }
      }
      const expectedDuration = measuredScene?.duration || 12;
      const remaining = Math.max(
        0,
        expectedDuration * 1000 - (Date.now() - localStart)
      );
      if (remaining) await page.waitForTimeout(remaining);
      entry.durationCaptureMs = Date.now() - localStart;
    } catch (error) {
      entry.errors.push(String(error.message || error));
      throw error;
    } finally {
      await context.close();
    }
    const raw = await findNewest(outDir, ".webm");
    if (!raw)
      throw new Error(`No Playwright recording produced for ${scene.id}`);
    const target = path.join(film, "clips", clipName);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await transcode(raw, target);
    entry.file = target;
    entry.recordedFile = raw;
    entry.outputDurationSeconds = await mediaDuration(target);
    log.push(entry);
  }
} finally {
  await browser.close();
}
await fs.writeFile(
  path.join(film, "capture-log.json"),
  `${JSON.stringify(
    {
      _credit:
        "Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
      baseUrl,
      capturedAt: new Date().toISOString(),
      mode: captureMethod,
      login: {
        attempted: true,
        source: process.env.FILM_STORAGE_STATE
          ? "storage-state"
          : "credentials-if-login-redirected",
      },
      scenes: log,
    },
    null,
    2
  )}\n`
);
console.log(
  `Captured ${log.length} real app clips from ${baseUrl} using ${captureMethod}.`
);

async function gotoWithLogin(page, route, origin, entry, startedAt) {
  const target = new URL(route, origin).href;
  await page.goto(target, { waitUntil: "domcontentloaded" });
  entry.actions.push({
    ms: Date.now() - startedAt,
    seconds: (Date.now() - startedAt) / 1000,
    route,
    anchor: "domcontentloaded",
    event: "navigate",
  });
  if (/\/login(?:[/?#]|$)/.test(new URL(page.url()).pathname)) {
    const email = process.env.FILM_EMAIL;
    const password = process.env.FILM_PASSWORD;
    if (!email || !password)
      throw new Error(
        `Login required at ${page.url()}, but FILM_EMAIL/FILM_PASSWORD are not configured.`
      );
    await fillFirst(
      page,
      [
        'input[type="email"]',
        'input[name="email"]',
        'input[autocomplete="username"]',
      ],
      email,
      "login email"
    );
    await fillFirst(
      page,
      [
        'input[type="password"]',
        'input[name="password"]',
        'input[autocomplete="current-password"]',
      ],
      password,
      "login password"
    );
    const button = page
      .getByRole("button", { name: /sign in|log in|continue/i })
      .first();
    await button.click({ timeout: 3000 });
    await page.waitForLoadState("domcontentloaded");
    if (/\/login(?:[/?#]|$)/.test(new URL(page.url()).pathname))
      throw new Error(`Login did not leave /login for ${route}.`);
    entry.actions.push({
      ms: Date.now() - startedAt,
      seconds: (Date.now() - startedAt) / 1000,
      route: new URL(page.url()).pathname,
      anchor: "authenticated session",
      event: "login",
    });
  }
}

async function performBeatAction(
  page,
  scene,
  beat,
  origin,
  entry,
  startedAt,
  localStart,
  expectedSeconds
) {
  const text = beat.onScreen.split(/[·,]/)[0].trim();
  const locator = page.getByText(text, { exact: false }).first();
  const count = await locator.count().catch(() => 0);
  const visible = count > 0 && (await locator.isVisible().catch(() => false));
  const action = {
    ms: Date.now() - startedAt,
    seconds: (Date.now() - localStart) / 1000,
    expectedSeconds,
    route: new URL(page.url()).pathname,
    anchor: text,
    beat: beat.id,
    visible,
    event: "anchor-observed",
  };
  if (!visible) {
    entry.actions.push(action);
    throw new Error(
      `Capture anchor not visible for ${scene.id}/${beat.id}: ${text}`
    );
  }
  const enabled = await locator.isEnabled().catch(() => false);
  if (enabled) {
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    await locator.click({ timeout: 2500 }).catch(error => {
      throw new Error(
        `Real click failed for ${scene.id}/${beat.id} (${text}): ${error.message}`
      );
    });
    action.event = "click";
  }
  entry.actions.push(action);
}

async function fillFirst(page, selectors, value, label) {
  for (const selector of selectors) {
    const input = page.locator(selector).first();
    if (await input.count()) {
      await input.fill(value);
      return;
    }
  }
  throw new Error(`Could not find ${label} field.`);
}

async function installFilmCaptureChrome(page) {
  await page
    .addStyleTag({
      content: `
    .demo-banner,[data-demo-banner]{display:none!important}
    *,*::before,*::after{cursor:none!important}
    .film-capture-cursor{position:fixed;z-index:2147483647;width:14px;height:14px;border:2px solid #f2b33d;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);box-shadow:0 0 0 2px rgba(14,15,17,.4)}
    .film-click-ripple{position:fixed;z-index:2147483646;width:28px;height:28px;border:2px solid #f2b33d;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);animation:film-ripple .45s ease-out forwards}
    @keyframes film-ripple{from{opacity:.9;transform:translate(-50%,-50%) scale(.35)}to{opacity:0;transform:translate(-50%,-50%) scale(1.4)}}
  `,
    })
    .catch(() => {});
  await page
    .evaluate(() => {
      const cursor = document.createElement("div");
      cursor.className = "film-capture-cursor";
      document.body.appendChild(cursor);
      window.addEventListener(
        "mousemove",
        event => {
          cursor.style.left = `${event.clientX}px`;
          cursor.style.top = `${event.clientY}px`;
        },
        { passive: true }
      );
      window.addEventListener(
        "click",
        event => {
          const ripple = document.createElement("div");
          ripple.className = "film-click-ripple";
          ripple.style.left = `${event.clientX}px`;
          ripple.style.top = `${event.clientY}px`;
          document.body.appendChild(ripple);
          setTimeout(() => ripple.remove(), 500);
        },
        { passive: true }
      );
    })
    .catch(() => {});
}

function freezeClockScript() {
  const value = Number(process.env.FILM_FREEZE_TIME || 1735689600000);
  return `(() => { const fixed=${value}; const OriginalDate=Date; class FrozenDate extends OriginalDate { constructor(...args){ super(...(args.length ? args : [fixed])); } static now(){ return fixed; } } window.Date=FrozenDate; })()`;
}

async function readTimeline() {
  try {
    return JSON.parse(
      await fs.readFile(path.join(film, "timeline.json"), "utf8")
    );
  } catch {
    return null;
  }
}
function parseArgs(values) {
  const result = {};
  for (let i = 0; i < values.length; i += 1)
    if (values[i].startsWith("--"))
      result[values[i].slice(2)] = values[i + 1]?.startsWith("--")
        ? true
        : values[i + 1];
  return result;
}
async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}
async function findNewest(dir, extension) {
  const names = (await fs.readdir(dir)).filter(name =>
    name.endsWith(extension)
  );
  const entries = await Promise.all(
    names.map(async name => ({
      name,
      mtime: (await fs.stat(path.join(dir, name))).mtimeMs,
    }))
  );
  return entries.sort((a, b) => b.mtime - a.mtime)[0]
    ? path.join(dir, entries.sort((a, b) => b.mtime - a.mtime)[0].name)
    : null;
}
function transcode(input, output) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffmpeg",
      [
        "-y",
        "-i",
        input,
        "-an",
        "-c:v",
        "libx264",
        "-profile:v",
        "high",
        "-pix_fmt",
        "yuv420p",
        "-r",
        "30",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=Gopura product film",
        "-metadata",
        "artist=mydesignnexus",
        "-metadata",
        "comment=Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
        output,
      ],
      { stdio: ["ignore", "ignore", "pipe"] }
    );
    let stderr = "";
    child.stderr.on("data", data => {
      stderr += data.toString();
    });
    child.on("close", code =>
      code ? reject(new Error(`ffmpeg failed: ${stderr}`)) : resolve()
    );
  });
}
function mediaDuration(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        file,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", data => {
      stdout += data.toString();
    });
    child.stderr.on("data", data => {
      stderr += data.toString();
    });
    child.on("close", code => {
      const value = Number(stdout);
      code || Number.isFinite(value)
        ? resolve(value)
        : reject(new Error(stderr));
    });
  });
}
