/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import "dotenv/config";
import fs from "node:fs/promises";
import { sql } from "drizzle-orm";
import { getDb } from "../server/db";

const root = new URL("../tutorial/", import.meta.url);
const assets = JSON.parse(
  await fs.readFile(new URL("assets.json", root), "utf8")
);
const timeline = JSON.parse(
  await fs.readFile(new URL("output/timeline.json", root), "utf8")
);
const qa = JSON.parse(await fs.readFile(new URL("QA.json", root), "utf8"));
if (
  qa.status !== "PASS" ||
  !assets.mp4_1080 ||
  !assets.mp4_720 ||
  assets.chapters?.length !== 13
)
  throw new Error(
    "Verified complete tutorial assets are required before registration."
  );
for (const path of [
  assets.mp4_1080,
  assets.mp4_720,
  assets.poster,
  assets.captions,
  assets.chapterTrack,
  ...assets.chapters.map((x: any) => x.path),
])
  if (typeof path !== "string" || !path.startsWith("/manus-storage/public/"))
    throw new Error(
      "Tutorial browser media must use durable managed public paths."
    );
const script = JSON.parse(
  await fs.readFile(new URL("script.json", root), "utf8")
);
for (const timing of timeline.chapters) {
  const chapter = script.chapters.find((x: any) => x.id === timing.id);
  if (
    !chapter ||
    !Number.isFinite(chapter.start) ||
    Math.abs(chapter.start - timing.start) > 0.001
  )
    throw new Error(
      "Measured chapter timing must match the bundled player contract."
    );
}
const db = await getDb();
if (!db) throw new Error("The provisioned managed database is unavailable.");
await db.transaction(async tx => {
  await tx.execute(
    sql`DELETE FROM gopura_videos WHERE app_version=${assets.appVersion} AND kind IN ('tutorial','tutorial-chapter')`
  );
  await tx.execute(
    sql`INSERT INTO gopura_videos (kind,mp4_path,webm_path,poster_path,captions_path,chapters_path,duration_s,app_version,sync_passed) VALUES ('tutorial',${assets.mp4_1080},${assets.webm || null},${assets.poster},${assets.captions},${assets.chapterTrack},${Math.round(timeline.duration)},${assets.appVersion},1)`
  );
  for (const chapter of assets.chapters) {
    const timing = timeline.chapters.find((x: any) => x.id === chapter.id);
    await tx.execute(
      sql`INSERT INTO gopura_videos (kind,chapter,mp4_path,poster_path,duration_s,app_version,sync_passed) VALUES ('tutorial-chapter',${String(Number(chapter.id))},${chapter.path},${assets.poster},${Math.round(timing.duration + 3)},${assets.appVersion},1)`
    );
  }
});
console.log(
  "Registered one verified demonstration tutorial and 13 chapters. Original product-film records unchanged."
);
process.exit(0);
