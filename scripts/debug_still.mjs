import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'HorrorMain', browserExecutable, chromiumOptions: { gl: 'swangle' } });
// flat-lit diagnostic: crank ambient so every surface is visible regardless of light
await renderStill({ composition, serveUrl, output: 'out/debug_flat.png', frame: 450, browserExecutable, concurrency: 1,
  chromiumOptions: { gl: 'swangle' },
  envVariables: {},
  inputProps: {},
  imageFormat: 'png',
  scale: 0.4,
});
console.log('done');
