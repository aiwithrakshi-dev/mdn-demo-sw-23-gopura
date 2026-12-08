/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import {
  int,
  mysqlTable,
  timestamp,
  varchar,
  text,
  json,
  decimal,
} from "drizzle-orm/mysql-core";
const base = {
  id: int("id").autoincrement().primaryKey(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
};
export const gopuraUsers = mysqlTable("gopura_users", {
  ...base,
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  role: varchar("role", { length: 32 }).notNull(),
  failedLogins: int("failed_logins").default(0).notNull(),
  lockedUntil: timestamp("locked_until"),
});
export const gopuraWorkspaces = mysqlTable("gopura_workspaces", {
  ...base,
  slug: varchar("slug", { length: 96 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  plan: varchar("plan", { length: 32 }).notNull(),
  quota: int("quota").default(10000).notNull(),
});
export const gopuraMemberships = mysqlTable("gopura_memberships", {
  ...base,
  userId: int("user_id").notNull(),
  workspaceId: int("workspace_id").notNull(),
  role: varchar("role", { length: 32 }).notNull(),
});
export const gopuraSessions = mysqlTable("gopura_sessions", {
  ...base,
  userId: int("user_id").notNull(),
  tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
});
export const gopuraToolsets = mysqlTable("gopura_toolsets", {
  ...base,
  workspaceId: int("workspace_id").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 96 }).notNull(),
  toolNames: json("tool_names").notNull(),
  writeEnabled: int("write_enabled").default(0).notNull(),
});
export const gopuraKeys = mysqlTable("gopura_keys", {
  ...base,
  workspaceId: int("workspace_id").notNull(),
  toolsetId: int("toolset_id").notNull(),
  prefix: varchar("prefix", { length: 32 }).notNull(),
  lastFour: varchar("last_four", { length: 8 }).notNull(),
  keyHash: varchar("key_hash", { length: 128 }).notNull(),
  environment: varchar("environment", { length: 16 }).notNull(),
  revokedAt: timestamp("revoked_at"),
  expiresAt: timestamp("expires_at"),
});
export const gopuraConnections = mysqlTable("gopura_connections", {
  ...base,
  workspaceId: int("workspace_id").notNull(),
  connector: varchar("connector", { length: 64 }).notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  ciphertext: text("ciphertext").notNull(),
  iv: varchar("iv", { length: 64 }).notNull(),
  authTag: varchar("auth_tag", { length: 64 }).notNull(),
  lastFour: varchar("last_four", { length: 8 }),
});
export const gopuraCalls = mysqlTable("gopura_calls", {
  ...base,
  workspaceId: int("workspace_id").notNull(),
  toolsetId: int("toolset_id"),
  toolName: varchar("tool_name", { length: 96 }).notNull(),
  outcome: varchar("outcome", { length: 32 }).notNull(),
  units: int("units").default(0).notNull(),
  latencyMs: int("latency_ms").default(0).notNull(),
  inputHash: varchar("input_hash", { length: 128 }).notNull(),
  redactedInput: json("redacted_input"),
  redactedOutput: json("redacted_output"),
  transport: varchar("transport", { length: 16 }).notNull(),
});
export const gopuraAlerts = mysqlTable("gopura_alerts", {
  ...base,
  workspaceId: int("workspace_id").notNull(),
  kind: varchar("kind", { length: 64 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 24 }).notNull(),
});
export const gopuraAudit = mysqlTable("gopura_audit", {
  ...base,
  workspaceId: int("workspace_id"),
  userId: int("user_id"),
  action: varchar("action", { length: 96 }).notNull(),
  metadata: json("metadata"),
});
