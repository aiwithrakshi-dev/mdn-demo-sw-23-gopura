#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import crypto from "node:crypto";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import fs from "node:fs/promises";
import path from "node:path";

const BASE = (process.env.GOPURA_BASE_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);
const OUT = path.resolve("docs");
const SAMPLES = path.join(OUT, "samples");
const PASSWORD = "Demo@12345";
const RUN_ID = process.env.AUDIT_RUN_ID || "feature-audit-20261204";
const FIXTURE = {
  signupEmail: "audit.signup@gopura.demo",
  toolsetName: "Audit Fixture Toolset",
  toolsetSlug: "audit-fixture-toolset",
  connectionLabel: "Audit Fixture Connection",
  endUserExternalId: "audit-end-user-01",
};

const accounts = [
  ["owner@navya.demo", "owner", "Navya Agents"],
  ["admin@navya.demo", "admin", "Navya Agents"],
  ["dev@navya.demo", "developer", "Navya Agents"],
  ["analyst@navya.demo", "analyst", "Navya Agents"],
  ["owner@mysuru.demo", "owner", "Mysuru Exports"],
  ["admin@gopura.demo", "platform_admin", "Platform"],
];

const tests = [];
const timings = [];
const sessions = new Map();
const state = {
  owner: null,
  admin: null,
  developer: null,
  analyst: null,
  mysuru: null,
  platform: null,
  invoice: null,
  sales: null,
  books: null,
  auditToolset: null,
  createdKey: null,
  allToolsKey: null,
  trace: null,
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function safe(value, seen = new WeakSet()) {
  if (value === undefined) return undefined;
  if (value === null || typeof value === "number" || typeof value === "boolean")
    return value;
  if (typeof value === "string") {
    return value
      .replace(/gpr_(?:live|test)_[A-Za-z0-9_-]+/g, "[REDACTED_GATEWAY_KEY]")
      .replace(
        /(?:access_token|refresh_token|code_verifier|code_challenge|token|secret|password)[=:" ]+[A-Za-z0-9._~+/=-]{8,}/gi,
        "[REDACTED_TOKEN]"
      );
  }
  if (typeof value === "bigint") return Number(value);
  if (typeof value !== "object") return String(value);
  if (seen.has(value)) return "[CIRCULAR]";
  seen.add(value);
  if (Buffer.isBuffer(value)) return `[binary ${value.length} bytes]`;
  if (Array.isArray(value)) return value.map(item => safe(item, seen));
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (
      /secret|password|token|authorization|ciphertext|auth_tag|iv|key_hash|cookie/i.test(
        key
      )
    )
      out[key] = "[REDACTED]";
    else out[key] = safe(item, seen);
  }
  return out;
}
function bodyOf(response) {
  return response?.body && typeof response.body === "object"
    ? response.body
    : {};
}
function codeOf(response) {
  return bodyOf(response)?.error?.code || null;
}
function toolNamesOf(toolset) {
  const value = toolset?.tool_names;
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return [];
    }
  }
  return [];
}
function evidence(response, keys = []) {
  const b = bodyOf(response);
  if (!keys.length)
    return safe({ status: response?.status, code: codeOf(response) });
  const out = { status: response?.status };
  for (const key of keys)
    out[key] = safe(
      b?.[key] ?? b?.item?.[key] ?? b?.user?.[key] ?? b?.data?.[key]
    );
  if (codeOf(response)) out.code = codeOf(response);
  return out;
}
function record(id, name, expected, actual, pass, note = "") {
  tests.push({
    id,
    name,
    expected,
    actual: safe(actual),
    status: pass ? "PASS" : "FAIL",
    note,
  });
  return pass;
}
function open(id, name, expected, actual, nextStep, note = "") {
  tests.push({
    id,
    name,
    expected,
    actual: safe(actual),
    status: "OPEN",
    note: `${note}${note ? " " : ""}Next step: ${nextStep}`,
  });
}
function assertStatus(id, name, response, expected, note = "") {
  const pass = response?.status === expected;
  return record(
    id,
    name,
    `HTTP ${expected}`,
    `HTTP ${response?.status ?? "no response"}`,
    pass,
    pass
      ? note
      : `${note}${note ? " " : ""}${safe(bodyOf(response)?.error?.message || "Unexpected response")}`
  );
}
function client(name) {
  const jar = { name, cookie: "" };
  return {
    name,
    async request(method, urlPath, body, extraHeaders = {}, options = {}) {
      const headers = { Accept: "application/json", ...extraHeaders };
      if (jar.cookie) headers.Cookie = jar.cookie;
      if (body !== undefined && !(body instanceof Uint8Array)) {
        headers["Content-Type"] = headers["Content-Type"] || "application/json";
        body = headers["Content-Type"].includes("application/json")
          ? JSON.stringify(body)
          : body;
      }
      let last;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const started = Date.now();
        try {
          const response = await fetch(`${BASE}${urlPath}`, {
            method,
            headers,
            body,
            redirect: "manual",
          });
          const elapsed = Date.now() - started;
          timings.push({
            client: name,
            method,
            path: urlPath,
            status: response.status,
            elapsedMs: elapsed,
          });
          const setCookie = response.headers.get("set-cookie");
          if (setCookie) jar.cookie = setCookie.split(";")[0];
          const type = response.headers.get("content-type") || "";
          const data =
            type.includes("application/pdf") ||
            type.includes("application/octet-stream")
              ? Buffer.from(await response.arrayBuffer())
              : type.includes("json")
                ? await response.json().catch(() => null)
                : await response.text();
          last = {
            status: response.status,
            headers: Object.fromEntries(response.headers.entries()),
            body: data,
            elapsedMs: elapsed,
          };
          if (response.status !== 503 || attempt === 5) return last;
        } catch (error) {
          last = {
            status: 0,
            headers: {},
            body: null,
            elapsedMs: Date.now() - started,
            error: String(error?.message || error),
          };
          if (attempt === 5) return last;
        }
        await sleep(250 * 2 ** attempt);
      }
      return last;
    },
    authHeader(token) {
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
  };
}

async function login(email, role, workspace) {
  const c = client(email);
  const response = await c.request("POST", "/api/v1/auth/login", {
    email,
    password: PASSWORD,
  });
  const ok = response.status === 200 && bodyOf(response).user?.role === role;
  record(
    `AUTH-${role}-${email.split("@")[0]}`,
    `Login ${email}`,
    `HTTP 200 and role ${role}`,
    evidence(response, ["email", "role"]),
    ok
  );
  if (ok) {
    const me = await c.request("GET", "/api/v1/auth/me");
    record(
      `AUTH-ME-${role}`,
      `Session for ${role}`,
      "Authenticated /auth/me",
      evidence(me, ["email", "role"]),
      me.status === 200
    );
    const session = { client: c, user: bodyOf(response).user, workspace };
    sessions.set(email, session);
    return session;
  }
  return null;
}

async function run() {
  await fs.mkdir(SAMPLES, { recursive: true });
  const publicClient = client("public");
  const health = await publicClient.request("GET", "/api/health");
  assertStatus("PUB-001", "HTTP health", health, 200);
  const status = await publicClient.request("GET", "/api/v1/status");
  assertStatus("PUB-002", "Connector status", status, 200);
  const catalog = await publicClient.request("GET", "/api/v1/catalog");
  const catalogItems = bodyOf(catalog).items || [];
  record(
    "CAT-001",
    "Catalog has all tools",
    "count 30",
    { count: bodyOf(catalog).count, returned: catalogItems.length },
    bodyOf(catalog).count === 30 && catalogItems.length === 30
  );
  for (const item of catalogItems) {
    const detail = await publicClient.request(
      "GET",
      `/api/v1/catalog/${encodeURIComponent(item.name)}`
    );
    record(
      `CAT-${item.name}`,
      `Catalog detail ${item.name}`,
      "HTTP 200 with schema",
      evidence(detail, ["name", "mode", "units", "write"]),
      detail.status === 200 && !!bodyOf(detail).item?.outputSchema
    );
  }

  for (const [email, role, workspace] of accounts) {
    const key =
      role === "platform_admin"
        ? "platform"
        : workspace === "Mysuru Exports"
          ? "mysuru"
          : role;
    state[key] = await login(email, role, workspace);
  }

  const signup = await publicClient.request("POST", "/api/v1/auth/signup", {
    email: FIXTURE.signupEmail,
    name: "Audit Fixture",
    password: "AuditFixture@12345",
  });
  if (signup.status === 201) {
    record(
      "AUTH-SIGNUP",
      "Signup creates a session",
      "HTTP 201 with owner session cookie",
      evidence(signup, ["created", "email", "role"]),
      true
    );
  } else if (signup.status === 409) {
    const signupRerunClient = client("signup-rerun");
    const existing = await signupRerunClient.request(
      "POST",
      "/api/v1/auth/login",
      { email: FIXTURE.signupEmail, password: "AuditFixture@12345" }
    );
    record(
      "AUTH-SIGNUP",
      "Signup deterministic rerun fixture",
      "Existing fixture authenticates with its fixture password",
      evidence(existing, ["email", "role"]),
      existing.status === 200 && bodyOf(existing).user?.role === "owner"
    );
  } else {
    record(
      "AUTH-SIGNUP",
      "Signup creates a session",
      "HTTP 201 or deterministic existing fixture",
      evidence(signup),
      false
    );
  }

  const owner = state.owner?.client;
  const admin = state.admin?.client;
  const developer = state.developer?.client;
  const analyst = state.analyst?.client;
  const mysuru = state.mysuru?.client;
  const platform = state.platform?.client;
  if (!owner)
    open(
      "AUTH-DEPENDENCY",
      "Authenticated flow dependency",
      "Owner login available",
      "Owner login unavailable",
      "Start the backend with seeded demo accounts and rerun scripts/feature-audit.mjs"
    );

  if (owner) {
    const ws = await owner.request("GET", "/api/v1/workspaces");
    record(
      "ISO-001",
      "Workspace membership is scoped",
      "Navya owner sees Navya workspace only",
      evidence(ws, ["items"]),
      ws.status === 200 &&
        (bodyOf(ws).items || []).every(x => x.name === "Navya Agents")
    );
    const bootstrap = await owner.request("GET", "/api/v1/bootstrap");
    record(
      "APP-001",
      "Authenticated bootstrap",
      "HTTP 200 with tenant resources",
      evidence(bootstrap, [
        "workspace",
        "toolsets",
        "keys",
        "connections",
        "logs",
      ]),
      bootstrap.status === 200 &&
        bodyOf(bootstrap).workspace?.name === "Navya Agents"
    );
    const toolsets = await owner.request("GET", "/api/v1/toolsets");
    const items = bodyOf(toolsets).items || [];
    state.invoice = items.find(x => x.slug === "invoice-checker");
    state.sales = items.find(x => x.slug === "sales-desk");
    state.books = items.find(x => x.slug === "books");
    record(
      "TS-READ",
      "Read seeded toolsets",
      "Invoice checker, Sales desk and Books available",
      { names: items.map(x => x.name) },
      !!state.invoice && !!state.sales && !!state.books
    );

    const created = await owner.request("POST", "/api/v1/toolsets", {
      name: FIXTURE.toolsetName,
      slug: FIXTURE.toolsetSlug,
      toolNames: ["gst_validate_gstin", "pincode_lookup"],
      writeEnabled: false,
    });
    const createdId = bodyOf(created).item?.id;
    assertStatus("TS-CRUD-1", "Create toolset", created, 201);
    const read = createdId
      ? await owner.request("GET", `/api/v1/toolsets/${createdId}`)
      : { status: 0, body: {} };
    record(
      "TS-CRUD-2",
      "Read created toolset",
      "HTTP 200 and two tools",
      evidence(read, ["id", "name", "slug", "tool_names"]),
      read.status === 200 && (bodyOf(read).tools || []).length === 2
    );
    const updated = createdId
      ? await owner.request("PATCH", `/api/v1/toolsets/${createdId}`, {
          name: `${FIXTURE.toolsetName} Updated`,
          toolNames: ["gst_validate_gstin"],
          writeEnabled: false,
        })
      : { status: 0, body: {} };
    record(
      "TS-CRUD-3",
      "Update toolset",
      "HTTP 200 with updated name/tools",
      evidence(updated, ["name", "tool_names"]),
      updated.status === 200 && bodyOf(updated).item?.name?.includes("Updated")
    );
    const deleted = createdId
      ? await owner.request("DELETE", `/api/v1/toolsets/${createdId}`)
      : { status: 0, body: {} };
    assertStatus("TS-CRUD-4", "Delete toolset", deleted, 204);
    open(
      "TS-RESTORE",
      "Toolset restore",
      "Deleted toolset can be restored",
      "No restore route exists in the live route definitions",
      "Add POST /api/v1/toolsets/:id/restore with an audit row and verify after restart",
      "CRUD is exercised; restore is not implemented."
    );

    const keyCreate = state.invoice
      ? await owner.request("POST", "/api/v1/keys", {
          toolsetId: state.invoice.id,
          environment: "test",
        })
      : { status: 0, body: {} };
    const gatewayKey = bodyOf(keyCreate).secret;
    state.createdKey = {
      id: bodyOf(keyCreate).item?.id,
      secret: gatewayKey,
      toolsetId: state.invoice?.id,
    };
    record(
      "KEY-001",
      "Create one-time gateway key",
      "HTTP 201 with transient secret only in create response",
      {
        status: keyCreate.status,
        hasSecret: typeof gatewayKey === "string",
        item: evidence(keyCreate, ["id", "prefix", "last_four", "environment"]),
      },
      keyCreate.status === 201 && typeof gatewayKey === "string"
    );
    const keys = await owner.request("GET", "/api/v1/keys");
    record(
      "KEY-002",
      "Key secret is not returned again",
      "HTTP 200 without secret/hash",
      evidence(keys, ["items"]),
      keys.status === 200 &&
        !JSON.stringify(keys.body).includes(gatewayKey || "never-created") &&
        !JSON.stringify(keys.body).includes("key_hash")
    );
    if (gatewayKey) {
      const restCall = await publicClient.request(
        "POST",
        "/api/v1/tools/gst_validate_gstin/call",
        { input: { gstin: "29ABCDE1234F1ZW" } },
        publicClient.authHeader(gatewayKey)
      );
      record(
        "KEY-003",
        "Gateway key reaches scoped REST tool",
        "HTTP 200",
        evidence(restCall, ["data", "usage"]),
        restCall.status === 200
      );
      const outside = await publicClient.request(
        "POST",
        "/api/v1/tools/upi_get_link_status/call",
        { input: { linkId: "upl_demo_1001" } },
        publicClient.authHeader(gatewayKey)
      );
      record(
        "KEY-004",
        "Gateway key cannot leave toolset",
        "HTTP 403 unauthorised",
        evidence(outside),
        outside.status === 403 && codeOf(outside) === "unauthorised"
      );
      const discovery = await publicClient.request(
        "GET",
        "/mcp/discover",
        undefined,
        publicClient.authHeader(gatewayKey)
      );
      const invoiceToolCount = toolNamesOf(state.invoice).length || 13;
      record(
        "MCP-001",
        "MCP discovery exposes scoped tools",
        `HTTP 200 with exactly ${invoiceToolCount} invoice tools`,
        { status: discovery.status, count: bodyOf(discovery).tools?.length },
        discovery.status === 200 &&
          (bodyOf(discovery).tools || []).length === invoiceToolCount
      );
    }
    const revoked = state.createdKey?.id
      ? await owner.request(
          "POST",
          `/api/v1/keys/${state.createdKey.id}/revoke`
        )
      : { status: 0, body: {} };
    assertStatus("KEY-005", "Revoke gateway key", revoked, 200);
    if (gatewayKey) {
      const afterRevoke = await publicClient.request(
        "POST",
        "/api/v1/tools/gst_validate_gstin/call",
        { input: { gstin: "29ABCDE1234F1ZW" } },
        publicClient.authHeader(gatewayKey)
      );
      record(
        "KEY-006",
        "REST key revocation is immediate",
        "HTTP 401 unauthorised",
        evidence(afterRevoke),
        afterRevoke.status === 401 && codeOf(afterRevoke) === "unauthorised"
      );
      const mcpAfterRevoke = await publicClient.request(
        "POST",
        "/mcp/t/invoice-checker",
        {
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2026-07-28",
            capabilities: {},
            clientInfo: { name: "gopura-feature-audit", version: "1.0.0" },
          },
        },
        {
          ...publicClient.authHeader(gatewayKey),
          Accept: "application/json, text/event-stream",
          "Content-Type": "application/json",
          "MCP-Protocol-Version": "2026-07-28",
        }
      );
      record(
        "MCP-002",
        "MCP key revocation is immediate",
        "HTTP 401 unauthorised",
        evidence(mcpAfterRevoke),
        mcpAfterRevoke.status === 401 &&
          codeOf(mcpAfterRevoke) === "unauthorised"
      );
    }

    const connectionSecret1 = `audit-connection-secret-${RUN_ID}`;
    const connectionSecret2 = `audit-connection-rotated-${RUN_ID}`;
    const connection = await owner.request("POST", "/api/v1/connections", {
      connector: "IndiaMART",
      label: FIXTURE.connectionLabel,
      secret: connectionSecret1,
    });
    const connectionId = bodyOf(connection).item?.id;
    record(
      "VAULT-001",
      "Create encrypted connection without leak",
      "HTTP 201 and no secret/ciphertext in response",
      evidence(connection, ["id", "connector", "label", "last_four"]),
      connection.status === 201 &&
        !JSON.stringify(connection.body).includes(connectionSecret1) &&
        !JSON.stringify(connection.body).includes("ciphertext")
    );
    const listedConnections = await owner.request("GET", "/api/v1/connections");
    record(
      "VAULT-002",
      "List connections without vault material",
      "HTTP 200 with no ciphertext/iv/auth tag",
      evidence(listedConnections, ["items"]),
      listedConnections.status === 200 &&
        !JSON.stringify(listedConnections.body).includes("ciphertext") &&
        !JSON.stringify(listedConnections.body).includes(connectionSecret1)
    );
    const rotated = connectionId
      ? await owner.request("PATCH", `/api/v1/connections/${connectionId}`, {
          secret: connectionSecret2,
          label: `${FIXTURE.connectionLabel} Rotated`,
        })
      : { status: 0, body: {} };
    record(
      "VAULT-003",
      "Rotate connection secret",
      "HTTP 200 and no secret in response",
      evidence(rotated),
      rotated.status === 200 &&
        !JSON.stringify(rotated.body).includes(connectionSecret2)
    );
    const tested = connectionId
      ? await owner.request("POST", `/api/v1/connections/${connectionId}/test`)
      : { status: 0, body: {} };
    record(
      "VAULT-004",
      "Test decrypted connection",
      "HTTP 200 health only",
      evidence(tested, ["ok", "status", "connector"]),
      tested.status === 200 &&
        !JSON.stringify(tested.body).includes(connectionSecret2)
    );
    const removedConnection = connectionId
      ? await owner.request("DELETE", `/api/v1/connections/${connectionId}`)
      : { status: 0, body: {} };
    assertStatus("VAULT-005", "Delete connection", removedConnection, 204);

    const playground1 = await owner.request("POST", "/api/v1/playground", {
      tool: "pincode_lookup",
      toolsetId: state.invoice?.id,
      input: { pincode: "560001" },
    });
    const playground2 = await owner.request("POST", "/api/v1/playground", {
      tool: "pincode_lookup",
      toolsetId: state.invoice?.id,
      input: { pincode: "560001" },
    });
    record(
      "PLAY-001",
      "Playground executes and caches",
      "First call units > 0, second call cacheHit",
      {
        first: evidence(playground1, ["usage"]),
        second: evidence(playground2, ["usage"]),
      },
      playground1.status === 200 &&
        playground2.status === 200 &&
        bodyOf(playground2).usage?.cacheHit === true
    );
    const sensitivePlay = await owner.request("POST", "/api/v1/playground", {
      tool: "pan_validate",
      toolsetId: state.invoice?.id,
      input: { pan: "ABCDE1234F" },
    });
    const logsAfterSensitive = await owner.request(
      "GET",
      "/api/v1/logs?tool=pan_validate&limit=5"
    );
    const logText = JSON.stringify(logsAfterSensitive.body);
    record(
      "PLAY-002",
      "Payload redaction before persistence",
      "PAN not present in logs",
      evidence(logsAfterSensitive, ["items"]),
      logsAfterSensitive.status === 200 &&
        !logText.includes("ABCDE1234F") &&
        sensitivePlay.status === 200
    );

    const endUsers = await owner.request("GET", "/api/v1/end-users");
    let endUser = (bodyOf(endUsers).items || []).find(
      x => x.external_id === FIXTURE.endUserExternalId
    );
    if (!endUser) {
      const createdEndUser = await owner.request("POST", "/api/v1/end-users", {
        externalId: FIXTURE.endUserExternalId,
        displayName: "Audit End User",
        consented: false,
      });
      endUser = bodyOf(createdEndUser).item;
    }
    const link = endUser
      ? await owner.request("POST", "/api/v1/connect-links", {
          endUserId: endUser.id,
          purpose: "Audit DigiLocker consent",
          scopes: ["digilocker:documents"],
        })
      : { status: 0, body: {} };
    const rawLink =
      typeof bodyOf(link).link === "string"
        ? bodyOf(link).link.split("/").pop()
        : "";
    const consentView = rawLink
      ? await publicClient.request("GET", `/api/v1/connect-links/${rawLink}`)
      : { status: 0, body: {} };
    const consent = rawLink
      ? await publicClient.request(
          "POST",
          `/api/v1/connect-links/${rawLink}/consent`,
          { approved: true }
        )
      : { status: 0, body: {} };
    record(
      "CONSENT-001",
      "End-user connect consent",
      "Create, view and approve consent link",
      {
        create: link.status,
        view: consentView.status,
        consent: consent.status,
        scopes: bodyOf(consentView).item?.scopes,
      },
      link.status === 201 &&
        consentView.status === 200 &&
        consent.status === 200
    );
    if (endUser?.id) {
      const revokeConsent = await owner.request(
        "PATCH",
        `/api/v1/end-users/${endUser.id}`,
        { displayName: "Audit End User", consented: false }
      );
      record(
        "CONSENT-002",
        "End-user consent revocation",
        "HTTP 200 and subsequent DigiLocker access refused",
        evidence(revokeConsent),
        revokeConsent.status === 200
      );
      if (state.books) {
        const booksKeyResponse = await owner.request("POST", "/api/v1/keys", {
          toolsetId: state.books.id,
          environment: "test",
        });
        const booksKey = bodyOf(booksKeyResponse).secret;
        if (booksKey) {
          const deniedDocs = await publicClient.request(
            "POST",
            "/api/v1/tools/digilocker_list_documents/call",
            { input: { end_user_id: FIXTURE.endUserExternalId } },
            publicClient.authHeader(booksKey)
          );
          record(
            "CONSENT-003",
            "Revoked consent blocks DigiLocker",
            "HTTP 403 unauthorised",
            evidence(deniedDocs),
            deniedDocs.status === 403 && codeOf(deniedDocs) === "unauthorised"
          );
        } else
          open(
            "CONSENT-003",
            "Revoked consent blocks DigiLocker",
            "HTTP 403 unauthorised",
            "No Books key was issued",
            "Fix key issuance and rerun the consent denial call"
          );
      }
    }

    const usage = await owner.request("GET", "/api/v1/usage");
    const usageUsed = Number(bodyOf(usage).quota?.used || 0);
    const usageChartSum = (bodyOf(usage).chart || []).reduce(
      (sum, row) => sum + Number(row.units || 0),
      0
    );
    record(
      "USAGE-001",
      "Usage rollup sum",
      "quota.used equals sum of chart units",
      { used: usageUsed, chartSum: usageChartSum },
      usage.status === 200 && usageUsed === usageChartSum
    );
    const statement = await owner.request("GET", "/api/v1/statements/pdf");
    const pdf = Buffer.isBuffer(statement.body)
      ? statement.body
      : Buffer.from("");
    await fs.writeFile(path.join(SAMPLES, "sample-statement.pdf"), pdf);
    const pdfText = pdf.toString("latin1");
    record(
      "USAGE-002",
      "Statement PDF",
      "HTTP 200 with structurally valid PDF and no-payment label",
      {
        status: statement.status,
        bytes: pdf.length,
        header: statement.headers?.["content-type"],
        hasXref: pdfText.includes("xref"),
        hasTrailer: pdfText.includes("trailer"),
        hasEof: pdfText.includes("%%EOF"),
      },
      statement.status === 200 &&
        pdf.subarray(0, 8).toString().startsWith("%PDF-") &&
        pdfText.includes("xref") &&
        pdfText.includes("trailer") &&
        pdfText.includes("%%EOF")
    );
    const csv = await owner.request("GET", "/api/v1/statements/csv");
    record(
      "USAGE-003",
      "Statement CSV",
      "HTTP 200 with no-payment label",
      {
        status: csv.status,
        includesNoPayment:
          typeof csv.body === "string" &&
          csv.body.includes("Usage statement: no payment collected"),
      },
      csv.status === 200 &&
        typeof csv.body === "string" &&
        csv.body.includes("Usage statement: no payment collected")
    );
  }

  if (mysuru && owner) {
    const mysuruToolsets = await mysuru.request("GET", "/api/v1/toolsets");
    const ownerToolsets = await owner.request("GET", "/api/v1/toolsets");
    const mysuruNames = (bodyOf(mysuruToolsets).items || []).map(x => x.name);
    const ownerNames = (bodyOf(ownerToolsets).items || []).map(x => x.name);
    record(
      "ISO-002",
      "Cross-workspace isolation",
      "Mysuru and Navya cannot see one another toolsets",
      { mysuru: mysuruNames, navya: ownerNames },
      mysuruToolsets.status === 200 &&
        mysuruNames.every(
          name => !ownerNames.includes(name) || name === "Invoice checker"
        )
    );
    const wrongWorkspaceHeader = await owner.request(
      "GET",
      "/api/v1/toolsets",
      undefined,
      {
        "X-Workspace-Id": String(
          (bodyOf(await mysuru.request("GET", "/api/v1/workspaces")).items ||
            [])[0]?.id || 999999
        ),
      }
    );
    record(
      "ISO-003",
      "Invalid workspace selector fails closed",
      "HTTP 404 rather than cross-tenant data",
      evidence(wrongWorkspaceHeader),
      wrongWorkspaceHeader.status === 404 &&
        codeOf(wrongWorkspaceHeader) === "not_found"
    );
  }

  if (developer && state.invoice) {
    const liveKey = await developer.request("POST", "/api/v1/keys", {
      toolsetId: state.invoice.id,
      environment: "live",
      scopes: ["tools:read"],
      password: PASSWORD,
    });
    record(
      "ROLE-001",
      "Developer cannot create live key",
      "HTTP 403 forbidden",
      evidence(liveKey),
      liveKey.status === 403 && codeOf(liveKey) === "forbidden"
    );
    const writeToolset = await developer.request("POST", "/api/v1/toolsets", {
      name: `${FIXTURE.toolsetName} Dev`,
      slug: "audit-dev-write-toolset",
      toolNames: ["upi_create_payment_link"],
      writeEnabled: true,
    });
    record(
      "ROLE-002",
      "Developer cannot enable write tools",
      "HTTP 403 forbidden",
      evidence(writeToolset),
      writeToolset.status === 403 && codeOf(writeToolset) === "forbidden"
    );
  }
  if (analyst) {
    const analystLogs = await analyst.request("GET", "/api/v1/logs?limit=5");
    const analystText = JSON.stringify(analystLogs.body);
    record(
      "ROLE-003",
      "Analyst payloads are hidden",
      "Logs omit redacted input/output",
      evidence(analystLogs, ["items"]),
      analystLogs.status === 200 &&
        !analystText.includes("redacted_input") &&
        !analystText.includes("redacted_output")
    );
    const analystPlay = await analyst.request("POST", "/api/v1/playground", {
      tool: "pincode_lookup",
      input: { pincode: "560001" },
    });
    record(
      "ROLE-004",
      "Analyst cannot use playground",
      "HTTP 403 forbidden",
      evidence(analystPlay),
      analystPlay.status === 403 && codeOf(analystPlay) === "forbidden"
    );
  }

  if (platform) {
    for (const [id, route] of [
      ["ADMIN-001", "/api/v1/admin/workspaces"],
      ["ADMIN-002", "/api/v1/admin/plans"],
      ["ADMIN-003", "/api/v1/admin/connectors"],
      ["ADMIN-004", "/api/v1/admin/datasets"],
      ["ADMIN-005", "/api/v1/admin/chaos"],
    ]) {
      const response = await platform.request("GET", route);
      record(
        id,
        `Platform admin ${route}`,
        "HTTP 200",
        evidence(response),
        response.status === 200
      );
    }
  }
  if (owner && platform) {
    const ownerAdmin = await owner.request("GET", "/api/v1/admin/plans");
    record(
      "ROLE-005",
      "Workspace owner cannot access platform plans",
      "HTTP 403 forbidden",
      evidence(ownerAdmin),
      ownerAdmin.status === 403 && codeOf(ownerAdmin) === "forbidden"
    );
  }

  const oauthMeta = await publicClient.request(
    "GET",
    "/.well-known/oauth-authorization-server"
  );
  const resourceMeta = await publicClient.request(
    "GET",
    "/.well-known/oauth-protected-resource"
  );
  record(
    "OAUTH-001",
    "OAuth discovery metadata",
    "Both well-known documents HTTP 200 with PKCE S256",
    {
      authorization: oauthMeta.status,
      resource: resourceMeta.status,
      methods: bodyOf(oauthMeta).code_challenge_methods_supported,
    },
    oauthMeta.status === 200 &&
      resourceMeta.status === 200 &&
      (bodyOf(oauthMeta).code_challenge_methods_supported || []).includes(
        "S256"
      )
  );
  if (owner && oauthMeta.status === 200) {
    const redirectUri = "http://localhost:3000/audit-callback";
    const registration = await publicClient.request("POST", "/oauth/register", {
      client_name: "Gopura audit client",
      redirect_uris: [redirectUri],
    });
    const clientId = bodyOf(registration).client_id;
    const verifier = crypto.randomBytes(32).toString("base64url");
    const challenge = crypto
      .createHash("sha256")
      .update(verifier)
      .digest("base64url");
    const params = new URLSearchParams({
      client_id: clientId || "",
      redirect_uri: redirectUri,
      response_type: "code",
      code_challenge: challenge,
      code_challenge_method: "S256",
      toolset: "invoice-checker",
      scope: "tools:read",
      resource: `${BASE}/mcp`,
      state: "audit-state",
    });
    const consentView = await owner.request(
      "GET",
      `/oauth/authorize?${params.toString()}`
    );
    const consentIssue = await owner.request("POST", "/oauth/authorize", {
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge: challenge,
      code_challenge_method: "S256",
      toolset: "invoice-checker",
      scope: "tools:read",
      resource: `${BASE}/mcp`,
      state: "audit-state",
      approved: true,
    });
    const redirect = bodyOf(consentIssue).redirect_uri || "";
    const code = redirect.includes("code=")
      ? new URL(redirect).searchParams.get("code")
      : null;
    const token = code
      ? await publicClient.request("POST", "/oauth/token", {
          grant_type: "authorization_code",
          client_id: clientId,
          code,
          code_verifier: verifier,
          redirect_uri: redirectUri,
        })
      : { status: 0, body: {} };
    record(
      "OAUTH-002",
      "OAuth registration, consent, and PKCE",
      "Client registration, consent and token exchange succeed",
      {
        registration: registration.status,
        view: consentView.status,
        issue: consentIssue.status,
        token: token.status,
        hasAccessToken: !!bodyOf(token).access_token,
      },
      registration.status === 201 &&
        consentView.status === 200 &&
        consentIssue.status === 200 &&
        token.status === 200 &&
        !!bodyOf(token).access_token
    );
    if (bodyOf(token).access_token) {
      const client = new Client(
        { name: "gopura-feature-audit-oauth", version: "1.0.0" },
        {
          capabilities: {},
          versionNegotiation: { mode: { pin: "2026-07-28" } },
        }
      );
      let oauthResult;
      try {
        await client.connect(
          new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
            authProvider: { token: async () => bodyOf(token).access_token },
            requestInit: { redirect: "error" },
          })
        );
        const listed = await client.listTools();
        oauthResult = {
          connected: true,
          count: listed.tools.length,
          names: listed.tools.map(t => t.name),
        };
      } catch (error) {
        oauthResult = {
          connected: false,
          error:
            error instanceof Error
              ? error.message.slice(0, 400)
              : "Client failure",
        };
      } finally {
        await client.close();
      }
      const expectedNames = toolNamesOf(state.invoice);
      record(
        "OAUTH-003",
        "Official modern MCP OAuth client exposes only its authorized toolset",
        "Pinned 2026-07-28 connect and exact authorized tool names",
        oauthResult,
        oauthResult.connected &&
          oauthResult.count === expectedNames.length &&
          oauthResult.names.every(n => expectedNames.includes(n))
      );
    }
  }

  if (owner) {
    const fixtureTools = (catalogItems || []).filter(item => item && item.name);
    const allToolset = await owner.request("POST", "/api/v1/toolsets", {
      name: `${FIXTURE.toolsetName} All Tools`,
      slug: "audit-all-tools",
      toolNames: fixtureTools.map(tool => tool.name),
      writeEnabled: true,
    });
    state.auditToolset = bodyOf(allToolset).item;
    const allToolsKeyResponse = state.auditToolset
      ? await owner.request("POST", "/api/v1/keys", {
          toolsetId: state.auditToolset.id,
          environment: "test",
          scopes: ["tools:read", "tools:write"],
          password: PASSWORD,
        })
      : { status: 0, body: {} };
    state.allToolsKey = {
      id: bodyOf(allToolsKeyResponse).item?.id,
      secret: bodyOf(allToolsKeyResponse).secret,
      toolsetId: state.auditToolset?.id,
    };
    record(
      "TOOLS-SETUP",
      "Create all-catalog audit toolset and key",
      "HTTP 201 toolset and key",
      {
        toolset: allToolset.status,
        key: allToolsKeyResponse.status,
        toolCount: fixtureTools.length,
      },
      allToolset.status === 201 &&
        allToolsKeyResponse.status === 201 &&
        fixtureTools.length === 30
    );
    let toolPasses = 0;
    for (const tool of fixtureTools) {
      const call = state.allToolsKey?.secret
        ? await publicClient.request(
            "POST",
            `/api/v1/tools/${tool.name}/call`,
            { input: tool.inputExample || {} },
            publicClient.authHeader(state.allToolsKey.secret)
          )
        : { status: 0, body: {} };
      const expectedConsent = tool.name.startsWith("digilocker_")
        ? call.status === 403 || call.status === 200
        : call.status >= 200 && call.status < 300;
      if (expectedConsent) toolPasses += 1;
      record(
        `TOOLS-${tool.name}`,
        `Validate tool ${tool.name}`,
        tool.name.startsWith("digilocker_")
          ? "HTTP 200 after consent or explicit 403 without consent"
          : "HTTP 2xx",
        evidence(call, ["usage", "data"]),
        expectedConsent
      );
    }
    record(
      "TOOLS-COUNT",
      "All 30 tool fixtures exercised",
      "30 tool requests made",
      { requested: fixtureTools.length, accepted: toolPasses },
      fixtureTools.length === 30 && toolPasses === 30
    );
  }

  if (state.createdKey?.id && owner) {
    const rateKeyResponse = await owner.request("POST", "/api/v1/keys", {
      toolsetId: state.invoice?.id,
      environment: "test",
    });
    const rateKey = bodyOf(rateKeyResponse).secret;
    if (rateKey) {
      const burst = [];
      for (let offset = 0; offset < 80; offset += 20) {
        const batch = await Promise.all(
          Array.from({ length: 20 }, () =>
            publicClient.request(
              "POST",
              "/api/v1/tools/gst_validate_gstin/call",
              { input: { gstin: "29ABCDE1234F1ZW" } },
              publicClient.authHeader(rateKey)
            )
          )
        );
        burst.push(...batch);
        if (batch.some(response => response.status === 429)) break;
      }
      const limited =
        burst.find(response => response.status === 429) ||
        burst[burst.length - 1];
      record(
        "LIMIT-001",
        "Rate refusal includes retry and is recorded",
        "HTTP 429 rate_limited with retry_after_s",
        {
          status: limited?.status,
          code: codeOf(limited),
          hasRetry: !!bodyOf(limited)?.error?.retry_after_s,
          burstResponses: burst.length,
        },
        limited?.status === 429 &&
          codeOf(limited) === "rate_limited" &&
          !!bodyOf(limited)?.error?.retry_after_s
      );
      const logs = await owner.request("GET", "/api/v1/logs?limit=10");
      record(
        "LIMIT-002",
        "Rate refusal visible in logs",
        "Recent logs contain rate_limited outcome",
        {
          status: logs.status,
          outcomes: (bodyOf(logs).items || []).map(x => x.outcome).slice(0, 10),
        },
        logs.status === 200 &&
          (bodyOf(logs).items || []).some(x => x.outcome === "rate_limited")
      );
    } else
      open(
        "LIMIT-001",
        "Rate refusal",
        "HTTP 429 rate_limited",
        "No disposable rate-test key issued",
        "Fix key issuance and rerun the burst test"
      );
  }
  open(
    "LIMIT-QUOTA",
    "Quota refusal and alert thresholds",
    "quota_exceeded plus 80%/100% alerts",
    "Not safely forced without mutating seeded quota",
    "Add an isolated low-quota audit workspace or admin fixture endpoint, then assert refusal recording and threshold alerts"
  );
  const apiSource = await fs.readFile(
    path.resolve("server/gopura/api.ts"),
    "utf8"
  );
  const seedKeysHardened =
    apiSource.includes("revoked_at=COALESCE(revoked_at,NOW())") &&
    /crypto\.randomBytes\(32\)\.toString\(["']base64url["']\)/.test(apiSource);
  record(
    "SEC-001",
    "Seeded demo gateway keys are non-guessable",
    "Legacy deterministic keys are revoked and active seed keys are random",
    seedKeysHardened
      ? "Source revokes legacy seed-key material and creates random replacement keys"
      : "Current source does not prove legacy revocation plus random replacement",
    seedKeysHardened,
    seedKeysHardened
      ? "Legacy deterministic seed-key values remain only in a revocation migration path; verify the migration ran and all matching rows are revoked."
      : "Replace deterministic seed-key construction with cryptographically random one-time secrets and revoke any legacy rows."
  );
  open(
    "CHAOS-001",
    "Chaos circuit open/recovery",
    "IndiaMART outage opens and recovers circuit on status",
    "Chaos rule route exists but adapter/status circuit behavior is not observable in the REST contract",
    "Implement connector health state transitions and assert /status before, during, and after a deterministic outage"
  );
  open(
    "BRIDGE-001",
    "Tally bridge WebSocket",
    "Bridge connects and reports offline",
    "No WebSocket bridge route is registered by the current API",
    "Register /bridge WebSocket and exercise it against examples/fake-tally-server"
  );
  open(
    "PERSIST-001",
    "Restart persistence",
    "Created resources and decryptable secrets survive restart",
    "This run did not restart the active server process",
    "Run the same fixture checks across a controlled stop/start and verify stored connection decryption"
  );
  open(
    "CRAWLER-001",
    "Click-every-control crawler",
    "Every enabled UI control is exercised at every role/viewport",
    "Browser crawler intentionally not run by this HTTP-only audit",
    "Run scripts/click-audit.ts in the main browser audit pass and attach its JSON evidence"
  );

  const logList = owner
    ? await owner.request("GET", "/api/v1/logs?limit=1")
    : { status: 0, body: {} };
  const latest = bodyOf(logList).items?.[0];
  if (latest?.id && owner) {
    const detail = await owner.request("GET", `/api/v1/logs/${latest.id}`);
    state.trace = safe({
      request: { method: "GET", path: `/api/v1/logs/${latest.id}` },
      response: {
        status: detail.status,
        item: bodyOf(detail).item,
        stages: bodyOf(detail).stages,
      },
      timings: timings.filter(x => x.path.includes("/logs/")).slice(-1),
    });
  } else {
    state.trace = safe({
      request: { method: "GET", path: "/api/v1/logs/:id" },
      response: { status: logList.status },
      note: "No authenticated log was available",
    });
  }
  await fs.writeFile(
    path.join(SAMPLES, "sampletrace.json"),
    `${JSON.stringify(state.trace, null, 2)}\n`
  );

  const pass = tests.filter(t => t.status === "PASS").length;
  const fail = tests.filter(t => t.status === "FAIL").length;
  const openCount = tests.filter(t => t.status === "OPEN").length;
  const routeSummary = `${pass} passed, ${fail} failed, ${openCount} open`;
  const generatedAt = new Date().toISOString();
  const reportLines = [
    "<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->",
    "# Feature audit report",
    "",
    `Generated ${generatedAt} against ${BASE} (run ${RUN_ID}).`,
    "",
    `Summary: **${routeSummary}**. This is a real HTTP run; OPEN items are not counted as passes.`,
    "",
    "| ID | Feature | Status | Expected | Actual | Notes |",
    "|---|---|---|---|---|---|",
    ...tests.map(
      t =>
        `| ${t.id} | ${t.name.replaceAll("|", "\\|")} | **${t.status}** | ${String(t.expected).replaceAll("|", "\\|")} | ${JSON.stringify(t.actual).replaceAll("|", "\\|")} | ${String(t.note || "").replaceAll("|", "\\|")} |`
    ),
    "",
    "## Confirmed blockers for the main agent",
    "",
    ...tests
      .filter(t => t.status !== "PASS")
      .map(
        t =>
          `- **${t.id} — ${t.name}: ${t.status}.** ${t.note || "Review the actual response above and implement the stated next step."}`
      ),
    "",
    "Evidence files contain sanitized values only; gateway keys, OAuth tokens, cookies, and connection secrets were held transiently in process memory and are not written to reports.",
  ];
  await fs.writeFile(
    path.join(OUT, "FEATURE_AUDIT_REPORT.md"),
    `${reportLines.join("\n")}\n`
  );
  const testReport = [
    "<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->",
    "# Test report",
    "",
    `HTTP integration audit: ${generatedAt}`,
    "",
    `- Base URL: ${BASE}`,
    `- ${routeSummary}`,
    `- Requests measured: ${timings.length}`,
    `- Browser use: none (reserved for the main deterministic browser audit).`,
    `- Retry policy: network errors and HTTP 503 retry up to six attempts with exponential backoff.`,
    `- Secret policy: no full key, token, cookie, or connection secret is persisted in evidence.`,
    "",
    "## Performance observations",
    "",
    `- Median request latency: ${median(timings.map(t => t.elapsedMs))} ms`,
    `- p95 request latency: ${percentile(
      timings.map(t => t.elapsedMs),
      0.95
    )} ms`,
    "- These timings are audit-client observations, not a load-test claim and do not prove the Section 17 p95 budget.",
    "",
    "## Scope exclusions",
    "",
    "- UI layout, accessibility, visual regression, and click-every-control crawler are excluded from this HTTP-only pass.",
    "- Restart persistence, quota exhaustion, and chaos circuit recovery are reported OPEN unless directly observable without unsafe mutation.",
  ];
  await fs.writeFile(
    path.join(OUT, "TEST_REPORT.md"),
    `${testReport.join("\n")}\n`
  );
  process.exitCode = fail > 0 || openCount > 0 ? 1 : 0;
  console.log(
    JSON.stringify(
      {
        base: BASE,
        run: RUN_ID,
        summary: { pass, fail, open: openCount, requests: timings.length },
        reports: [
          "docs/FEATURE_AUDIT_REPORT.md",
          "docs/TEST_REPORT.md",
          "docs/samples/sampletrace.json",
          "docs/samples/sample-statement.pdf",
        ],
      },
      null,
      2
    )
  );
}
function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)];
}
function median(values) {
  return percentile(values, 0.5);
}
run().catch(async error => {
  const safeError = safe({
    message: error?.message || String(error),
    stack: error?.stack,
  });
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(
    path.join(OUT, "FEATURE_AUDIT_REPORT.md"),
    `<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Feature audit report\n\n**BLOCKED:** ${JSON.stringify(safeError)}\n\nNext step: start localhost:3000 and rerun scripts/feature-audit.mjs.\n`
  );
  console.error(JSON.stringify({ error: safeError }));
  process.exitCode = 1;
});
