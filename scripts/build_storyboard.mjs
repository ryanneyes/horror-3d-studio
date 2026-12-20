import fs from 'node:fs';
import path from 'node:path';
import {parse} from 'yaml';

const root = process.cwd();
const timeline = parse(fs.readFileSync(path.join(root, 'timeline.yaml'), 'utf8'));
const alignmentPath = path.join(root, 'public/assets/audio/word_boundaries.json');
const alignment = fs.existsSync(alignmentPath) ? JSON.parse(fs.readFileSync(alignmentPath, 'utf8')) : null;
const fps = timeline.project.fps;
const cameraPresets = {
  hero_push_macro: {fov: 40, startPos: [.18,1.38,1.12], endPos: [.08,1.3,.85], target: [0,1.03,-.4]},
  pull_reveal_two_sleepers: {fov: 42, startPos: [-.95,2.25,2.15], endPos: [.55,2.05,1.85], target: [-.12,.95,-.4]},
  track_mosquito_flight: {fov: 38, startPos: [.8,1.65,1.4], endPos: [.1,1.25,.55], target: [0,1.18,-.08]},
  slowmo_slap_dodge: {fov: 44, startPos: [.42,1.15,.92], endPos: [.35,1.05,.78], target: [-.2,1.01,-.35]},
  orbit_thermal_human: {fov: 40, startPos: [-1.2,1.8,1.6], endPos: [1.1,1.5,1.5], target: [-.25,.95,-.3]},
  dolly_skin_cross_section: {fov: 36, startPos: [0,.95,2.25], endPos: [.22,.72,1.65], target: [0,.35,0]},
  studio_split_compare: {fov: 38, startPos: [0,1.15,3.1], endPos: [0,1.12,2.7], target: [0,.95,0]},
  xray_abdomen_closeup: {fov: 34, startPos: [.95,.58,.65], endPos: [.68,.52,.45], target: [0,.48,0]},
  overhead_contrast_pan: {fov: 44, startPos: [0,3.1,1.2], endPos: [0,2.75,.95], target: [0,.6,-.3]},
  fan_wind_sweep: {fov: 42, startPos: [-1.45,1.35,1.85], endPos: [1.15,1.45,1.85], target: [0,.95,-.2]},
  final_pull_out_smile: {fov: 42, startPos: [.25,1.25,1.2], endPos: [-.35,2.05,2.6], target: [0,.92,-.38]},
};
const visual = {
  s00_hook_thumbnail: ['Hook / macro bedroom',['env_bedroom_set','char_human_male_a','char_human_male_b','insect_mosquito_hero'],'mosquito_target'],
  s01_co2_magnet: ['Elevated two-sleeper reveal',['env_bedroom_set','char_human_male_a','char_human_male_b','insect_mosquito_hero'],'co2_plume'],
  s02_radar_antenna: ['Mosquito antenna macro',['insect_mosquito_hero'],'antenna_radar'],
  s03_slap_miss: ['Slow-motion slap dodge',['env_bedroom_set','char_human_male_a','insect_mosquito_hero'],'airflow_dodge'],
  s04_thermal_and_lactic: ['Thermal body scan',['char_human_male_a','char_human_male_b','insect_mosquito_hero'],'thermal_fresnel'],
  s05_skin_cutaway: ['Skin microbiome cross-section',['prop_skin_block'],'layered_cutaway'],
  s06_blood_type_compare: ['Blood group comparison',['char_human_male_a','char_human_male_b'],'comparison_labels'],
  s07_only_female: ['Female mosquito abdomen macro',['insect_mosquito_hero','prop_skin_block'],'xray_abdomen'],
  s08_dark_clothes: ['Dark-clothes silhouette contrast',['char_human_male_a','char_human_male_b'],'silhouette_compare'],
  s09_fan_solution: ['Fan airflow solution',['env_bedroom_set','prop_fan_standing','char_human_male_a','insect_mosquito_hero'],'airflow_solution'],
  s10_punchline_outro: ['Warm morning pull-back',['env_bedroom_set','char_human_male_a','char_human_male_b','prop_fan_standing','insect_mosquito_hero'],'outro'],
};

function proportionalPhrases(text, startFrame, endFrame) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const groups=[];
  for(let i=0;i<words.length;i+=8) groups.push(words.slice(i,i+8));
  const weights=groups.map(g=>g.join(' ').length+3);
  const weightTotal=weights.reduce((a,b)=>a+b,0)||1;
  const duration=endFrame-startFrame;
  let cursor=startFrame;
  return groups.map((group,index)=>{
    const next=index===groups.length-1?endFrame:Math.min(endFrame,cursor+Math.max(1,Math.round(duration*weights[index]/weightTotal)));
    const split=Math.min(4,group.length);
    const phrase={startFrame:cursor,endFrame:Math.max(cursor+1,next),line1:group.slice(0,split).join(' ')};
    if(group.length>split) phrase.line2=group.slice(split,split+4).join(' ');
    cursor=next;
    return phrase;
  });
}
function alignedPhrases(words, sceneStartFrame, sceneEndFrame) {
  const groups=[];
  let group=[];
  for(const word of words){
    group.push(word);
    if(group.length>=8 || /[.!?]$/.test(word.text ?? '')) {groups.push(group);group=[];}
  }
  if(group.length) groups.push(group);
  return groups.map((items)=>{
    const startFrame=sceneStartFrame+Math.round((items[0].startSec??0)*fps);
    const endFrame=Math.min(sceneEndFrame,sceneStartFrame+Math.round((items.at(-1).endSec??0)*fps));
    const text=items.map(w=>w.text).join(' ').trim().split(/\s+/);
    const cut=Math.min(4,text.length);
    const p={startFrame:Math.max(sceneStartFrame,startFrame),endFrame:Math.max(startFrame+1,endFrame),line1:text.slice(0,cut).join(' ')};
    if(text.length>cut)p.line2=text.slice(cut,cut+4).join(' ');
    return p;
  });
}

const shots=timeline.scenes.map((scene)=>{
  const audio=alignment?.scenes?.[scene.id];
  const startSec=scene.start_sec;
  const startFrame=Math.round(startSec*fps);
  const durationSec=scene.duration_sec;
  const endFrame=Math.round((startSec+durationSec)*fps);
  const [shotType,visibleAssets,visualKey]=visual[scene.id]??['Documentary shot',[],'fallback'];
  const camera=cameraPresets[scene.camera_preset]??null;
  const callout=scene.callout_pill?{text:scene.callout_pill.text,localFrameStart:Math.round(scene.callout_pill.show_at_sec*fps),localFrameEnd:Math.round((scene.callout_pill.show_at_sec+scene.callout_pill.duration_sec)*fps)}:null;
  const subtitles=audio?.words?.length?alignedPhrases(audio.words,startFrame,endFrame):proportionalPhrases(scene.vo_text,startFrame,endFrame);
  const qaCheck=['Procedural geometry is a visual placeholder; inspect bounds and contact before production.',...(scene.id==='s03_slap_miss'?['Hand-to-chest clearance must remain >= 0.24 m; current procedural proxy is not a skinned-rig collision test.']:[]),...(scene.id==='s05_skin_cutaway'?['Avoid coplanar cutaway faces and z-fighting.']:[]),...(scene.id==='s09_fan_solution'?['Fan base must be at y=0; rotation must be frame-derived.']:[])];
  return {
    shotId:scene.id,frameRange:[startFrame,endFrame],shotType,visualKey,visibleAssets,mood:scene.mood,cameraPreset:scene.camera_preset,camera,
    voText:scene.vo_text,subtitles,subtitleTimingSource:audio?.words?.length?'edge-tts-word-boundaries':'proportional-estimate',
    transitionOut:scene.transition_out,whipBlurOnExit:scene.transition_out?.startsWith('whip_pan')??false,shaderOverlay:scene.shader_overlay??null,
    rings:scene.target_ring?.enabled?[{assetId:scene.target_ring.target_asset,double:Boolean(scene.target_ring.double),radius:.14}]:[],pills:callout?[callout]:[],sfxCues:scene.sfx_cues??[],
    antiClip:scene.anti_clip_guard?{guard:scene.anti_clip_guard,minHandToChestM:.24,status:'proxy-only'}:null,qaCheck,fallbackStatus:'PROCEDURAL_PLACEHOLDER'
  };
});
const totalFrames=shots.at(-1)?.frameRange[1]??0;
const result={storyboardVersion:'1.1.0',episodeId:timeline.project.id,fps,resolution:timeline.project.resolution,totalDurationSec:totalFrames/fps,totalFrames,shots};
fs.writeFileSync(path.join(root,'storyboard.json'),`${JSON.stringify(result,null,2)}\n`);
console.log(`Built ${shots.length} shots · ${totalFrames} frames · ${totalFrames/fps}s @ ${fps} fps${alignment?' · audio metadata loaded':' · subtitles are proportional estimates'}`);
