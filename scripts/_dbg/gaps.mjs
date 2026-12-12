import factory from '@echogarden/espeak-ng-emscripten';
const m = await factory();
const w = new m.eSpeakNGWorker();
w.set_voice('id+klatt6'); w.set_rate(148); w.set_pitch(38); w.set_range(62);

const ssml = '<speak>Kontrakan ini <emphasis level="moderate"><prosody rate="92%">murah</prosody></emphasis>.<break time="420ms"/><prosody rate="88%" pitch="-6Hz">Terlalu</prosody> murah.</speak>';
const words=[]; const lastPhoneme={};
let wi=0, cur=null;
w.synthesize(ssml,(s,evs)=>{
  if(!evs) return;
  for(const e of evs){
    if(e.type==='word'){ cur={pos:e.text_position,len:e.word_length,at:e.audio_position}; words.push(cur); }
    if(e.type==='phoneme' && cur){ cur.lastPhonemeAt = e.audio_position; }
  }
});
console.log('word events:');
for(const w2 of words){
  const txt = ssml.substr(w2.pos-1, w2.len);
  console.log(`  "${txt}" start=${w2.at}  lastPhoneme=${w2.lastPhonemeAt ?? '-'}`);
}
// gap = next start - (this start + lastPhonemeOffsetWithinWord)
for(let i=0;i<words.length-1;i++){
  const a=words[i], b=words[i+1];
  const gap = b.at - (a.lastPhonemeAt ?? a.at);
  console.log(`  gap after "${ssml.substr(a.pos-1,a.len)}" = ${gap} ms`);
}
