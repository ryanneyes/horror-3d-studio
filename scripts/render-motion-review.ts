import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import {FPS, SCENES, TARGET_DURATION_IN_FRAMES} from '../src/data/episode';
import {VOICEOVER} from '../src/data/voiceover';
import {SceneFrameView} from '../src/components/SceneFrameView';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'out/qa');
const frameDir = path.join(outputDir, 'motion-frames');
const outputFile = path.join(outputDir, 'sriwijaya-motion-review-phone.mp4');
const previewFps = 6;
const sampleEvery = FPS / previewFps;
const previewWidth = 360;
const previewHeight = 640;
const ffmpegDir = path.join(root, 'node_modules/@remotion/compositor-linux-x64-gnu');
const ffmpeg = existsSync(path.join(ffmpegDir, 'ffmpeg')) ? path.join(ffmpegDir, 'ffmpeg') : 'ffmpeg';
const ffprobe = existsSync(path.join(ffmpegDir, 'ffprobe')) ? path.join(ffmpegDir, 'ffprobe') : 'ffprobe';

const run = (command: string, args: string[]) => {
  const result = spawnSync(command, args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  if (result.error) throw result.error;
  return result;
};

const main = async () => {
  if (!Number.isInteger(sampleEvery)) throw new Error('The phone review sample rate must divide the 30 fps composition evenly.');
  await mkdir(outputDir, {recursive: true});
  await mkdir(frameDir, {recursive: true});
  const totalSamples = Math.ceil(TARGET_DURATION_IN_FRAMES / sampleEvery);

  for (let sampleIndex = 0; sampleIndex < totalSamples; sampleIndex += 1) {
    const globalFrame = sampleIndex * sampleEvery;
    const scene = SCENES.find((entry) => globalFrame >= entry.startFrame && globalFrame < entry.startFrame + entry.durationInFrames);
    if (!scene) throw new Error(`No scene covers global frame ${globalFrame}.`);
    const localFrame = globalFrame - scene.startFrame;
    const svg = renderToStaticMarkup(
      React.createElement(SceneFrameView, {
        scene,
        frame: localFrame,
        globalFrame,
        durationInFrames: scene.durationInFrames,
        voiceover: VOICEOVER,
      }),
    );
    const filename = `frame-${String(sampleIndex).padStart(4, '0')}.png`;
    await sharp(Buffer.from(svg))
      .resize(previewWidth, previewHeight, {fit: 'fill', kernel: 'lanczos3'})
      .png({compressionLevel: 8})
      .toFile(path.join(frameDir, filename));
    if (sampleIndex % 60 === 0 || sampleIndex === totalSamples - 1) {
      console.log(`Phone motion review: rendered ${sampleIndex + 1}/${totalSamples} samples (global frame ${globalFrame}, ${scene.id}).`);
    }
  }

  const render = run(ffmpeg, [
    '-y', '-v', 'error',
    '-framerate', String(previewFps),
    '-start_number', '0',
    '-i', path.join(frameDir, 'frame-%04d.png'),
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '28',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-metadata', 'title=Sriwijaya phone-size motion QA (silent, low-frame-rate review only)',
    outputFile,
  ]);
  if (render.status !== 0) throw new Error(`FFmpeg motion review encode failed: ${(render.stderr ?? '').trim() || `exit ${render.status}`}`);

  const probe = run(ffprobe, ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,duration', '-of', 'json', outputFile]);
  if (probe.status !== 0) throw new Error(`FFprobe could not inspect the motion review: ${(probe.stderr ?? '').trim()}`);
  const report = JSON.parse(probe.stdout ?? '{}') as {streams?: Array<{codec_type?: string; width?: number; height?: number; duration?: string}>};
  const video = report.streams?.find((stream) => stream.codec_type === 'video');
  const duration = Number(video?.duration);
  if (video?.width !== previewWidth || video.height !== previewHeight || !Number.isFinite(duration) || Math.abs(duration - TARGET_DURATION_IN_FRAMES / FPS) > 0.2) {
    throw new Error(`Unexpected review export: ${video?.width}×${video?.height}, ${duration}s.`);
  }
  console.log(`Silent motion review verified: ${path.relative(root, outputFile)} (${previewWidth}×${previewHeight}, ${previewFps} fps preview, ${duration.toFixed(2)}s). This is a QA proxy, not the final master.`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
});
