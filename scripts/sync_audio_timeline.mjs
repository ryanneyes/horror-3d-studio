import fs from 'node:fs';
import path from 'node:path';
import {parse, stringify} from 'yaml';

const root=process.cwd();
const timelinePath=path.join(root,'timeline.yaml');
const metadataPath=path.join(root,'public/assets/audio/word_boundaries.json');
if(!fs.existsSync(metadataPath)) throw new Error('No word_boundaries.json found; synthesize VO first.');
const timeline=parse(fs.readFileSync(timelinePath,'utf8'));
const metadata=JSON.parse(fs.readFileSync(metadataPath,'utf8'));
let cursor=0;
for(const scene of timeline.scenes){
  const aligned=metadata.scenes?.[scene.id];
  if(!aligned || !Number.isFinite(aligned.durationSec)) throw new Error(`Missing measured VO duration: ${scene.id}`);
  scene.start_sec=Number(cursor.toFixed(6));
  scene.audio_duration_sec=Number(aligned.durationSec.toFixed(6));
  scene.duration_sec=Number((aligned.durationSec+(aligned.padSec??0.02)).toFixed(6));
  scene.audio_timing_source=aligned.timingSource;
  cursor+=scene.duration_sec;
}
timeline.project.total_frames_draft=Math.round(cursor*timeline.project.fps);
timeline.project.total_duration_sec=Number(cursor.toFixed(6));
fs.writeFileSync(timelinePath,stringify(timeline));
console.log(`Synced timeline to measured VO: ${cursor.toFixed(3)}s · ${timeline.project.total_frames_draft} frames @ ${timeline.project.fps}fps (includes ${metadata.scenes[timeline.scenes[0].id].padSec}s scene pad).`);
