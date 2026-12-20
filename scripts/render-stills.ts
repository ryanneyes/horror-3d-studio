import {copyFile, mkdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import {FPS, HEIGHT, SCENES, WIDTH} from '../src/data/episode';
import {VOICEOVER} from '../src/data/voiceover';
import {SceneFrameView} from '../src/components/SceneFrameView';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'out/qa');
const phoneDir = path.join(outputDir, 'phone');
const phoneWidth = 360;
const phoneHeight = 640;
const vectorTags = /<(?:svg|g|defs|rect|circle|ellipse|path|line|polyline|polygon|text|tspan|linearGradient|radialGradient|filter|feGaussianBlur|feMerge|feMergeNode)\b/g;

const samplesFor = (scene: (typeof SCENES)[number]) => [
  {label: 'entry', frame: 0},
  {label: 'action', frame: scene.heroFrame},
  {label: 'hold', frame: Math.min(scene.durationInFrames - 1, scene.heroFrame + FPS)},
  {label: 'caption', frame: Math.floor(scene.durationInFrames * 0.68)},
  {label: 'exit', frame: scene.durationInFrames - 1},
];

const main = async () => {
  await mkdir(outputDir, {recursive: true});
  await mkdir(phoneDir, {recursive: true});
  let failed = false;
  const phoneActionFiles: string[] = [];
  let stillCount = 0;

  for (const scene of SCENES) {
    for (const sample of samplesFor(scene)) {
      const markup = renderToStaticMarkup(
        React.createElement(SceneFrameView, {
          scene,
          frame: sample.frame,
          globalFrame: scene.startFrame + sample.frame,
          durationInFrames: scene.durationInFrames,
          voiceover: VOICEOVER,
        }),
      );
      const nodeCount = (markup.match(vectorTags) ?? []).length;
      if (nodeCount <= 60) {
        failed = true;
        console.error(`${scene.id} ${sample.label}: only ${nodeCount} rendered SVG nodes (minimum is 61).`);
        continue;
      }

      const buffer = Buffer.from(markup);
      const fullPath = path.join(outputDir, `${scene.id}-${sample.label}.png`);
      await sharp(buffer).png({compressionLevel: 9, adaptiveFiltering: true}).toFile(fullPath);
      const metadata = await sharp(fullPath).metadata();
      if (metadata.width !== WIDTH || metadata.height !== HEIGHT) {
        failed = true;
        console.error(`${scene.id} ${sample.label}: still has unexpected size ${metadata.width}×${metadata.height}.`);
        continue;
      }
      if (sample.label === 'action') {
        await copyFile(fullPath, path.join(outputDir, `${scene.id}.png`));
      }

      const phonePath = path.join(phoneDir, `${scene.id}-${sample.label}.png`);
      await sharp(fullPath).resize(phoneWidth, phoneHeight, {fit: 'fill', kernel: 'lanczos3'}).png({compressionLevel: 9}).toFile(phonePath);
      if (sample.label === 'action') phoneActionFiles.push(phonePath);
      stillCount += 1;
      console.log(`${scene.id} ${sample.label} @ frame ${sample.frame}: ${nodeCount} nodes, ${metadata.width}×${metadata.height} → phone ${phoneWidth}×${phoneHeight}.`);
    }
  }

  if (!failed && phoneActionFiles.length === SCENES.length) {
    const gutter = 16;
    const columns = 4;
    const rows = Math.ceil(phoneActionFiles.length / columns);
    const sheetWidth = columns * phoneWidth + (columns + 1) * gutter;
    const sheetHeight = rows * phoneHeight + (rows + 1) * gutter;
    const composites = await Promise.all(phoneActionFiles.map(async (file, index) => ({
      input: await readFile(file),
      left: gutter + (index % columns) * (phoneWidth + gutter),
      top: gutter + Math.floor(index / columns) * (phoneHeight + gutter),
    })));
    const sheetPath = path.join(phoneDir, 'action-contact-sheet.png');
    await sharp({create: {width: sheetWidth, height: sheetHeight, channels: 4, background: '#081119'}})
      .composite(composites)
      .png({compressionLevel: 9})
      .toFile(sheetPath);
    console.log(`Phone-size hero-action contact sheet → ${path.relative(root, sheetPath)} (${sheetWidth}×${sheetHeight}).`);
  }

  if (failed) process.exitCode = 1;
  else console.log(`Rendered ${stillCount} entry/action/hold/caption/exit stills and a phone-size action contact sheet.`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
