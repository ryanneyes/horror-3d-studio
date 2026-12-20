#!/usr/bin/env node
/**
 * render_chunked.ts — SKILL.md §6.3 chunked render + uniform FFmpeg concat.
 *
 * Renders the composition in chunks of N frames (one Chromium each, --concurrency=1,
 * --disable-dev-shm-usage), then concatenates with a single uniform re-encode:
 *   libx264 -pix_fmt yuv420p -r 30 -g 30 -crf 19 -movflags +faststart
 *
 *   node scripts/render_chunked.ts --chunk-size=180 --composition=ep01-turtle-town
 *
 * Node >= 22 runs this .ts directly (type stripping).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

const argv = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
/** Optional flags forwarded to every `remotion render` (e.g. --browser-executable, --gl). */
const passthrough = argv.filter(
  (a) => a.startsWith("--browser-executable=") || a.startsWith("--gl=") || a.startsWith("--browser=")
);

const root = process.cwd();
const entry = "src/index.ts";
const composition = opt("composition", "ep01-turtle-town");
const chunkSize = Number(opt("chunk-size", "180")); // 150–240 per SKILL.md
const concurrency = opt("concurrency", "1");
const outPath = opt("out", "out/final_episode.mp4");
const chunksDir = path.join(root, "out", "chunks");

const timeline = parseYaml(readFileSync(path.join(root, "timeline.yaml"), "utf8")) as {
  episode: { totalFrames: number; fps: number };
};
const totalFrames = timeline.episode.totalFrames;
const fps = timeline.episode.fps;

console.log(`[chunked] ${composition}: ${totalFrames} frames → chunks of ${chunkSize} @ concurrency ${concurrency}`);

rmSync(chunksDir, { recursive: true, force: true });
mkdirSync(chunksDir, { recursive: true });

const pad = (n: number, w = 4) => String(n).padStart(w, "0");

// ---------------------------------------------------------------- 1. render chunks
const chunkFiles: string[] = [];
for (let start = 0; start < totalFrames; start += chunkSize) {
  const end = Math.min(start + chunkSize - 1, totalFrames - 1);
  const file = path.join(chunksDir, `chunk_${pad(start)}_${pad(end)}.mp4`);
  console.log(`\n[chunked] frames ${start}..${end}`);
  const res = spawnSync(
    "npx",
    [
      "remotion",
      "render",
      entry,
      composition,
      file,
      `--frames=${start}-${end}`,
      `--concurrency=${concurrency}`,
      "--image-format=jpeg",
      "--crf=18",
      "--log=info",
      ...passthrough,
    ],
    { cwd: root, stdio: "inherit" }
  );
  if (res.status !== 0) {
    console.error(`[chunked] ✗ chunk ${start}-${end} failed (status ${res.status})`);
    process.exit(res.status ?? 1);
  }
  chunkFiles.push(file);
}

// ---------------------------------------------------------------- 2. concat list
const listPath = path.join(chunksDir, "list.txt");
writeFileSync(
  listPath,
  chunkFiles.map((f) => `file '${f}'`).join("\n") + "\n"
);

// ---------------------------------------------------------------- 3. uniform re-encode
const ffmpegArgs = [
  "-y",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  listPath,
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-r",
  String(fps),
  "-g",
  String(fps),
  "-crf",
  "19",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-ar",
  "48000",
  "-movflags",
  "+faststart",
  path.join(root, outPath),
];

console.log("\n[chunked] concatenating with uniform re-encode…");
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
const ff = hasFfmpeg ? "ffmpeg" : "npx";
const ffArgs = hasFfmpeg ? ffmpegArgs : ["remotion", "ffmpeg", ...ffmpegArgs];
const res = spawnSync(ff, ffArgs, { cwd: root, stdio: "inherit" });
if (res.status !== 0) {
  console.error("[chunked] ✗ concat/re-encode failed");
  process.exit(res.status ?? 1);
}

if (!existsSync(path.join(root, outPath))) {
  console.error(`[chunked] ✗ ${outPath} was not produced`);
  process.exit(1);
}
console.log(`[chunked] ✓ wrote ${outPath} from ${chunkFiles.length} chunks`);
console.log(`[chunked] next: npm run qa  (integrity gate)`);
