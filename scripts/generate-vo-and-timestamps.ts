import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseFile} from 'music-metadata';
import {EdgeTTS} from 'node-edge-tts';
import {EPISODE, FPS, SCENES, type NarrationBeat, type VoiceEmotion} from '../src/data/episode';
import type {VoiceBeatManifest, VoiceSceneManifest, VoiceWord} from '../src/data/voiceover';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const audioDir = path.join(root, 'public/audio/generated');
const manifestPath = path.join(root, 'src/data/voiceover-manifest.json');
const VOICE = 'id-ID-ArdiNeural';
const LANGUAGE = 'id-ID';
const OUTPUT_FORMAT = 'audio-24khz-96kbitrate-mono-mp3';

const EMOTION_PRESETS: Record<VoiceEmotion, {rate: string; pitch: string}> = {
  curious: {rate: '+2%', pitch: '+1Hz'},
  tense: {rate: '+8%', pitch: '+2Hz'},
  wonder: {rate: '-2%', pitch: '+1Hz'},
  epic: {rate: '+4%', pitch: '-1Hz'},
  calm: {rate: '-2%', pitch: '-1Hz'},
};

// Spoken spellings are kept separate from the displayed script. Add one-token entries here;
// one returned WordBoundary still maps to one visible canonical word.
const PRONUNCIATION_DICTIONARY: Array<{display: string; spoken: string}> = [
  {display: 'Penicillium', spoken: 'penisilium'},
  {display: 'Sriwijaya', spoken: 'Sriwijaya'},
];

interface Boundary {
  part?: string;
  start?: number;
  end?: number;
}

const normalizeForSpeech = (text: string) => {
  let normalized = text;
  for (const entry of PRONUNCIATION_DICTIONARY) {
    const escaped = entry.display.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    normalized = normalized.replace(new RegExp(escaped, 'gi'), entry.spoken);
  }
  return normalized;
};

const exactWords = (displayText: string, boundaries: Boundary[]): VoiceWord[] => {
  const displayWords = displayText.match(/\S+/g) ?? [];
  const valid = boundaries
    .filter((boundary) => Number.isFinite(boundary.start) && Number.isFinite(boundary.end) && (boundary.end as number) > (boundary.start as number))
    .sort((a, b) => (a.start as number) - (b.start as number));

  if (valid.length !== displayWords.length) {
    throw new Error(
      `Edge-TTS returned ${valid.length} word boundaries for ${displayWords.length} displayed tokens: "${displayText}". Refusing to fabricate timings; inspect the returned subtitle chunks.`,
    );
  }

  return valid.map((boundary, index) => ({
    text: displayWords[index],
    startMs: Math.max(0, Number(boundary.start)),
    endMs: Math.max(0, Number(boundary.end)),
  }));
};

const synthesizeBeat = async (beat: NarrationBeat) => {
  const spokenText = normalizeForSpeech(beat.text);
  const preset = EMOTION_PRESETS[beat.emotion];
  const tts = new EdgeTTS({
    voice: VOICE,
    lang: LANGUAGE,
    outputFormat: OUTPUT_FORMAT,
    saveSubtitles: true,
    rate: preset.rate,
    pitch: preset.pitch,
    timeout: 60000,
  });
  const audioChunks: Buffer[] = [];
  const boundaries: Boundary[] = [];

  for await (const chunk of tts.streamAudio(spokenText)) {
    if (Buffer.isBuffer(chunk)) {
      audioChunks.push(chunk);
    } else if (chunk && typeof chunk === 'object') {
      boundaries.push(chunk as Boundary);
    }
  }

  const audio = Buffer.concat(audioChunks);
  if (audio.length < 1000) throw new Error(`No usable audio bytes returned for ${beat.id}.`);
  const audioPath = path.join(audioDir, `${beat.id}.mp3`);
  await writeFile(audioPath, audio);
  const metadata = await parseFile(audioPath);
  const durationSec = metadata.format.duration;
  if (!durationSec || !Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(`Could not measure the MP3 duration for ${beat.id}.`);
  }
  const words = exactWords(beat.text, boundaries);
  const durationMs = durationSec * 1000;
  if (words.some((word) => word.startMs >= durationMs + 100 || word.endMs > durationMs + 150)) {
    throw new Error(`WordBoundary values exceed the measured MP3 duration for ${beat.id}.`);
  }
  return {audioPath, durationMs, words};
};

const main = async () => {
  await mkdir(audioDir, {recursive: true});
  const allBeats = SCENES.flatMap((scene) => scene.narration.map((beat) => ({scene, beat})));
  const manifestBeats: VoiceBeatManifest[] = [];
  const manifestScenes: VoiceSceneManifest[] = [];
  let cursor = 0;
  let globalBeatIndex = 0;

  for (const scene of SCENES) {
    const sceneStart = cursor;
    for (const beat of scene.narration) {
      const generated = await synthesizeBeat(beat);
      const durationInFrames = Math.ceil((generated.durationMs * FPS) / 1000);
      const relativeAudioPath = `audio/generated/${beat.id}.mp3`;
      manifestBeats.push({
        beatId: beat.id,
        sceneId: scene.id,
        audioPath: relativeAudioPath,
        startFrame: cursor,
        durationInFrames,
        audioDurationMs: Number(generated.durationMs.toFixed(3)),
        words: generated.words,
      });
      cursor += durationInFrames;
      globalBeatIndex += 1;
      if (globalBeatIndex < allBeats.length) {
        // The breath pause is real silence between separate MP3 beats, not a guessed word timestamp.
        cursor += Math.ceil((beat.pauseAfterMs * FPS) / 1000);
      }
      console.log(`${beat.id}: ${generated.durationMs.toFixed(0)} ms, ${generated.words.length} word boundaries, ${EMOTION_PRESETS[beat.emotion].rate}/${EMOTION_PRESETS[beat.emotion].pitch}`);
    }
    manifestScenes.push({
      sceneId: scene.id,
      startFrame: sceneStart,
      durationInFrames: cursor - sceneStart,
    });
  }

  const minFrames = 65 * FPS;
  const maxFrames = 80 * FPS;
  if (cursor > maxFrames) {
    throw new Error(`Narration is ${(cursor / FPS).toFixed(2)}s, over the 80s limit. Shorten beats or increase their rate; the output has not been marked render-ready.`);
  }
  const tailHoldFrames = Math.max(0, minFrames - cursor);
  if (tailHoldFrames > 0) {
    const lastScene = manifestScenes[manifestScenes.length - 1];
    lastScene.durationInFrames += tailHoldFrames;
    cursor += tailHoldFrames;
  }

  const output = {
    status: 'generated' as const,
    fps: FPS,
    totalDurationInFrames: cursor,
    totalDurationSec: Number((cursor / FPS).toFixed(3)),
    beats: manifestBeats,
    scenes: manifestScenes,
    generatedAt: new Date().toISOString(),
    notes: [
      `Voice: ${VOICE}; language: ${LANGUAGE}.`,
      'Word boundaries are streamed from node-edge-tts in milliseconds; scene and audio frames use measured MP3 durations rounded up at 30 fps.',
      ...(tailHoldFrames > 0 ? [`Added ${(tailHoldFrames / FPS).toFixed(2)} seconds of silent visual tail to meet the 65-second minimum.`] : []),
      'The medical 100 → 42 index and the 1509-era steamship/port are explicitly fictional scenario devices.',
    ],
  };
  await writeFile(manifestPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`\nGenerated ${manifestBeats.length} short voice clips: ${EPISODE.title}`);
  console.log(`Total timeline: ${output.totalDurationSec}s / ${output.totalDurationInFrames} frames at ${FPS} fps.`);
  console.log(`Word timing manifest: ${path.relative(root, manifestPath)}`);
};

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Voice generation failed: ${message}`);
  if (/fetch|websocket|network|timeout|connect/i.test(message)) {
    console.error('The Edge-TTS service is online-only. Run `npm run tts` in an environment where Microsoft Edge TTS is reachable; no fallback word timings are invented here.');
  }
  process.exitCode = 1;
});
