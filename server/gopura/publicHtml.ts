/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { CATALOG, CATALOG_BY_NAME } from "../../shared/catalog";
import { APP_NAME, CREDIT } from "../../shared/credits";
const escape = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );
const link = (href: string, label: string) =>
  `<a href="${escape(href)}">${escape(label)}</a>`;
const toolList = () =>
  `<ul>${CATALOG.map(t => `<li>${link("/catalog/" + t.name, t.name)} — ${escape(t.description)} ${t.mode === "open_data" ? "Open data" : "Simulated"}; ${t.units} units; ${t.write ? "write scope required" : "read operation"}.</li>`).join("")}</ul>`;
const pages: Record<
  string,
  { title: string; description: string; body: () => string }
> = {
  "/": {
    title: `${APP_NAME} — India's business tools for AI agents`,
    description:
      "Ten Indian business connectors through one scoped MCP gateway. Encrypted credentials, redacted traces and per-call metering. No payments.",
    body: () =>
      `<div class="boot-hero"><div><h1>India's business tools for your AI agents. One key.</h1><p>Ten connectors. One scoped gateway. Encrypted credentials, redacted traces and no payments.</p><p><a class="boot-action" href="/login">Try the demo</a> · <a href="/guides">Read the tutorial</a></p></div><img src="/images/gopura-gateway.webp" width="800" height="600" alt="Five-tier granite gateway tower"/></div><p>Bundle tools into scoped toolsets. Keep upstream credentials in a write-only encrypted vault. Every gateway call has a redacted trace and metered units.</p><h2>Ten connectors. Honest data modes.</h2><p>GSTIN and PAN validation use real rules. Pincode and IFSC cover their downloaded source archives; HSN remains a marked sample. Credential-dependent connectors are deterministic simulations. UPI tools never move money.</p>${toolList()}<h2>Start with a demo workspace</h2><p>${link("/login", "Sign in to a fictional demo workspace")} or ${link("/docs", "read the gateway quickstart")}.</p><h2>Credential security is the product</h2><p>Gateway keys are shown once and stored hashed. Connections are encrypted, write-only and workspace-scoped. Rate limits, quotas and toolset permissions are enforced on the server.</p>`,
  },
  "/catalog": {
    title: `Indian business tool catalogue — ${APP_NAME}`,
    description:
      "Explore all 30 Gopura tools, input schemas, unit costs and data modes. Open-data rules and marked directory samples; honest deterministic simulations.",
    body: () =>
      `<h1>Indian business tool catalogue</h1><p>Each tool declares its data mode, unit cost and whether it requires a write-enabled toolset and tools:write scope.</p>${toolList()}`,
  },
  "/docs": {
    title: `MCP gateway documentation and quickstart — ${APP_NAME}`,
    description:
      "Connect a scoped MCP client or call the REST gateway. Learn authentication, toolsets, scopes, metering, redaction and deterministic demo limitations.",
    body: () =>
      `<h1>Gateway documentation</h1><h2>Connect a scoped agent</h2><p>Create a toolset and a test gateway key in the console. Send the key as an Authorization: Bearer header to /mcp/t/:slug. Never put credentials in a URL or source repository.</p><h2>Stateless Streamable HTTP</h2><p>The gateway uses the official MCP TypeScript SDK v2 and the Express adapter. Use the MCP client initialization handshake before listing or calling tools. OAuth authorization uses PKCE and resource-bound tokens.</p><h2>The call pipeline</h2><ol>${["Authenticate key or OAuth token", "Authorize the toolset, environment, scopes and write permission", "Validate the input schema", "Apply database-backed rate and workspace quota limits", "Check the response cache and circuit", "Call the open-data, simulated or connected Tally adapter", "Redact payloads and record the result and units"].map(x => `<li>${x}</li>`).join("")}</ol><h2>Usage, not payments</h2><p>Open-data requests use 1 unit, simulated reads 3 and writes 5. Cache hits use 0 units. Plans are administrator-set quotas. Usage statement: no payment collected.</p><h2>Public tool reference</h2>${toolList()}`,
  },
  "/guides": {
    title: `Developer guides and workflow reference — ${APP_NAME}`,
    description:
      "Learn toolset creation, one-time keys, scoped agent calls, encrypted connections, end-user consent and trace inspection in the Gopura console.",
    body: () =>
      `<h1>Developer workflow guides</h1><h2>Build an invoice-checking agent</h2><p>Choose only GSTIN validation, PAN validation, pincode, IFSC and HSN tools. Create a test key and connect an MCP client to the toolset endpoint.</p><h2>Inspect a call</h2><p>Run an allowed tool from the playground, then open its logged trace to inspect redacted inputs, stage timing, outcome and units.</p><h2>Connect private business rails</h2><p>Add a write-only connection as Owner or Admin. DigiLocker operations require an end user and an approved connect consent. Tally can use an outbound bridge to a local XML endpoint. Live adapters remain off until workspace-owned credentials are configured.</p><p>${link("/docs", "Read the complete reference")}.</p>`,
  },
  "/status": {
    title: `Connector data modes and gateway status — ${APP_NAME}`,
    description:
      "View the gateway and connector health, deterministic simulation modes and circuit states. No provider partnership or real payment processing is implied.",
    body: () =>
      `<h1>Gateway and connector status</h1><p>Health and circuit state are reported by the gateway's public status endpoint. Simulated describes a data mode, not a provider service-level guarantee.</p><h2>Connector data modes</h2><ul>${Array.from(
        new Set(CATALOG.map(t => t.connector))
      )
        .map(
          name =>
            `<li>${escape(name)}: ${Array.from(new Set(CATALOG.filter(t => t.connector === name).map(t => (t.mode === "open_data" ? "Open data" : "Simulated")))).join(" and ")}</li>`
        )
        .join(
          ""
        )}</ul><p>UPI tools are simulated only. No money moves. Downloaded-source postal and IFSC coverage is not certified national completeness; HSN is sample-sized.</p>`,
  },
  "/privacy": {
    title: `Privacy and credential handling — ${APP_NAME}`,
    description:
      "How Gopura handles fictional demo records, workspace-scoped credentials, redacted call logs, retention and consent. No third-party analytics or payments.",
    body: () =>
      `<h1>Privacy and credential handling</h1><p>Gopura is a developer gateway with fictional demonstration workspaces. Workspace credentials are encrypted and write-only. Gateway keys and sessions are stored hashed.</p><h2>Logs and retention</h2><p>Call payloads are redacted before storage. Workspace retention policy governs payload expiry; metadata retention is separately enforced by maintenance jobs. Workspace administrators control allowed team access and connections.</p><h2>End-user consent</h2><p>DigiLocker consent identifies the requested purpose and scopes and can be revoked. Simulated results are not official identity documents.</p><h2>No payments or tracking analytics</h2><p>No payment is collected, no bank or UPI transfer occurs, and no third-party analytics are enabled.</p>`,
  },
  "/terms": {
    title: `Demo service terms and limitations — ${APP_NAME}`,
    description:
      "Gopura demo limitations: fictional workspaces, marked sample data and deterministic simulations. No payments, tax advice or provider endorsements.",
    body: () =>
      `<h1>Demo service terms</h1><p>Gopura demonstrates a scoped business-tools gateway. Fictional business records and simulated adapters are labelled. Pincode and IFSC use downloaded open-source archives, not certified national directories. HSN is a marked two-row sample.</p><h2>Boundaries</h2><p>UPI tools move no money. HSN results provide no tax rates or tax advice. No approval, partnership or endorsement from a bank, regulator or connector provider is implied.</p><h2>Credentials and authorization</h2><p>Only add credentials you are authorized to use. Grant the minimum toolset, scopes and write permissions an agent needs. Never expose gateway keys or connection secrets in URLs or logs.</p>`,
  },
};
export function initialPublicHtml(template: string, requestPath: string) {
  const path = requestPath.split("?")[0].replace(/\/$/, "") || "/";
  let page = pages[path];
  let status = 200;
  let privateRoute = false;
  if (path.startsWith("/catalog/")) {
    let name = "";
    try {
      name = decodeURIComponent(path.slice(9));
    } catch {}
    const t = CATALOG_BY_NAME.get(name);
    if (t)
      page = {
        title: `${t.name} input schema and usage — ${APP_NAME}`,
        description: t.description,
        body: () =>
          `<h1>${escape(t.name)}</h1><p>${escape(t.description)}</p><h2>Data mode and permissions</h2><p>${t.mode === "open_data" ? "Open data — marked sample directories where applicable" : "Simulated — fictional deterministic response"}; ${t.units} units; ${t.write ? "tools:write scope and a write-enabled toolset required" : "read operation"}.</p><h2>Input schema</h2><pre>${escape(JSON.stringify(t.input.toJSONSchema(), null, 2))}</pre><h2>Example input</h2><pre>${escape(JSON.stringify(t.example, null, 2))}</pre><p>${link("/catalog", "All tools")}</p>`,
      };
  }
  if (!page) {
    privateRoute =
      /^\/(app|admin)(\/|$)|^\/(login|signup|forgot-password)$|^\/(reset-password|connect|invite)\//.test(
        path
      ) || path === "/oauth/authorize";
    if (!privateRoute) {
      status = 404;
      page = {
        title: `Page not found — ${APP_NAME}`,
        description: "This route does not exist in the Gopura gateway.",
        body: () =>
          `<h1>Page not found</h1><p>${link("/", "Return to Gopura")} or ${link("/catalog", "browse the tool catalogue")}.</p>`,
      };
    }
  }
  const title = page?.title || `${APP_NAME} secure workspace`;
  const description =
    page?.description || "Sign in to your authorized Gopura workspace.";
  let head = `<title>${escape(title)}</title><meta name="description" content="${escape(description)}"/><meta property="og:type" content="website"/><meta property="og:title" content="${escape(title)}"/><meta property="og:description" content="${escape(description)}"/><meta property="og:site_name" content="${APP_NAME}"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="${escape(title)}"/><meta name="twitter:description" content="${escape(description)}"/>`;
  if (privateRoute || status === 404)
    head += '<meta name="robots" content="noindex,nofollow"/>';
  const origin = process.env.APP_URL || "";
  if (/^https:\/\/[^/]+\/?$/.test(origin) && !privateRoute && status === 200) {
    const canonical = origin.replace(/\/$/, "") + path;
    const image = origin.replace(/\/$/, "") + "/images/gopura-gateway.webp";
    head += `<link rel="canonical" href="${escape(canonical)}"/><meta property="og:url" content="${escape(canonical)}"/><meta property="og:image" content="${escape(image)}"/><meta name="twitter:image" content="${escape(image)}"/>`;
  }
  template = template
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace("</head>", head + "</head>");
  if (page) {
    const nav = `<nav aria-label="Public reference navigation">${[
      ["/", "Gopura"],
      ["/catalog", "Catalogue"],
      ["/docs", "Docs"],
      ["/guides", "Guides"],
      ["/status", "Status"],
      ["/login", "Sign in"],
    ]
      .map(([href, label]) => link(href, label))
      .join(" · ")}</nav>`;
    const footer = `<footer><p>${link(CREDIT.url, CREDIT.line)}</p><p>${link(CREDIT.contact.link, `${CREDIT.contact.label}: ${CREDIT.contact.whatsapp}`)}</p><p>${link("/privacy", "Privacy")} · ${link("/terms", "Terms")}</p></footer>`;
    template = template.replace(
      '<div id="public-fallback"></div>',
      `<div id="public-fallback"><div class="boot-wrap">${nav}<main id="public-main">${page.body()}</main><p id="boot-status" role="status">Interactive tools are loading. If a download is interrupted, reload to retry.</p><p>${link(path, "Reload interactive page")}</p>${footer}</div></div>`
    );
  } else {
    template = template.replace(
      '<div id="public-fallback"></div>',
      `<div id="public-fallback"><div class="boot-wrap"><h1>${APP_NAME} secure workspace</h1><p id="boot-status" role="status">Loading the interactive page. No workspace data is exposed in this public fallback.</p><p>${link(path, "Reload page")} · ${link("/login", "Sign in")} · ${link("/", "Return to Gopura")}</p><footer>${link(CREDIT.url, CREDIT.line)}</footer></div></div>`
    );
  }
  return { html: template, status, privateRoute };
}
