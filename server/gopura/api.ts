/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import bcrypt from "bcryptjs";
import type { Express, Request, Response, NextFunction } from "express";
import { sql } from "drizzle-orm";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { z } from "zod";
import { getDb } from "../db";
import {
  CATALOG,
  CATALOG_BY_NAME,
  SAMPLE_OPEN_DATA,
  catalogPublic,
  runAdapter,
  validateToolInput,
} from "../../shared/catalog";
import { redact } from "../../shared/validators";
import { CREDIT } from "../../shared/credits";
import { DATASET_VERSIONS } from "../../shared/datasets";
import { runOpenData, openDataDatasetInfo } from "./openData";
import { renderStatementPdf } from "./pdf";
import { runGopuraJob, startGopuraJobs } from "./jobs";
import {
  ensureBridgeSchema,
  getBridgePublicStatus,
  getBridgeWorkspaceStatus,
  isBridgeConnected,
  issueBridgeToken,
  parseTallyXml,
  requestTallyBridge,
  revokeBridgeToken,
  tallyOperation,
} from "./bridge";

const creditHeader = "mydesignnexus";
type Row = Record<string, any>;
type Ctx = { user: Row; workspace: Row; role: string; workspaces: Row[] };
type GReq = Request & { gopura?: Ctx; workspaceSelectionError?: boolean };
type SqlExecutor = {
  execute(query: ReturnType<typeof sql>): Promise<unknown>;
};
const SESSION_COOKIE = "gp_session";
const transactionStorage = new AsyncLocalStorage<SqlExecutor>();
const sha256 = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");
const id = (value: unknown) => Number(value);
const now = () => new Date();
const json = (value: unknown) => JSON.stringify(value ?? null);
const safeJson = (value: unknown) => {
  try {
    return typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    return null;
  }
};

async function dbRows<T extends Row = Row>(
  query: ReturnType<typeof sql>
): Promise<T[]> {
  const db = transactionStorage.getStore() ?? (await getDb());
  if (!db) throw new Error("Database is not available");
  const result: any = await db.execute(query);
  if (Array.isArray(result) && Array.isArray(result[0]))
    return result[0] as T[];
  return (result ?? []) as T[];
}
async function dbRun(query: ReturnType<typeof sql>) {
  await dbRows(query);
}
async function dbInsert(query: ReturnType<typeof sql>): Promise<number> {
  const db = transactionStorage.getStore() ?? (await getDb());
  if (!db) throw new Error("Database is not available");
  const result: any = await db.execute(query);
  const header = Array.isArray(result) ? result[0] : result;
  return Number(header?.insertId ?? header?.insert_id ?? 0);
}
async function inWorkspaceTransaction<T>(
  workspaceId: number,
  operation: () => Promise<T>
): Promise<T> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx =>
    transactionStorage.run(tx as unknown as SqlExecutor, async () => {
      const locked = await dbRows<{ id: number }>(
        sql`SELECT id FROM gopura_workspaces WHERE id=${workspaceId} FOR UPDATE`
      );
      if (locked[0])
        await dbRun(
          sql`UPDATE gopura_workspaces SET updated_at=updated_at WHERE id=${workspaceId}`
        );
      else {
        await dbRun(
          sql`INSERT INTO gopura_rate_windows(workspace_id,subject,window_start,hits) VALUES(${workspaceId},'__metering_lock__',0,0) ON DUPLICATE KEY UPDATE hits=hits`
        );
        await dbRows(
          sql`SELECT workspace_id FROM gopura_rate_windows WHERE workspace_id=${workspaceId} AND subject='__metering_lock__' AND window_start=0 FOR UPDATE`
        );
      }
      return operation();
    })
  );
}
async function ensureSchema() {
  const db = await getDb();
  if (!db) return;
  const ddls = [
    `CREATE TABLE IF NOT EXISTS gopura_rate_windows (workspace_id INT NOT NULL,subject VARCHAR(80) NOT NULL,window_start BIGINT NOT NULL,hits INT NOT NULL DEFAULT 0,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(workspace_id,subject,window_start))`,
    `CREATE TABLE IF NOT EXISTS gopura_users (id INT AUTO_INCREMENT PRIMARY KEY,email VARCHAR(320) NOT NULL UNIQUE,password_hash VARCHAR(255) NOT NULL,name VARCHAR(160) NOT NULL,role VARCHAR(32) NOT NULL,failed_logins INT NOT NULL DEFAULT 0,locked_until TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_workspaces (id INT AUTO_INCREMENT PRIMARY KEY,slug VARCHAR(96) NOT NULL UNIQUE,name VARCHAR(160) NOT NULL,plan VARCHAR(32) NOT NULL,quota INT NOT NULL DEFAULT 10000,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_memberships (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,workspace_id INT NOT NULL,role VARCHAR(32) NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,UNIQUE KEY uq_member(user_id,workspace_id))`,
    `CREATE TABLE IF NOT EXISTS gopura_sessions (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,token_hash VARCHAR(128) NOT NULL UNIQUE,expires_at TIMESTAMP NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_toolsets (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,name VARCHAR(160) NOT NULL,slug VARCHAR(96) NOT NULL,tool_names JSON NOT NULL,write_enabled TINYINT NOT NULL DEFAULT 0,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_keys (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,toolset_id INT NOT NULL,prefix VARCHAR(32) NOT NULL,last_four VARCHAR(8) NOT NULL,key_hash VARCHAR(128) NOT NULL,environment VARCHAR(16) NOT NULL,revoked_at TIMESTAMP NULL,expires_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_connections (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,connector VARCHAR(64) NOT NULL,label VARCHAR(160) NOT NULL,ciphertext TEXT NOT NULL,iv VARCHAR(64) NOT NULL,auth_tag VARCHAR(64) NOT NULL,aad_id VARCHAR(96) NOT NULL,last_four VARCHAR(8),created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_end_users (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,external_id VARCHAR(160) NOT NULL,display_name VARCHAR(160) NOT NULL,consented TINYINT NOT NULL DEFAULT 0,consent_purpose VARCHAR(255),revoked_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_calls (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,toolset_id INT NULL,key_id INT NULL,end_user_id INT NULL,tool_name VARCHAR(96) NOT NULL,outcome VARCHAR(32) NOT NULL,http_status INT NULL,units INT NOT NULL DEFAULT 0,latency_ms INT NOT NULL DEFAULT 0,upstream_ms INT NULL,cache_hit TINYINT NOT NULL DEFAULT 0,input_hash VARCHAR(128) NOT NULL,redacted_input JSON NULL,redacted_output JSON NULL,transport VARCHAR(16) NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY scope_time(workspace_id,created_at))`,
    `CREATE TABLE IF NOT EXISTS gopura_call_stages (id INT AUTO_INCREMENT PRIMARY KEY,call_id INT NOT NULL,stage VARCHAR(32) NOT NULL,duration_ms INT NOT NULL,result VARCHAR(32) NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY call_stage(call_id))`,
    `CREATE TABLE IF NOT EXISTS gopura_alerts (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,kind VARCHAR(64) NOT NULL,message TEXT NOT NULL,status VARCHAR(24) NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_audit (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NULL,user_id INT NULL,action VARCHAR(96) NOT NULL,metadata JSON NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_settings (workspace_id INT PRIMARY KEY,settings JSON NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_notifications (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,message TEXT NOT NULL,read_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_reset_tokens (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,token_hash VARCHAR(128) NOT NULL UNIQUE,expires_at TIMESTAMP NOT NULL,used_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_cache_entries (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,tool_name VARCHAR(96) NOT NULL,input_hash VARCHAR(128) NOT NULL,output_json JSON NOT NULL,expires_at TIMESTAMP NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY cache_key(workspace_id,tool_name,input_hash))`,
    `CREATE TABLE IF NOT EXISTS gopura_rate_buckets (id INT AUTO_INCREMENT PRIMARY KEY,workspace_id INT NOT NULL,key_id INT NULL,bucket_start TIMESTAMP NOT NULL,request_count INT NOT NULL DEFAULT 0,UNIQUE KEY rate_key(workspace_id,key_id,bucket_start))`,
    `CREATE TABLE IF NOT EXISTS gopura_seed_versions (name VARCHAR(96) PRIMARY KEY,version INT NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_oauth_clients (client_id VARCHAR(96) PRIMARY KEY,client_name VARCHAR(160) NOT NULL,redirect_uris JSON NOT NULL,client_id_issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_oauth_codes (id INT AUTO_INCREMENT PRIMARY KEY,code_hash VARCHAR(128) NOT NULL UNIQUE,client_id VARCHAR(96) NOT NULL,user_id INT NOT NULL,workspace_id INT NOT NULL,toolset_id INT NOT NULL,redirect_uri TEXT NOT NULL,code_challenge VARCHAR(128) NOT NULL,resource TEXT NOT NULL,scope VARCHAR(255) NOT NULL,expires_at TIMESTAMP NOT NULL,used_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_oauth_tokens (id INT AUTO_INCREMENT PRIMARY KEY,access_hash VARCHAR(128) NULL UNIQUE,refresh_hash VARCHAR(128) NULL UNIQUE,client_id VARCHAR(96) NOT NULL,user_id INT NOT NULL,workspace_id INT NOT NULL,toolset_id INT NOT NULL,resource TEXT NOT NULL,scope VARCHAR(255) NOT NULL,expires_at TIMESTAMP NOT NULL,refresh_expires_at TIMESTAMP NOT NULL,revoked_at TIMESTAMP NULL,rotated_from INT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_connect_links (id INT AUTO_INCREMENT PRIMARY KEY,token_hash VARCHAR(128) NOT NULL UNIQUE,workspace_id INT NOT NULL,end_user_id INT NOT NULL,purpose VARCHAR(255) NOT NULL,scopes JSON NOT NULL,expires_at TIMESTAMP NOT NULL,used_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_invites (id INT AUTO_INCREMENT PRIMARY KEY,token_hash VARCHAR(128) NOT NULL UNIQUE,workspace_id INT NOT NULL,email VARCHAR(320) NOT NULL,role VARCHAR(32) NOT NULL,expires_at TIMESTAMP NOT NULL,accepted_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_chaos_rules (id INT AUTO_INCREMENT PRIMARY KEY,connector VARCHAR(64) NOT NULL,latency_ms INT NOT NULL DEFAULT 0,error_rate DECIMAL(5,4) NOT NULL DEFAULT 0,until_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_data_keys (workspace_id INT PRIMARY KEY,key_version INT NOT NULL,wrapped_key TEXT NOT NULL,iv VARCHAR(64) NOT NULL,auth_tag VARCHAR(64) NOT NULL,kek_version INT NOT NULL DEFAULT 1,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS gopura_circuit_states (workspace_id INT NOT NULL,connector VARCHAR(64) NOT NULL,state VARCHAR(16) NOT NULL DEFAULT 'closed',failure_count INT NOT NULL DEFAULT 0,opened_at TIMESTAMP NULL,last_error VARCHAR(255),last_latency_ms INT NOT NULL DEFAULT 0,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,PRIMARY KEY(workspace_id,connector))`,
    `CREATE TABLE IF NOT EXISTS gopura_job_runs (id INT AUTO_INCREMENT PRIMARY KEY,job_name VARCHAR(96) NOT NULL,status VARCHAR(24) NOT NULL,lock_token VARCHAR(96) NOT NULL,error_message VARCHAR(500) NULL,started_at TIMESTAMP NOT NULL,finished_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY job_lookup(job_name,status,started_at))`,
    `CREATE TABLE IF NOT EXISTS gopura_videos (id INT AUTO_INCREMENT PRIMARY KEY,kind VARCHAR(64) NOT NULL,chapter VARCHAR(96),mp4_path TEXT,webm_path TEXT,poster_path TEXT,captions_path TEXT,chapters_path TEXT,duration_s INT,app_version VARCHAR(64),sync_passed TINYINT NOT NULL DEFAULT 0,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
  ];
  for (const ddl of ddls) await db.execute(sql.raw(ddl));
  for (const alter of [
    `ALTER TABLE gopura_connections ADD COLUMN aad_id VARCHAR(96) NOT NULL DEFAULT 'legacy'`,
    `ALTER TABLE gopura_calls ADD COLUMN key_id INT NULL`,
    `ALTER TABLE gopura_calls ADD COLUMN end_user_id INT NULL`,
    `ALTER TABLE gopura_calls ADD COLUMN http_status INT NULL`,
    `ALTER TABLE gopura_calls ADD COLUMN upstream_ms INT NULL`,
    `ALTER TABLE gopura_calls ADD COLUMN cache_hit TINYINT NOT NULL DEFAULT 0`,
    `ALTER TABLE gopura_end_users ADD COLUMN consent_purpose VARCHAR(255) NULL`,
    `ALTER TABLE gopura_end_users ADD COLUMN revoked_at TIMESTAMP NULL`,
    `ALTER TABLE gopura_keys ADD COLUMN scopes JSON NULL`,
    `ALTER TABLE gopura_connections ADD COLUMN data_key_version INT NOT NULL DEFAULT 0`,
  ]) {
    try {
      await db.execute(sql.raw(alter));
    } catch {
      /* existing deployments already have this column */
    }
  }
  try {
    await db.execute(
      sql`UPDATE gopura_keys SET scopes=${json(["tools:read"])} WHERE scopes IS NULL`
    );
  } catch {
    /* legacy deployment can retry on next startup */
  }
}
async function seed() {
  const version = (
    await dbRows(
      sql`SELECT version FROM gopura_seed_versions WHERE name='demo-data' LIMIT 1`
    )
  )[0];
  if (version?.version >= 3) return;
  const pass = await bcrypt.hash("Demo@12345", 12);
  const accounts = [
    ["owner@navya.demo", "Navya Owner", "owner"],
    ["admin@navya.demo", "Navya Admin", "admin"],
    ["dev@navya.demo", "Navya Developer", "developer"],
    ["analyst@navya.demo", "Navya Analyst", "analyst"],
    ["owner@mysuru.demo", "Mysuru Owner", "owner"],
    ["admin@gopura.demo", "Platform Admin", "platform_admin"],
  ];
  for (const [email, name, role] of accounts)
    await dbRun(
      sql`INSERT INTO gopura_users(email,password_hash,name,role) VALUES(${email},${pass},${name},${role}) ON DUPLICATE KEY UPDATE name=VALUES(name),role=VALUES(role)`
    );
  await dbRun(
    sql`INSERT INTO gopura_workspaces(slug,name,plan,quota) VALUES('navya-agents','Navya Agents','Builder',100000),('mysuru-exports','Mysuru Exports','Free',10000) ON DUPLICATE KEY UPDATE name=VALUES(name),plan=VALUES(plan),quota=VALUES(quota)`
  );
  const ws = await dbRows(
    sql`SELECT id,slug,name,plan,quota FROM gopura_workspaces WHERE slug IN ('navya-agents','mysuru-exports')`
  );
  const us = await dbRows(
    sql`SELECT id,email,role FROM gopura_users WHERE email IN (${sql.join(
      accounts.map(([email]) => sql`${email}`),
      sql`, `
    )})`
  );
  for (const u of us) {
    const w = u.email.includes("mysuru")
      ? ws.find(x => x.slug === "mysuru-exports")
      : ws.find(x => x.slug === "navya-agents");
    if (w)
      await dbRun(
        sql`INSERT INTO gopura_memberships(user_id,workspace_id,role) VALUES(${u.id},${w.id},${u.role}) ON DUPLICATE KEY UPDATE role=VALUES(role)`
      );
  }
  const navya = ws.find(x => x.slug === "navya-agents");
  const mysuru = ws.find(x => x.slug === "mysuru-exports");
  const groups = [
    [
      "Invoice checker",
      "invoice-checker",
      CATALOG.filter(t =>
        ["GST", "PAN", "Pincode", "IFSC", "HSN"].includes(t.connector)
      ).map(t => t.name),
      0,
    ],
    [
      "Sales desk",
      "sales-desk",
      CATALOG.filter(t =>
        ["IndiaMART", "ONDC", "UPI"].includes(t.connector)
      ).map(t => t.name),
      1,
    ],
    [
      "Books",
      "books",
      CATALOG.filter(t => ["Tally", "DigiLocker"].includes(t.connector)).map(
        t => t.name
      ),
      0,
    ],
  ] as const;
  for (const w of [navya, mysuru])
    if (w)
      for (const [name, slug, names, writes] of w === navya
        ? groups
        : [groups[0]])
        await dbRun(
          sql`INSERT INTO gopura_toolsets(workspace_id,name,slug,tool_names,write_enabled) VALUES(${w.id},${name},${slug},${json(names)},${writes}) ON DUPLICATE KEY UPDATE tool_names=VALUES(tool_names),write_enabled=VALUES(write_enabled)`
        );
  for (const w of [navya, mysuru])
    if (w) {
      await dbRun(
        sql`INSERT INTO gopura_settings(workspace_id,settings) VALUES(${w.id},${json({ retentionDays: 90, redaction: { pan: true, phone: true, email: true }, watermarkOn: true })}) ON DUPLICATE KEY UPDATE settings=VALUES(settings)`
      );
      await dbRun(
        sql`INSERT INTO gopura_alerts(workspace_id,kind,message,status) VALUES(${w.id},'quota','Usage monitoring is active','open')`
      );
    }
  if (navya) {
    const ts = await dbRows(
      sql`SELECT id,slug FROM gopura_toolsets WHERE workspace_id=${navya.id} ORDER BY id`
    );
    if ((version?.version ?? 0) < 3) {
      for (let i = 0; i < 4; i++) {
        const legacy = `gpr_${i === 0 ? "live" : "test"}_${crypto.createHash("sha256").update(`seed-key-${i}`).digest("base64url").slice(0, 32)}`;
        await dbRun(
          sql`UPDATE gopura_keys SET revoked_at=COALESCE(revoked_at,NOW()) WHERE workspace_id=${navya.id} AND key_hash=${sha256(legacy)}`
        );
        const environment = i === 0 ? "live" : "test";
        const raw = `gpr_${environment}_${crypto.randomBytes(32).toString("base64url")}`;
        const scopes = i === 1 ? ["tools:read", "tools:write"] : ["tools:read"];
        await dbRun(
          sql`INSERT INTO gopura_keys(workspace_id,toolset_id,prefix,last_four,key_hash,scopes,environment,expires_at) VALUES(${navya.id},${ts[i % ts.length]?.id},${raw.slice(0, 9)},${raw.slice(-4)},${sha256(raw)},${json(scopes)},${environment},${i === 2 ? new Date(Date.now() + 5 * 86400000) : null})`
        );
      }
    }
    for (let i = 0; i < 14; i++)
      await dbRun(
        sql`INSERT INTO gopura_end_users(workspace_id,external_id,display_name,consented,consent_purpose) VALUES(${navya.id},${`eu_demo_${String(i + 1).padStart(2, "0")}`},${`Demo End User ${i + 1}`},${i < 9 ? 1 : 0},${i < 9 ? "DigiLocker document access" : "demo account pending consent"}) ON DUPLICATE KEY UPDATE consented=VALUES(consented)`
      );
    if (process.env.MASTER_KEY || process.env.MANUS_JWT_SECRET) {
      for (const [connector, label, secret] of [
        ["IndiaMART", "IndiaMART demo", "indiamart-demo-secret"],
        ["Tally", "Tally bridge", "tally-bridge-demo-secret"],
        ["DigiLocker", "DigiLocker demo", "digilocker-demo-secret"],
      ] as const) {
        const aadId = crypto.randomUUID(),
          enc = await encryptSecret(secret, navya.id, aadId);
        await dbRun(
          sql`INSERT INTO gopura_connections(workspace_id,connector,label,ciphertext,iv,auth_tag,aad_id,data_key_version,last_four) SELECT ${navya.id},${connector},${label},${enc.ciphertext},${enc.iv},${enc.authTag},${aadId},${enc.dataKeyVersion},${secret.slice(-4)} WHERE NOT EXISTS (SELECT 1 FROM gopura_connections WHERE workspace_id=${navya.id} AND connector=${connector})`
        );
      }
    }
  }
  // Deterministic historical calls are inserted once, separately from identity seed data.
  for (const w of [navya, mysuru])
    if (w) {
      const target = w === navya ? 28000 : 2000;
      const existing = Number(
        (
          await dbRows<{ n: number }>(
            sql`SELECT COUNT(*) n FROM gopura_calls WHERE workspace_id=${w.id}`
          )
        )[0]?.n || 0
      );
      if (existing >= target) continue;
      const ts = await dbRows(
        sql`SELECT id FROM gopura_toolsets WHERE workspace_id=${w.id} ORDER BY id`
      );
      const calls: string[] = [];
      const allOutcomes = [
        "tool_error",
        "invalid_input",
        "rate_limited",
        "quota_exceeded",
        "unauthorised",
        "upstream_error",
        "timeout",
      ];
      for (let i = existing; i < target; i++) {
        const tool = CATALOG[i % CATALOG.length];
        const ok = i % 100 < 88;
        const outcome = ok ? "ok" : allOutcomes[i % allOutcomes.length];
        const day = 44 - (i % 45);
        const at = new Date(Date.now() - day * 86400000 - (i % 86400) * 1000);
        const latency = 32 + ((i * 37) % 369);
        const units = outcome === "ok" ? tool.units : 0;
        const input = { ...tool.example };
        calls.push(
          `(${w.id},${ts[i % Math.max(ts.length, 1)]?.id ?? null},'${tool.name}','${outcome}',${outcome === "ok" ? 200 : outcome === "rate_limited" || outcome === "quota_exceeded" ? 429 : 400},${units},${latency},${latency - 8},0,'${sha256(json(input))}',${JSON.stringify(JSON.stringify(redact(input).value))},${JSON.stringify(JSON.stringify({ seeded: true }))},'seed','${at.toISOString().slice(0, 19).replace("T", " ")}','${at.toISOString().slice(0, 19).replace("T", " ")}')`
        );
        if (calls.length === 500) {
          await dbRun(
            sql.raw(
              `INSERT INTO gopura_calls(workspace_id,toolset_id,tool_name,outcome,http_status,units,latency_ms,upstream_ms,cache_hit,input_hash,redacted_input,redacted_output,transport,created_at,updated_at) VALUES ${calls.join(",")}`
            )
          );
          calls.length = 0;
        }
      }
      if (calls.length)
        await dbRun(
          sql.raw(
            `INSERT INTO gopura_calls(workspace_id,toolset_id,tool_name,outcome,http_status,units,latency_ms,upstream_ms,cache_hit,input_hash,redacted_input,redacted_output,transport,created_at,updated_at) VALUES ${calls.join(",")}`
          )
        );
    }
  await dbRun(
    sql`INSERT INTO gopura_seed_versions(name,version) VALUES('demo-data',3) ON DUPLICATE KEY UPDATE version=3`
  );
}
function parseCookie(req: Request, name: string) {
  const header = req.headers.cookie ?? "";
  const found = header
    .split(";")
    .map(x => x.trim())
    .find(x => x.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : undefined;
}
function cookieSecure(req?: Request) {
  const forwarded = String(req?.headers["x-forwarded-proto"] ?? "")
    .split(",")[0]
    .trim();
  return (
    String(process.env.APP_URL ?? "").startsWith("https://") ||
    forwarded === "https"
  );
}
function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = cookieSecure(req);
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Max-Age=43200; SameSite=${secure ? "None" : "Lax"}${secure ? "; Secure" : ""}`
  );
}
function clearSessionCookie(req: Request, res: Response) {
  const secure = cookieSecure(req);
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0; SameSite=${secure ? "None" : "Lax"}${secure ? "; Secure" : ""}`
  );
}
function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: unknown
) {
  return res
    .status(status)
    .json({ error: { code, message, ...(fields ? { fields } : {}) } });
}
function bodyObject(req: Request) {
  return req.body && typeof req.body === "object" ? req.body : {};
}
async function authContext(req: Request): Promise<Ctx | undefined> {
  const token =
    parseCookie(req, SESSION_COOKIE) ??
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : undefined);
  if (!token) return;
  const rows = await dbRows(
    sql`SELECT s.user_id,u.id,u.email,u.name,u.role,u.password_hash,s.expires_at FROM gopura_sessions s JOIN gopura_users u ON u.id=s.user_id WHERE s.token_hash=${sha256(token)} AND s.expires_at > NOW() LIMIT 1`
  );
  if (!rows[0]) return;
  const workspaces = await dbRows(
    sql`SELECT w.* FROM gopura_workspaces w JOIN gopura_memberships m ON m.workspace_id=w.id WHERE m.user_id=${rows[0].id} ORDER BY w.id`
  );
  if (!workspaces.length && rows[0].role !== "platform_admin") return;
  const requestedHeader = req.headers["x-workspace-id"];
  const requested =
    requestedHeader === undefined ? undefined : id(requestedHeader);
  if (
    requestedHeader !== undefined &&
    (!Number.isInteger(requested) ||
      !workspaces.some(w => w.id === requested)) &&
    rows[0].role !== "platform_admin"
  ) {
    (req as GReq).workspaceSelectionError = true;
    return;
  }
  const workspace = workspaces.find(w => w.id === requested) ??
    workspaces[0] ?? { id: 0, name: "Platform", plan: "Platform", quota: 0 };
  const membership =
    rows[0].role === "platform_admin"
      ? { role: "platform_admin" }
      : (
          await dbRows(
            sql`SELECT role FROM gopura_memberships WHERE user_id=${rows[0].id} AND workspace_id=${workspace.id} LIMIT 1`
          )
        )[0];
  return {
    user: rows[0],
    workspace,
    role: membership?.role ?? "analyst",
    workspaces,
  };
}
function requireAuth(req: GReq, res: Response, next: NextFunction) {
  authContext(req)
    .then(ctx => {
      if (req.workspaceSelectionError)
        return fail(res, 404, "not_found", "Workspace not found");
      if (!ctx)
        return fail(res, 401, "unauthorised", "Authentication required");
      req.gopura = ctx;
      next();
    })
    .catch(next);
}
function allow(...roles: string[]) {
  return (req: GReq, res: Response, next: NextFunction) => {
    if (!req.gopura || !roles.includes(req.gopura.role))
      return fail(
        res,
        403,
        "forbidden",
        "Your role cannot perform this action"
      );
    next();
  };
}
async function audit(ctx: Ctx, action: string, metadata: unknown = {}) {
  await dbRun(
    sql`INSERT INTO gopura_audit(workspace_id,user_id,action,metadata) VALUES(${ctx.workspace.id},${ctx.user.id},${action},${json(metadata)})`
  );
}
function publicUser(ctx: Ctx) {
  return {
    id: ctx.user.id,
    email: ctx.user.email,
    name: ctx.user.name,
    role: ctx.role,
  };
}
async function listResource(
  table: string,
  ctx: Ctx,
  order = "created_at DESC"
) {
  const safe = [
    "gopura_toolsets",
    "gopura_keys",
    "gopura_connections",
    "gopura_end_users",
    "gopura_alerts",
    "gopura_notifications",
    "gopura_audit",
  ].includes(table);
  if (!safe) return [];
  return dbRows(
    sql.raw(
      `SELECT * FROM ${table} WHERE workspace_id=${ctx.workspace.id} ORDER BY ${order}`
    )
  );
}
function masterKey() {
  const source = process.env.MASTER_KEY || process.env.MANUS_JWT_SECRET;
  if (!source)
    throw new Error(
      "MASTER_KEY or MANUS_JWT_SECRET is required for vault operations"
    );
  return crypto
    .createHash("sha256")
    .update(`gopura-master-key:${source}`)
    .digest();
}
function wrapDataKey(workspaceId: number, keyVersion: number, dataKey: Buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", masterKey(), iv);
  cipher.setAAD(Buffer.from(`workspace:${workspaceId}:key:${keyVersion}`));
  const ciphertext = Buffer.concat([cipher.update(dataKey), cipher.final()]);
  return {
    wrappedKey: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}
function unwrapDataKey(row: Row) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    masterKey(),
    Buffer.from(row.iv, "base64")
  );
  decipher.setAAD(
    Buffer.from(`workspace:${row.workspace_id}:key:${row.key_version}`)
  );
  decipher.setAuthTag(Buffer.from(row.auth_tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(row.wrapped_key, "base64")),
    decipher.final(),
  ]);
}
async function workspaceDataKey(
  workspaceId: number
): Promise<{ key: Buffer; version: number }> {
  let row = (
    await dbRows(
      sql`SELECT * FROM gopura_data_keys WHERE workspace_id=${workspaceId} LIMIT 1`
    )
  )[0];
  if (!row) {
    const dataKey = crypto.randomBytes(32),
      wrapped = wrapDataKey(workspaceId, 1, dataKey);
    await dbRun(
      sql`INSERT INTO gopura_data_keys(workspace_id,key_version,wrapped_key,iv,auth_tag,kek_version) VALUES(${workspaceId},1,${wrapped.wrappedKey},${wrapped.iv},${wrapped.authTag},1)`
    );
    return { key: dataKey, version: 1 };
  }
  return { key: unwrapDataKey(row), version: Number(row.key_version) };
}
function encryptWithKey(
  secret: string,
  workspaceId: number,
  aadId: string,
  dataKey: Buffer
) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", dataKey, iv);
  cipher.setAAD(Buffer.from(`${workspaceId}:${aadId}`));
  const ciphertext = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}
function decryptWithKey(row: Row, dataKey: Buffer) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    dataKey,
    Buffer.from(row.iv, "base64")
  );
  decipher.setAAD(Buffer.from(`${row.workspace_id}:${row.aad_id}`));
  decipher.setAuthTag(Buffer.from(row.auth_tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(row.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
function encryptLegacy(secret: string, workspaceId: number, aadId: string) {
  return encryptWithKey(secret, workspaceId, aadId, masterKey());
}
function decryptLegacy(row: Row) {
  return decryptWithKey(row, masterKey());
}
async function encryptSecret(
  secret: string,
  workspaceId: number,
  aadId: string
) {
  const dataKey = await workspaceDataKey(workspaceId);
  return {
    ...encryptWithKey(secret, workspaceId, aadId, dataKey.key),
    dataKeyVersion: dataKey.version,
  };
}
async function decryptSecret(row: Row) {
  const version = Number(row.data_key_version || 0);
  if (version > 0)
    return decryptWithKey(
      row,
      (await workspaceDataKey(Number(row.workspace_id))).key
    );
  return decryptLegacy(row);
}
async function migrateVault() {
  const rows = await dbRows(
    sql`SELECT * FROM gopura_connections WHERE data_key_version=0 OR data_key_version IS NULL`
  );
  for (const row of rows) {
    try {
      const plaintext = decryptLegacy(row);
      const dataKey = await workspaceDataKey(Number(row.workspace_id));
      const encrypted = encryptWithKey(
        plaintext,
        Number(row.workspace_id),
        String(row.aad_id || row.id),
        dataKey.key
      );
      await dbRun(
        sql`UPDATE gopura_connections SET ciphertext=${encrypted.ciphertext},iv=${encrypted.iv},auth_tag=${encrypted.authTag},data_key_version=${dataKey.version} WHERE id=${row.id} AND workspace_id=${row.workspace_id}`
      );
    } catch {
      /* preserve unreadable legacy rows for an explicit operator migration */
    }
  }
}
async function circuitGate(
  workspaceId: number,
  connector: string
): Promise<"closed" | "half_open" | "open"> {
  const row = (
    await dbRows(
      sql`SELECT state,opened_at FROM gopura_circuit_states WHERE workspace_id=${workspaceId} AND connector=${connector} LIMIT 1 FOR UPDATE`
    )
  )[0];
  if (!row) {
    await dbRun(
      sql`INSERT INTO gopura_circuit_states(workspace_id,connector,state) VALUES(${workspaceId},${connector},'closed') ON DUPLICATE KEY UPDATE connector=VALUES(connector)`
    );
    return "closed";
  }
  if (
    row.state === "open" &&
    row.opened_at &&
    Date.now() - new Date(row.opened_at).getTime() < 60000
  )
    return "open";
  if (row.state === "open") {
    await dbRun(
      sql`UPDATE gopura_circuit_states SET state='half_open',updated_at=NOW() WHERE workspace_id=${workspaceId} AND connector=${connector}`
    );
    return "half_open";
  }
  return row.state === "half_open" ? "half_open" : "closed";
}
async function circuitResult(
  workspaceId: number,
  connector: string,
  failed: boolean,
  latencyMs: number,
  errorMessage?: string
) {
  if (failed)
    await dbRun(
      sql`INSERT INTO gopura_circuit_states(workspace_id,connector,state,failure_count,opened_at,last_error,last_latency_ms) VALUES(${workspaceId},${connector},'closed',1,NULL,${errorMessage?.slice(0, 255) ?? "upstream error"},${latencyMs}) ON DUPLICATE KEY UPDATE failure_count=failure_count+1,state=IF(failure_count+1>=5,'open',state),opened_at=IF(failure_count+1>=5,NOW(),opened_at),last_error=${errorMessage?.slice(0, 255) ?? "upstream error"},last_latency_ms=${latencyMs}`
    );
  else
    await dbRun(
      sql`INSERT INTO gopura_circuit_states(workspace_id,connector,state,failure_count,last_latency_ms) VALUES(${workspaceId},${connector},'closed',0,${latencyMs}) ON DUPLICATE KEY UPDATE state='closed',failure_count=0,opened_at=NULL,last_error=NULL,last_latency_ms=${latencyMs}`
    );
}
async function chaosFor(connector: string) {
  return (
    await dbRows(
      sql`SELECT latency_ms,error_rate,until_at FROM gopura_chaos_rules WHERE connector=${connector} ORDER BY id DESC LIMIT 1`
    )
  )[0];
}
type Stage = { stage: string; durationMs: number; result: string };
async function recordQuotaAlerts(
  workspaceId: number,
  quota: number,
  usage: number
) {
  if (quota <= 0) return;
  for (const threshold of [80, 100]) {
    if (usage * 100 < quota * threshold) continue;
    const kind = `quota_${threshold}`;
    const existing = await dbRows(
      sql`SELECT id FROM gopura_alerts WHERE workspace_id=${workspaceId} AND kind=${kind} AND created_at>=DATE_FORMAT(NOW(),'%Y-%m-01') FOR UPDATE`
    );
    if (!existing[0])
      await dbRun(
        sql`INSERT INTO gopura_alerts(workspace_id,kind,message,status) VALUES(${workspaceId},${kind},CONCAT('Monthly usage reached ',${threshold},'% of quota (',DATE_FORMAT(NOW(),'%Y-%m'),')'),'open')`
      );
  }
}
async function recordCall(
  ctx: Ctx,
  toolName: string,
  input: unknown,
  outcome: string,
  units: number,
  transport: string,
  toolsetId: number | null,
  output: unknown,
  latencyMs: number,
  meta: {
    cacheHit?: boolean;
    keyId?: number;
    endUserId?: number;
    stages?: Stage[];
    httpStatus?: number;
  } = {}
) {
  const redIn = redact(input),
    redOut = redact(output),
    inputHash = sha256(json(input));
  const callId = await dbInsert(
    sql`INSERT INTO gopura_calls(workspace_id,toolset_id,key_id,end_user_id,tool_name,outcome,http_status,units,latency_ms,upstream_ms,cache_hit,input_hash,redacted_input,redacted_output,transport) VALUES(${ctx.workspace.id},${toolsetId},${meta.keyId ?? null},${meta.endUserId ?? null},${toolName},${outcome},${meta.httpStatus ?? (outcome === "ok" ? 200 : outcome === "rate_limited" || outcome === "quota_exceeded" ? 429 : 400)},${units},${latencyMs},${meta.stages?.find(s => s.stage === "connector")?.durationMs ?? null},${meta.cacheHit ? 1 : 0},${inputHash},${json(redIn.value)},${json(redOut.value)},${transport})`
  );
  if (callId && meta.stages?.length)
    for (const stage of meta.stages)
      await dbRun(
        sql`INSERT INTO gopura_call_stages(call_id,stage,duration_ms,result) VALUES(${callId},${stage.stage},${stage.durationMs},${stage.result})`
      );
  return { rules: [...new Set([...redIn.rules, ...redOut.rules])] };
}
export async function executeTallyThroughBridge(
  workspaceId: number,
  toolName: string,
  input: Record<string, unknown>
) {
  const tally = tallyOperation(toolName, input);
  if (!tally)
    throw new Error("Tool is not an allowlisted Tally read operation");
  return parseTallyXml(
    tally.operation,
    await requestTallyBridge(workspaceId, tally.operation, tally.payload),
    tally.payload
  );
}
async function executeToolInTransaction(
  ctx: Ctx,
  toolName: string,
  input: unknown,
  transport = "rest",
  key?: Row,
  toolsetId?: number | null
) {
  const tool = CATALOG_BY_NAME.get(toolName),
    started = Date.now(),
    stages: Stage[] = [];
  if (!tool)
    return {
      status: 404,
      body: { error: { code: "not_found", message: "Unknown tool" } },
    };
  let outcome = "ok",
    units = tool.units,
    output: any;
  const validatedAt = Date.now();
  const validation = validateToolInput(tool, input);
  stages.push({
    stage: "validate",
    durationMs: Date.now() - validatedAt,
    result: validation.success ? "ok" : "invalid_input",
  });
  if (!validation.success) {
    outcome = "invalid_input";
    await recordCall(
      ctx,
      toolName,
      input,
      outcome,
      0,
      transport,
      toolsetId ?? null,
      { issues: validation.error.issues },
      Date.now() - started,
      { stages, httpStatus: 400 }
    );
    return {
      status: 400,
      body: {
        error: {
          code: outcome,
          message: "Input validation failed",
          fields: validation.error.flatten().fieldErrors,
        },
      },
    };
  }
  let effectiveToolset = toolsetId ?? null,
    endUserId: number | undefined;
  const authStarted = Date.now();
  if (!key && transport === "playground") {
    const ts = (
      await dbRows(
        sql`SELECT tool_names,write_enabled FROM gopura_toolsets WHERE id=${effectiveToolset} AND workspace_id=${ctx.workspace.id} LIMIT 1`
      )
    )[0];
    const names = safeJson(ts?.tool_names) ?? [];
    if (
      !ts ||
      !names.includes(toolName) ||
      (tool.write && (!ts.write_enabled || ctx.role === "developer"))
    ) {
      outcome = "unauthorised";
      stages.push({
        stage: "authorise",
        durationMs: Date.now() - authStarted,
        result: outcome,
      });
      await recordCall(
        ctx,
        toolName,
        input,
        outcome,
        0,
        transport,
        effectiveToolset,
        { message: "Toolset authorization is required" },
        Date.now() - started,
        { stages, httpStatus: 403 }
      );
      return {
        status: 403,
        body: {
          error: {
            code: outcome,
            message: "Tool is not authorized by this toolset",
          },
        },
      };
    }
  }
  if (key) {
    effectiveToolset = key.toolset_id;
    if (
      key.revoked_at ||
      (key.expires_at && new Date(key.expires_at) < new Date())
    ) {
      outcome = "unauthorised";
      stages.push({
        stage: "authenticate",
        durationMs: Date.now() - authStarted,
        result: outcome,
      });
      await recordCall(
        ctx,
        toolName,
        input,
        outcome,
        0,
        transport,
        effectiveToolset,
        { message: "Key revoked or expired" },
        Date.now() - started,
        { keyId: key.id, stages, httpStatus: 401 }
      );
      return {
        status: 401,
        body: { error: { code: outcome, message: "Key revoked or expired" } },
      };
    }
    const ts = (
        await dbRows(
          sql`SELECT tool_names,write_enabled FROM gopura_toolsets WHERE id=${key.toolset_id} AND workspace_id=${ctx.workspace.id} LIMIT 1`
        )
      )[0],
      names = safeJson(ts?.tool_names) ?? [];
    if (!names.includes(toolName)) {
      outcome = "unauthorised";
      stages.push({
        stage: "authorise",
        durationMs: Date.now() - authStarted,
        result: outcome,
      });
      await recordCall(
        ctx,
        toolName,
        input,
        outcome,
        0,
        transport,
        effectiveToolset,
        { message: "Tool outside key toolset" },
        Date.now() - started,
        { keyId: key.id, stages, httpStatus: 403 }
      );
      return {
        status: 403,
        body: {
          error: { code: outcome, message: "Tool is not in this key toolset" },
        },
      };
    }
    const scopes = Array.isArray(safeJson(key.scopes))
      ? safeJson(key.scopes)
      : String(key.scope ?? "")
          .split(/\s+/)
          .filter(Boolean);
    if (
      tool.write &&
      (!ts?.write_enabled ||
        !["live", "test"].includes(String(key.environment ?? "test")) ||
        !scopes.includes("tools:write"))
    ) {
      outcome = "unauthorised";
      stages.push({
        stage: "authorise",
        durationMs: Date.now() - authStarted,
        result: outcome,
      });
      await recordCall(
        ctx,
        toolName,
        input,
        outcome,
        0,
        transport,
        effectiveToolset,
        { message: "Write scope is not enabled" },
        Date.now() - started,
        { keyId: key.id, stages, httpStatus: 403 }
      );
      return {
        status: 403,
        body: {
          error: {
            code: outcome,
            message:
              "Toolset write switch and explicit tools:write scope are required",
          },
        },
      };
    }
  }
  stages.push({
    stage: "authenticate",
    durationMs: Date.now() - authStarted,
    result: "ok",
  });
  if (tool.connector === "DigiLocker") {
    const eu = String((input as Record<string, unknown>).end_user_id ?? "");
    const row = (
      await dbRows(
        sql`SELECT id,consented,revoked_at FROM gopura_end_users WHERE workspace_id=${ctx.workspace.id} AND external_id=${eu} LIMIT 1`
      )
    )[0];
    endUserId = row?.id;
    if (!row?.consented || row.revoked_at) {
      outcome = "unauthorised";
      stages.push({ stage: "authorise", durationMs: 0, result: outcome });
      await recordCall(
        ctx,
        toolName,
        input,
        outcome,
        0,
        transport,
        effectiveToolset,
        { message: "Active DigiLocker consent is required for this end user" },
        Date.now() - started,
        { keyId: key?.id, stages, httpStatus: 403 }
      );
      return {
        status: 403,
        body: {
          error: {
            code: outcome,
            message: "Active DigiLocker consent is required for this end user",
          },
        },
      };
    }
  }
  const limitsStarted = Date.now(),
    windowStart = Math.floor(Date.now() / 60000) * 60,
    workspaceLimit =
      ctx.workspace.plan === "Free"
        ? 60
        : ctx.workspace.plan === "Scale"
          ? 600
          : 120;
  await dbRun(
    sql`INSERT INTO gopura_rate_windows(workspace_id,subject,window_start,hits) VALUES(${ctx.workspace.id},'workspace',${windowStart},1) ON DUPLICATE KEY UPDATE hits=hits+1`
  );
  if (key)
    await dbRun(
      sql`INSERT INTO gopura_rate_windows(workspace_id,subject,window_start,hits) VALUES(${ctx.workspace.id},${"key:" + key.id},${windowStart},1) ON DUPLICATE KEY UPDATE hits=hits+1`
    );
  const rates = await dbRows<{ subject: string; hits: number }>(
    sql`SELECT subject,hits FROM gopura_rate_windows WHERE workspace_id=${ctx.workspace.id} AND window_start=${windowStart} AND (subject='workspace' OR subject=${"key:" + key?.id}) FOR UPDATE`
  );
  if (
    rates.some(
      r => Number(r.hits) > (r.subject === "workspace" ? workspaceLimit : 60)
    )
  ) {
    outcome = "rate_limited";
    const retry = Math.max(1, Math.ceil(windowStart + 60 - Date.now() / 1000));
    stages.push({
      stage: "limits",
      durationMs: Date.now() - limitsStarted,
      result: outcome,
    });
    await recordCall(
      ctx,
      toolName,
      input,
      outcome,
      0,
      transport,
      effectiveToolset,
      { message: "Request rate exceeded", retry_after_s: retry },
      Date.now() - started,
      { keyId: key?.id, endUserId, stages, httpStatus: 429 }
    );
    return {
      status: 429,
      body: {
        error: {
          code: outcome,
          message: "Request rate exceeded",
          retry_after_s: retry,
        },
      },
    };
  }
  stages.push({
    stage: "limits",
    durationMs: Date.now() - limitsStarted,
    result: "ok",
  });
  const inputHash = sha256(
    json(input) +
      (tool.mode === "open_data"
        ? "source-version-2026-12-04-full"
        : "adapter-v1")
  );
  const tally = tallyOperation(toolName, input as Record<string, unknown>);
  const liveTally =
    tool.connector === "Tally" &&
    Boolean(tally) &&
    isBridgeConnected(ctx.workspace.id);
  const effectiveMode = liveTally ? "live" : tool.mode;
  const ttl = tool.mode === "open_data" ? 86400 : 300;
  if (!tool.write && !liveTally) {
    const cached = (
      await dbRows(
        sql`SELECT output_json FROM gopura_cache_entries WHERE workspace_id=${ctx.workspace.id} AND tool_name=${toolName} AND input_hash=${inputHash} AND expires_at>NOW() LIMIT 1 FOR UPDATE`
      )
    )[0];
    if (cached) {
      output = safeJson(cached.output_json);
      await recordCall(
        ctx,
        toolName,
        input,
        "ok",
        0,
        transport,
        effectiveToolset,
        output,
        Date.now() - started,
        {
          cacheHit: true,
          keyId: key?.id,
          endUserId,
          stages: [...stages, { stage: "cache", durationMs: 0, result: "hit" }],
        }
      );
      return {
        status: 200,
        body: {
          data: output,
          usage: {
            units: 0,
            cacheHit: true,
            mode: effectiveMode,
            simulated: effectiveMode === "simulated",
          },
        },
      };
    }
  }
  let monthlyUsed = Number(
    (
      await dbRows<{ total: number }>(
        sql`SELECT COALESCE(SUM(units),0) total FROM gopura_calls WHERE workspace_id=${ctx.workspace.id} AND created_at >= DATE_FORMAT(NOW(),'%Y-%m-01') FOR UPDATE`
      )
    )[0]?.total ?? 0
  );
  if (monthlyUsed + units > Number(ctx.workspace.quota)) {
    outcome = "quota_exceeded";
    await recordCall(
      ctx,
      toolName,
      input,
      outcome,
      0,
      transport,
      effectiveToolset,
      { message: "Monthly quota exceeded" },
      Date.now() - started,
      { keyId: key?.id, endUserId, stages, httpStatus: 429 }
    );
    return {
      status: 429,
      body: { error: { code: outcome, message: "Monthly quota exceeded" } },
    };
  }
  const connectorStarted = Date.now();
  const circuit = await circuitGate(ctx.workspace.id, tool.connector);
  if (circuit === "open") {
    outcome = "upstream_error";
    output = { message: `${tool.connector} circuit is open` };
    stages.push({
      stage: "connector",
      durationMs: Date.now() - connectorStarted,
      result: "circuit_open",
    });
  } else
    try {
      const chaos = await chaosFor(tool.connector);
      const active =
        chaos?.until_at == null || new Date(chaos.until_at) > new Date();
      const chaosLatency = active
        ? Math.min(3000, Math.max(0, Number(chaos?.latency_ms || 0)))
        : 0;
      if (chaosLatency)
        await new Promise(resolve => setTimeout(resolve, chaosLatency));
      const deterministicFault =
        active &&
        Number.parseInt(inputHash.slice(0, 8), 16) / 0xffffffff <
          Number(chaos?.error_rate || 0);
      if (deterministicFault) {
        outcome = chaosLatency >= 3000 ? "timeout" : "upstream_error";
        output = { message: "Deterministic chaos fault injected" };
      } else {
        if (liveTally && tally) {
          output = await executeTallyThroughBridge(
            ctx.workspace.id,
            toolName,
            input as Record<string, unknown>
          );
        } else {
          if (tool.mode === "simulated")
            await new Promise(resolve =>
              setTimeout(resolve, 80 + (inputHash.charCodeAt(0) % 40))
            );
          output =
            runOpenData(toolName, input as Record<string, unknown>) ??
            runAdapter(tool, input as Record<string, unknown>);
        }
      }
    } catch (error) {
      outcome = "tool_error";
      output = {
        message: error instanceof Error ? error.message : "Adapter error",
      };
    }
  const connectorMs = Date.now() - connectorStarted;
  stages.push({ stage: "connector", durationMs: connectorMs, result: outcome });
  if (circuit !== "open") {
    await circuitResult(
      ctx.workspace.id,
      tool.connector,
      outcome !== "ok",
      connectorMs,
      outcome !== "ok" ? String((output as Row)?.message ?? outcome) : undefined
    );
    if (
      outcome !== "ok" &&
      (circuit === "half_open" ||
        outcome === "timeout" ||
        outcome === "upstream_error")
    )
      await dbRun(
        sql`INSERT INTO gopura_alerts(workspace_id,kind,message,status) VALUES(${ctx.workspace.id},'connector_error',${`${tool.connector} ${outcome} (${connectorMs}ms)`},'open')`
      );
  }
  if (outcome === "ok" && !tool.write)
    await dbRun(
      sql`INSERT INTO gopura_cache_entries(workspace_id,tool_name,input_hash,output_json,expires_at) VALUES(${ctx.workspace.id},${toolName},${inputHash},${json(output)},DATE_ADD(NOW(),INTERVAL ${ttl} SECOND)) ON DUPLICATE KEY UPDATE output_json=VALUES(output_json),expires_at=VALUES(expires_at)`
    );
  await recordCall(
    ctx,
    toolName,
    input,
    outcome,
    units,
    transport,
    effectiveToolset,
    output,
    Date.now() - started,
    { keyId: key?.id, endUserId, stages }
  );
  await recordQuotaAlerts(
    ctx.workspace.id,
    Number(ctx.workspace.quota),
    monthlyUsed + units
  );
  return {
    status: outcome === "ok" ? 200 : 502,
    body:
      outcome === "ok"
        ? {
            data: output,
            usage: {
              units,
              mode: effectiveMode,
              simulated: effectiveMode === "simulated",
            },
          }
        : { error: { code: outcome, message: "Tool execution failed" } },
  };
}
async function executeTool(
  ctx: Ctx,
  toolName: string,
  input: unknown,
  transport = "rest",
  key?: Row,
  toolsetId?: number | null
) {
  if (!CATALOG_BY_NAME.has(toolName))
    return {
      status: 404,
      body: { error: { code: "not_found", message: "Unknown tool" } },
    };
  return inWorkspaceTransaction(ctx.workspace.id, () =>
    executeToolInTransaction(ctx, toolName, input, transport, key, toolsetId)
  );
}
let tryHits = new Map<string, { at: number; count: number }>();
const gatewayKeyInput = z
  .object({
    toolsetId: z.coerce.number().int().positive(),
    environment: z.enum(["test", "live"]).default("test"),
    scopes: z
      .array(z.enum(["tools:read", "tools:write"]))
      .min(1)
      .default(["tools:read"]),
    expiresAt: z.string().nullable().optional(),
    password: z.string().optional(),
  })
  .strict();
const bridgeTokenInput = z
  .object({ password: z.string().min(1).max(256) })
  .strict();
export function registerGopuraApi(app: Express) {
  app.use((req, res, next) => {
    res.setHeader("X-Built-By", creditHeader);
    next();
  });
  ensureSchema()
    .then(seed)
    .then(migrateVault)
    .then(ensureBridgeSchema)
    .then(startGopuraJobs)
    .catch(error =>
      console.error("[Gopura] database preparation failed", error)
    );
  app.get("/api/v1/status", async (_req, res, next) => {
    try {
      const [circuitRows, bridge] = await Promise.all([
        dbRows(
          sql`SELECT connector,state,failure_count,last_latency_ms,last_error,updated_at FROM gopura_circuit_states ORDER BY connector,updated_at DESC`
        ),
        getBridgePublicStatus(),
      ]);
      const latest = new Map<string, Row>();
      for (const row of circuitRows)
        if (!latest.has(String(row.connector)))
          latest.set(String(row.connector), row);
      const connectors = CATALOG.reduce((a: Record<string, unknown>, t) => {
        if (a[t.connector]) return a;
        const row = latest.get(t.connector);
        a[t.connector] = {
          connector: t.connector,
          mode: t.mode,
          status:
            row?.state === "open"
              ? "offline"
              : row?.state === "half_open"
                ? "degraded"
                : row
                  ? "healthy"
                  : "unknown",
          circuitState: row?.state ?? "unknown",
          latencyMs: row ? Number(row.last_latency_ms || 0) : null,
          failureCount: row ? Number(row.failure_count || 0) : null,
          lastError: row?.last_error ?? null,
          updatedAt: row?.updated_at ?? null,
        };
        return a;
      }, {});
      res.json({
        status: "ok",
        connectors,
        bridge,
        mcp: {
          sdk: "v2",
          officialPackages: [
            "@modelcontextprotocol/server@2.4.0",
            "@modelcontextprotocol/express@2.0.2",
          ],
          implemented: true,
        },
      });
    } catch (e) {
      next(e);
    }
  });
  const createBridgeToken = async (
    req: GReq,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const c = req.gopura!,
        parsed = bridgeTokenInput.safeParse(bodyObject(req));
      if (!parsed.success)
        return fail(
          res,
          400,
          "invalid_input",
          "Password confirmation is required",
          parsed.error.flatten().fieldErrors
        );
      if (!(await bcrypt.compare(parsed.data.password, c.user.password_hash)))
        return fail(
          res,
          403,
          "step_up_required",
          "Correct password is required to create a bridge token"
        );
      const issued = await issueBridgeToken(c.workspace.id, c.user.id);
      res.status(201).set("Cache-Control", "no-store").json({
        tokenId: issued.id,
        token: issued.token,
        createdAt: issued.createdAt,
      });
    } catch (e) {
      next(e);
    }
  };
  app.post(
    ["/api/v1/bridge/token", "/api/v1/bridges/token"],
    requireAuth,
    allow("owner", "admin"),
    createBridgeToken
  );
  const revokeBridge = async (req: GReq, res: Response, next: NextFunction) => {
    try {
      const tokenId = id(req.params.id);
      if (!Number.isInteger(tokenId) || tokenId < 1)
        return fail(res, 400, "invalid_input", "Bridge token id is required");
      const ok = await revokeBridgeToken(req.gopura!.workspace.id, tokenId);
      if (!ok) return fail(res, 404, "not_found", "Bridge token not found");
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  };
  app.post(
    ["/api/v1/bridge/token/:id/revoke", "/api/v1/bridges/token/:id/revoke"],
    requireAuth,
    allow("owner", "admin"),
    revokeBridge
  );
  app.get(
    "/api/v1/bridge/status",
    requireAuth,
    async (req: GReq, res, next) => {
      try {
        res.json(await getBridgeWorkspaceStatus(req.gopura!.workspace.id));
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/catalog", (_req, res) =>
    res.json({ items: catalogPublic(), count: CATALOG.length })
  );
  app.get("/api/v1/catalog/:tool", (req, res) => {
    const tool = CATALOG_BY_NAME.get(req.params.tool);
    if (!tool) return fail(res, 404, "not_found", "Tool not found");
    res.json({
      item: {
        ...catalogPublic().find(x => x.name === tool.name),
        outputSchema: tool.output.toJSONSchema?.() ?? {},
      },
    });
  });
  app.post("/api/v1/auth/login", async (req, res, next) => {
    try {
      const b = bodyObject(req);
      const email = String(b.email || "")
          .toLowerCase()
          .trim(),
        password = String(b.password || "");
      const u = (
        await dbRows(
          sql`SELECT * FROM gopura_users WHERE email=${email} LIMIT 1`
        )
      )[0];
      if (!u)
        return fail(
          res,
          401,
          "invalid_credentials",
          "Email or password is incorrect"
        );
      if (u.locked_until && new Date(u.locked_until) > new Date())
        return fail(res, 423, "account_locked", "Account temporarily locked");
      if (!(await bcrypt.compare(password, u.password_hash))) {
        const n = Number(u.failed_logins || 0) + 1;
        await dbRun(
          sql`UPDATE gopura_users SET failed_logins=${n},locked_until=${n >= 5 ? new Date(Date.now() + 900000) : null} WHERE id=${u.id}`
        );
        return fail(
          res,
          401,
          "invalid_credentials",
          "Email or password is incorrect"
        );
      }
      await dbRun(
        sql`UPDATE gopura_users SET failed_logins=0,locked_until=NULL WHERE id=${u.id}`
      );
      const token = crypto.randomBytes(32).toString("base64url");
      await dbRun(
        sql`INSERT INTO gopura_sessions(user_id,token_hash,expires_at) VALUES(${u.id},${sha256(token)},${new Date(Date.now() + 43200000)})`
      );
      setSessionCookie(req, res, token);
      const synthetic = Object.create(req) as Request;
      Object.defineProperty(synthetic, "headers", {
        value: { ...req.headers, cookie: `${SESSION_COOKIE}=${token}` },
      });
      const ctx = await authContext(synthetic);
      res.json({
        user: ctx
          ? publicUser(ctx)
          : { id: u.id, email: u.email, name: u.name, role: u.role },
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/auth/signup", async (req, res, next) => {
    try {
      const b = bodyObject(req);
      const email = String(b.email || "")
          .toLowerCase()
          .trim(),
        name = String(b.name || "").trim(),
        password = String(b.password || "");
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        name.length < 2 ||
        password.length < 10 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password)
      )
        return fail(
          res,
          400,
          "invalid_input",
          "Name, valid email, and a 10+ character password with a letter and number are required"
        );
      const exists = await dbRows(
        sql`SELECT id FROM gopura_users WHERE email=${email}`
      );
      if (exists.length)
        return fail(res, 409, "conflict", "Email is already registered");
      const pass = await bcrypt.hash(password, 12);
      await dbRun(
        sql`INSERT INTO gopura_users(email,password_hash,name,role) VALUES(${email},${pass},${name},'owner')`
      );
      const u = (
        await dbRows(sql`SELECT id FROM gopura_users WHERE email=${email}`)
      )[0];
      const slug = `workspace-${u.id}`;
      await dbRun(
        sql`INSERT INTO gopura_workspaces(slug,name,plan,quota) VALUES(${slug},${name + " workspace"},'Free',10000)`
      );
      const w = (
        await dbRows(sql`SELECT id FROM gopura_workspaces WHERE slug=${slug}`)
      )[0];
      await dbRun(
        sql`INSERT INTO gopura_memberships(user_id,workspace_id,role) VALUES(${u.id},${w.id},'owner')`
      );
      const token = crypto.randomBytes(32).toString("base64url");
      await dbRun(
        sql`INSERT INTO gopura_sessions(user_id,token_hash,expires_at) VALUES(${u.id},${sha256(token)},${new Date(Date.now() + 43200000)})`
      );
      setSessionCookie(req, res, token);
      res.status(201).json({
        created: true,
        user: { id: u.id, email, name, role: "owner" },
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/auth/logout", async (req, res, next) => {
    try {
      const token = parseCookie(req, SESSION_COOKIE);
      if (token)
        await dbRun(
          sql`DELETE FROM gopura_sessions WHERE token_hash=${sha256(token)}`
        );
      clearSessionCookie(req, res);
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/auth/forgot-password", async (req, res, next) => {
    try {
      const email = String(bodyObject(req).email || "")
        .toLowerCase()
        .trim();
      const u = (
        await dbRows(sql`SELECT id FROM gopura_users WHERE email=${email}`)
      )[0];
      let demoLink: string | undefined;
      if (u) {
        const token = crypto.randomBytes(24).toString("base64url");
        await dbRun(
          sql`INSERT INTO gopura_reset_tokens(user_id,token_hash,expires_at) VALUES(${u.id},${sha256(token)},${new Date(Date.now() + 1800000)})`
        );
        await dbRun(
          sql`INSERT INTO gopura_notifications(workspace_id,message) SELECT workspace_id,${"A password reset link was generated. It is available only in the demo response."} FROM gopura_memberships WHERE user_id=${u.id} LIMIT 1`
        );
        demoLink = `/reset-password/${token}`;
      }
      res.json({
        ok: true,
        ...(process.env.DEMO_MODE === "true" && demoLink ? { demoLink } : {}),
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/auth/reset-password", async (req, res, next) => {
    try {
      const b = bodyObject(req),
        token = String(b.token || ""),
        password = String(b.password || "");
      if (
        password.length < 10 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password)
      )
        return fail(
          res,
          400,
          "invalid_input",
          "Password must be 10+ characters with a letter and number"
        );
      const t = (
        await dbRows(
          sql`SELECT * FROM gopura_reset_tokens WHERE token_hash=${sha256(token)} AND used_at IS NULL AND expires_at>NOW() LIMIT 1`
        )
      )[0];
      if (!t)
        return fail(
          res,
          400,
          "invalid_token",
          "Reset token is invalid or expired"
        );
      await dbRun(
        sql`UPDATE gopura_users SET password_hash=${await bcrypt.hash(password, 12)} WHERE id=${t.user_id}`
      );
      await dbRun(
        sql`UPDATE gopura_reset_tokens SET used_at=NOW() WHERE id=${t.id}`
      );
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/auth/me", requireAuth, (req: GReq, res) =>
    res.json({ user: publicUser(req.gopura!) })
  );
  app.get("/api/v1/workspaces", requireAuth, (req: GReq, res) =>
    res.json({ items: req.gopura!.workspaces })
  );
  app.get("/api/v1/overview", requireAuth, async (req: GReq, res, next) => {
    try {
      const c = req.gopura!;
      const [totals, outcomes, recent, top, alerts, latencies] =
        await Promise.all([
          dbRows(
            sql`SELECT COUNT(*) calls,COALESCE(SUM(units),0) units FROM gopura_calls WHERE workspace_id=${c.workspace.id}`
          ),
          dbRows(
            sql`SELECT outcome,COUNT(*) count FROM gopura_calls WHERE workspace_id=${c.workspace.id} GROUP BY outcome`
          ),
          dbRows(
            sql`SELECT id,tool_name,outcome,units,latency_ms,created_at FROM gopura_calls WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT 10`
          ),
          dbRows(
            sql`SELECT tool_name,COUNT(*) calls,SUM(units) units FROM gopura_calls WHERE workspace_id=${c.workspace.id} GROUP BY tool_name ORDER BY calls DESC LIMIT 5`
          ),
          listResource("gopura_alerts", c),
          dbRows<{ latency_ms: number }>(
            sql`SELECT latency_ms FROM gopura_calls WHERE workspace_id=${c.workspace.id} ORDER BY latency_ms`
          ),
        ]);
      const sorted = latencies
        .map(r => Number(r.latency_ms || 0))
        .sort((a, b) => a - b);
      const p95 = sorted.length
        ? sorted[
            Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)
          ]
        : 0;
      res.json({
        kpis: {
          calls: Number(totals[0]?.calls || 0),
          units: Number(totals[0]?.units || 0),
          p95Ms: Math.round(p95),
          quota: Number(c.workspace.quota),
        },
        chart: outcomes,
        recentCalls: recent,
        topTools: top,
        alerts,
      });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/bootstrap", requireAuth, async (req: GReq, res, next) => {
    try {
      const c = req.gopura!;
      const [
        toolsets,
        keys,
        connections,
        endUsers,
        logs,
        alerts,
        audit,
        settings,
        usage,
        overview,
      ] = await Promise.all([
        listResource("gopura_toolsets", c),
        listResource("gopura_keys", c),
        listResource("gopura_connections", c),
        listResource("gopura_end_users", c),
        dbRows(
          sql`SELECT id,workspace_id,toolset_id,tool_name,outcome,http_status,units,latency_ms,upstream_ms,cache_hit,transport,created_at FROM gopura_calls WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT 100`
        ),
        listResource("gopura_alerts", c),
        listResource("gopura_audit", c),
        dbRows(
          sql`SELECT settings FROM gopura_settings WHERE workspace_id=${c.workspace.id}`
        ),
        dbRows(
          sql`SELECT tool_name,COUNT(*) calls,SUM(units) units FROM gopura_calls WHERE workspace_id=${c.workspace.id} GROUP BY tool_name`
        ),
        dbRows(
          sql`SELECT COUNT(*) calls,COALESCE(SUM(units),0) units FROM gopura_calls WHERE workspace_id=${c.workspace.id}`
        ),
      ]);
      const safeKeys = keys.map(k => ({
        id: k.id,
        workspace_id: k.workspace_id,
        toolset_id: k.toolset_id,
        prefix: k.prefix,
        last_four: k.last_four,
        scopes: safeJson(k.scopes) ?? ["tools:read"],
        environment: k.environment,
        expires_at: k.expires_at,
        revoked_at: k.revoked_at,
        created_at: k.created_at,
      }));
      const safeConnections = connections.map(x => ({
        id: x.id,
        workspace_id: x.workspace_id,
        connector: x.connector,
        label: x.label,
        last_four: x.last_four,
        status: x.status ?? "active",
        created_at: x.created_at,
        updated_at: x.updated_at,
      }));
      res.json({
        user: publicUser(c),
        workspace: c.workspace,
        workspaces: c.workspaces,
        overview: { kpis: overview[0] ?? { calls: 0, units: 0 } },
        toolsets,
        keys: safeKeys,
        connections: safeConnections,
        endUsers,
        logs,
        usage,
        alerts,
        audit,
        settings: safeJson(settings[0]?.settings) ?? {},
      });
    } catch (e) {
      next(e);
    }
  });
  const toolsetVersionInput = z
    .object({ versionId: z.coerce.number().int().positive() })
    .strict();
  const saveToolsetVersion = async (c: Ctx, toolset: Row) => {
    const names = safeJson(toolset.tool_names) ?? [];
    const writeEnabled = Number(toolset.write_enabled) ? 1 : 0;
    const version = Number(
      (
        await dbRows<{ next_version: number }>(
          sql`SELECT COALESCE(MAX(version),0)+1 next_version FROM gopura_toolset_versions WHERE workspace_id=${c.workspace.id} AND toolset_id=${toolset.id}`
        )
      )[0]?.next_version || 1
    );
    const snapshot = {
      name: String(toolset.name),
      slug: String(toolset.slug),
      toolNames: Array.isArray(names) ? names.map(String) : [],
      writeEnabled: Boolean(writeEnabled),
    };
    await dbRun(
      sql`INSERT INTO gopura_toolset_versions(workspace_id,toolset_id,version,name,slug,tool_names,write_enabled,snapshot) VALUES(${c.workspace.id},${toolset.id},${version},${snapshot.name},${snapshot.slug},${json(snapshot.toolNames)},${writeEnabled},${json(snapshot)})`
    );
  };
  app.get("/api/v1/toolsets", requireAuth, async (req: GReq, res, next) => {
    try {
      res.json({ items: await listResource("gopura_toolsets", req.gopura!) });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/toolsets/:id", requireAuth, async (req: GReq, res, next) => {
    try {
      const r = (
        await dbRows(
          sql`SELECT * FROM gopura_toolsets WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        )
      )[0];
      if (!r) return fail(res, 404, "not_found", "Toolset not found");
      res.json({
        item: r,
        tools: (safeJson(r.tool_names) ?? [])
          .map((name: string) => catalogPublic().find(t => t.name === name))
          .filter(Boolean),
      });
    } catch (e) {
      next(e);
    }
  });
  app.get(
    "/api/v1/toolsets/:id/versions",
    requireAuth,
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          toolsetId = id(req.params.id);
        if (!Number.isInteger(toolsetId) || toolsetId < 1)
          return fail(res, 400, "invalid_input", "Toolset id is required");
        const versions = await dbRows(
          sql`SELECT id,workspace_id,toolset_id,version,name,slug,tool_names,write_enabled,snapshot,created_at FROM gopura_toolset_versions WHERE workspace_id=${c.workspace.id} AND toolset_id=${toolsetId} ORDER BY version DESC`
        );
        res.json({ items: versions });
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/toolsets",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          names = Array.isArray(b.toolNames)
            ? b.toolNames.filter((x: unknown) => CATALOG_BY_NAME.has(String(x)))
            : [];
        if (!String(b.name || "").trim() || !names.length)
          return fail(
            res,
            400,
            "invalid_input",
            "Name and at least one known tool are required"
          );
        if (b.writeEnabled && c.role === "developer")
          return fail(
            res,
            403,
            "forbidden",
            "Developers cannot enable write tools"
          );
        await dbRun(
          sql`INSERT INTO gopura_toolsets(workspace_id,name,slug,tool_names,write_enabled) VALUES(${c.workspace.id},${String(b.name).trim()},${String(
            b.slug || b.name
          )
            .toLowerCase()
            .replace(
              /[^a-z0-9]+/g,
              "-"
            )},${json(names)},${b.writeEnabled && ["owner", "admin"].includes(c.role) ? 1 : 0})`
        );
        const created = (
          await dbRows(
            sql`SELECT * FROM gopura_toolsets WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT 1`
          )
        )[0];
        await saveToolsetVersion(c, created);
        await audit(c, "toolset.created", { toolsetId: created.id });
        res.status(201).json({ item: created });
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/toolsets/:id",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          r = await dbRows(
            sql`SELECT * FROM gopura_toolsets WHERE id=${id(req.params.id)} AND workspace_id=${c.workspace.id}`
          );
        if (!r[0]) return fail(res, 404, "not_found", "Toolset not found");
        if (b.writeEnabled && c.role === "developer")
          return fail(
            res,
            403,
            "forbidden",
            "Developers cannot enable write tools"
          );
        const write =
          b.writeEnabled === undefined
            ? r[0].write_enabled
            : b.writeEnabled && ["owner", "admin"].includes(c.role)
              ? 1
              : 0;
        await dbRun(
          sql`UPDATE gopura_toolsets SET name=${String(b.name || r[0].name)},tool_names=${json(Array.isArray(b.toolNames) ? b.toolNames : r[0].tool_names)},write_enabled=${write} WHERE id=${r[0].id} AND workspace_id=${c.workspace.id}`
        );
        const updated = (
          await dbRows(
            sql`SELECT * FROM gopura_toolsets WHERE id=${r[0].id} AND workspace_id=${c.workspace.id}`
          )
        )[0];
        await saveToolsetVersion(c, updated);
        await audit(c, "toolset.updated", { toolsetId: updated.id });
        res.json({
          item: updated,
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.delete(
    "/api/v1/toolsets/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!;
        await dbRun(
          sql`DELETE FROM gopura_toolsets WHERE id=${id(req.params.id)} AND workspace_id=${c.workspace.id}`
        );
        await audit(c, "toolset.deleted", { toolsetId: id(req.params.id) });
        res.status(204).end();
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/toolsets/:id/restore",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          toolsetId = id(req.params.id),
          parsed = toolsetVersionInput.safeParse(bodyObject(req));
        if (!Number.isInteger(toolsetId) || toolsetId < 1)
          return fail(res, 400, "invalid_input", "Toolset id is required");
        if (!parsed.success)
          return fail(
            res,
            400,
            "invalid_input",
            "A valid versionId is required",
            parsed.error.flatten().fieldErrors
          );
        const version = (
          await dbRows(
            sql`SELECT id,workspace_id,toolset_id,version,name,slug,tool_names,write_enabled,snapshot,created_at FROM gopura_toolset_versions WHERE id=${parsed.data.versionId} AND workspace_id=${c.workspace.id} AND toolset_id=${toolsetId} LIMIT 1`
          )
        )[0];
        if (!version)
          return fail(res, 404, "not_found", "Toolset version not found");
        const snapshot = safeJson(version.snapshot) ?? {},
          names = safeJson(version.tool_names) ?? snapshot.toolNames,
          name = String(version.name || snapshot.name || "").trim(),
          slug = String(version.slug || snapshot.slug || "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"),
          writeEnabled = Number(version.write_enabled)
            ? 1
            : snapshot.writeEnabled
              ? 1
              : 0;
        if (!name || !slug || !Array.isArray(names) || !names.length)
          return fail(res, 400, "invalid_input", "Toolset version is invalid");
        if (names.some((name: unknown) => !CATALOG_BY_NAME.has(String(name))))
          return fail(
            res,
            400,
            "invalid_input",
            "Toolset version contains an unknown tool"
          );
        if (writeEnabled && c.role === "developer")
          return fail(
            res,
            403,
            "forbidden",
            "Developers can restore only read-only toolset versions"
          );
        const existing = (
          await dbRows(
            sql`SELECT id FROM gopura_toolsets WHERE id=${toolsetId} AND workspace_id=${c.workspace.id} LIMIT 1`
          )
        )[0];
        if (existing)
          await dbRun(
            sql`UPDATE gopura_toolsets SET name=${name},slug=${slug},tool_names=${json(names.map(String))},write_enabled=${writeEnabled} WHERE id=${toolsetId} AND workspace_id=${c.workspace.id}`
          );
        else
          await dbRun(
            sql`INSERT INTO gopura_toolsets(id,workspace_id,name,slug,tool_names,write_enabled) VALUES(${toolsetId},${c.workspace.id},${name},${slug},${json(names.map(String))},${writeEnabled})`
          );
        const restored = (
          await dbRows(
            sql`SELECT * FROM gopura_toolsets WHERE id=${toolsetId} AND workspace_id=${c.workspace.id} LIMIT 1`
          )
        )[0];
        await audit(c, "toolset.restored", {
          toolsetId,
          versionId: parsed.data.versionId,
          writeEnabled: Boolean(writeEnabled),
        });
        res.json({ item: restored, version });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/keys", requireAuth, async (req: GReq, res, next) => {
    try {
      res.json({
        items: (await listResource("gopura_keys", req.gopura!)).map(k => ({
          id: k.id,
          workspace_id: k.workspace_id,
          toolset_id: k.toolset_id,
          prefix: k.prefix,
          last_four: k.last_four,
          scopes: safeJson(k.scopes) ?? ["tools:read"],
          environment: k.environment,
          expires_at: k.expires_at,
          revoked_at: k.revoked_at,
          created_at: k.created_at,
          last_used_at: k.last_used_at,
        })),
      });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/keys",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          parsed = gatewayKeyInput.safeParse(bodyObject(req));
        if (!parsed.success)
          return fail(
            res,
            400,
            "invalid_input",
            "Invalid gateway key request",
            parsed.error.flatten().fieldErrors
          );
        const b = parsed.data,
          toolsetId = id((bodyObject(req) as Row).toolsetId),
          scopes = [...new Set(b.scopes)],
          expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;
        if (!toolsetId || !Number.isInteger(toolsetId))
          return fail(res, 400, "invalid_input", "A toolset is required");
        if (
          b.expiresAt &&
          (!expiresAt ||
            Number.isNaN(expiresAt.getTime()) ||
            expiresAt.getTime() <= Date.now())
        )
          return fail(
            res,
            400,
            "invalid_input",
            "expiresAt must be a valid future date"
          );
        if (c.role === "developer" && b.environment === "live")
          return fail(
            res,
            403,
            "forbidden",
            "Developers may create test keys only"
          );
        if (c.role === "developer" && b.environment !== "test")
          return fail(
            res,
            403,
            "forbidden",
            "Developers can create test keys only"
          );
        if (c.role === "developer" && scopes.includes("tools:write"))
          return fail(
            res,
            403,
            "forbidden",
            "Developers cannot create write-scoped keys"
          );
        if (b.environment === "live" || scopes.includes("tools:write")) {
          if (
            !b.password ||
            !(await bcrypt.compare(b.password, c.user.password_hash))
          )
            return fail(
              res,
              403,
              "step_up_required",
              "Correct password is required for live or write-scoped keys"
            );
        }
        const ts = (
          await dbRows(
            sql`SELECT id,write_enabled FROM gopura_toolsets WHERE id=${toolsetId} AND workspace_id=${c.workspace.id}`
          )
        )[0];
        if (!ts) return fail(res, 404, "not_found", "Toolset not found");
        if (scopes.includes("tools:write") && !ts.write_enabled)
          return fail(
            res,
            403,
            "forbidden",
            "A write-scoped key requires a write-enabled toolset"
          );
        const raw = `gpr_${b.environment}_${crypto.randomBytes(32).toString("base64url")}`;
        const keyId = await dbInsert(
          sql`INSERT INTO gopura_keys(workspace_id,toolset_id,prefix,last_four,key_hash,scopes,environment,expires_at) VALUES(${c.workspace.id},${ts.id},${raw.slice(0, 9)},${raw.slice(-4)},${sha256(raw)},${json(scopes)},${b.environment},${expiresAt})`
        );
        await audit(c, "key.created", { environment: b.environment, scopes });
        res
          .status(201)
          .set("Cache-Control", "no-store")
          .json({
            secret: raw,
            item: (
              await dbRows(
                sql`SELECT id,workspace_id,toolset_id,prefix,last_four,scopes,environment,expires_at,created_at FROM gopura_keys WHERE id=${keyId} AND workspace_id=${c.workspace.id}`
              )
            )[0],
          });
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/keys/:id/revoke",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!;
        await dbRun(
          sql`UPDATE gopura_keys SET revoked_at=NOW() WHERE id=${id(req.params.id)} AND workspace_id=${c.workspace.id}`
        );
        await audit(c, "key.revoked", { id: req.params.id });
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/connections", requireAuth, async (req: GReq, res, next) => {
    try {
      res.json({
        items: (await listResource("gopura_connections", req.gopura!)).map(
          x => ({
            ...x,
            ciphertext: undefined,
            iv: undefined,
            auth_tag: undefined,
          })
        ),
      });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/connections",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          secret = String(b.secret || "");
        if (!secret)
          return fail(
            res,
            400,
            "invalid_input",
            "Secret is required and write-only"
          );
        const aadId = crypto.randomUUID(),
          encrypted = await encryptSecret(secret, c.workspace.id, aadId),
          connectionId = await dbInsert(
            sql`INSERT INTO gopura_connections(workspace_id,connector,label,ciphertext,iv,auth_tag,aad_id,data_key_version,last_four) VALUES(${c.workspace.id},${String(b.connector || "custom")},${String(b.label || b.connector || "Connection")},${encrypted.ciphertext},${encrypted.iv},${encrypted.authTag},${aadId},${encrypted.dataKeyVersion},${secret.slice(-4)})`
          );
        await audit(c, "connection.created", { connector: b.connector });
        res
          .status(201)
          .set("Cache-Control", "no-store")
          .json({
            item: (
              await dbRows(
                sql`SELECT id,workspace_id,connector,label,last_four,created_at,updated_at FROM gopura_connections WHERE id=${connectionId} AND workspace_id=${c.workspace.id}`
              )
            )[0],
          });
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/connections/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          secret = String(b.secret || ""),
          row = (
            await dbRows(
              sql`SELECT * FROM gopura_connections WHERE id=${id(req.params.id)} AND workspace_id=${c.workspace.id}`
            )
          )[0];
        if (!row) return fail(res, 404, "not_found", "Connection not found");
        if (secret) {
          const aadId = String(row.aad_id || row.id),
            x = await encryptSecret(secret, c.workspace.id, aadId);
          await dbRun(
            sql`UPDATE gopura_connections SET ciphertext=${x.ciphertext},iv=${x.iv},auth_tag=${x.authTag},aad_id=${aadId},data_key_version=${x.dataKeyVersion},last_four=${secret.slice(-4)} WHERE id=${row.id} AND workspace_id=${c.workspace.id}`
          );
        }
        if (b.label)
          await dbRun(
            sql`UPDATE gopura_connections SET label=${String(b.label)} WHERE id=${row.id} AND workspace_id=${c.workspace.id}`
          );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/connections/:id/test",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const row = (
          await dbRows(
            sql`SELECT * FROM gopura_connections WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
          )
        )[0];
        if (!row) return fail(res, 404, "not_found", "Connection not found");
        const secret = await decryptSecret(row);
        res.set("Cache-Control", "no-store").json({
          ok: secret.length > 0,
          status: secret.length > 0 ? "healthy" : "failed",
          connector: row.connector,
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.delete(
    "/api/v1/connections/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`DELETE FROM gopura_connections WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        );
        res.status(204).end();
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/end-users", requireAuth, async (req: GReq, res, next) => {
    try {
      res.json({ items: await listResource("gopura_end_users", req.gopura!) });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/end-users",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req);
        await dbRun(
          sql`INSERT INTO gopura_end_users(workspace_id,external_id,display_name,consented) VALUES(${c.workspace.id},${String(b.externalId || crypto.randomUUID())},${String(b.displayName || "End user")},${b.consented ? 1 : 0})`
        );
        res.status(201).json({
          item: (
            await dbRows(
              sql`SELECT * FROM gopura_end_users WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT 1`
            )
          )[0],
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/end-users/:id",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req);
        await dbRun(
          sql`UPDATE gopura_end_users SET display_name=${String(b.displayName || "End user")},consented=${b.consented ? 1 : 0} WHERE id=${id(req.params.id)} AND workspace_id=${c.workspace.id}`
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );
  app.delete(
    "/api/v1/end-users/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`DELETE FROM gopura_end_users WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        );
        res.status(204).end();
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/connect-links",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          endUserId = id(b.endUserId),
          eu = (
            await dbRows(
              sql`SELECT id FROM gopura_end_users WHERE id=${endUserId} AND workspace_id=${c.workspace.id} LIMIT 1`
            )
          )[0];
        if (!eu) return fail(res, 404, "not_found", "End user not found");
        const raw = crypto.randomBytes(24).toString("base64url"),
          scopes = Array.isArray(b.scopes)
            ? b.scopes.map(String)
            : ["digilocker:documents"];
        await dbRun(
          sql`INSERT INTO gopura_connect_links(token_hash,workspace_id,end_user_id,purpose,scopes,expires_at) VALUES(${sha256(raw)},${c.workspace.id},${eu.id},${String(b.purpose || "DigiLocker document access")},${json(scopes)},${new Date(Date.now() + 1800000)})`
        );
        await audit(c, "connect_link.created", { endUserId: eu.id });
        res
          .status(201)
          .set("Cache-Control", "no-store")
          .json({
            link: `/connect/${raw}`,
            expiresAt: new Date(Date.now() + 1800000).toISOString(),
          });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/connect-links/:token", async (req, res, next) => {
    try {
      const row = (
        await dbRows(
          sql`SELECT l.*,e.display_name FROM gopura_connect_links l JOIN gopura_end_users e ON e.id=l.end_user_id WHERE l.token_hash=${sha256(req.params.token)} AND l.expires_at>NOW() AND l.used_at IS NULL LIMIT 1`
        )
      )[0];
      if (!row)
        return fail(
          res,
          404,
          "not_found",
          "Connect link is invalid or expired"
        );
      res.json({
        item: {
          appName: "Gopura workspace",
          purpose: row.purpose,
          documents: [
            { id: "pan-card", name: "PAN card" },
            { id: "driving-licence", name: "Driving licence" },
            { id: "vehicle-registration", name: "Vehicle registration" },
            { id: "class-12-marksheet", name: "Class 12 marksheet" },
          ],
          scopes: safeJson(row.scopes) ?? [],
        },
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/connect-links/:token/consent", async (req, res, next) => {
    try {
      const b = bodyObject(req),
        row = (
          await dbRows(
            sql`SELECT * FROM gopura_connect_links WHERE token_hash=${sha256(req.params.token)} AND expires_at>NOW() AND used_at IS NULL LIMIT 1`
          )
        )[0];
      if (!row)
        return fail(
          res,
          404,
          "not_found",
          "Connect link is invalid or expired"
        );
      if (!b.approved)
        return fail(res, 400, "access_denied", "Consent was not approved");
      await dbRun(
        sql`UPDATE gopura_end_users SET consented=1,consent_purpose=${row.purpose},revoked_at=NULL WHERE id=${row.end_user_id} AND workspace_id=${row.workspace_id}`
      );
      await dbRun(
        sql`UPDATE gopura_connect_links SET used_at=NOW() WHERE id=${row.id}`
      );
      res.json({ ok: true, consented: true });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/logs", requireAuth, async (req: GReq, res, next) => {
    try {
      const c = req.gopura!,
        limit = Math.min(Number(req.query.limit || 100), 100),
        tool = String(req.query.tool || "");
      const rows = tool
        ? await dbRows(
            sql`SELECT * FROM gopura_calls WHERE workspace_id=${c.workspace.id} AND tool_name=${tool} ORDER BY id DESC LIMIT ${limit}`
          )
        : await dbRows(
            sql`SELECT * FROM gopura_calls WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT ${limit}`
          );
      res.json({
        items: rows.map(r =>
          c.role === "analyst"
            ? { ...r, redacted_input: undefined, redacted_output: undefined }
            : r
        ),
      });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/logs/:id", requireAuth, async (req: GReq, res, next) => {
    try {
      const r = (
        await dbRows(
          sql`SELECT * FROM gopura_calls WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        )
      )[0];
      if (!r) return fail(res, 404, "not_found", "Log not found");
      if (req.gopura!.role === "analyst") {
        r.redacted_input = undefined;
        r.redacted_output = undefined;
      }
      res.json({
        item: r,
        stages: [
          { stage: "authenticate", durationMs: 1, result: "ok" },
          { stage: "authorise", durationMs: 1, result: "ok" },
          { stage: "validate", durationMs: 1, result: "ok" },
          { stage: "connector", durationMs: r.latency_ms, result: r.outcome },
        ],
      });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/playground",
    requireAuth,
    allow("owner", "admin", "developer"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          r = await executeTool(
            c,
            String(b.tool || ""),
            b.input ?? {},
            "playground",
            undefined,
            id(b.toolsetId) || null
          );
        res.status(r.status).json(r.body);
      } catch (e) {
        next(e);
      }
    }
  );
  app.post("/api/v1/tools/:tool/call", async (req, res, next) => {
    try {
      const raw = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7)
        : "";
      const k = (
        await dbRows(
          sql`SELECT * FROM gopura_keys WHERE key_hash=${sha256(raw)} LIMIT 1`
        )
      )[0];
      if (!k) return fail(res, 401, "unauthorised", "Gateway key required");
      const rows = await dbRows(
        sql`SELECT u.*,w.id workspace_id,w.name workspace_name,w.plan,w.quota FROM gopura_users u JOIN gopura_memberships m ON m.user_id=u.id JOIN gopura_workspaces w ON w.id=m.workspace_id WHERE w.id=${k.workspace_id} LIMIT 1`
      );
      if (!rows[0])
        return fail(res, 401, "unauthorised", "Workspace is unavailable");
      const ctx: Ctx = {
        user: rows[0],
        workspace: {
          id: rows[0].workspace_id,
          name: rows[0].workspace_name,
          plan: rows[0].plan,
          quota: rows[0].quota,
        },
        role: "agent",
        workspaces: [],
      };
      const r = await executeTool(
        ctx,
        req.params.tool,
        bodyObject(req).input ?? bodyObject(req),
        "rest",
        k,
        k.toolset_id
      );
      res.status(r.status).json(r.body);
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/v1/usage", requireAuth, async (req: GReq, res, next) => {
    try {
      const c = req.gopura!;
      const rows = await dbRows(
        sql`SELECT DATE(created_at) day,COUNT(*) calls,SUM(units) units,SUM(outcome<>'ok') errors FROM gopura_calls WHERE workspace_id=${c.workspace.id} AND created_at>=DATE_SUB(CURDATE(),INTERVAL 44 DAY) GROUP BY DATE(created_at) ORDER BY day`
      );
      res.json({
        chart: rows,
        days: 45,
        quota: {
          used: Number(rows.reduce((a, r) => a + Number(r.units || 0), 0)),
          limit: c.workspace.quota,
        },
      });
    } catch (e) {
      next(e);
    }
  });
  app.get(
    "/api/v1/statements/:format",
    requireAuth,
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          rows = await dbRows<{
            tool_name: string;
            calls: number;
            units: number;
          }>(
            sql`SELECT tool_name,COUNT(*) calls,SUM(units) units FROM gopura_calls WHERE workspace_id=${c.workspace.id} GROUP BY tool_name ORDER BY tool_name`
          );
        if (req.params.format === "csv") {
          const csv = [
            "tool, calls, units",
            ...rows.map(
              r =>
                `="${String(r.tool_name).replace(/[",\n]/g, " ")}",${r.calls},${r.units}`
            ),
            "Usage statement: no payment collected",
          ].join("\n");
          return res
            .type("text/csv")
            .set(
              "Content-Disposition",
              'attachment; filename="gopura-statement.csv"'
            )
            .send(csv);
        }
        if (req.params.format === "pdf") {
          const pdf = await renderStatementPdf(rows, c.workspace.name);
          return res
            .type("application/pdf")
            .set(
              "Content-Disposition",
              'attachment; filename="gopura-statement.pdf"'
            )
            .send(pdf);
        }
        res.json({
          items: rows,
          message: "Usage statement: no payment collected",
        });
      } catch (e) {
        next(e);
      }
    }
  );
  for (const [path, table] of [
    ["alerts", "gopura_alerts"],
    ["notifications", "gopura_notifications"],
    ["audit", "gopura_audit"],
  ] as const)
    app.get(`/api/v1/${path}`, requireAuth, async (req: GReq, res, next) => {
      try {
        res.json({ items: await listResource(table, req.gopura!) });
      } catch (e) {
        next(e);
      }
    });
  app.post(
    "/api/v1/alerts",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req);
        await dbRun(
          sql`INSERT INTO gopura_alerts(workspace_id,kind,message,status) VALUES(${c.workspace.id},${String(b.kind || "custom")},${String(b.message || "Alert")},${String(b.status || "open")})`
        );
        res.status(201).json({
          item: (
            await dbRows(
              sql`SELECT * FROM gopura_alerts WHERE workspace_id=${c.workspace.id} ORDER BY id DESC LIMIT 1`
            )
          )[0],
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/alerts/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`UPDATE gopura_alerts SET status=${String(bodyObject(req).status || "open")} WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );
  app.delete(
    "/api/v1/alerts/:id",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`DELETE FROM gopura_alerts WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        );
        res.status(204).end();
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/notifications/:id/read",
    requireAuth,
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`UPDATE gopura_notifications SET read_at=NOW() WHERE id=${id(req.params.id)} AND workspace_id=${req.gopura!.workspace.id}`
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/settings", requireAuth, async (req: GReq, res, next) => {
    try {
      const r = (
        await dbRows(
          sql`SELECT settings FROM gopura_settings WHERE workspace_id=${req.gopura!.workspace.id}`
        )
      )[0];
      res.json({ settings: safeJson(r?.settings) ?? {} });
    } catch (e) {
      next(e);
    }
  });
  app.patch(
    "/api/v1/settings",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!;
        await dbRun(
          sql`INSERT INTO gopura_settings(workspace_id,settings) VALUES(${c.workspace.id},${json(bodyObject(req))}) ON DUPLICATE KEY UPDATE settings=${json(bodyObject(req))}`
        );
        await audit(c, "settings.updated");
        res.json({ settings: bodyObject(req) });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/team", requireAuth, async (req: GReq, res, next) => {
    try {
      const rows = await dbRows(
        sql`SELECT u.id,u.email,u.name,m.role FROM gopura_users u JOIN gopura_memberships m ON m.user_id=u.id WHERE m.workspace_id=${req.gopura!.workspace.id}`
      );
      res.json({ items: rows });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/team/invite",
    requireAuth,
    allow("owner", "admin"),
    async (req: GReq, res, next) => {
      try {
        const c = req.gopura!,
          b = bodyObject(req),
          email = String(b.email || "")
            .toLowerCase()
            .trim(),
          role = String(b.role || "developer");
        if (
          !/^\S+@\S+\.\S+$/.test(email) ||
          !["admin", "developer", "analyst"].includes(role)
        )
          return fail(
            res,
            400,
            "invalid_input",
            "Valid email and role are required"
          );
        const raw = crypto.randomBytes(24).toString("base64url");
        await dbRun(
          sql`INSERT INTO gopura_invites(token_hash,workspace_id,email,role,expires_at) VALUES(${sha256(raw)},${c.workspace.id},${email},${role},${new Date(Date.now() + 7 * 86400000)})`
        );
        await dbRun(
          sql`INSERT INTO gopura_notifications(workspace_id,message) VALUES(${c.workspace.id},${"An invitation was created for " + email + "."})`
        );
        res.status(201).json({ ok: true, demoLink: `/invite/${raw}` });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/invites/:token", async (req, res, next) => {
    try {
      const row = (
        await dbRows(
          sql`SELECT i.*,w.name workspace_name FROM gopura_invites i JOIN gopura_workspaces w ON w.id=i.workspace_id WHERE i.token_hash=${sha256(req.params.token)} AND i.expires_at>NOW() AND i.accepted_at IS NULL LIMIT 1`
        )
      )[0];
      if (!row)
        return fail(res, 404, "not_found", "Invite is invalid or expired");
      res.json({
        item: {
          workspaceName: row.workspace_name,
          email: row.email,
          role: row.role,
        },
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/invites/:token/accept", async (req, res, next) => {
    try {
      const row = (
        await dbRows(
          sql`SELECT * FROM gopura_invites WHERE token_hash=${sha256(req.params.token)} AND expires_at>NOW() AND accepted_at IS NULL LIMIT 1`
        )
      )[0];
      if (!row)
        return fail(res, 404, "not_found", "Invite is invalid or expired");
      const u = (
        await dbRows(
          sql`SELECT id FROM gopura_users WHERE email=${row.email} LIMIT 1`
        )
      )[0];
      if (!u)
        return fail(
          res,
          400,
          "invalid_request",
          "Create an account with the invited email first"
        );
      await dbRun(
        sql`INSERT INTO gopura_memberships(user_id,workspace_id,role) VALUES(${u.id},${row.workspace_id},${row.role}) ON DUPLICATE KEY UPDATE role=VALUES(role)`
      );
      await dbRun(
        sql`UPDATE gopura_invites SET accepted_at=NOW() WHERE id=${row.id}`
      );
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/settings/reset-demo",
    requireAuth,
    allow("owner"),
    async (req: GReq, res, next) => {
      try {
        await dbRun(
          sql`DELETE FROM gopura_calls WHERE workspace_id=${req.gopura!.workspace.id}`
        );
        await dbRun(
          sql`DELETE FROM gopura_cache_entries WHERE workspace_id=${req.gopura!.workspace.id}`
        );
        await audit(req.gopura!, "demo.reset");
        res.json({
          ok: true,
          message: "Demo calls and cache reset for this workspace",
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/videos", async (_req, res, next) => {
    try {
      const items = await dbRows(
        sql`SELECT id,kind,chapter,mp4_path,webm_path,poster_path,captions_path,chapters_path,duration_s,app_version,sync_passed FROM gopura_videos ORDER BY id`
      );
      res.json({
        items,
        film: items.find(item => item.kind === "product-film") ?? null,
      });
    } catch (e) {
      next(e);
    }
  });
  const platformOnly = (req: GReq, res: Response, next: NextFunction) => {
    if (req.gopura?.role !== "platform_admin")
      return fail(res, 403, "forbidden", "Platform admin access required");
    next();
  };
  app.get(
    "/api/v1/admin/workspaces",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          items: await dbRows(
            sql`SELECT id,slug,name,plan,quota,created_at FROM gopura_workspaces ORDER BY id`
          ),
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/admin/plans", requireAuth, platformOnly, (_req, res) =>
    res.json({
      items: [
        {
          id: "Free",
          monthlyUnits: 10000,
          requestsPerMinute: 60,
          maxKeys: 1,
          maxToolsets: 1,
        },
        {
          id: "Builder",
          monthlyUnits: 100000,
          requestsPerMinute: 120,
          maxKeys: 10,
          maxToolsets: 10,
        },
        {
          id: "Scale",
          monthlyUnits: 1000000,
          requestsPerMinute: 600,
          maxKeys: 100,
          maxToolsets: 100,
        },
      ],
    })
  );
  app.patch(
    "/api/v1/admin/plans/:workspaceId",
    requireAuth,
    platformOnly,
    async (req, res, next) => {
      try {
        const plan = String(bodyObject(req).plan || "Builder"),
          quotas: { [key: string]: number } = {
            Free: 10000,
            Builder: 100000,
            Scale: 1000000,
          };
        if (!quotas[plan])
          return fail(res, 400, "invalid_input", "Unknown plan");
        await dbRun(
          sql`UPDATE gopura_workspaces SET plan=${plan},quota=${quotas[plan]} WHERE id=${id(req.params.workspaceId)}`
        );
        res.json({ ok: true, plan, quota: quotas[plan] });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get("/api/v1/admin/connectors", requireAuth, platformOnly, (_req, res) =>
    res.json({
      items: Array.from(
        new Map(
          CATALOG.map(tool => [
            tool.connector,
            {
              connector: tool.connector,
              mode: tool.mode,
              tools: CATALOG.filter(
                item => item.connector === tool.connector
              ).map(item => item.name),
            },
          ])
        ).values()
      ),
    })
  );
  app.get("/api/v1/admin/datasets", requireAuth, platformOnly, (_req, res) =>
    res.json({
      items: [
        {
          name: "GST state codes and checksum rules",
          mode: "open_data",
          ...DATASET_VERSIONS.GST,
        },
        {
          name: "GeoNames India postal source",
          mode: "open_data",
          ...openDataDatasetInfo.pincode,
          rows: openDataDatasetInfo.pincode.count,
        },
        {
          name: "Razorpay RBI-derived IFSC source",
          mode: "open_data",
          ...openDataDatasetInfo.ifsc,
          rows: openDataDatasetInfo.ifsc.count,
        },
        {
          name: "HSN/SAC sample",
          mode: "open_data",
          ...DATASET_VERSIONS.HSN,
          rows: Object.keys(SAMPLE_OPEN_DATA.hsn).length,
        },
      ],
    })
  );
  app.get(
    "/api/v1/admin/chaos",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          items: await dbRows(
            sql`SELECT r.*,s.state circuit_state,s.failure_count,s.opened_at,s.last_error,s.last_latency_ms FROM gopura_chaos_rules r LEFT JOIN gopura_circuit_states s ON s.connector=r.connector ORDER BY r.connector`
          ),
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.patch(
    "/api/v1/admin/chaos/:connector",
    requireAuth,
    platformOnly,
    async (req, res, next) => {
      try {
        const parsed = z
          .object({
            latencyMs: z.coerce.number().int().min(0).max(3000).default(0),
            errorRate: z.coerce.number().min(0).max(1).default(0),
            untilAt: z.string().datetime().nullable().optional(),
          })
          .safeParse(bodyObject(req));
        if (!parsed.success)
          return fail(
            res,
            400,
            "invalid_input",
            "Invalid chaos rule",
            parsed.error.flatten().fieldErrors
          );
        const b = parsed.data,
          existing = (
            await dbRows(
              sql`SELECT id FROM gopura_chaos_rules WHERE connector=${req.params.connector} ORDER BY id DESC LIMIT 1`
            )
          )[0];
        if (existing)
          await dbRun(
            sql`UPDATE gopura_chaos_rules SET latency_ms=${b.latencyMs},error_rate=${b.errorRate},until_at=${b.untilAt ? new Date(b.untilAt) : null} WHERE id=${existing.id}`
          );
        else
          await dbRun(
            sql`INSERT INTO gopura_chaos_rules(connector,latency_ms,error_rate,until_at) VALUES(${req.params.connector},${b.latencyMs},${b.errorRate},${b.untilAt ? new Date(b.untilAt) : null})`
          );
        res.json({
          ok: true,
          connector: req.params.connector,
          latencyMs: b.latencyMs,
          errorRate: b.errorRate,
          untilAt: b.untilAt ?? null,
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get(
    "/api/v1/admin/users",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          items: await dbRows(
            sql`SELECT id,email,name,role AS platform_role,failed_logins,locked_until,created_at FROM gopura_users ORDER BY id LIMIT 500`
          ),
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get(
    "/api/v1/admin/watermark",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          required: true,
          credit: CREDIT.line,
          contact: CREDIT.contact,
          editable: false,
          filmRecords: Number(
            (
              await dbRows<{ n: number }>(
                sql`SELECT COUNT(*) n FROM gopura_videos`
              )
            )[0]?.n || 0
          ),
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get(
    "/api/v1/admin/system",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          node: process.version,
          mcpSdk: "2.4.0",
          protocol: "2026-07-28",
          datasets: openDataDatasetInfo,
          vaultKeyVersions: await dbRows(
            sql`SELECT workspace_id,key_version,kek_version,created_at FROM gopura_data_keys`
          ),
          latency: (
            await dbRows(
              sql`SELECT COUNT(*) calls,AVG(latency_ms) average_ms,MAX(latency_ms) maximum_ms FROM gopura_calls WHERE created_at>=DATE_SUB(NOW(),INTERVAL 1 HOUR)`
            )
          )[0],
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.get(
    "/api/v1/admin/jobs",
    requireAuth,
    platformOnly,
    async (_req, res, next) => {
      try {
        res.json({
          items: await dbRows(
            sql`SELECT id,job_name,status,started_at,finished_at,error_message,created_at FROM gopura_job_runs ORDER BY id DESC LIMIT 100`
          ),
        });
      } catch (e) {
        next(e);
      }
    }
  );
  app.post(
    "/api/v1/admin/jobs/:job/run",
    requireAuth,
    platformOnly,
    async (req, res, next) => {
      try {
        const job = String(req.params.job) as
          | "payload_retention"
          | "cache_cleanup"
          | "integrity_check"
          | "rate_window_cleanup";
        if (
          ![
            "payload_retention",
            "cache_cleanup",
            "integrity_check",
            "rate_window_cleanup",
          ].includes(job)
        )
          return fail(res, 400, "invalid_input", "Unknown job");
        await runGopuraJob(job);
        res.status(202).json({ accepted: true, job });
      } catch (e) {
        next(e);
      }
    }
  );
  const origin = (req: Request) => `${req.protocol}://${req.get("host")}`;
  const tokenDigest = (value: string) =>
    crypto.createHash("sha256").update(value).digest("base64url");
  const queryString = (value: unknown) =>
    Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
  async function oauthClient(clientId: string) {
    return (
      await dbRows(
        sql`SELECT * FROM gopura_oauth_clients WHERE client_id=${clientId} LIMIT 1`
      )
    )[0];
  }
  async function createOAuthCode(
    req: Request,
    ctx: Ctx,
    params: Record<string, unknown>
  ) {
    const clientId = String(params.client_id || ""),
      redirectUri = String(params.redirect_uri || ""),
      challenge = String(params.code_challenge || ""),
      resource = String(params.resource || `${origin(req)}/mcp`),
      scope = String(params.scope || "tools:read");
    const client = await oauthClient(clientId);
    if (!client)
      return {
        error: "invalid_client",
        message: "OAuth client is not registered",
      };
    const redirects = safeJson(client.redirect_uris) ?? [];
    if (!Array.isArray(redirects) || !redirects.includes(redirectUri))
      return {
        error: "invalid_request",
        message: "redirect_uri is not registered",
      };
    if (!/^[-_A-Za-z0-9]{43}$/.test(challenge))
      return {
        error: "invalid_request",
        message: "PKCE S256 code_challenge is required",
      };
    const toolset = await dbRows(
      sql`SELECT id,slug FROM gopura_toolsets WHERE workspace_id=${ctx.workspace.id} AND (${params.toolset_id ? sql`id=${id(params.toolset_id)}` : sql`slug=${String(params.toolset || "invoice-checker")}`}) LIMIT 1`
    );
    if (!toolset[0])
      return { error: "invalid_request", message: "Toolset is unavailable" };
    const raw = crypto.randomBytes(32).toString("base64url");
    await dbRun(
      sql`INSERT INTO gopura_oauth_codes(code_hash,client_id,user_id,workspace_id,toolset_id,redirect_uri,code_challenge,resource,scope,expires_at) VALUES(${sha256(raw)},${clientId},${ctx.user.id},${ctx.workspace.id},${toolset[0].id},${redirectUri},${challenge},${resource},${scope},${new Date(Date.now() + 300000)})`
    );
    return { code: raw, redirect_uri: redirectUri, toolset: toolset[0].slug };
  }
  app.get("/.well-known/oauth-protected-resource", (_req, res) =>
    res.json({
      resource: `${origin(_req)}/mcp`,
      authorization_servers: [`${origin(_req)}`],
      scopes_supported: ["tools:read", "tools:write"],
    })
  );
  app.get("/.well-known/oauth-authorization-server", (_req, res) =>
    res.json({
      issuer: origin(_req),
      authorization_endpoint: `${origin(_req)}/oauth/authorize`,
      token_endpoint: `${origin(_req)}/oauth/token`,
      registration_endpoint: `${origin(_req)}/oauth/register`,
      code_challenge_methods_supported: ["S256"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      response_types_supported: ["code"],
      token_endpoint_auth_methods_supported: ["none"],
    })
  );
  app.post("/oauth/register", async (req, res, next) => {
    try {
      const b = bodyObject(req),
        uris = Array.isArray(b.redirect_uris)
          ? b.redirect_uris.map(String)
          : [];
      if (
        !uris.length ||
        uris.some((uri: string) => {
          try {
            const u = new URL(uri);
            return (
              u.protocol !== "https:" &&
              u.hostname !== "localhost" &&
              u.hostname !== "127.0.0.1"
            );
          } catch {
            return true;
          }
        })
      )
        return fail(
          res,
          400,
          "invalid_client_metadata",
          "HTTPS redirect URIs are required (localhost is allowed for development)"
        );
      const clientId = `gpr_client_${crypto.randomBytes(16).toString("base64url")}`;
      await dbRun(
        sql`INSERT INTO gopura_oauth_clients(client_id,client_name,redirect_uris) VALUES(${clientId},${String(b.client_name || "MCP client")},${json(uris)})`
      );
      res.status(201).json({
        client_id: clientId,
        client_name: String(b.client_name || "MCP client"),
        redirect_uris: uris,
        token_endpoint_auth_method: "none",
      });
    } catch (e) {
      next(e);
    }
  });
  const oauthAuthorize = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const ctx = await authContext(req);
      if (!ctx)
        return fail(
          res,
          401,
          "unauthorised",
          "Sign in to approve an MCP client"
        );
      const q = req.method === "GET" ? req.query : bodyObject(req);
      const client = await oauthClient(String(q.client_id || ""));
      if (!client)
        return fail(
          res,
          400,
          "invalid_client",
          "OAuth client is not registered"
        );
      const toolset = await dbRows(
        sql`SELECT id,name,slug FROM gopura_toolsets WHERE workspace_id=${ctx.workspace.id} AND slug=${String(q.toolset || "invoice-checker")} LIMIT 1`
      );
      if (req.method === "GET")
        return res.json({
          item: {
            client_name: client.client_name,
            client_id: client.client_id,
            toolset: toolset[0]?.name ?? "Invoice checker",
            scopes: String(q.scope || "tools:read").split(" "),
            redirect_uri: String(q.redirect_uri || ""),
            resource: String(q.resource || `${origin(req)}/mcp`),
          },
        });
      if (!q.approved)
        return fail(res, 400, "access_denied", "Consent was not approved");
      const issued = await createOAuthCode(req, ctx, q);
      if ("error" in issued)
        return fail(res, 400, String(issued.error), String(issued.message));
      res.json({
        redirect_uri: `${issued.redirect_uri}?${new URLSearchParams({ code: issued.code, state: String(q.state || "") }).toString()}`,
      });
    } catch (e) {
      next(e);
    }
  };
  app.get("/oauth/authorize", oauthAuthorize);
  app.post("/oauth/authorize", oauthAuthorize);
  app.get("/api/v1/oauth/authorize", oauthAuthorize);
  app.post("/api/v1/oauth/authorize", oauthAuthorize);
  app.post(
    "/api/v1/oauth/consent",
    requireAuth,
    async (req: GReq, res, next) => {
      try {
        const result = await createOAuthCode(req, req.gopura!, bodyObject(req));
        if ("error" in result)
          return fail(res, 400, String(result.error), String(result.message));
        res.set("Cache-Control", "no-store").json(result);
      } catch (e) {
        next(e);
      }
    }
  );
  app.post("/oauth/token", async (req, res, next) => {
    try {
      const b = bodyObject(req),
        grant = String(b.grant_type || "");
      if (grant === "authorization_code") {
        const raw = String(b.code || ""),
          row = (
            await dbRows(
              sql`SELECT * FROM gopura_oauth_codes WHERE code_hash=${sha256(raw)} AND used_at IS NULL AND expires_at>NOW() LIMIT 1`
            )
          )[0];
        if (!row || row.client_id !== String(b.client_id || ""))
          return fail(
            res,
            400,
            "invalid_grant",
            "Authorization code is invalid or expired"
          );
        const verifier = String(b.code_verifier || "");
        if (tokenDigest(verifier) !== row.code_challenge)
          return fail(res, 400, "invalid_grant", "PKCE verification failed");
        if (String(b.redirect_uri || "") !== row.redirect_uri)
          return fail(res, 400, "invalid_grant", "redirect_uri mismatch");
        await dbRun(
          sql`UPDATE gopura_oauth_codes SET used_at=NOW() WHERE id=${row.id}`
        );
        const access = crypto.randomBytes(32).toString("base64url"),
          refresh = crypto.randomBytes(48).toString("base64url");
        await dbRun(
          sql`INSERT INTO gopura_oauth_tokens(access_hash,refresh_hash,client_id,user_id,workspace_id,toolset_id,resource,scope,expires_at,refresh_expires_at) VALUES(${tokenDigest(access)},${tokenDigest(refresh)},${row.client_id},${row.user_id},${row.workspace_id},${row.toolset_id},${row.resource},${row.scope},${new Date(Date.now() + 3600000)},${new Date(Date.now() + 30 * 86400000)})`
        );
        return res.set("Cache-Control", "no-store").json({
          access_token: access,
          token_type: "Bearer",
          expires_in: 3600,
          refresh_token: refresh,
          scope: row.scope,
        });
      }
      if (grant === "refresh_token") {
        const raw = String(b.refresh_token || ""),
          row = (
            await dbRows(
              sql`SELECT * FROM gopura_oauth_tokens WHERE refresh_hash=${tokenDigest(raw)} AND revoked_at IS NULL AND refresh_expires_at>NOW() LIMIT 1`
            )
          )[0];
        if (!row)
          return fail(
            res,
            400,
            "invalid_grant",
            "Refresh token is invalid or expired"
          );
        await dbRun(
          sql`UPDATE gopura_oauth_tokens SET revoked_at=NOW() WHERE id=${row.id}`
        );
        const access = crypto.randomBytes(32).toString("base64url"),
          refresh = crypto.randomBytes(48).toString("base64url");
        await dbRun(
          sql`INSERT INTO gopura_oauth_tokens(access_hash,refresh_hash,client_id,user_id,workspace_id,toolset_id,resource,scope,expires_at,refresh_expires_at,rotated_from) VALUES(${tokenDigest(access)},${tokenDigest(refresh)},${row.client_id},${row.user_id},${row.workspace_id},${row.toolset_id},${row.resource},${row.scope},${new Date(Date.now() + 3600000)},${new Date(Date.now() + 30 * 86400000)},${row.id})`
        );
        return res.set("Cache-Control", "no-store").json({
          access_token: access,
          token_type: "Bearer",
          expires_in: 3600,
          refresh_token: refresh,
          scope: row.scope,
        });
      }
      return fail(
        res,
        400,
        "unsupported_grant_type",
        "Use authorization_code or refresh_token"
      );
    } catch (e) {
      next(e);
    }
  });
  async function agentContext(
    req: Request,
    slug?: string
  ): Promise<{ ctx: Ctx; key?: Row; toolsetId: number } | undefined> {
    const raw = req.headers.authorization?.startsWith("Bearer ")
      ? String(req.headers.authorization).slice(7)
      : "";
    if (!raw) return;
    const key = (
      await dbRows(
        sql`SELECT * FROM gopura_keys WHERE key_hash=${sha256(raw)} AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>NOW()) LIMIT 1`
      )
    )[0];
    if (key) {
      const rows = await dbRows(
        sql`SELECT u.*,w.id workspace_id,w.name workspace_name,w.plan,w.quota FROM gopura_users u JOIN gopura_memberships m ON m.user_id=u.id JOIN gopura_workspaces w ON w.id=m.workspace_id WHERE w.id=${key.workspace_id} LIMIT 1`
      );
      if (!rows[0]) return;
      const ts = (
        await dbRows(
          sql`SELECT id,slug FROM gopura_toolsets WHERE id=${key.toolset_id} AND workspace_id=${key.workspace_id} LIMIT 1`
        )
      )[0];
      if (!ts || (slug && ts.slug !== slug)) return;
      return {
        ctx: {
          user: rows[0],
          workspace: {
            id: rows[0].workspace_id,
            name: rows[0].workspace_name,
            plan: rows[0].plan,
            quota: rows[0].quota,
          },
          role: "agent",
          workspaces: [],
        },
        key,
        toolsetId: ts.id,
      };
    }
    const token = (
      await dbRows(
        sql`SELECT * FROM gopura_oauth_tokens WHERE access_hash=${tokenDigest(raw)} AND revoked_at IS NULL AND expires_at>NOW() LIMIT 1`
      )
    )[0];
    if (!token) return;
    const resource = String(token.resource || "");
    if (
      !resource.endsWith(req.path) ||
      (!req.path.startsWith("/mcp") && !resource.endsWith("/mcp"))
    )
      return;
    const rows = await dbRows(
      sql`SELECT u.*,w.id workspace_id,w.name workspace_name,w.plan,w.quota FROM gopura_users u JOIN gopura_workspaces w ON w.id=${token.workspace_id} WHERE u.id=${token.user_id} LIMIT 1`
    );
    const ts = (
      await dbRows(
        sql`SELECT id,slug FROM gopura_toolsets WHERE id=${token.toolset_id} AND workspace_id=${token.workspace_id} LIMIT 1`
      )
    )[0];
    if (!rows[0] || !ts || (slug && ts.slug !== slug)) return;
    return {
      ctx: {
        user: rows[0],
        workspace: {
          id: rows[0].workspace_id,
          name: rows[0].workspace_name,
          plan: rows[0].plan,
          quota: rows[0].quota,
        },
        role: "agent",
        workspaces: [],
      },
      key: { ...token, toolset_id: ts.id, environment: "test" },
      toolsetId: ts.id,
    };
  }
  async function mcpHandler(
    req: Request,
    res: Response,
    next: NextFunction,
    slug?: string
  ) {
    try {
      const agent = await agentContext(req, slug);
      if (!agent) {
        res.set(
          "WWW-Authenticate",
          `Bearer resource_metadata="${origin(req)}/.well-known/oauth-protected-resource"`
        );
        return fail(
          res,
          401,
          "unauthorised",
          "A valid gateway key or OAuth token is required"
        );
      }
      const version = String(
        req.headers["mcp-protocol-version"] || "2026-07-28"
      );
      if (version !== "2026-07-28")
        return fail(
          res,
          400,
          "unsupported_protocol_version",
          "MCP-Protocol-Version 2026-07-28 is required"
        );
      const server = new McpServer(
        {
          name: `gopura-${slug ?? "gateway"}`,
          version: "2.0.0",
        },
        { supportedProtocolVersions: ["2026-07-28"] }
      );
      const ts = (
        await dbRows(
          sql`SELECT tool_names FROM gopura_toolsets WHERE id=${agent.toolsetId} AND workspace_id=${agent.ctx.workspace.id} LIMIT 1`
        )
      )[0];
      const names = safeJson(ts?.tool_names) ?? [];
      for (const name of names) {
        const tool = CATALOG_BY_NAME.get(String(name));
        if (!tool) continue;
        server.registerTool(
          tool.name,
          {
            description: tool.description,
            inputSchema: tool.input as any,
            outputSchema: tool.output as any,
            annotations: {
              readOnlyHint: !tool.write,
              destructiveHint: tool.write,
              idempotentHint: !tool.write,
              openWorldHint: tool.mode !== "open_data",
            },
          },
          async (args: any): Promise<any> => {
            const result = await executeTool(
              agent.ctx,
              tool.name,
              args,
              "mcp",
              agent.key,
              agent.toolsetId
            );
            if (result.status >= 400)
              return {
                isError: true,
                content: [
                  { type: "text" as const, text: JSON.stringify(result.body) },
                ],
              };
            const data = (result.body as Row).data;
            return {
              content: [{ type: "text" as const, text: JSON.stringify(data) }],
              structuredContent: data,
            };
          }
        );
      }
      const handler = createMcpHandler(() => server, {
        legacy: "reject",
        maxRequestBodySize: 256 * 1024,
      });
      try {
        await toNodeHandler(handler, { maxRequestBodySize: 256 * 1024 })(
          req,
          res,
          req.body
        );
      } finally {
        await handler.close();
      }
    } catch (e) {
      next(e);
    }
  }
  app.all("/mcp", async (req, res, next) => mcpHandler(req, res, next));
  app.all("/mcp/t/:slug", async (req, res, next) =>
    mcpHandler(req, res, next, String(req.params.slug))
  );
  app.get("/mcp/discover", async (req, res, next) => {
    try {
      const agent = await agentContext(req);
      if (!agent)
        return fail(
          res,
          401,
          "unauthorised",
          "A valid gateway key or OAuth token is required"
        );
      const ts = (
        await dbRows(
          sql`SELECT tool_names FROM gopura_toolsets WHERE id=${agent.toolsetId}`
        )
      )[0];
      const names = safeJson(ts?.tool_names) ?? [];
      res.json({
        protocolVersion: "2026-07-28",
        tools: names
          .map((name: string) => catalogPublic().find(t => t.name === name))
          .filter(Boolean),
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/v1/try", async (req, res, next) => {
    try {
      const ip = req.ip || "unknown",
        hit = tryHits.get(ip) || { at: Date.now(), count: 0 };
      if (Date.now() - hit.at > 60000) {
        hit.at = Date.now();
        hit.count = 0;
      }
      hit.count++;
      tryHits.set(ip, hit);
      if (hit.count > 20)
        return fail(res, 429, "rate_limited", "Try limit exceeded", {
          retry_after_s: 60,
        });
      const name = String(bodyObject(req).tool || "gst_validate_gstin"),
        tool = CATALOG_BY_NAME.get(name);
      if (!tool || tool.write || tool.mode !== "open_data")
        return fail(
          res,
          400,
          "invalid_input",
          "Only open-data validation tools are available publicly"
        );
      const anonymous = {
        user: { id: 0 },
        workspace: { id: 0, name: "Public try", quota: 1000 },
        role: "public",
        workspaces: [],
      };
      const r = await executeTool(
        anonymous,
        name,
        bodyObject(req).input ?? tool.example,
        "try"
      );
      res.status(r.status).json(r.body);
    } catch (e) {
      next(e);
    }
  });
  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error("[Gopura API]", error);
      if (!res.headersSent)
        fail(res, 500, "internal_error", "An unexpected server error occurred");
    }
  );
}
