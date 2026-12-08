/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { spawn } from "node:child_process";

const base = (process.env.GOPURA_BASE_URL ?? "http://127.0.0.1:3000").replace(
  /\/$/,
  ""
);
const bridgeToken = process.env.GOPURA_BRIDGE_TOKEN;
const gatewayKey = process.env.GOPURA_KEY;
if (!bridgeToken || !gatewayKey)
  throw new Error(
    "Set GOPURA_BRIDGE_TOKEN and GOPURA_KEY; values are never printed."
  );

const children = [];
const start = (args, env = {}) => {
  const child = spawn("pnpm", ["exec", "tsx", ...args], {
    cwd: process.cwd(),
    env: { ...process.env, ...env },
    stdio: "ignore",
    detached: true,
  });
  children.push(child);
  return child;
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const json = async (url, options = {}) => {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `${options.method ?? "GET"} ${new URL(url).pathname} returned HTTP ${response.status}`
    );
  return body;
};
const stop = child => {
  if (child && child.pid) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
};
const cleanup = () => {
  for (const child of children) stop(child);
};
process.once("exit", cleanup);
process.once("SIGINT", () => {
  cleanup();
  process.exit(130);
});
process.once("SIGTERM", () => {
  cleanup();
  process.exit(143);
});

start(["examples/fake-tally/server.ts"], { PORT: "9000" });
for (let i = 0; i < 40; i++) {
  try {
    if ((await fetch("http://127.0.0.1:9000/health")).ok) break;
  } catch {}
  await sleep(100);
}
const bridge = start(["examples/tally-bridge/index.ts"], {
  GOPURA_BRIDGE_URL: `${base.replace(/^http/, "ws")}/bridge`,
  GOPURA_BRIDGE_TOKEN: bridgeToken,
  TALLY_URL: "http://127.0.0.1:9000",
});

let status;
for (let i = 0; i < 60; i++) {
  await sleep(150);
  try {
    status = await json(`${base}/api/v1/status`);
    if (status.bridge?.connected) break;
  } catch {}
}
if (!status?.bridge?.connected)
  throw new Error("Bridge did not reach connected status");

const operations = [
  ["tally_list_companies", {}],
  ["tally_list_ledgers", { company: "Navya Retail" }],
  ["tally_ledger_balance", { company: "Navya Retail", ledger: "Sales" }],
  [
    "tally_list_vouchers",
    { company: "Navya Retail", from: "2026-01-01", to: "2026-01-31" },
  ],
  ["tally_stock_summary", { company: "Navya Retail" }],
];
for (const [tool, input] of operations) {
  const result = await json(`${base}/api/v1/tools/${tool}/call`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${gatewayKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (
    result.data?.simulated !== false ||
    result.data?.source !== "Tally bridge"
  )
    throw new Error(`${tool} did not use the live bridge`);
}

stop(bridge);
let offline;
for (let i = 0; i < 30; i++) {
  await sleep(150);
  try {
    offline = await json(`${base}/api/v1/status`);
    if (!offline.bridge?.connected) break;
  } catch {}
}
if (offline?.bridge?.connected)
  throw new Error("Bridge remained connected after client shutdown");
console.log(
  JSON.stringify({
    ok: true,
    operations: operations.length,
    connected: true,
    offline: true,
  })
);
cleanup();
