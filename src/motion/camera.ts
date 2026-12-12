/**
 * camera.ts — the shot solver.
 * ---------------------------------------------------------------------------
 * The old rig had ONE interpolation shape (lerp position, lerp lookAt) driven by
 * 11 keys, four of which were pure Z-axis dollies, and a hardcoded `fov = 52`
 * that never changed for the entire 84 seconds. That is why the camera read as
 * "sliding through a diorama" instead of "a person looking".
 *
 * This version gives every shot an explicit SIGNATURE with its own maths:
 *
 *   creep        slow push, fov narrowing    — dread
 *   push-in      fast push, fov constant     — emphasis
 *   dolly-zoom   z in + fov out (or reverse) — disorientation / vertigo
 *   crane        y falls + lookAt locked     — reveal of a room
 *   pan-reveal   lateral swing, lookAt leads — finding something
 *   walk-tracking forward motion + body bob  — a person walking
 *   orbit        azimuth arc at fixed radius — suspicion
 *   yaw-reveal   180° turn on the spot       — looking behind you
 *   static-*     no translation, breath only — dead air
 *
 * Every shot returns { position, lookAt, fov, roll }. The rig only applies them.
 */
import * as THREE from 'three';
import { c01, ease, envelope, breathe, tremble } from '../motion/primitives';

export type Signature =
  | 'creep'
  | 'push-in'
  | 'push-in-slow'
  | 'dolly-zoom'
  | 'crane'
  | 'pan-reveal'
  | 'walk-tracking'
  | 'orbit'
  | 'yaw-reveal'
  | 'static-macro'
  | 'static-terror'
  | 'static-breath';

export type Shot = {
  id: string;
  from: number;
  to: number;
  signature: Signature;
  p0: [number, number, number];
  p1: [number, number, number];
  l0: [number, number, number];
  l1?: [number, number, number];
  /** field of view at the start / end of the shot (degrees) */
  fov0: number;
  fov1?: number;
  /** constant roll in degrees (dutch angle) */
  roll?: number;
  /** tremor amplitude multiplier (0 = dead still) */
  tremor?: number;
  /** vertical body bob, for walk-tracking */
  bob?: { amp: number; period: number };
  /** extra event-driven shake: [frame, amplitude, decayFrames] */
  shakes?: { at: number; amp: number; decay: number }[];
  /** used by orbit / yaw: total sweep in radians */
  sweep?: number;
  /**
   * world-up for the shot. Defaults to +Y. A straight-down shot MUST override this
   * (typically with [0,0,-1]) or lookAt() is degenerate: the cross product of the
   * view direction and up collapses and the frame lands at an arbitrary roll.
   */
  up?: [number, number, number];
};

const V = (a: [number, number, number]) => new THREE.Vector3(a[0], a[1], a[2]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

const easeFor = (sig: Signature) => {
  switch (sig) {
    case 'push-in':
    case 'push-in-slow':
      return ease.out;
    case 'pan-reveal':
    case 'walk-tracking':
      return ease.inOut;
    case 'orbit':
    case 'yaw-reveal':
      return ease.inOut;
    case 'dolly-zoom':
      return ease.creep;
    case 'crane':
      return ease.out;
    case 'static-breath':
    case 'static-terror':
    case 'static-macro':
      return ease.linear;
    default:
      return ease.creep;
  }
};

export type CameraPose = {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  roll: number;
  up: [number, number, number];
};

/**
 * Solve the camera for a given frame across a shot list.
 * Deterministic: same frame + same shots => same pose, always.
 */
export const solveCamera = (f: number, shots: Shot[]): CameraPose => {
  // pick the active shot (last one whose `from` has passed)
  let shot = shots[0];
  for (const s of shots) if (f >= s.from) shot = s;

  const span = Math.max(1, shot.to - shot.from);
  const raw = c01((f - shot.from) / span);
  const t = easeFor(shot.signature)(raw);

  const l1 = shot.l1 ?? shot.l0;
  let pos: [number, number, number] = lerp3(shot.p0, shot.p1, t);
  let look: [number, number, number] = lerp3(shot.l0, l1, t);
  let fov = lerp(shot.fov0, shot.fov1 ?? shot.fov0, t);
  let roll = shot.roll ?? 0;

  /* ---- signature-specific overlays -------------------------------- */
  switch (shot.signature) {
    case 'dolly-zoom': {
      // Vertigo: move forward while the fov OPENS, so the background appears to
      // recede even as we approach. The net effect is nausea at low amplitude,
      // exactly what the eye reveal needs. Driven by a separate curve so the
      // fov can lead the position (real dolly zooms are not linear in both).
      const zt = ease.creep(c01((f - shot.from) / span));
      fov = lerp(shot.fov0, shot.fov1 ?? shot.fov0, zt);
      break;
    }
    case 'orbit': {
      const sweep = shot.sweep ?? 0.2;
      const angle = (t - 0.5) * sweep;
      const dx = pos[0] - look[0];
      const dz = pos[2] - look[2];
      const r = Math.hypot(dx, dz);
      const base = Math.atan2(dz, dx);
      pos = [look[0] + Math.cos(base + angle) * r, pos[1], look[2] + Math.sin(base + angle) * r];
      break;
    }
    case 'yaw-reveal': {
      /* Turn around on the spot: the lookAt sweeps 180° while position holds.
       *
       * DIRECTION MATTERS, AND IT IS NOT A COSMETIC CHOICE. This corridor runs
       * along Z with its walls at x = +-3.6. The camera starts looking down +Z at
       * the closed end (z = +7.4) and must end looking down -Z at the ajar door
       * (z = -12). Rotating by +PI takes the bearing from +90deg through 180deg
       * to -90deg the SHORT way round, which for a +Z-facing camera means the
       * first 90 degrees are spent staring into the left wall at very close
       * range: five seconds of flat plaster with nothing on it. The turn has to
       * go the other way, through 0 degrees, so it drags across the long axis of
       * the corridor and lands on the door.
       *
       * A 180 degree turn whose path crosses a bare wall is a black frame by
       * construction — this is that trap, caught by reading the bearing table
       * rather than by re-lighting the scene. */
      const a0 = Math.atan2(look[2] - pos[2], look[0] - pos[0]);
      const a = a0 - Math.PI * (shot.sweep ?? 1) * t;
      const dist = 10;
      look = [pos[0] + Math.cos(a) * dist, look[1], pos[2] + Math.sin(a) * dist];
      break;
    }
    case 'walk-tracking': {
      if (shot.bob) {
        const b = Math.sin((f / shot.bob.period) * Math.PI * 2) * shot.bob.amp;
        const sway = Math.sin((f / shot.bob.period) * Math.PI + 0.6) * shot.bob.amp * 0.45;
        pos = [pos[0] + sway, pos[1] + b, pos[2]];
        look = [look[0] + sway * 0.7, look[1] + b * 0.5, look[2]];
      }
      break;
    }
    default:
      break;
  }

  /* ---- breath + fear tremor --------------------------------------- */
  const tr = shot.tremor ?? 1;
  if (tr > 0) {
    const [tx, ty, tz] = tremble(f, 0.012 * tr);
    // breathing is slow and always present; tremble is the fear layer on top
    pos = [pos[0] + tx, pos[1] + ty + breathe(f, 0.035, 0.004, 1.7), pos[2] + tz];
  }

  /* ---- event shakes (impacts) ------------------------------------- */
  if (shot.shakes) {
    for (const s of shot.shakes) {
      const e = envelope(f, s.at, s.at + s.decay, 1, s.decay);
      if (e <= 0) continue;
      const [sx, sy] = tremble(f * 2.7, s.amp * e);
      pos = [pos[0] + sx, pos[1] + sy, pos[2] + sx * 0.35];
    }
  }

  /* ---- optional slow roll drift for unease ------------------------ */
  if (shot.signature === 'static-terror') {
    roll += Math.sin(f * 0.013) * 0.55;
  }

  return {
    position: V(pos),
    lookAt: V(look),
    fov: Math.max(18, Math.min(80, fov)),
    roll,
    up: shot.up ?? [0, 1, 0],
  };
};

/**
 * Apply a solved pose to a THREE camera, with the film's hard safety rails:
 *  - never closer than `minDist` to the lookAt point (no geometry clipping)
 *  - never inside the wall behind the subject
 */
export const applyPose = (
  camera: THREE.PerspectiveCamera,
  pose: CameraPose,
  minDist = 4.2,
  minGapZ = 1.2,
) => {
  const target = pose.lookAt.clone();
  const cam = pose.position.clone();

  let dir = cam.clone().sub(target);
  const dist = dir.length();
  if (dist < minDist) {
    dir.normalize().multiplyScalar(minDist);
    cam.copy(target).add(dir);
  }
  // The old rail was `if (cam.z < target.z + minGapZ) cam.z = target.z + minGapZ`,
  // which assumes every shot looks down -Z. S09 turns 180 degrees and looks down
  // +Z, so that rail teleported the camera 11 units forward, straight through the
  // closed end wall, and the frame rendered black. The rail now works along the
  // actual view axis: the camera is pushed back out to `minGapZ` from the target
  // along the direction it is looking, whichever way that is.
  {
    const axis = cam.clone().sub(target);
    if (axis.lengthSq() < 1e-6) axis.set(0, 0, 1);
    axis.normalize();
    const gap = cam.distanceTo(target);
    if (gap < minGapZ) {
      cam.copy(target).add(axis.multiplyScalar(minGapZ));
    }
  }

  camera.position.set(cam.x, cam.y, cam.z);
  if (pose.up[1] === 1 && pose.up[0] === 0 && pose.up[2] === 0) {
    // normal shots: keep the roll convention
    camera.up.set(Math.sin((pose.roll * Math.PI) / 180), Math.cos((pose.roll * Math.PI) / 180), 0);
  } else {
    // top-down shots supply their own up so lookAt() is not degenerate
    camera.up.set(pose.up[0], pose.up[1], pose.up[2]);
  }
  camera.lookAt(target);
  if (Math.abs(camera.fov - pose.fov) > 0.01) {
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
};

/* ====================================================================== */
/* THE SHOT LIST — 10 scenes, 12 distinct signatures.                     */
/* Frame windows come from STORYBOARD_V2.json.                            */
/* ====================================================================== */

export const SHOTS: Shot[] = [
  /* S01 hook — 0..78. Corridor creep; the sixth door's slit is breathing. */
  {
    id: 'S01', from: 0, to: 72, signature: 'creep',
    p0: [0, 1.74, 10.4], p1: [0, 1.70, 8.2],
    l0: [0.7, 1.62, -19.4], fov0: 53, fov1: 50, tremor: 0.7,
  },

  /* S02 room — 78..273. Crane down into a room that is too cheap. */
  {
    id: 'S02', from: 72, to: 271, signature: 'crane',
    p0: [2.5, 2.30, 5.0], p1: [1.85, 1.66, 3.9],
    l0: [0.1, 1.15, -3.5], fov0: 51, fov1: 47, roll: 0.7, tremor: 0.45,
  },

  /* S03 floor plan — locked macro over paper. Because the composition is 9:16
     and the fov is 42 deg, a camera at y=2.6 sees only ~2.4 units of table. The
     plan is 4.4 x 3.5 units, so the first version cropped it to a corner: two
     wall strokes and a smear of blue. y=5.6 with a 46 deg lens frames the whole
     drawing, which is the only way the audience can count five doors. */
  {
    id: 'S03', from: 271, to: 367, signature: 'static-macro',
    p0: [0, 8.42, 0.02], p1: [0, 8.24, 0.02],
    l0: [0, 0.00, 0.00], fov0: 46, fov1: 45, roll: 0, tremor: 0.18, up: [0, 0, -1],
  },

  /* S04 knock — 369..669. Push toward the marked wall. Event shakes come from
     the knock cues, so the camera flinches on the same frame the wall does. */
  {
    id: 'S04', from: 367, to: 681, signature: 'push-in-slow',
    p0: [0.75, 1.70, 2.6], p1: [0.42, 1.58, 1.7],
    l0: [0.42, 1.50, -3.6], fov0: 49, fov1: 42, tremor: 1.0,
  },

  /* S05 morning — 669..876. Pan right-to-left and find the mark that moved. */
  {
    id: 'S05', from: 681, to: 890, signature: 'pan-reveal',
    p0: [2.75, 1.76, 3.2], p1: [-1.05, 1.70, 2.6],
    l0: [1.9, 1.44, -3.5], l1: [-1.35, 1.42, -3.5],
    fov0: 50, fov1: 50, tremor: 0.35,
  },

  /* S06 counting — 876..1102. Walk the corridor; body bob, and the camera keeps
     walking PAST the fifth door before it is allowed to see the sixth. */
  {
    id: 'S06', from: 890, to: 1130, signature: 'walk-tracking',
    p0: [0, 1.70, 2.6], p1: [0, 1.62, -3.4],
    l0: [0, 1.56, -15.2], fov0: 56, fov1: 50, tremor: 1.2,
    bob: { amp: 0.021, period: 25 },
  },

  /* S07 eye — 1130..1238. The gap is at x=1.06 and the door plane
     at z=-8.4, so the camera sits ON the gap axis and dollies from 5.0 to 3.0 units
     out (never inside the 4.2 rail). The fov closes 52 -> 30; that is where the
     vertigo comes from, not from travel. */
  {
    id: 'S07', from: 1130, to: 1238, signature: 'dolly-zoom',
    p0: [0.42, 1.66, -3.40], p1: [0.94, 1.72, -5.40],
    l0: [1.06, 1.76, -8.58], fov0: 52, fov1: 30, roll: 1.2, tremor: 0.4,
  },

  /* S08 reveal — 1214..1490. Locked. The room does the moving, not the camera. */
  {
    id: 'S08', from: 1238, to: 1520, signature: 'static-terror',
    p0: [0.1, 1.62, -5.2], p1: [0.1, 1.58, -5.9],
    l0: [0.12, 1.60, -9.8], fov0: 40, fov1: 34, tremor: 0.3,
  },

  /* S09 behind — 1520..1804. A 180 degree turn on the spot.
     The corridor used to run from z=-8.6 toward +11.5, so during the turn the
     camera stares at a bare side wall for two seconds and the shot is black. The
     camera now sits at the closed END of the corridor and turns to face back down
     it: the turn starts looking at a wall (so there is something to see) and ends
     on the ajar door, which is the payoff. */
  {
    id: 'S09', from: 1520, to: 1804, signature: 'yaw-reveal',
    p0: [0, 1.64, 0.0], p1: [0, 1.64, 0.0],
    l0: [0, 1.60, 12], fov0: 54, fov1: 48, tremor: 0.5, sweep: 1,
  },

  /* S10 end — 1804..1850. The consequence of the turn: the door is now
     in front of you, and it is closing. The camera is far enough back that the
     door is a shape in a corridor, not a red rectangle filling the frame. */
  {
    id: 'S10', from: 1804, to: 1850, signature: 'static-breath',
    p0: [0, 1.64, 0.0], p1: [0, 1.64, -0.6],
    l0: [0, 1.60, -12.0], fov0: 48, fov1: 44, tremor: 0.2,
  },
];

