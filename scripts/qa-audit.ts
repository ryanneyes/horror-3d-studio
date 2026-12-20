import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import designTokens from '../design_tokens.json';
import storyboard from '../storyboard.json';
import {EPISODE, FPS, SCENES, TARGET_DURATION_IN_FRAMES, WIDTH, HEIGHT} from '../src/data/episode';
import {VOICEOVER} from '../src/data/voiceover';
import {SceneFrameView} from '../src/components/SceneFrameView';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures: string[] = [];
const pass = (message: string) => console.log(`PASS ${message}`);
const fail = (message: string) => failures.push(message);

interface TimelineRow {
  id: string;
  startFrame?: number;
  endFrame?: number;
  durationSec?: number;
  heroFrame?: number;
}

const parseTimeline = (text: string) => {
  const records: TimelineRow[] = [];
  let current: TimelineRow | undefined;
  for (const line of text.split(/\r?\n/)) {
    const id = line.match(/^  - id: (S\d{2})$/)?.[1];
    if (id) {
      if (current) records.push(current);
      current = {id};
      continue;
    }
    if (!current) continue;
    const start = line.match(/^    startFrame: (\d+)$/)?.[1];
    const end = line.match(/^    endFrame: (\d+)$/)?.[1];
    const duration = line.match(/^    durationSec: ([\d.]+)$/)?.[1];
    const hero = line.match(/^    heroFrame: (\d+)$/)?.[1];
    if (start) current.startFrame = Number(start);
    if (end) current.endFrame = Number(end);
    if (duration) current.durationSec = Number(duration);
    if (hero) current.heroFrame = Number(hero);
  }
  if (current) records.push(current);
  return records;
};

const renderFrame = (scene: (typeof SCENES)[number], frame: number) => renderToStaticMarkup(
  React.createElement(SceneFrameView, {
    scene,
    frame,
    globalFrame: scene.startFrame + frame,
    durationInFrames: scene.durationInFrames,
    voiceover: VOICEOVER,
  }),
);

const verifyBounds = (label: string, value: string | undefined, maxWidth: number, maxHeight: number) => {
  if (!value) {
    fail(`${label}: rendered safe-area bounds are missing.`);
    return;
  }
  const values = value.split(',').map(Number);
  if (values.length !== 4 || values.some((part) => !Number.isFinite(part))) {
    fail(`${label}: rendered safe-area bounds are malformed (${value}).`);
    return;
  }
  const [x, y, width, height] = values;
  if (x < 0 || y < 0 || x + width > maxWidth || y + height > maxHeight) {
    fail(`${label}: rendered safe-area box exceeds the ${maxWidth}×${maxHeight} canvas.`);
  }
};

const verify = async () => {
  const timelineText = await readFile(path.join(root, 'timeline.yaml'), 'utf8');
  const timeline = parseTimeline(timelineText);
  const storyboardShots = storyboard.shots;
  const canvas = designTokens.project.canvas;

  if (canvas.width !== WIDTH || canvas.height !== HEIGHT || canvas.fps !== FPS) fail('design_tokens.json does not match the 1080×1920 / 30 fps composition.');
  else pass('design tokens match the 1080×1920 / 30 fps composition.');
  if (EPISODE.durationInFrames !== TARGET_DURATION_IN_FRAMES || TARGET_DURATION_IN_FRAMES / FPS !== 75) fail('Fallback composition is not 75 seconds / 2,250 frames.');
  else pass('fallback composition is 75 seconds / 2,250 frames.');
  if (SCENES.length !== 8) fail(`Expected exactly eight scenes, found ${SCENES.length}.`);
  else pass('eight unique scene definitions found.');
  if (timeline.length !== SCENES.length || storyboardShots.length !== SCENES.length) fail('timeline.yaml, storyboard.json, and episode scene counts differ.');

  let expectedStart = 0;
  for (let index = 0; index < SCENES.length; index += 1) {
    const scene = SCENES[index];
    const row = timeline[index];
    const shot = storyboardShots[index] as {sceneId?: string; art?: string; heroFrame?: number; durationInFrames?: number; layers?: string[]; title?: string} | undefined;
    if (!row || !shot || row.id !== scene.id || shot.sceneId !== scene.id) {
      fail(`${scene.id}: scene IDs do not match across the three source files.`);
      continue;
    }
    if (scene.startFrame !== expectedStart || row.startFrame !== scene.startFrame || row.endFrame !== scene.startFrame + scene.durationInFrames) {
      fail(`${scene.id}: frames are not contiguous or disagree with timeline.yaml.`);
    }
    if (Math.abs((row.durationSec ?? 0) * FPS - scene.durationInFrames) > 0.01) fail(`${scene.id}: durationSec does not match its frame count.`);
    if (scene.heroFrame < 0 || scene.heroFrame >= scene.durationInFrames || row.heroFrame !== scene.heroFrame || shot.heroFrame !== scene.heroFrame) {
      fail(`${scene.id}: explicit hero action frame is missing or out of sync.`);
    }
    if (scene.title.trim().split(/\s+/).length > 4) fail(`${scene.id}: title exceeds four words.`);
    if (shot.art !== scene.art || !shot.layers?.includes('background') || !shot.layers.includes('midground') || !shot.layers.includes('foreground')) {
      fail(`${scene.id}: storyboard artwork/layer metadata is incomplete.`);
    }
    expectedStart += scene.durationInFrames;
  }
  if (expectedStart !== TARGET_DURATION_IN_FRAMES) fail(`Scene frame total is ${expectedStart}, expected ${TARGET_DURATION_IN_FRAMES}.`);
  else pass('timeline, storyboard, 8 scene IDs, frame ranges, and explicit key-action frames align.');

  const numericChecks = [
    {sceneId: 'S01', metric: '1509', phrases: ['seribu lima ratus sembilan']},
    {sceneId: 'S03', metric: '100 → 42', phrases: ['seratus', 'empat puluh dua']},
    {sceneId: 'S04', metric: '1.500°C', phrases: ['seribu lima ratus']},
    {sceneId: 'S04', metric: '1.538°C', phrases: ['seribu lima ratus tiga puluh delapan']},
    {sceneId: 'S06', metric: '1509', phrases: ['seribu lima ratus sembilan']},
  ];
  for (const check of numericChecks) {
    const scene = SCENES.find((entry) => entry.id === check.sceneId);
    const script = scene?.narration.map((beat) => beat.text.toLocaleLowerCase('id-ID')).join(' ') ?? '';
    if (!scene || !check.phrases.every((phrase) => script.includes(phrase))) fail(`${check.sceneId}: HUD figure ${check.metric} is not fully spoken in the narration.`);
  }
  if (numericChecks.every((check) => {
    const script = SCENES.find((entry) => entry.id === check.sceneId)?.narration.map((beat) => beat.text.toLocaleLowerCase('id-ID')).join(' ') ?? '';
    return check.phrases.every((phrase) => script.includes(phrase));
  })) pass('numeric story claims are spoken; 100 → 42 is explicitly a simulation and iron-melting comparison is narrated.');

  const visualClaims: Record<string, string[]> = {
    S01: ['>1509</text>', 'SKENARIO ALTERNATIF'],
    S02: ['>SUNGAI MUSI</text>'],
    S03: ['>INDEKS • SIMULASI</text>', '>100</text>', '>42</text>'],
    S04: ['>1.500°C</text>', '1.538°C', 'BESI MURNI'],
    S05: ['REKAAN • 1509'],
    S06: ['1509 • SKENARIO'],
    S07: ['>SUAR</text>', 'BUKAN PELURU'],
    S08: ['>MUSI</text>', '>RADAR</text>'],
  };
  for (const scene of SCENES) {
    const markup = renderFrame(scene, scene.heroFrame);
    for (const claim of visualClaims[scene.id] ?? []) {
      if (!markup.includes(claim)) fail(`${scene.id}: the visual does not show required on-screen claim “${claim}”.`);
    }
  }
  if (failures.every((message) => !message.includes('visual does not show'))) pass('required alternate-history, simulation, temperature, and scene-context labels render on screen.');

  const sampleKeys = (scene: (typeof SCENES)[number]) => {
    const candidates: Array<[string, number]> = [
      ['entry', 0],
      ['action', scene.heroFrame],
      ['hold', Math.min(scene.durationInFrames - 1, scene.heroFrame + FPS)],
      ['caption', Math.floor(scene.durationInFrames * 0.68)],
      ['exit', scene.durationInFrames - 1],
    ];
    return [...new Map(candidates.map(([label, frame]) => [frame, [label, frame] as [string, number]])).values()];
  };

  let smallestNodeCount = Number.POSITIVE_INFINITY;
  let sampledFrames = 0;
  for (const scene of SCENES) {
    let entryMarkup = '';
    let actionMarkup = '';
    for (const [label, frame] of sampleKeys(scene)) {
      const svg = renderFrame(scene, frame);
      sampledFrames += 1;
      if (label === 'entry') entryMarkup = svg;
      if (label === 'action') actionMarkup = svg;
      const nodes = (svg.match(/<(?:svg|g|defs|rect|circle|ellipse|path|line|polyline|polygon|text|tspan|linearGradient|radialGradient|filter|feGaussianBlur|feMerge|feMergeNode)\b/g) ?? []).length;
      smallestNodeCount = Math.min(smallestNodeCount, nodes);
      if (nodes <= 60) fail(`${scene.id} ${label}: rendered SVG has only ${nodes} vector nodes; the scene artwork is missing.`);
      if (!svg.includes(`data-art="${scene.art}"`) || !svg.includes(`data-scene-frame="${scene.id}:${frame}"`)) {
        fail(`${scene.id} ${label}: expected scene artwork/frame metadata did not render.`);
      }
      if (!svg.includes('data-safe-zone="title"') || !svg.includes('data-safe-zone="caption"')) fail(`${scene.id} ${label}: title or caption safe-zone metadata is missing.`);
      const captionCount = Number(svg.match(/data-visible-words="(\d+)"/)?.[1]);
      if (!Number.isFinite(captionCount) || captionCount < 1 || captionCount > 3) fail(`${scene.id} ${label}: caption has ${captionCount} visible words; max is 3.`);
      const titleTextWidth = Number(svg.match(/data-role="scene-title"[^>]*data-text-width="([\d.]+)"/)?.[1]);
      const captionTextWidth = Number(svg.match(/data-role="caption-text"[^>]*data-text-width="([\d.]+)"/)?.[1]);
      if (!Number.isFinite(titleTextWidth) || titleTextWidth > 920) fail(`${scene.id} ${label}: title text exceeds its 920 px safe width.`);
      if (!Number.isFinite(captionTextWidth) || captionTextWidth * 1.065 > 874) fail(`${scene.id} ${label}: caption text/pop exceeds the card's 874 px inner width.`);
      const titleBounds = svg.match(/data-safe-zone="title"[^>]*data-bounds="([^"]+)"/)?.[1];
      const captionBounds = svg.match(/data-safe-zone="caption"[^>]*data-bounds="([^"]+)"/)?.[1];
      verifyBounds(`${scene.id} ${label} title`, titleBounds, WIDTH, HEIGHT);
      verifyBounds(`${scene.id} ${label} caption`, captionBounds, WIDTH, HEIGHT);
      if (svg.includes('NaN') || svg.includes('Infinity')) fail(`${scene.id} ${label}: non-finite SVG geometry found.`);
    }
    if (entryMarkup === actionMarkup) fail(`${scene.id}: entry and hero-action frames are visually identical; deterministic motion is missing.`);
  }
  if (smallestNodeCount > 60) pass(`${sampledFrames} entry/action/hold/caption/exit frames render with layered SVG and safe title/caption geometry (minimum ${smallestNodeCount} nodes).`);

  if (VOICEOVER.status === 'generated') {
    const totalSec = VOICEOVER.totalDurationInFrames / VOICEOVER.fps;
    if (totalSec < 65 || totalSec > 80) fail(`Generated voice timeline is ${totalSec.toFixed(2)}s, outside the 65–80s gate.`);
    const expectedBeats = SCENES.flatMap((scene) => scene.narration.map((beat) => beat.id));
    if (VOICEOVER.beats.length !== expectedBeats.length || VOICEOVER.beats.some((beat, index) => beat.beatId !== expectedBeats[index] || beat.words.length === 0)) {
      fail('Generated voice manifest is missing one or more exact per-word boundaries.');
    } else pass(`generated voice manifest has ${VOICEOVER.beats.length} MP3 beats and measured word-boundary arrays (${totalSec.toFixed(2)}s).`);
  } else {
    pass('voice generation is pending; silent-preview captions are explicitly marked as estimates, not fabricated word timestamps.');
  }

  if (failures.length > 0) {
    console.error('\nQA FAILED:');
    for (const item of failures) console.error(`- ${item}`);
    process.exitCode = 1;
  } else {
    console.log('\nQA PASSED.');
  }
};

verify().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
