/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const film = path.join(root, "film");
const out = path.join(film, "output");
const script = JSON.parse(
  await fs.readFile(path.join(film, "script.json"), "utf8")
);
const mode = process.argv.includes("--render") ? "render" : "check";
const report = {
  mode,
  ready: false,
  audio: [],
  clips: [],
  warnings: [],
  blockers: [],
};
const allScenes = script.scenes;
const allBeats = allScenes.flatMap(scene => scene.beats);
const fps = Number(script.fps || 30);
const chapterGap = Number(process.env.FILM_CHAPTER_GAP || 0.8);

if (chapterGap < 0.5 || chapterGap > 1.2)
  report.blockers.push(`chapter gap ${chapterGap}s is outside 0.5–1.2s.`);
report.ready = await exists(path.join(film, "APP_READY"));
if (!report.ready)
  report.blockers.push(
    "film/APP_READY is missing; wait for the parent audit gate and real frontend sync."
  );

const words = allBeats
  .map(beat => beat.narration)
  .join(" ")
  .trim()
  .split(/\s+/)
  .filter(Boolean).length;
if (words < 250 || words > 300)
  report.blockers.push(`script word count ${words} is outside 250–300.`);
else report.scriptWords = words;

const clipScenes = allScenes.filter(scene => scene.type !== "outro");
for (const scene of clipScenes) {
  const clipName =
    scene.clip || (scene.type === "intro" ? "intro-overview.mp4" : null);
  const clipPath = clipName ? path.join(film, "clips", clipName) : null;
  const ok = Boolean(clipPath && (await exists(clipPath)));
  report.clips.push({
    scene: scene.id,
    path: clipPath,
    exists: ok,
    realCaptureRequired: true,
  });
  if (!ok)
    report.blockers.push(
      `missing real app clip: ${clipName || `${scene.id}.mp4`}`
    );
}

const beatAudio = [];
for (const beat of allBeats) {
  const audioPath = path.join(film, "audio", `${beat.id}.wav`);
  if (!(await exists(audioPath))) {
    report.blockers.push(`missing per-beat Manus WAV: audio/${beat.id}.wav`);
    continue;
  }
  const info = probeAudio(audioPath);
  if (!info.duration)
    report.blockers.push(`could not measure audio/${beat.id}.wav`);
  if (info.sampleRate !== 48000)
    report.blockers.push(
      `audio/${beat.id}.wav is ${info.sampleRate || "unknown"} Hz; expected 48 kHz.`
    );
  beatAudio.push({ beat, path: audioPath, ...info });
}
report.audio = beatAudio.map(
  ({ beat, path: audioPath, duration, sampleRate, channels }) => ({
    beat: beat.id,
    path: audioPath,
    duration,
    sampleRate,
    channels,
  })
);
if (beatAudio.length !== allBeats.length)
  report.blockers.push(
    `all ${allBeats.length} per-beat WAVs are required; narration.wav is not accepted as a timing substitute.`
  );

const timestampPath = path.join(film, "audio", "word-timestamps.json");
const wordTimestamps = await readWordTimestamps(
  timestampPath,
  allBeats,
  report
);
let timeline = null;
if (
  beatAudio.length === allBeats.length &&
  !report.blockers.some(x => x.startsWith("chapter gap"))
) {
  timeline = buildTimeline(script, beatAudio, chapterGap, wordTimestamps);
  report.timeline = {
    status: "measured",
    total: timeline.total,
    chapterGaps: timeline.scenes.slice(0, -1).map(scene => scene.gapAfter),
  };
  for (const scene of timeline.scenes.filter(item =>
    item.id.startsWith("chapter-")
  )) {
    if (scene.duration < 11 || scene.duration > 15)
      report.blockers.push(
        `${scene.id} measured duration ${scene.duration.toFixed(2)}s is outside 11–15s.`
      );
  }
  const intro = timeline.scenes.find(scene => scene.id === "intro");
  const outro = timeline.scenes.find(scene => scene.id === "outro");
  if (intro && (intro.duration < 10 || intro.duration > 14))
    report.blockers.push(
      `intro measured duration ${intro.duration.toFixed(2)}s is outside the approximately 12s range.`
    );
  if (outro && (outro.duration < 8 || outro.duration > 12))
    report.blockers.push(
      `outro measured duration ${outro.duration.toFixed(2)}s is outside the approximately 10s range.`
    );
} else {
  report.timeline = {
    status: "blocked",
    reason: "complete per-beat 48 kHz audio is required",
  };
}

await fs.mkdir(film, { recursive: true });
await fs.writeFile(
  path.join(film, "render-check.json"),
  `${JSON.stringify(report, null, 2)}\n`
);
if (mode === "check") {
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.blockers.length ? 2 : 0);
}
if (report.blockers.length || !timeline) {
  console.error(JSON.stringify(report, null, 2));
  process.exit(2);
}

let playwright;
try {
  playwright = await import("@playwright/test");
} catch {
  throw new Error(
    "Playwright is required for --render. No final render was produced."
  );
}
await fs.mkdir(out, { recursive: true });
const timelineDocument = {
  _credit:
    "Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
  status: "measured",
  fps,
  sampleRateHz: 48000,
  generatedAt: new Date().toISOString(),
  audioSource: "audio/<beat>.wav",
  wordTimestamps: "audio/word-timestamps.json",
  chapterGapSeconds: { min: 0.5, max: 1.2 },
  total: timeline.total,
  scenes: timeline.scenes,
};
await fs.writeFile(
  path.join(film, "timeline.json"),
  `${JSON.stringify(timelineDocument, null, 2)}\n`
);

if (timeline.total < 100 || timeline.total > 130)
  throw new Error(
    `Measured duration ${timeline.total.toFixed(2)}s is outside 100–130s; adjust voice pacing/audio before rendering.`
  );
const data = {
  ...script,
  assetRoot: pathToFileURL(film).href.replace(/\/$/, ""),
  scenes: script.scenes.map((scene, index) => ({
    ...scene,
    duration: timeline.scenes[index].duration,
    clip: scene.clip || (scene.type === "intro" ? "intro-overview.mp4" : null),
  })),
};

const browser = await playwright.chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
await page.addInitScript({
  content: `window.__FILM_DATA__=${JSON.stringify(data)};window.__FILM_TIMELINE__=${JSON.stringify(timelineDocument)};`,
});
await page.goto(pathToFileURL(path.join(film, "scene.html")).href, {
  waitUntil: "load",
});
await page.waitForFunction(() =>
  Boolean(window.renderAt && window.__FILM_READY__)
);

const silent = path.join(out, "master-silent.mp4");
await pipeFrames(page, timeline.total, silent, fps);
const voice = await concatBeatAudio(script, beatAudio, chapterGap);
const music = (await exists(path.join(film, "audio", "music.wav")))
  ? path.join(film, "audio", "music.wav")
  : null;
const master = path.join(out, "gopura-product-film-1080p.mp4");
await muxWithTwoPassLoudnorm(silent, voice, music, master, timeline.total);
await run("ffmpeg", [
  "-y",
  "-i",
  master,
  "-vf",
  "scale=1280:720:flags=lanczos",
  "-c:v",
  "libx264",
  "-profile:v",
  "high",
  "-crf",
  "20",
  "-pix_fmt",
  "yuv420p",
  "-c:a",
  "aac",
  "-b:a",
  "160k",
  "-ar",
  "48000",
  "-movflags",
  "+faststart",
  ...metadataArgs(),
  path.join(out, "gopura-product-film-720p.mp4"),
]);
await run("ffmpeg", [
  "-y",
  "-i",
  master,
  "-c:v",
  "libvpx-vp9",
  "-b:v",
  "0",
  "-crf",
  "32",
  "-c:a",
  "libopus",
  "-b:a",
  "128k",
  ...metadataArgs(),
  path.join(out, "gopura-product-film-1080p.webm"),
]);
await page.evaluate(
  seconds => window.renderAt(seconds),
  Math.min(4.2, Math.max(0, timeline.total - 0.1))
);
const posterPng = path.join(out, "poster.png");
await page.screenshot({ path: posterPng, type: "png" });
await run("ffmpeg", [
  "-y",
  "-i",
  posterPng,
  "-c:v",
  "libwebp",
  "-q:v",
  "82",
  path.join(out, "poster.webp"),
]);
await fs.rm(posterPng, { force: true });
await writeCaptions(script, timeline.scenes);
await extractChapterClips(master, timeline.scenes, timeline.total);
await browser.close();
await fs.rm(silent, { force: true });
console.log(
  `Rendered ${master}, 720p/WebM, poster, captions, transcript, and chapter guide clips.`
);

function buildTimeline(doc, files, gap, timestamps) {
  const fileMap = new Map(files.map(item => [item.beat.id, item]));
  let cursor = 0;
  const scenes = doc.scenes.map((scene, sceneIndex) => {
    let local = 0;
    const beats = scene.beats.map(beat => {
      const duration = fileMap.get(beat.id).duration;
      const start = cursor + local;
      const end = start + duration;
      const wordsForBeat = timestamps?.[beat.id] || [];
      const words = wordsForBeat.map(word => ({
        ...word,
        start: start + Number(word.start),
        end: start + Number(word.end),
      }));
      local = local + duration;
      return { id: beat.id, anchor: beat.anchor, start, end, duration, words };
    });
    const duration = local;
    const gapAfter = sceneIndex < doc.scenes.length - 1 ? gap : 0;
    const item = {
      id: scene.id,
      counter: scene.counter,
      start: cursor,
      end: cursor + duration,
      duration,
      gapAfter,
      beats,
    };
    cursor = cursor + duration + gapAfter;
    return item;
  });
  return { total: Number(cursor.toFixed(3)), scenes };
}

async function readWordTimestamps(file, beats, target) {
  if (!(await exists(file))) {
    target.blockers.push(
      "missing audio/word-timestamps.json; render requires measured word timestamps, not a word-count estimate."
    );
    return null;
  }
  try {
    const value = JSON.parse(await fs.readFile(file, "utf8"));
    for (const beat of beats) {
      const words = value[beat.id];
      if (!Array.isArray(words) || !words.length)
        target.blockers.push(`word timestamps missing for beat ${beat.id}.`);
      else if (
        words.some(
          word =>
            !Number.isFinite(Number(word.start)) ||
            !Number.isFinite(Number(word.end)) ||
            Number(word.end) < Number(word.start)
        )
      )
        target.blockers.push(`invalid word timestamps for beat ${beat.id}.`);
    }
    return value;
  } catch (error) {
    target.blockers.push(
      `could not parse audio/word-timestamps.json: ${error.message}`
    );
    return null;
  }
}

async function pipeFrames(page, total, target, frameRate) {
  const frameCount = Math.ceil(total * frameRate);
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-framerate",
      String(frameRate),
      "-i",
      "pipe:0",
      "-an",
      "-c:v",
      "libx264",
      "-profile:v",
      "high",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(frameRate),
      "-movflags",
      "+faststart",
      ...metadataArgs(),
      target,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  );
  let errorText = "";
  ff.stderr.on("data", data => {
    errorText += data.toString();
  });
  for (let frame = 0; frame < frameCount; frame += 1) {
    await page.evaluate(seconds => window.renderAt(seconds), frame / frameRate);
    const jpeg = await page.screenshot({ type: "jpeg", quality: 88 });
    if (!ff.stdin.write(jpeg))
      await new Promise(resolve => ff.stdin.once("drain", resolve));
    if (frame % 60 === 0 || frame === frameCount - 1)
      console.log(
        `frame ${frame + 1}/${frameCount} (${(((frame + 1) / frameCount) * 100).toFixed(1)}%)`
      );
  }
  ff.stdin.end();
  await new Promise((resolve, reject) =>
    ff.on("close", code =>
      code
        ? reject(new Error(`ffmpeg frame pipe failed: ${errorText}`))
        : resolve()
    )
  );
}

async function concatBeatAudio(doc, files, gap) {
  const temp = path.join(film, "audio", "voice-track.wav");
  const silence = path.join(
    film,
    "audio",
    `silence-${String(gap).replace(".", "_")}.wav`
  );
  if (!(await exists(silence)))
    await run("ffmpeg", [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=48000:cl=stereo",
      "-t",
      String(gap),
      "-ar",
      "48000",
      "-ac",
      "2",
      silence,
    ]);
  const fileMap = new Map(files.map(item => [item.beat.id, item.path]));
  const list = [];
  for (let index = 0; index < doc.scenes.length; index += 1) {
    for (const beat of doc.scenes[index].beats)
      list.push(`file '${fileMap.get(beat.id).replaceAll("'", "'\\''")}'`);
    if (index < doc.scenes.length - 1)
      list.push(`file '${silence.replaceAll("'", "'\\''")}'`);
  }
  const listPath = path.join(film, "audio", "concat.txt");
  await fs.writeFile(listPath, `${list.join("\n")}\n`);
  await run("ffmpeg", [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:a",
    "pcm_s16le",
    temp,
  ]);
  return temp;
}

async function muxWithTwoPassLoudnorm(video, voice, music, target, total) {
  const loudness = await measureMixedLoudness(voice, music, total);
  const inputs = ["-y", "-i", video, "-i", voice];
  let graph;
  if (music) {
    inputs.push("-stream_loop", "-1", "-i", music);
    graph = `[1:a]aresample=48000,asetpts=PTS-STARTPTS[voice];[2:a]aresample=48000,volume=0.22,atrim=duration=${total.toFixed(3)},asetpts=PTS-STARTPTS[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=0[mix];[mix]loudnorm=I=-16:TP=-1.5:LRA=7:linear=false:measured_I=${loudness.inputI}:measured_LRA=${loudness.inputLra}:measured_TP=${loudness.inputTp}:measured_thresh=${loudness.inputThresh}:offset=${loudness.offset}:print_format=summary,afade=t=out:st=${Math.max(0, total - 1.5).toFixed(3)}:d=1.5[a]`;
  } else {
    graph = `[1:a]aresample=48000,asetpts=PTS-STARTPTS,loudnorm=I=-16:TP=-1.5:LRA=7:linear=false:measured_I=${loudness.inputI}:measured_LRA=${loudness.inputLra}:measured_TP=${loudness.inputTp}:measured_thresh=${loudness.inputThresh}:offset=${loudness.offset}:print_format=summary,afade=t=out:st=${Math.max(0, total - 1.5).toFixed(3)}:d=1.5[a]`;
  }
  await run("ffmpeg", [
    ...inputs,
    "-filter_complex",
    graph,
    "-map",
    "0:v",
    "-map",
    "[a]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    "-shortest",
    "-movflags",
    "+faststart",
    ...metadataArgs(),
    target,
  ]);
}

async function measureMixedLoudness(voice, music, total) {
  const args = ["-hide_banner", "-y", "-i", voice];
  let graph = `[0:a]aresample=48000,atrim=duration=${total.toFixed(3)}[voice]`;
  if (music) {
    args.push("-stream_loop", "-1", "-i", music);
    graph += `;[1:a]aresample=48000,volume=0.22,atrim=duration=${total.toFixed(3)}[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=0[mix];[mix]ebur128=peak=true:framelog=verbose`;
  } else graph += ";[voice]ebur128=peak=true:framelog=verbose";
  args.push("-filter_complex", graph, "-f", "null", "-");
  const result = await runCapture("ffmpeg", args);
  return parseLoudness(result.stderr);
}

function parseLoudness(stderr) {
  const pick = (label, fallback) => {
    const match = stderr.match(
      new RegExp(`${label}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)`)
    );
    return match ? Number(match[1]) : fallback;
  };
  const inputI = pick("I", -16);
  const inputLra = pick("LRA", 7);
  const inputTp = pick("Peak", -1.5);
  const inputThresh = pick("Threshold", -26);
  const offset = pick("Offset", 0);
  return { inputI, inputLra, inputTp, inputThresh, offset };
}

async function extractChapterClips(master, scenes, total) {
  const mini = path.join(out, "mini-outro.mp4");
  await run("ffmpeg", [
    "-y",
    "-ss",
    String(Math.max(0, total - 3)),
    "-i",
    master,
    "-t",
    "3",
    "-c:v",
    "libx264",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    ...metadataArgs(),
    mini,
  ]);
  const guideDir = path.join(out, "clips");
  await fs.mkdir(guideDir, { recursive: true });
  for (const scene of scenes.filter(item => item.id.startsWith("chapter-"))) {
    const source = path.join(out, `${scene.id}-base.mp4`);
    const list = path.join(out, `${scene.id}.concat.txt`);
    const target = path.join(
      guideDir,
      `${scene.id.replace("chapter-", "")}.mp4`
    );
    await run("ffmpeg", [
      "-y",
      "-ss",
      String(scene.start),
      "-i",
      master,
      "-t",
      String(scene.duration),
      "-c:v",
      "libx264",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-ar",
      "48000",
      ...metadataArgs(),
      source,
    ]);
    await fs.writeFile(
      list,
      `file '${source.replaceAll("'", "'\\''")}'\nfile '${mini.replaceAll("'", "'\\''")}'\n`
    );
    await run("ffmpeg", [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-c",
      "copy",
      ...metadataArgs(),
      target,
    ]);
    await fs.rm(source, { force: true });
    await fs.rm(list, { force: true });
  }
  await fs.rm(mini, { force: true });
}

async function writeCaptions(doc, scenes) {
  const rows = ["WEBVTT", ""];
  for (const scene of scenes)
    for (const beat of scene.beats) {
      const source = doc.scenes
        .flatMap(item => item.beats)
        .find(item => item.id === beat.id);
      rows.push(
        `${fmt(beat.start)} --> ${fmt(beat.end)}\n${source.narration}\n`
      );
    }
  await fs.writeFile(path.join(out, "captions.en.vtt"), `${rows.join("\n")}\n`);
  await fs.writeFile(
    path.join(out, "chapters.vtt"),
    `${scenes.map(scene => `${fmt(scene.start)} --> ${fmt(scene.end)}\n${scene.counter || "Contact"}\n`).join("\n")}\n`
  );
  await fs.writeFile(
    path.join(out, "transcript.md"),
    "<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# Gopura product film transcript\n\n" +
      doc.scenes
        .flatMap(scene => scene.beats.map(beat => beat.narration))
        .join(" ") +
      "\n"
  );
}

function fmt(value) {
  const ms = Math.round(value * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0")}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
}

function probeAudio(file) {
  const result = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "stream=sample_rate,channels:format=duration",
      "-of",
      "json",
      file,
    ],
    { encoding: "utf8" }
  );
  const value = JSON.parse(result.stdout || "{}");
  const stream = value.streams?.[0] || {};
  return {
    duration: Number(value.format?.duration || 0),
    sampleRate: Number(stream.sample_rate || 0),
    channels: Number(stream.channels || 0),
  };
}

function metadataArgs() {
  return [
    "-metadata",
    "title=Gopura product film",
    "-metadata",
    "artist=mydesignnexus",
    "-metadata",
    "comment=Design & developed by mydesignnexus — https://www.mydesignnexus.in/",
  ];
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", data => {
      stderr += data.toString();
    });
    child.on("close", code =>
      code
        ? reject(new Error(`${command} failed: ${stderr}`))
        : resolve({ stderr })
    );
  });
}
function runCapture(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", data => {
      stdout += data.toString();
    });
    child.stderr.on("data", data => {
      stderr += data.toString();
    });
    child.on("close", code =>
      code
        ? reject(new Error(`${command} failed: ${stderr}`))
        : resolve({ stdout, stderr })
    );
  });
}
