#!/usr/bin/env node
/**
 * qa_stills.mjs — SKILL.md §6.2 still-frame QC.
 * Renders 1 PNG per shot at the shot midpoint into out/qa/ BEFORE the full render.
 *
 *   node scripts/qa_stills.mjs [--only=SH03] [--frame=60]
 *
 * Requires a Remotion browser (npx remotion browser ensure) and network on first run.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

const root = process.cwd();
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith("--only="))?.slice(7);
const forceFrame = args.find((a) => a.startsWith("--frame="))?.slice(8);

const timeline = parseYaml(readFileSync(path.join(root, "timeline.yaml"), "utf8"));
const storyboard = JSON.parse(readFileSync(path.join(root, "storyboard.json"), "utf8"));
const fps = timeline.episode.fps;

const sceneById = new Map(timeline.scenes.map((s) => [s.id, s]));
mkdirSync(path.join(root, "out", "qa"), { recursive: true });

const shots = storyboard.shots.filter((s) => !only || s.id === only);
if (shots.length === 0) {
  console.error(`no shots matched ${only}`);
  process.exit(1);
}

let failed = 0;
for (const shot of shots) {
  const scene = sceneById.get(shot.sceneId);
  if (!scene) {
    console.error(`✗ ${shot.id}: scene ${shot.sceneId} not found in timeline.yaml`);
    failed++;
    continue;
  }
  const mid = forceFrame
    ? Number(forceFrame)
    : Math.floor((scene.startFrame + scene.endFrame - 1) / 2);
  const out = path.join(root, "out", "qa", `${shot.id}.png`);
  console.log(`→ ${shot.id} frame ${mid} (${shot.shotType})`);
  // Remotion composition ids may only contain a-z A-Z 0-9 CJK and "-" (no underscores)
  const compositionId = timeline.episode.id.replace(/_/g, "-");
  const res = spawnSync(
    "npx",
    ["remotion", "still", "src/index.ts", compositionId, out, `--frame=${mid}`, "--log=error"],
    { cwd: root, stdio: "inherit" }
  );
  if (res.status !== 0) {
    console.error(`  ✗ still failed for ${shot.id} (status ${res.status})`);
    failed++;
  }
}

if (failed) {
  console.error(`\n${failed} still(s) failed — fix before the full render (SKILL.md §6.2).`);
  process.exit(1);
}
console.log(`\n✓ ${shots.length} still(s) written to out/qa/ — review feet contact, sign readability, camera clipping, caption overlap.`);
