import factory from '@echogarden/espeak-ng-emscripten';
const m = await factory();
const w = new m.eSpeakNGWorker();
w.set_voice('id'); w.set_rate(148); w.set_pitch(38); w.set_range(62);
const ssml = '<speak>Kontrakan ini <emphasis level="moderate">murah</emphasis>.<break time="420ms"/>Terlalu murah.</speak>';
console.log('SSML len', ssml.length);
w.synthesize(ssml, (s, evs) => {
  if (!evs) return;
  for (const e of evs) {
    if (e.type === 'samplerate') continue;
    console.log(`  type=${String(e.type).padEnd(9)} pos=${String(e.text_position).padStart(3)} len=${String(e.word_length).padStart(2)} at=${e.audio_position}`);
  }
});
