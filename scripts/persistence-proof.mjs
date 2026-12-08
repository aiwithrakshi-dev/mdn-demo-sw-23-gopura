#!/usr/bin/env node
/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:3107",
  checks = [];
let server,
  cookie = "";
const delay = ms => new Promise(r => setTimeout(r, ms));
const proof = (id, pass, detail) => {
  checks.push({ id, status: pass ? "PASS" : "FAIL", detail });
  console.log(`${id}: ${pass ? "PASS" : "FAIL"}`);
  if (!pass) throw new Error(id);
};
async function start() {
  server = spawn(process.execPath, ["dist/index.js"], {
    env: { ...process.env, PORT: "3107", NODE_ENV: "production" },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base + "/api/health")).ok) {
        await delay(400);
        return;
      }
    } catch {}
    if (server.exitCode !== null) throw new Error("server exited");
    await delay(500);
  }
  throw new Error("readiness timeout");
}
async function stop() {
  if (!server) return;
  const child = server;
  await new Promise(resolve => {
    if (child.exitCode !== null) return resolve();
    child.once("exit", resolve);
    child.kill("SIGTERM");
    setTimeout(() => child.kill("SIGKILL"), 5000).unref();
  });
  server = undefined;
}
async function request(path, method = "GET", data, headers = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(45000),
  });
  const set = response.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: response.status, body };
}
async function runScript(script, env) {
  return await new Promise(resolve => {
    const child = spawn("pnpm", ["exec", "tsx", script], {
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "",
      err = "";
    child.stdout.on("data", d => (out += d));
    child.stderr.on("data", d => (err += d));
    child.once("close", code => resolve({ code, out, err }));
  });
}
try {
  await start();
  const tag = randomUUID().slice(0, 8),
    password = "Demo@12345";
  const signup = await request("/api/v1/auth/signup", "POST", {
    email: `persist-${tag}@gopura.demo`,
    name: "Persistence Audit",
    password,
  });
  proof("isolated-workspace", signup.status === 201, { status: signup.status });
  const catalog = await request("/api/v1/catalog");
  const rows = catalog.body.tools || catalog.body.items || [];
  const names = rows
    .filter(t => ["GST", "PAN", "Pincode", "IFSC", "HSN"].includes(t.connector))
    .map(t => t.name);
  proof("source-catalog", names.length === 13, { tools: names.length });
  const ts = await request("/api/v1/toolsets", "POST", {
    name: "Persistence Invoice",
    slug: `persistence-invoice-${tag}`,
    toolNames: names,
    writeEnabled: false,
  });
  proof("create-toolset", ts.status === 201, { status: ts.status });
  const toolset = ts.body.item;
  const issued = await request("/api/v1/keys", "POST", {
    toolsetId: toolset.id,
    environment: "test",
    scopes: ["tools:read"],
  });
  const key = issued.body.secret || issued.body.key;
  proof("create-key", issued.status === 201 && typeof key === "string", {
    status: issued.status,
  });
  const con = await request("/api/v1/connections", "POST", {
    connector: "IndiaMART",
    label: `Persistence ${tag}`,
    secret: `private-${randomUUID()}`,
  });
  proof("create-connection", con.status === 201, { status: con.status });
  const connectionId = con.body.item?.id || con.body.id;
  await stop();
  await start();
  const read = await request(`/api/v1/toolsets/${toolset.id}`);
  proof(
    "toolset-after-restart",
    read.status === 200 && read.body.item?.slug === toolset.slug,
    { status: read.status }
  );
  const test = await request(
    `/api/v1/connections/${connectionId}/test`,
    "POST"
  );
  proof(
    "vault-decrypt-after-restart",
    test.status === 200 && test.body.ok === true,
    { status: test.status, healthy: test.body.ok }
  );
  const client = await runScript("examples/demo-agent.ts", {
    GOPURA_URL: base,
    GOPURA_TOOLSET: toolset.slug,
    GOPURA_KEY: key,
  });
  const outcomes = client.out.split("\n").flatMap(line => {
    try {
      const value = JSON.parse(line);
      return value.tool
        ? [
            {
              tool: value.tool,
              mcpError: value.mcpError,
              restStatus: value.restStatus,
            },
          ]
        : [];
    } catch {
      return [];
    }
  });
  proof(
    "official-v2-client-mcp-and-rest",
    client.code === 0 &&
      outcomes.length === 13 &&
      outcomes.every(r => !r.mcpError && r.restStatus === 200),
    {
      exitCode: client.code,
      tools: outcomes,
      error: client.code === 0 ? undefined : client.err.slice(0, 500),
    }
  );
  const logs = await request("/api/v1/logs");
  proof("logs-persisted", (logs.body.items || []).length >= 26, {
    status: logs.status,
    count: (logs.body.items || []).length,
  });
  const pdf = await fetch(base + "/api/v1/statements/pdf", {
    headers: { cookie },
    signal: AbortSignal.timeout(45000),
  });
  const bytes = Buffer.from(await pdf.arrayBuffer());
  proof(
    "statement-after-restart",
    pdf.ok && bytes.subarray(0, 5).toString() === "%PDF-",
    { status: pdf.status, bytes: bytes.length }
  );
  const tallyNames = rows.filter(t => t.connector === "Tally").map(t => t.name);
  const tallyTs = await request("/api/v1/toolsets", "POST", {
    name: "Persistence Tally",
    slug: `persistence-tally-${tag}`,
    toolNames: tallyNames,
  });
  const tallyIssued = await request("/api/v1/keys", "POST", {
    toolsetId: tallyTs.body.item.id,
    environment: "test",
    scopes: ["tools:read"],
  });
  const bridge = await request("/api/v1/bridge/token", "POST", { password });
  const smoke = await runScript("scripts/bridge-smoke.mjs", {
    GOPURA_BASE_URL: base,
    GOPURA_BRIDGE_TOKEN: bridge.body.token,
    GOPURA_KEY: tallyIssued.body.secret || tallyIssued.body.key,
  });
  proof("real-bridge-five-reads-and-offline", smoke.code === 0, {
    exitCode: smoke.code,
    summary: smoke.out.slice(-1500),
    error: smoke.code === 0 ? undefined : smoke.err.slice(-500),
  });
  await request(`/api/v1/bridge/token/${bridge.body.tokenId}/revoke`, "POST");
  await request(
    `/api/v1/keys/${issued.body.item?.id || issued.body.id}/revoke`,
    "POST"
  );
} catch (error) {
  checks.push({
    id: "harness",
    status: "FAIL",
    detail: {
      message: error instanceof Error ? error.message : "Unknown failure",
    },
  });
  process.exitCode = 1;
} finally {
  await stop();
  await writeFile(
    "docs/PERSISTENCE_PROOF.json",
    JSON.stringify(
      {
        generated: new Date().toISOString(),
        checks,
        scope:
          "Isolated fictional workspace; real production stop/start, API persistence/decryption, official v2 client, Tally fake-server bridge. Does not certify film persistence, exhaustive roles, quota or UI acceptance.",
      },
      null,
      2
    ) + "\n"
  );
}
