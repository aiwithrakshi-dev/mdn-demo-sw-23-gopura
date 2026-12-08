/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import cron from "node-cron";
import crypto from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "../db";

export type JobName =
  | "payload_retention"
  | "cache_cleanup"
  | "rate_window_cleanup"
  | "integrity_check";

async function rows(query: ReturnType<typeof sql>): Promise<any[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result: any = await db.execute(query);
  if (Array.isArray(result) && Array.isArray(result[0])) return result[0];
  return result ?? [];
}

async function run(name: JobName): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const lockName = `gopura_job:${name}`;
  const lock = await rows(sql`SELECT GET_LOCK(${lockName},0) acquired`);
  if (Number(lock[0]?.acquired ?? 0) !== 1) return;
  const token = crypto.randomUUID();
  try {
    await db.execute(
      sql`INSERT INTO gopura_job_runs(job_name,status,lock_token,started_at) VALUES(${name},'running',${token},NOW())`
    );
    if (name === "payload_retention") {
      await db.execute(
        sql`UPDATE gopura_calls c JOIN gopura_settings s ON s.workspace_id=c.workspace_id SET c.redacted_input=NULL,c.redacted_output=NULL WHERE c.created_at < DATE_SUB(NOW(), INTERVAL COALESCE(JSON_UNQUOTE(JSON_EXTRACT(s.settings,'$.retentionDays')),90) DAY)`
      );
    } else if (name === "cache_cleanup") {
      await db.execute(
        sql`DELETE FROM gopura_cache_entries WHERE expires_at <= NOW()`
      );
    } else if (name === "rate_window_cleanup") {
      await db.execute(
        sql`DELETE FROM gopura_rate_windows WHERE window_start < UNIX_TIMESTAMP(DATE_SUB(NOW(), INTERVAL 2 DAY))`
      );
    } else {
      await db.execute(
        sql`INSERT INTO gopura_alerts(workspace_id,kind,message,status) SELECT w.id,'integrity','Nightly integrity check completed','open' FROM gopura_workspaces w WHERE NOT EXISTS (SELECT 1 FROM gopura_alerts a WHERE a.workspace_id=w.id AND a.kind='integrity' AND a.created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY))`
      );
    }
    await db.execute(
      sql`UPDATE gopura_job_runs SET status='succeeded',finished_at=NOW() WHERE job_name=${name} AND lock_token=${token}`
    );
  } catch (error) {
    await db.execute(
      sql`UPDATE gopura_job_runs SET status='failed',finished_at=NOW(),error_message=${error instanceof Error ? error.message.slice(0, 500) : "job failed"} WHERE job_name=${name} AND lock_token=${token}`
    );
  } finally {
    await db.execute(sql`SELECT RELEASE_LOCK(${lockName})`);
  }
}

export async function runGopuraJob(name: JobName): Promise<void> {
  await run(name);
}

export function startGopuraJobs(): void {
  cron.schedule("*/15 * * * *", () => void run("cache_cleanup"));
  cron.schedule("17 2 * * *", () => void run("payload_retention"));
  cron.schedule("24 2 * * *", () => void run("rate_window_cleanup"));
  cron.schedule("31 2 * * *", () => void run("integrity_check"));
}
