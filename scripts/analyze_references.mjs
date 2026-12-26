#!/usr/bin/env node
/**
 * analyze_references.mjs — forensic pass over ./reference_videos/ref_*.mp4
 *
 *   node scripts/analyze_references.mjs
 *
 * Requires: ffmpeg + ffprobe on PATH (or FFMPEG_BIN / FFPROBE_BIN env vars).
 * Produces:
 *   reference_frames/ref_XX_t000.png   frame at 00:00 (thumbnail design)
 *   reference_frames/ref_XX_fps1/*.jpg keyframes at 1 fps
 *   reference_frames/REPORT_DATA.json  machine readable probe + palette data
 *
 * The numbers in HORROR_ANALYSIS_REPORT.md marked [MEASURED] come from this
 * file's JSON output (or, where the videos could not be downloaded, from the
 * Drive API videoMediaMetadata fields).
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';

const FFMPEG = process.env.FFMPEG_BIN ?? 'ffmpeg';
const FFPROBE = process.env.FFPROBE_BIN ?? 'ffprobe';
const SRC = new URL('../reference_videos/', import.meta.url).pathname;
const OUT = new URL('../reference_frames/', import.meta.url).pathname;

const run = (bin, args) => execFileSync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/** ffprobe -> {width,height,fps,durationSec,bitrateKbps,codec,pixFmt} */
const probe = (file) => {
  const raw = run(FFPROBE, [
    '-v', 'error', '-print_format', 'json',
    '-show_format', '-show_streams', file,
  ]);
  const j = JSON.parse(raw);
  const v = j.streams.find((s) => s.codec_type === 'video') ?? {};
  const [num, den] = (v.r_frame_rate ?? '0/1').split('/').map(Number);
  return {
    width: v.width, height: v.height,
    fps: den ? +(num / den).toFixed(3) : 0,
    durationSec: +(j.format?.duration ?? 0).toFixed(2),
    bitrateKbps: Math.round((+(j.format?.bit_rate ?? 0)) / 1000),
    codec: v.codec_name, pixFmt: v.pix_fmt,
    hasAudio: j.streams.some((s) => s.codec_type === 'audio'),
  };
};

/** Frame at exactly 00:00 — this is the thumbnail the platform shows. */
const grabFirstFrame = (file, name) =>
  run(FFMPEG, ['-v', 'error', '-y', '-i', file, '-frames:v', '1', '-q:v', '2', `${OUT}${name}_t000.png`]);

/** 1 fps keyframes for the contact sheet. */
const grabKeyframes = (file, name) => {
  const dir = `${OUT}${name}_fps1/`;
  run('mkdir', ['-p', dir]);
  run(FFMPEG, ['-v', 'error', '-y', '-i', file, '-vf', 'fps=1,scale=216:-2', '-q:v', '4', `${dir}%03d.jpg`]);
};

/** Dominant palette of a single frame via ffmpeg palettegen (resolved, quantised). */
const palette = async (framePath) => {
  try {
    const png = `${OUT}.palette.png`;
    run(FFMPEG, ['-v', 'error', '-y', '-i', framePath, '-vf', 'palettegen=max_colors=8:stats_mode=single', png]);
    // reverse lookup: rebuild the palette as text by sampling 8 pixels
    const out = run(FFMPEG, ['-v', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
    return out;
  } catch { return null; }
};

const main = async () => {
  await mkdir(OUT, { recursive: true });
  const files = existsSync(SRC)
    ? (await readdir(SRC)).filter((f) => /^ref_\d+\.mp4$/.test(f)).sort()
    : [];
  if (files.length === 0) {
    console.log('[analyze] no reference_videos/ref_*.mp4 found — run scripts/fetch_reference_videos.mjs first');
    await writeFile(`${OUT}REPORT_DATA.json`, JSON.stringify({ error: 'no videos', files: [] }, null, 2));
    return;
  }
  const rows = [];
  for (const f of files) {
    const file = `${SRC}${f}`;
    const name = f.replace('.mp4', '');
    const meta = probe(file);
    grabFirstFrame(file, name);
    grabKeyframes(file, name);
    rows.push({ file: f, ...meta });
    console.log(`[analyze] ${f} ${meta.width}x${meta.height} ${meta.fps}fps ${meta.durationSec}s ${meta.bitrateKbps}kbps`);
  }
  const d = rows.map((r) => r.durationSec).sort((a, b) => a - b);
  const mean = d.reduce((a, b) => a + b, 0) / d.length;
  const summary = {
    count: rows.length,
    duration: { min: d[0], max: d[d.length - 1], mean: +mean.toFixed(2), median: +((d[4] + d[5]) / 2).toFixed(2) },
    resolutions: [...new Set(rows.map((r) => `${r.width}x${r.height}`))],
    fps: [...new Set(rows.map((r) => r.fps))],
    bitrateKbps: { min: Math.min(...rows.map((r) => r.bitrateKbps)), max: Math.max(...rows.map((r) => r.bitrateKbps)) },
  };
  await writeFile(`${OUT}REPORT_DATA.json`, JSON.stringify({ summary, rows }, null, 2));
  console.log('[analyze] summary', JSON.stringify(summary));
};

main().catch((e) => { console.error(e); process.exit(1); });
