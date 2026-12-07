import { Config } from '@remotion/cli/config';

/**
 * Render configuration — memory-frugal and deterministic for cloud runners.
 * The browser executable is only pinned when REMOTION_BROWSER_EXECUTABLE is
 * set (the Arena sandbox pins a bundled Chromium; GitHub Actions lets Remotion
 * download its own headless shell, as Coldframe expects).
 */
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(82);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('swangle');

// Social short: CRF 23 keeps a clean dark image at a sane bitrate.
// (Dark 3D scenes compress brilliantly once banding is avoided by the grain layer.)
Config.setCrf(23);

if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}
