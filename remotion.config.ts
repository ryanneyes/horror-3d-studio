import { Config } from '@remotion/cli/config';

// Headless Chromium bundled via @sparticuz/chromium (offline sandbox: the
// default Chrome download CDN is unreachable). Extract with:
//   cd tools && node -e "require('@sparticuz/chromium').executablePath().then(console.log)"
Config.setBrowserExecutable('/tmp/chromium');

Config.setOverwriteOutput(true);
Config.setVideoImageFormat('jpeg');
Config.setConcurrency(2);
