/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const film = path.join(root, "film");
const out = path.join(film, "output");
const fail = [];
const script = JSON.parse(
  await fs.readFile(path.join(film, "script.json"), "utf8")
);
const timeline = await readJson(path.join(film, "timeline.json"));
const words = script.scenes
  .flatMap(scene => scene.beats)
  .map(beat => beat.narration)
  .join(" ")
  .split(/\s+/)
  .filter(Boolean).length;
if (words < 250 || words > 300)
  fail.push(`script words ${words} outside 250–300`);
if (!(await exists(path.join(film, "APP_READY"))))
  fail.push("film/APP_READY missing; real frontend readiness not confirmed");
for (const beat of script.scenes.flatMap(scene => scene.beats)) {
  const audio = path.join(film, "audio", `${beat.id}.wav`);
  if (!(await exists(audio))) fail.push(`per-beat WAV missing: ${beat.id}.wav`);
  else {
    const measuredAudio = probeAudio(audio);
    if (!measuredAudio.duration)
      fail.push(`per-beat WAV has no duration: ${beat.id}.wav`);
    if (measuredAudio.sampleRate !== 48000)
      fail.push(
        `${beat.id}.wav sample rate ${measuredAudio.sampleRate || "unknown"} Hz, expected 48000 Hz`
      );
  }
}
if (
  !timeline ||
  timeline.status !== "measured" ||
  !Array.isArray(timeline.scenes) ||
  timeline.scenes.length !== script.scenes.length
)
  fail.push("timeline.json is not a complete measured timeline");
else {
  const sceneMap = new Map(timeline.scenes.map(scene => [scene.id, scene]));
  for (let index = 0; index < script.scenes.length; index += 1) {
    const source = script.scenes[index];
    const measured = sceneMap.get(source.id);
    if (!measured || measured.beats?.length !== source.beats.length) {
      fail.push(`timeline beats missing for ${source.id}`);
      continue;
    }
    for (const beat of measured.beats) {
      if (
        !Number.isFinite(beat.start) ||
        !Number.isFinite(beat.end) ||
        beat.end <= beat.start
      )
        fail.push(`invalid measured timing for ${beat.id}`);
      if (!Array.isArray(beat.words) || !beat.words.length)
        fail.push(`word timestamps missing for ${beat.id}`);
    }
    if (
      source.type === "chapter" &&
      (measured.duration < 11 || measured.duration > 15)
    )
      fail.push(
        `${source.id} duration ${measured.duration.toFixed(2)}s outside 11–15s`
      );
    if (
      source.type === "intro" &&
      (measured.duration < 10 || measured.duration > 14)
    )
      fail.push(
        `intro duration ${measured.duration.toFixed(2)}s outside approximately 12s`
      );
    if (
      source.type === "outro" &&
      (measured.duration < 8 || measured.duration > 12)
    )
      fail.push(
        `outro duration ${measured.duration.toFixed(2)}s outside approximately 10s`
      );
    if (
      index < script.scenes.length - 1 &&
      (measured.gapAfter < 0.5 || measured.gapAfter > 1.2)
    )
      fail.push(`${source.id} gap ${measured.gapAfter}s outside 0.5–1.2s`);
  }
  if (timeline.total < 100 || timeline.total > 130)
    fail.push(
      `timeline total ${Number(timeline.total).toFixed(2)}s outside 100–130s`
    );
}

const clipRequirements = script.scenes
  .filter(scene => scene.type !== "outro")
  .map(scene => ({ scene, name: scene.clip || "intro-overview.mp4" }));
for (const { scene, name } of clipRequirements) {
  const file = path.join(film, "clips", name);
  if (!(await exists(file))) {
    fail.push(`real clip missing: ${name}`);
    continue;
  }
  const media = probe(file);
  if (media.width !== 1440 || media.height !== 934)
    fail.push(
      `${name} dimensions ${media.width}x${media.height}, expected 1440x934 capture`
    );
  if (media.videoCodec !== "h264")
    fail.push(
      `${name} video codec ${media.videoCodec || "unknown"}, expected H.264`
    );
  if (!media.duration || media.duration < 1)
    fail.push(`${name} has no measurable duration`);
}

const captureLog = await readJson(path.join(film, "capture-log.json"));
if (!captureLog || !Array.isArray(captureLog.scenes))
  fail.push("capture-log.json missing; real route/action evidence is required");
else {
  for (const { scene, name } of clipRequirements) {
    const item = captureLog.scenes.find(
      entry => entry.scene === scene.id && entry.file?.endsWith(name)
    );
    if (!item) fail.push(`capture log missing ${scene.id}/${name}`);
    else {
      if (!item.route || !item.actions?.length)
        fail.push(`capture log lacks route/actions for ${scene.id}`);
      if (
        item.actions.some(
          action =>
            !action.route ||
            !action.anchor ||
            !Number.isFinite(Number(action.seconds))
        )
      )
        fail.push(`capture log has incomplete action evidence for ${scene.id}`);
      if (item.captureMethod?.includes("mock"))
        fail.push(`capture log marks ${scene.id} as mocked`);
    }
  }
}

const master = path.join(out, "gopura-product-film-1080p.mp4");
if (!(await exists(master))) fail.push("1080p master missing");
else {
  const media = probe(master);
  if (media.width !== 1920 || media.height !== 1080)
    fail.push(
      `master dimensions ${media.width}x${media.height}, expected 1920x1080`
    );
  if (media.duration < 100 || media.duration > 130)
    fail.push(`master duration ${media.duration.toFixed(2)}s outside 100–130s`);
  if (!media.audio) fail.push("master has no audio stream");
  if (
    media.videoCodec !== "h264" ||
    media.audioCodec !== "aac" ||
    media.pixelFormat !== "yuv420p"
  )
    fail.push(
      `master codecs/pixel format ${media.videoCodec}/${media.audioCodec}/${media.pixelFormat} do not meet H.264/AAC/yuv420p requirement`
    );
  if (Math.abs(media.fps - 30) > 0.01)
    fail.push(`master frame rate ${media.fps}fps, expected 30fps`);
  if (media.loudness === null || media.loudness < -17 || media.loudness > -16)
    fail.push(
      `master integrated loudness ${media.loudness ?? "unknown"} LUFS outside −17 to −16 LUFS`
    );
  if (media.truePeak === null || media.truePeak > -1.5)
    fail.push(
      `master true peak ${media.truePeak ?? "unknown"} dBTP exceeds −1.5 dBTP`
    );
}

for (const file of [
  "gopura-product-film-720p.mp4",
  "gopura-product-film-1080p.webm",
  "poster.webp",
  "captions.en.vtt",
  "chapters.vtt",
  "transcript.md",
])
  if (!(await exists(path.join(out, file))))
    fail.push(`output missing: ${file}`);
const sync = await fs
  .readFile(path.join(film, "SYNC_REPORT.md"), "utf8")
  .catch(() => "");
if (!sync || /PENDING|BLOCKED|NOT READY TO PASS/i.test(sync))
  fail.push("SYNC_REPORT is absent or still contains pending/blocking status");

const result = {
  _credit:
    "Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
  status: fail.length ? "FAIL" : "PASS",
  checkedAt: new Date().toISOString(),
  scriptWords: words,
  failures: fail,
};
await fs.writeFile(
  path.join(film, "audit-result.json"),
  `${JSON.stringify(result, null, 2)}\n`
);
console.log(JSON.stringify(result, null, 2));
process.exit(fail.length ? 2 : 0);

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    return null;
  }
}
async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}
function probe(file) {
  const media = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_streams", "-show_format", "-of", "json", file],
    { encoding: "utf8" }
  );
  const value = JSON.parse(media.stdout || "{}");
  const video = value.streams?.find(stream => stream.codec_type === "video");
  const audio = value.streams?.find(stream => stream.codec_type === "audio");
  const fps = video?.r_frame_rate?.includes("/")
    ? Number(video.r_frame_rate.split("/")[0]) /
      Number(video.r_frame_rate.split("/")[1])
    : Number(video?.r_frame_rate || 0);
  const loudness = ebur128(file);
  return {
    width: video?.width,
    height: video?.height,
    duration: Number(value.format?.duration || 0),
    audio: Boolean(audio),
    videoCodec: video?.codec_name,
    audioCodec: audio?.codec_name,
    pixelFormat: video?.pix_fmt,
    fps,
    loudness: loudness.integrated,
    truePeak: loudness.truePeak,
  };
}
function probeAudio(file) {
  const media = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "stream=sample_rate:format=duration",
      "-of",
      "json",
      file,
    ],
    { encoding: "utf8" }
  );
  const value = JSON.parse(media.stdout || "{}");
  return {
    duration: Number(value.format?.duration || 0),
    sampleRate: Number(value.streams?.[0]?.sample_rate || 0),
  };
}
function ebur128(file) {
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      file,
      "-filter_complex",
      "ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" }
  );
  const text = `${result.stdout || ""}\n${result.stderr || ""}`;
  const pick = label => {
    const match = text.match(
      new RegExp(`${label}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)`)
    );
    return match ? Number(match[1]) : null;
  };
  return { integrated: pick("I"), truePeak: pick("Peak") };
}
