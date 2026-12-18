/**
 * Remotion config — patterns adapted from remotion-dev/template-three:
 * https://github.com/remotion-dev/template-three (verified in REPO_REFERENCES.md)
 *
 * Note: when using the Node.js APIs the config file doesn't apply —
 * pass options directly to the APIs instead.
 * All configuration options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
