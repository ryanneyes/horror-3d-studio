import factory from '@echogarden/espeak-ng-emscripten';
const m = await factory();
const w = new m.eSpeakNGWorker();
w.set_voice('id'); w.set_rate(148);
const ssml = '<speak>Kontrakan ini murah.</speak>';
console.log('ssml:', JSON.stringify(ssml));
console.log('index of K =', ssml.indexOf('K'));
w.synthesize(ssml, (s, evs) => {
  if (!evs) return;
  for (const e of evs) {
    if (e.type !== 'word' && e.type !== 'sentence') continue;
    console.log(`  ${e.type.padEnd(9)} text_position=${String(e.text_position).padStart(3)} len=${e.word_length}  => slice(pos,len)=${JSON.stringify(ssml.substr(e.text_position, e.word_length))}  slice(pos-1,len)=${JSON.stringify(ssml.substr(e.text_position-1, e.word_length))}`);
  }
});
