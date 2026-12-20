import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets_manifest.json'), 'utf8'));
const storyboard = JSON.parse(fs.readFileSync(path.join(root, 'storyboard.json'), 'utf8'));
const missing = [];
const blenderQaPath = path.join(root,'out/blender_build_qa.json');
let found = 0;
for (const group of ['models','textures','hdri','audio','fonts']) {
  for (const asset of manifest[group] ?? []) {
    const paths = group === 'textures'
      ? [asset.albedo, asset.normal, asset.roughness].filter(Boolean)
      : [asset.file].filter(Boolean);
    for (const relative of paths) {
      const absolute = path.join(root, manifest.baseDir, relative);
      if (fs.existsSync(absolute) && fs.statSync(absolute).size > 0) found++;
      else {
        missing.push({group,id:asset.id,file:relative,status:asset.status,allowed:asset.status?.includes('FALLBACK') || asset.status === 'PROCEDURAL_ALLOWED' || asset.status === 'NOT_GENERATED' || asset.status === 'PROCEDURAL_SCRIPT_AVAILABLE' || asset.status === 'SYSTEM_FALLBACK'});
      }
    }
  }
}
const errors = [];
if (storyboard.fps !== 60) errors.push(`expected storyboard fps=60, got ${storyboard.fps}`);
if (storyboard.totalFrames !== 4440 && !fs.existsSync(path.join(root,'public/assets/audio/word_boundaries.json'))) errors.push(`draft should total 4440 frames; got ${storyboard.totalFrames}`);
for (let i=0;i<storyboard.shots.length;i++) {
  const s=storyboard.shots[i];
  if (s.frameRange[1] <= s.frameRange[0]) errors.push(`${s.shotId}: invalid frameRange`);
  if (i && storyboard.shots[i-1].frameRange[1] !== s.frameRange[0]) errors.push(`${s.shotId}: non-contiguous frame range`);
  for (const p of s.subtitles ?? []) if (p.endFrame <= p.startFrame) errors.push(`${s.shotId}: invalid subtitle interval`);
}
const missingFallbacks=missing.filter(x=>x.allowed);
const missingRequired=missing.filter(x=>!x.allowed);
console.log(`Asset audit: ${found} file(s) present; ${missingFallbacks.length} declared fallback/system asset(s) absent; ${missingRequired.length} undeclared missing file(s).`);
for (const m of missingFallbacks) console.log(`[FALLBACK_PROCEDURAL] ${m.group}/${m.id}: ${m.file} is not installed.`);
for (const m of missingRequired) console.error(`[MISSING_REQUIRED] ${m.group}/${m.id}: ${m.file}`);
for (const e of errors) console.error(`[TIMELINE_ERROR] ${e}`);
const subtitleSources=[...new Set(storyboard.shots.map(s=>s.subtitleTimingSource))];
console.log(`Timeline audit: ${storyboard.shots.length} scenes, ${storyboard.totalFrames} frames @ ${storyboard.fps} fps; subtitles=${storyboard.shots.reduce((n,s)=>n+(s.subtitles?.length??0),0)} (${subtitleSources.join(', ')}).`);
if (fs.existsSync(blenderQaPath)) {
  const qa=JSON.parse(fs.readFileSync(blenderQaPath,'utf8'));
  if (qa.fps!==60) errors.push(`Blender QA fps is ${qa.fps}, expected 60`);
  if (qa.groundingGate==='FAIL') errors.push('Blender grounding audit failed');
  const slap=qa.shots?.s03_slap_miss;
  if (!slap) console.warn('[BLOCKED_ANTI_CLIP] Blender QA report has no slap-clearance proxy result.');
  else if (slap.handToChestProxyMinM < slap.requiredMinM) errors.push(`slap proxy clearance ${slap.handToChestProxyMinM}m < ${slap.requiredMinM}m`);
  else console.log(`[PROXY_ONLY] Hand/chest clearance ${slap.handToChestProxyMinM}m; this is not rig/mesh collision validation.`);
  console.log(`Blender grounding gate: ${qa.groundingGate ?? 'UNRECORDED'} (${qa.grounding?.length ?? 0} snap checks).`);
} else console.warn('[BLOCKED_BLENDER_QA] Blender executable is absent or scene has not been built; bounds/grounding gate not run.');
if (!fs.existsSync(path.join(root,manifest.baseDir,'audio/vo_full.wav'))) console.warn('[BLOCKED_AUDIO_SYNC] VO WAV is missing; current subtitle timing remains proportional, not measured.');
if (missingRequired.length || errors.length) process.exitCode=1;
