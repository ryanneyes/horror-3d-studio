import { continueRender, delayRender, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';

/**
 * Muat font lokal (public/fonts/) — OFL license, offline-safe.
 * delayRender menjamin frame pertama tidak dirender sebelum font siap.
 */
const fontHandle = delayRender('load local fonts');

const loads = [
  loadFont({
    family: 'Plus Jakarta Sans',
    url: staticFile('fonts/PlusJakartaSans-SemiBold.ttf'),
    weight: '600',
  }),
  loadFont({
    family: 'Inter',
    url: staticFile('fonts/Inter-ExtraBold.ttf'),
    weight: '800',
  }),
];

Promise.all(loads)
  .then(() => continueRender(fontHandle))
  .catch((err) => {
    console.error('[fonts] gagal memuat font lokal, fallback system-ui:', err);
    continueRender(fontHandle);
  });
