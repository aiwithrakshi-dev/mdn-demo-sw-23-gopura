/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import crypto from "node:crypto";
import type {
  IncomingMessage,
  Server as HttpServer,
  ServerResponse,
} from "node:http";
import type { Duplex } from "node:stream";
import WebSocket, { WebSocketServer } from "ws";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";

export const BRIDGE_PROTOCOL_VERSION = 1;
export const BRIDGE_PATH = "/bridge";
export const BRIDGE_XML_LIMIT = 200 * 1024;
export const BRIDGE_OPERATIONS = [
  "companies",
  "ledgers",
  "balance",
  "vouchers",
  "stock",
] as const;
export type BridgeOperation = (typeof BRIDGE_OPERATIONS)[number];

type Row = Record<string, any>;
type Pending = {
  resolve: (value: string) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};
type BridgeConnection = {
  workspaceId: number;
  tokenId: number;
  connectionId: number;
  socket: WebSocket;
  pending: Map<string, Pending>;
  nonce: string;
  handshakeComplete: boolean;
};

const bridgeConnections = new Map<number, BridgeConnection>();
const bridgeTokenInput = z
  .object({ password: z.string().min(1).max(256) })
  .strict();
const bridgeMessageInput = z
  .object({
    type: z.string(),
    version: z.number().int(),
    correlationId: z.string().min(1).max(96).optional(),
  })
  .passthrough();
const operationInput = z
  .object({
    operation: z.enum(BRIDGE_OPERATIONS),
    payload: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();

const digest = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");
const tokenValue = () => `gpb_${crypto.randomBytes(32).toString("base64url")}`;
const randomId = () => crypto.randomUUID();

async function rows<T extends Row = Row>(
  query: ReturnType<typeof sql>
): Promise<T[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result: any = await db.execute(query);
  if (Array.isArray(result) && Array.isArray(result[0]))
    return result[0] as T[];
  return (result ?? []) as T[];
}
async function run(query: ReturnType<typeof sql>) {
  await rows(query);
}
async function insert(query: ReturnType<typeof sql>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result: any = await db.execute(query);
  const header = Array.isArray(result) ? result[0] : result;
  return Number(header?.insertId ?? header?.insert_id ?? 0);
}

/** Bridge tables are kept here so existing deployments upgrade without a separate migration step. */
export async function ensureBridgeSchema() {
  const db = await getDb();
  if (!db) return;
  await db.execute(
    sql.raw(`CREATE TABLE IF NOT EXISTS gopura_bridge_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    workspace_id INT NOT NULL,
    created_by INT NOT NULL,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    revoked_at TIMESTAMP NULL,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY bridge_token_workspace(workspace_id)
  )`)
  );
  await db.execute(
    sql.raw(`CREATE TABLE IF NOT EXISTS gopura_bridge_connections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    workspace_id INT NOT NULL,
    token_id INT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'offline',
    connected_at TIMESTAMP NULL,
    disconnected_at TIMESTAMP NULL,
    last_seen_at TIMESTAMP NULL,
    last_error VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY bridge_connection_workspace(workspace_id,updated_at)
  )`)
  );
}

export function parseBridgeToken(request: IncomingMessage): string | undefined {
  const header = request.headers.authorization;
  if (!header || !/^Bearer\s+/i.test(header)) return undefined;
  const value = header.replace(/^Bearer\s+/i, "").trim();
  return value || undefined;
}

export async function issueBridgeToken(
  workspaceId: number,
  userId: number
): Promise<{ id: number; token: string; createdAt: Date }> {
  await ensureBridgeSchema();
  const token = tokenValue();
  const createdAt = new Date();
  const id = await insert(
    sql`INSERT INTO gopura_bridge_tokens(workspace_id,created_by,token_hash) VALUES(${workspaceId},${userId},${digest(token)})`
  );
  return { id, token, createdAt };
}

export async function revokeBridgeToken(
  workspaceId: number,
  tokenId: number
): Promise<boolean> {
  await ensureBridgeSchema();
  const found = await rows(
    sql`SELECT id FROM gopura_bridge_tokens WHERE id=${tokenId} AND workspace_id=${workspaceId} LIMIT 1`
  );
  if (!found[0]) return false;
  await run(
    sql`UPDATE gopura_bridge_tokens SET revoked_at=NOW() WHERE id=${tokenId} AND workspace_id=${workspaceId}`
  );
  const connection = bridgeConnections.get(workspaceId);
  if (connection && connection.tokenId === tokenId)
    closeConnection(connection, 4003, "Bridge token revoked");
  return true;
}

export async function authenticateBridgeToken(token: string) {
  await ensureBridgeSchema();
  return (
    await rows(
      sql`SELECT id,workspace_id,created_by FROM gopura_bridge_tokens WHERE token_hash=${digest(token)} AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>NOW()) LIMIT 1`
    )
  )[0] as Row | undefined;
}

export async function getBridgeWorkspaceStatus(workspaceId: number) {
  const active = bridgeConnections.get(workspaceId);
  const row = (
    await rows(
      sql`SELECT id,status,connected_at,disconnected_at,last_seen_at,last_error,updated_at FROM gopura_bridge_connections WHERE workspace_id=${workspaceId} ORDER BY id DESC LIMIT 1`
    )
  )[0];
  return {
    status: active?.handshakeComplete
      ? "connected"
      : (row?.status ?? "offline"),
    connected: Boolean(active?.handshakeComplete),
    connectedAt: row?.connected_at ?? null,
    disconnectedAt: row?.disconnected_at ?? null,
    lastSeenAt: row?.last_seen_at ?? null,
    lastError: row?.last_error ?? null,
  };
}

export async function getBridgePublicStatus() {
  const current = Array.from(bridgeConnections.values()).filter(
    connection => connection.handshakeComplete
  ).length;
  const latest = (
    await rows(
      sql`SELECT status,last_seen_at,last_error,updated_at FROM gopura_bridge_connections ORDER BY updated_at DESC LIMIT 1`
    )
  )[0];
  return {
    status: current > 0 ? "connected" : (latest?.status ?? "offline"),
    connected: current > 0,
    activeConnections: current,
    lastSeenAt: latest?.last_seen_at ?? null,
    lastError: latest?.last_error ?? null,
  };
}

function closeSocket(socket: WebSocket, code: number, reason: string) {
  try {
    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    )
      socket.close(code, reason);
  } catch {
    /* socket already closed */
  }
}

function closeConnection(
  connection: BridgeConnection,
  code = 1000,
  reason = "Bridge offline"
) {
  for (const pending of connection.pending.values()) {
    clearTimeout(pending.timer);
    pending.reject(new Error(reason));
  }
  connection.pending.clear();
  closeSocket(connection.socket, code, reason);
  if (bridgeConnections.get(connection.workspaceId) === connection)
    bridgeConnections.delete(connection.workspaceId);
  void run(
    sql`UPDATE gopura_bridge_connections SET status='offline',disconnected_at=NOW(),last_error=${reason.slice(0, 255)},updated_at=NOW() WHERE id=${connection.connectionId}`
  ).catch(() => undefined);
}

async function markSeen(
  connection: BridgeConnection,
  status: "connected" | "offline",
  error?: string
) {
  await run(
    sql`UPDATE gopura_bridge_connections SET status=${status},last_seen_at=NOW(),last_error=${error?.slice(0, 255) ?? null},updated_at=NOW() WHERE id=${connection.connectionId}`
  );
}

function send(socket: WebSocket, message: Record<string, unknown>) {
  if (socket.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify(message));
}

function parseXmlAttributes(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of source.matchAll(
    /([A-Za-z][A-Za-z0-9_]*)\s*=\s*["']([^"']*)["']/g
  ))
    result[match[1]] = match[2];
  return result;
}
function numberValue(value: unknown) {
  const number = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(number) ? number : 0;
}

export function parseTallyXml(
  operation: BridgeOperation,
  xml: string,
  payload: Record<string, unknown> = {}
) {
  if (Buffer.byteLength(xml, "utf8") > BRIDGE_XML_LIMIT)
    throw new Error("Tally XML response exceeds 200KB");
  if (!/^\s*<\s*(?:ENVELOPE|TALLY|RESPONSE)\b/i.test(xml))
    throw new Error("Invalid Tally XML response");
  if (operation === "companies") {
    return {
      simulated: false,
      source: "Tally bridge",
      companies: Array.from(
        xml.matchAll(/<COMPANY\b([^>]*)\/?>(?:<\/COMPANY>)?/gi)
      ).map(match => {
        const attrs = parseXmlAttributes(match[1]);
        return {
          name: attrs.NAME ?? attrs.Name ?? "Unknown company",
          booksFrom: attrs.BOOKSFROM ?? attrs.BooksFrom ?? null,
          currency: attrs.CURRENCY ?? attrs.Currency ?? "INR",
        };
      }),
    };
  }
  if (operation === "ledgers") {
    return {
      simulated: false,
      source: "Tally bridge",
      company: String(payload.company ?? ""),
      ledgers: Array.from(
        xml.matchAll(/<LEDGER\b([^>]*)\/?>(?:<\/LEDGER>)?/gi)
      ).map(match => {
        const attrs = parseXmlAttributes(match[1]);
        return attrs.NAME ?? attrs.Name ?? "Unknown ledger";
      }),
    };
  }
  if (operation === "balance") {
    const match = xml.match(/<LEDGER\b([^>]*)\/?>(?:<\/LEDGER>)?/i);
    const attrs = parseXmlAttributes(match?.[1] ?? "");
    return {
      simulated: false,
      source: "Tally bridge",
      company: String(payload.company ?? ""),
      ledger: String(payload.ledger ?? attrs.NAME ?? ""),
      period: "current financial year",
      debit: numberValue(attrs.DEBIT),
      credit: numberValue(attrs.CREDIT),
      balance: numberValue(attrs.BALANCE),
      currency: attrs.CURRENCY ?? "INR",
    };
  }
  if (operation === "vouchers") {
    return {
      simulated: false,
      source: "Tally bridge",
      company: String(payload.company ?? ""),
      from: String(payload.from ?? ""),
      to: String(payload.to ?? ""),
      vouchers: Array.from(
        xml.matchAll(/<VOUCHER\b([^>]*)\/?>(?:<\/VOUCHER>)?/gi)
      ).map(match => {
        const attrs = parseXmlAttributes(match[1]);
        return {
          number: attrs.NUMBER ?? attrs.ID ?? "unknown",
          type: attrs.TYPE ?? "Unknown",
          amount: numberValue(attrs.AMOUNT),
        };
      }),
    };
  }
  return {
    simulated: false,
    source: "Tally bridge",
    company: String(payload.company ?? ""),
    items: Array.from(
      xml.matchAll(/<STOCKITEM\b([^>]*)\/?>(?:<\/STOCKITEM>)?/gi)
    ).map(match => {
      const attrs = parseXmlAttributes(match[1]);
      return {
        sku: attrs.SKU ?? attrs.ID ?? "unknown",
        name: attrs.NAME ?? "Unknown item",
        quantity: numberValue(attrs.QUANTITY),
        unit: attrs.UNIT ?? "units",
      };
    }),
  };
}

export function tallyOperation(
  toolName: string,
  input: Record<string, unknown>
):
  | { operation: BridgeOperation; payload: Record<string, unknown> }
  | undefined {
  const mapping: Record<string, BridgeOperation> = {
    tally_list_companies: "companies",
    tally_list_ledgers: "ledgers",
    tally_ledger_balance: "balance",
    tally_list_vouchers: "vouchers",
    tally_stock_summary: "stock",
  };
  const operation = mapping[toolName];
  return operation ? { operation, payload: { ...input } } : undefined;
}

export function isBridgeConnected(workspaceId: number) {
  return bridgeConnections.get(workspaceId)?.handshakeComplete === true;
}

export async function requestTallyBridge(
  workspaceId: number,
  operation: BridgeOperation,
  payload: Record<string, unknown>,
  timeoutMs = 8000
): Promise<string> {
  const request = operationInput.safeParse({ operation, payload });
  if (!request.success)
    throw new Error("Tally bridge operation is not allowlisted");
  const connection = bridgeConnections.get(workspaceId);
  if (!connection?.handshakeComplete)
    throw new Error("Tally bridge is offline");
  const token = await rows(
    sql`SELECT id FROM gopura_bridge_tokens WHERE id=${connection.tokenId} AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>NOW()) LIMIT 1`
  );
  if (!token[0]) {
    closeConnection(connection, 4003, "Bridge token revoked");
    throw new Error("Tally bridge token revoked");
  }
  const correlationId = randomId();
  return await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      connection.pending.delete(correlationId);
      reject(new Error("Tally bridge request timed out"));
    }, timeoutMs);
    connection.pending.set(correlationId, { resolve, reject, timer });
    send(connection.socket, {
      type: "bridge.request",
      version: BRIDGE_PROTOCOL_VERSION,
      correlationId,
      operation,
      payload,
    });
  });
}

function handleMessage(connection: BridgeConnection, value: unknown) {
  const parsed = bridgeMessageInput.safeParse(value);
  if (!parsed.success || parsed.data.version !== BRIDGE_PROTOCOL_VERSION) {
    closeConnection(connection, 1002, "Unsupported bridge protocol");
    return;
  }
  const message = parsed.data;
  if (message.type === "bridge.handshake_ack") {
    if (
      message.correlationId !== connection.nonce ||
      message.nonce !== connection.nonce
    ) {
      closeConnection(connection, 1008, "Handshake nonce mismatch");
      return;
    }
    connection.handshakeComplete = true;
    void markSeen(connection, "connected");
    send(connection.socket, {
      type: "bridge.ready",
      version: BRIDGE_PROTOCOL_VERSION,
      nonce: connection.nonce,
    });
    return;
  }
  if (!connection.handshakeComplete) {
    closeConnection(connection, 1008, "Handshake required");
    return;
  }
  void markSeen(connection, "connected");
  if (message.type === "bridge.response") {
    const correlationId = String(message.correlationId ?? "");
    const pending = connection.pending.get(correlationId);
    if (!pending) return;
    connection.pending.delete(correlationId);
    clearTimeout(pending.timer);
    if (message.ok !== true)
      pending.reject(
        new Error(String(message.error ?? "Tally bridge request failed"))
      );
    else if (
      typeof message.xml !== "string" ||
      Buffer.byteLength(message.xml, "utf8") > BRIDGE_XML_LIMIT
    )
      pending.reject(new Error("Tally XML response exceeds 200KB"));
    else pending.resolve(message.xml);
    return;
  }
  // The PC client is a responder only. It cannot initiate operations.
  if (message.type === "tally.request")
    closeConnection(
      connection,
      1008,
      "Bridge clients cannot initiate requests"
    );
}

function upgradeError(socket: Duplex, status: number, message: string) {
  if (socket.destroyed) return;
  socket.write(
    `HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`
  );
  socket.destroy();
}

export function registerGopuraBridge(server: HttpServer) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: BRIDGE_XML_LIMIT + 16 * 1024,
  });
  void ensureBridgeSchema().catch(error =>
    console.error(
      "[Gopura bridge] schema preparation failed:",
      error instanceof Error ? error.message : "unknown error"
    )
  );
  server.on("upgrade", async (request, socket, head) => {
    let pathname: string;
    try {
      pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    } catch {
      upgradeError(socket, 400, "Bad Request");
      return;
    }
    if (pathname !== BRIDGE_PATH) return;
    const rawToken = parseBridgeToken(request);
    const token = rawToken
      ? await authenticateBridgeToken(rawToken).catch(() => undefined)
      : undefined;
    if (!token) {
      upgradeError(socket, 401, "Unauthorized");
      return;
    }
    wss.handleUpgrade(request, socket, head, ws =>
      wss.emit("connection", ws, request, token)
    );
  });
  wss.on(
    "connection",
    (socket: WebSocket, _request: IncomingMessage, token: Row) => {
      void (async () => {
        const connectionId = await insert(
          sql`INSERT INTO gopura_bridge_connections(workspace_id,token_id,status,connected_at,last_seen_at) VALUES(${token.workspace_id},${token.id},'connecting',NOW(),NOW())`
        );
        const prior = bridgeConnections.get(Number(token.workspace_id));
        if (prior)
          closeConnection(prior, 4000, "Replaced by a newer bridge connection");
        const nonce = randomId();
        const connection: BridgeConnection = {
          workspaceId: Number(token.workspace_id),
          tokenId: Number(token.id),
          connectionId,
          socket,
          pending: new Map(),
          nonce,
          handshakeComplete: false,
        };
        bridgeConnections.set(connection.workspaceId, connection);
        socket.on("message", data => {
          try {
            handleMessage(connection, JSON.parse(String(data)));
          } catch {
            closeConnection(connection, 1007, "Invalid JSON");
          }
        });
        socket.on("close", () => closeConnection(connection));
        socket.on("error", error => {
          void markSeen(connection, "offline", error.message);
          closeConnection(connection, 1011, "Bridge socket error");
        });
        send(socket, {
          type: "bridge.handshake",
          version: BRIDGE_PROTOCOL_VERSION,
          nonce,
          correlationId: nonce,
          allowlist: BRIDGE_OPERATIONS,
          maxXmlBytes: BRIDGE_XML_LIMIT,
        });
      })().catch(() => closeSocket(socket, 1011, "Bridge unavailable"));
    }
  );
  return wss;
}

export { bridgeTokenInput, operationInput };
