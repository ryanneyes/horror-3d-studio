import { continueRender, delayRender, staticFile } from 'remotion';

/**
 * Local Plus Jakarta Sans loader.
 *
 * The production spec calls `@remotion/google-fonts`'s `loadFont()`, but that
 * package fetches WOFF2 files from fonts.gstatic.com at render time. This
 * sandbox (and any offline render host) cannot reach that CDN, so the same
 * `loadFont()` API is served from the variable TTF in `public/fonts/`,
 * downloaded from the google/fonts GitHub repository.
 */
let started = false;

export const loadFont = (): void => {
  if (started || typeof document === 'undefined') {
    return;
  }
  started = true;
  const handle = delayRender('Loading Plus Jakarta Sans (local)');
  const face = new FontFace(
    'Plus Jakarta Sans',
    `url('${staticFile('fonts/PlusJakartaSans.ttf')}') format('truetype')`,
    { weight: '200 800', style: 'normal' }
  );
  face
    .load()
    .then((loaded) => {
      // TS DOM lib (5.3) types FontFaceSet without `add`, though the runtime has it.
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
      continueRender(handle);
    })
    .catch(() => {
      // Fall back to 'Montserrat', sans-serif from FONT_FAMILY.
      continueRender(handle);
    });
};
