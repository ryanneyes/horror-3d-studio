import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {FPS} from '../src/data/episode';
import {VOICEOVER} from '../src/data/voiceover';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'out');
const outputFile = path.join(outputDir, 'sriwijaya_vertical_final.mp4');
const remotionFfmpegDir = path.join(root, 'node_modules/@remotion/compositor-linux-x64-gnu');
const ffmpegBinary = existsSync(path.join(remotionFfmpegDir, 'ffmpeg')) ? path.join(remotionFfmpegDir, 'ffmpeg') : 'ffmpeg';
const ffprobeBinary = existsSync(path.join(remotionFfmpegDir, 'ffprobe')) ? path.join(remotionFfmpegDir, 'ffprobe') : 'ffprobe';

const run = (command: string, args: string[], options: {capture?: boolean} = {}) => {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    env: process.env,
  });
  if (result.error) throw result.error;
  return result;
};

const main = async () => {
  if (VOICEOVER.status !== 'generated' || VOICEOVER.beats.length === 0) {
    throw new Error('Narrated final is gated: run `npm run tts` first. The Studio preview uses estimated caption timing and is not a final audio master.');
  }
  const durationSec = VOICEOVER.totalDurationInFrames / VOICEOVER.fps;
  if (VOICEOVER.fps !== FPS || durationSec < 65 || durationSec > 80) {
    throw new Error(`Voice manifest is ${durationSec.toFixed(2)}s at ${VOICEOVER.fps} fps; expected 65–80s at ${FPS} fps.`);
  }
  if (VOICEOVER.beats.some((beat) => beat.words.length === 0 || beat.durationInFrames <= 0)) {
    throw new Error('Voice manifest has missing word boundaries or an invalid audio duration.');
  }

  const ffmpegCheck = run(ffmpegBinary, ['-version'], {capture: true});
  const ffprobeCheck = run(ffprobeBinary, ['-version'], {capture: true});
  if (ffmpegCheck.status !== 0 || ffprobeCheck.status !== 0) {
    throw new Error('Remotion or system FFmpeg/FFprobe binaries are required for the H.264/AAC final export and integrity gate.');
  }

  await mkdir(outputDir, {recursive: true});
  console.log(`Rendering one complete ${durationSec.toFixed(2)} second MP4 at concurrency 1...`);
  const render = run('npx', [
    'remotion', 'render', 'src/index.ts', 'SriwijayaVertical', outputFile,
    '--codec=h264',
    '--pixel-format=yuv420p',
    '--crf=19',
    '--concurrency=1',
    '--audio-codec=aac',
    '--audio-bitrate=192k',
    '--sample-rate=48000',
    '--overwrite',
  ]);
  if (render.status !== 0) throw new Error(`Remotion render exited with status ${render.status}.`);

  const integrity = run(ffmpegBinary, ['-v', 'error', '-i', outputFile, '-f', 'null', '-'], {capture: true});
  if (integrity.status !== 0 || (integrity.stderr ?? '').trim().length > 0) {
    throw new Error(`FFmpeg integrity check failed: ${(integrity.stderr ?? '').trim() || `exit ${integrity.status}`}`);
  }
  const probe = run(ffprobeBinary, ['-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'json', outputFile], {capture: true});
  if (probe.status !== 0) throw new Error(`FFprobe could not inspect ${outputFile}.`);
  const parsed = JSON.parse(probe.stdout ?? '{}') as {streams?: Array<{codec_type?: string; duration?: string}>};
  const videoDuration = Number(parsed.streams?.find((stream) => stream.codec_type === 'video')?.duration);
  const audioDuration = Number(parsed.streams?.find((stream) => stream.codec_type === 'audio')?.duration);
  if (!Number.isFinite(videoDuration) || !Number.isFinite(audioDuration)) {
    throw new Error('The final MP4 must contain both a video stream and an AAC audio stream.');
  }
  if (Math.abs(videoDuration - audioDuration) >= 0.05) {
    throw new Error(`Audio/video duration mismatch: video ${videoDuration.toFixed(3)}s, audio ${audioDuration.toFixed(3)}s (must be <0.05s).`);
  }
  console.log(`\nFinal MP4 verified: ${path.relative(root, outputFile)} (${videoDuration.toFixed(3)}s, audio delta ${(videoDuration - audioDuration).toFixed(3)}s).`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
});
