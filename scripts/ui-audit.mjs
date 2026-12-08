/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const quick = process.argv.includes("--quick"),
  root = process.env.GOPURA_AUDIT_URL || "http://localhost:3000",
  folder = "docs/captures";
await fs.mkdir(folder, { recursive: true });
const viewports = quick
  ? [
      [360, 740],
      [1440, 900],
    ]
  : [
      [360, 740],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1280, 800],
      [1440, 900],
      [1920, 1080],
    ];
const routes = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/catalog",
  "/catalog/gst_validate_gstin",
  "/docs",
  "/status",
  "/guides",
  "/privacy",
  "/terms",
  "/not-found",
  "/app",
  "/app/catalog",
  "/app/catalog/pincode_lookup",
  "/app/toolsets",
  "/app/keys",
  "/app/connections",
  "/app/end-users",
  "/app/playground",
  "/app/logs",
  "/app/usage",
  "/app/alerts",
  "/app/audit",
  "/app/settings",
  "/app/about",
  "/app/design-system",
  "/admin",
  "/admin/workspaces",
  "/admin/plans",
  "/admin/connectors",
  "/admin/datasets",
  "/admin/chaos",
  "/admin/watermark",
  "/admin/users",
  "/admin/system",
];
const browser = await chromium.launch({ headless: true });
const results = [];
async function worker(theme) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await context.request.post(root + "/api/v1/auth/login", {
    data: { email: "admin@gopura.demo", password: "Demo@12345" },
  });
  await page.goto(root + "/app");
  await page.locator(".console-content").waitFor({ timeout: 25000 });
  const boot = await context.request
    .get(root + "/api/v1/bootstrap")
    .then(x => x.json());
  const dynamic = boot.toolsets?.[0]?.id
    ? ["/app/toolsets/" + boot.toolsets[0].id]
    : [];
  if (boot.logs?.[0]) dynamic.push("/app/logs/" + boot.logs[0].id);
  let errors = [];
  page.on("pageerror", e => errors.push(e.message));
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    for (const route of [...routes, ...dynamic]) {
      errors = [];
      await page.evaluate(
        ({ route, theme }) => {
          document.documentElement.classList.toggle("light", theme === "light");
          localStorage.setItem("gopura-theme", theme);
          history.pushState({}, "", route);
          dispatchEvent(new PopStateEvent("popstate"));
        },
        { route, theme }
      );
      await page.waitForTimeout(route === "/docs" ? 700 : 250);
      await page
        .locator(".loading-state")
        .waitFor({ state: "hidden", timeout: 20000 })
        .catch(() => {});
      await page.waitForTimeout(100);
      const checks = await page.evaluate(() => {
        const vw = innerWidth;
        const bad = [];
        for (const e of document.querySelectorAll(
          "main,section,article,input,select,button,a,pre,h1,h2,h3"
        )) {
          const r = e.getBoundingClientRect(),
            s = getComputedStyle(e);
          if (
            !r.width ||
            !r.height ||
            s.visibility === "hidden" ||
            s.display === "none"
          )
            continue;
          const scroll = e.closest(
            ".table-wrap,.cm-scroller,.tool-list,.settings-tabs"
          );
          if (
            (r.right > vw + 2 || r.left < -2) &&
            !scroll &&
            !e.closest(".sidebar:not(.open)") &&
            !e.classList.contains("skip-link")
          )
            bad.push({
              tag: e.tagName,
              text: e.textContent?.slice(0, 60),
              left: r.left,
              right: r.right,
            });
        }
        return {
          pageOverflow: document.documentElement.scrollWidth > vw + 2,
          overflow: bad.slice(0, 30),
          credit: document.body.innerText.includes("mydesignnexus"),
          contact: document.body.innerText.includes("+91 8861 241984"),
          images: [...document.images]
            .filter(i => !i.complete || !i.naturalWidth)
            .map(i => i.src),
          loading: !!document.querySelector(".loading-state"),
          main: !!document.querySelector("main#main"),
        };
      });
      const name = route === "/" ? "home" : route.slice(1).replaceAll("/", "-");
      const file = `${folder}/${name}-${width}-${theme}.png`;
      await page.screenshot({ path: file, fullPage: true });
      const failures = [
        ...errors,
        ...(checks.pageOverflow ? ["Page horizontal overflow"] : []),
        ...(checks.overflow.length ? ["Elements outside viewport"] : []),
        ...(!checks.credit ? ["Visible credit absent"] : []),
        ...(!checks.contact ? ["Contact absent"] : []),
        ...(checks.images.length ? ["Broken image"] : []),
        ...(checks.loading ? ["Unsettled loading state"] : []),
      ];
      results.push({
        id: "S-" + String(routes.indexOf(route) + 1).padStart(2, "0"),
        route,
        width,
        height,
        theme,
        ...checks,
        errors,
        failures,
        screenshot: file,
      });
      console.log(
        `${theme} ${width} ${route}: ${failures.length ? "FAIL " + failures.join(", ") : "PASS basic layout"}`
      );
    }
  }
  await context.close();
}
await Promise.all(["dark", "light"].map(worker));
await browser.close();
const failed = results.filter(r => r.failures.length);
await fs.writeFile(
  quick ? "docs/UI_AUDIT_QUICK.json" : "docs/UI_AUDIT.json",
  JSON.stringify(
    {
      scope:
        "Basic automated geometry, loading, image, credit and console checks; not full WCAG or expert certification.",
      results,
      failed: failed.length,
    },
    null,
    2
  )
);
await fs.writeFile(
  quick ? "docs/UI_AUDIT_QUICK_REPORT.md" : "docs/UI_AUDIT_REPORT.md",
  `<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# UI audit evidence\n\n${results.length} captures; ${failed.length} basic-check failures. Full criteria including every dialog/state, spacing-token computed audit, axe, screen reader, worst cases and expert scores are not implied by this run.\n\n| Route | Viewport | Theme | Findings | Screenshot |\n|---|---|---|---|---|\n` +
    failed
      .map(
        r =>
          `| ${r.route} | ${r.width} × ${r.height} | ${r.theme} | ${r.failures.join("; ")} | ${r.screenshot} |`
      )
      .join("\n") +
    "\n"
);
process.exitCode = failed.length ? 1 : 0;
