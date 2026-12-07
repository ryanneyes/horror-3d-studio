/**
 * HorrorStage3D.tsx
 * ---------------------------------------------------------------------------
 * The single persistent 3D stage for "PINTU YANG TIDAK PERNAH ADA".
 *
 * Render rules honoured here (see .agents/skills/remotion/3d.md,
 * .agents/skills/remotion/flickering.md, .agents/skills/motion-craft/SKILL.md):
 *
 *  1. NO useFrame(). Every animation is a pure function of `frame` that the
 *     parent passes in from useCurrentFrame(). Shaders/models never animate by
 *     themselves -> no flicker between Coldframe chunks.
 *  2. NO Math.random() / Date.now(). All "randomness" is a hash of the index,
 *     so frame N looks identical on every render machine.
 *  3. NO primitive human characters. Only architecture and symbolic objects.
 *  4. All scenes live inside ONE <ThreeCanvas> (owned by HorrorMain); this file
 *     renders one <group> per scene and toggles `visible={activeScene === i}`.
 *  5. The camera is owned by HorrorMain (useThree + useLayoutEffect). The stage
 *     never touches it.
 *  6. Nothing may sit closer than 1.2 units to the camera plane, and the camera
 *     never comes closer than theme.motion.minCameraDistance (4.2) to its lookAt.
 */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { palette } from '../../theme/horrorTheme';

export type HorrorStageProps = {
  /** index of the active scene inside STORYBOARD.json */
  activeScene: number;
  /** absolute frame within the composition (from useCurrentFrame()) */
  frame: number;
};

// ---------------------------------------------------------------------------
// deterministic helpers (replace Math.random entirely)
// ---------------------------------------------------------------------------
/** stable 0..1 hash for a given integer pair */
const hash = (a: number, b = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
/** stable signed jitter */
const jitter = (i: number, seed = 0): number => hash(i, seed) * 2 - 1;

// ---------------------------------------------------------------------------
// shared geometry / materials (allocated once, reused by every scene)
// ---------------------------------------------------------------------------
const useShared = () => {
  return useMemo(() => {
    const floorGeo = new THREE.PlaneGeometry(60, 60, 1, 1);
    floorGeo.rotateX(-Math.PI / 2);

    const wallMat = new THREE.MeshStandardMaterial({
      color: '#434B59',
      roughness: 0.92,
      metalness: 0.02,
    });
    const wallDarkMat = new THREE.MeshStandardMaterial({
      color: '#1B212A',
      roughness: 0.97,
      metalness: 0.0,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#2B1E17',
      roughness: 0.86,
      metalness: 0.04,
    });
    const doorMat = new THREE.MeshStandardMaterial({
      color: '#33231A',
      roughness: 0.8,
      metalness: 0.03,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#8A9099',
      roughness: 0.35,
      metalness: 0.85,
    });
    const chalkMat = new THREE.MeshBasicMaterial({
      color: '#CFC8B8',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    // plaster cracks read as dark hairlines, never as bright marks
    const crackMat = new THREE.MeshBasicMaterial({
      color: '#05070A',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    // the glowing slit is additive and very narrow — it must read as LIGHT,
    // never as a lit panel
    const bloodMat = new THREE.MeshBasicMaterial({
      color: palette.blood,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    // the inside of an open door is a hole, not a screen
    const voidMat = new THREE.MeshStandardMaterial({
      color: '#070A10',
      roughness: 1,
      metalness: 0,
      emissive: new THREE.Color('#0A0505'),
      emissiveIntensity: 0.12,
    });

    return { floorGeo, wallMat, wallDarkMat, woodMat, doorMat, metalMat, chalkMat, bloodMat, voidMat, crackMat };
  }, []);
};

// ---------------------------------------------------------------------------
// procedural CanvasTexture: the eye that peeks through the door slit
// drawn once (useMemo) -> identical on every frame and every render machine
// ---------------------------------------------------------------------------
const useEyeTexture = () => {
  return useMemo(() => {
    if (typeof document === 'undefined') {
      return null;
    }
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (!g) {
      return null;
    }
    g.clearRect(0, 0, size, size);

    // sclera
    const cx = size / 2;
    const cy = size / 2;
    const rx = 104;
    const ry = 58;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = '#9C9484';
    g.fill();

    // bloodshot veins (deterministic loops, no random)
    g.strokeStyle = 'rgba(140, 20, 20, 0.55)';
    g.lineWidth = 2.2;
    for (let i = 0; i < 11; i += 1) {
      const t = i / 11;
      const x0 = 18 + t * 40;
      const y0 = cy + Math.sin(i * 2.1) * 26;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + 42, y0 + jitter(i, 1) * 14, cx - 22, cy + jitter(i, 2) * 10);
      g.stroke();
    }
    // iris
    const iris = g.createRadialGradient(cx, cy, 6, cx, cy, 44);
    iris.addColorStop(0, '#B0322F');
    iris.addColorStop(0.55, '#4A0B0B');
    iris.addColorStop(1, '#080101');
    g.beginPath();
    g.arc(cx, cy, 44, 0, Math.PI * 2);
    g.fillStyle = iris;
    g.fill();
    // pupil
    g.beginPath();
    g.arc(cx, cy, 17, 0, Math.PI * 2);
    g.fillStyle = '#000000';
    g.fill();
    // specular catchlight
    g.beginPath();
    g.arc(cx - 14, cy - 16, 7, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fill();
    // eyelids
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.ellipse(cx, cy - ry - 4, rx + 20, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx, cy + ry + 4, rx + 20, 24, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);
};

// ---------------------------------------------------------------------------
// reusable architecture
// ---------------------------------------------------------------------------
const Floor: React.FC<{ y?: number; length?: number; count?: number }> = ({
  y = 0,
  length = 34,
  count = 16,
}) => {
  const { floorGeo, woodMat, wallDarkMat } = useShared();
  const boards = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({ z: -length / 2 + (i * length) / count, w: length / count })),
    [count, length],
  );
  return (
    <group>
      <mesh geometry={floorGeo} position={[0, y - 0.06, 0]} material={wallDarkMat} />
      {boards.map((b, i) => (
        <mesh key={i} material={woodMat} position={[jitter(i, 3) * 0.4, y - 0.03 + hash(i, 11) * 0.004, b.z + b.w / 2]}>
          <boxGeometry args={[12, 0.06, b.w * 0.97]} />
        </mesh>
      ))}
    </group>
  );
};

const Wall: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number, number];
  dark?: boolean;
}> = ({ position, rotation = [0, 0, 0], size = [12, 7, 0.3], dark = false }) => {
  const { wallMat, wallDarkMat } = useShared();
  return (
    <mesh position={position} rotation={rotation} material={dark ? wallDarkMat : wallMat}>
      <boxGeometry args={size} />
    </mesh>
  );
};

/** cracked plaster: thin dark lines that read as damage even at 400 kbps */
const Cracks: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; seed?: number; scale?: number }> = ({
  position,
  rotation = [0, 0, 0],
  seed = 0,
  scale = 1,
}) => {
  const { crackMat } = useShared();
  const segs = useMemo(() => {
    const out: { p: [number, number, number]; r: number; l: number }[] = [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < 9; i += 1) {
      const l = 0.28 + hash(i, seed) * 0.42;
      const r = jitter(i, seed + 1) * 0.9;
      out.push({ p: [x, y, 0.002], r, l: l * 0.55 });
      x += Math.cos(r) * l * 0.75;
      y -= l * 0.55;
    }
    return out;
  }, [seed]);
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {segs.map((s, i) => (
        <mesh key={i} position={s.p} rotation={[0, 0, s.r]} material={crackMat}>
          <planeGeometry args={[s.l, 0.014]} />
        </mesh>
      ))}
    </group>
  );
};

/** a door with frame, two panels and a handle — never a bare box */
const Door: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  open?: number; // 0 = closed, 1 = wide open
  glow?: number; // blood slit intensity 0..1
  frameOnly?: boolean;
}> = ({ position, rotation = [0, 0, 0], open = 0, glow = 0, frameOnly = false }) => {
  const { doorMat, woodMat, metalMat, bloodMat, voidMat } = useShared();
  const w = 1.5;
  const h = 3.1;
  const panelOpen = open * 1.2;

  // depth map (local z, camera is on the +z side):
  //   frame slab   +0.02 .. -0.20
  //   door slab    +0.10   (hinged, swings away)
  //   void hole    -0.22   (the darkness behind)
  //   eye          -0.16
  //   blood slit   -0.10
  return (
    <group position={position} rotation={rotation}>
      {/* architrave: dark trim so doors read as recesses, not white slabs */}
      <mesh position={[0, h / 2, -0.09]} material={voidMat}>
        <boxGeometry args={[w + 0.26, h + 0.2, 0.18]} />
      </mesh>

      {/* the darkness behind the door — reads as a hole, lit only faintly */}
      <mesh position={[0, h / 2, -0.22]} material={voidMat}>
        <planeGeometry args={[w, h]} />
      </mesh>

      {/* the thin red light escaping under/around the door */}
      <mesh position={[0, h / 2, -0.10]} material={bloodMat}>
        <planeGeometry args={[Math.max(0.025, w * 0.055 * glow), h * 0.86]} />
      </mesh>
      <mesh position={[0, 0.035, -0.09]} rotation={[-Math.PI / 2, 0, 0]} material={bloodMat}>
        <planeGeometry args={[w * 0.92, 0.22 * glow]} />
      </mesh>

      {!frameOnly && (
        <group position={[-w / 2, h / 2, 0.1]} rotation={[0, panelOpen, 0]}>
          {/* door slab */}
          <mesh position={[w / 2, 0, 0]} material={doorMat}>
            <boxGeometry args={[w, h, 0.075]} />
          </mesh>
          {/* two recessed panels */}
          <mesh position={[w / 2, 0.74, 0.045]} material={woodMat}>
            <boxGeometry args={[w * 0.64, h * 0.31, 0.022]} />
          </mesh>
          <mesh position={[w / 2, -0.74, 0.045]} material={woodMat}>
            <boxGeometry args={[w * 0.64, h * 0.31, 0.022]} />
          </mesh>
          {/* handle */}
          <mesh position={[w * 0.86, 0, 0.085]} material={metalMat}>
            <sphereGeometry args={[0.07, 14, 14]} />
          </mesh>
          <mesh position={[w * 0.86, 0, 0.05]} rotation={[0, 0, Math.PI / 2]} material={metalMat}>
            <cylinderGeometry args={[0.018, 0.018, 0.06, 8]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/** flickering bulb housing + emissive glass. intensity is passed in (pure) */
const Bulb: React.FC<{ position: [number, number, number]; intensity: number }> = ({ position, intensity }) => {
  const { metalMat } = useShared();
  return (
    <group position={position}>
      <mesh position={[0, -0.34, 0]} material={metalMat}>
        <cylinderGeometry args={[0.022, 0.022, 0.68, 8]} />
      </mesh>
      <mesh position={[0, -0.72, 0]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial
          color={intensity > 0.2 ? palette.ember : '#2A241E'}
          emissive={palette.ember}
          emissiveIntensity={Math.max(0.02, intensity * 1.9)}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

/** chalk drawing of a door on a wall (the mark that moves) */
const ChalkDoorMark: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; opacity: number }> = ({
  position,
  rotation = [0, 0, 0],
  opacity,
}) => {
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.bone,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    [opacity],
  );
  const w = 1.15;
  const h = 2.1;
  return (
    <group position={position} rotation={rotation}>
      {[
        { p: [0, h / 2, 0] as [number, number, number], s: [w, 0.035] as [number, number] },
        { p: [0, -h / 2, 0] as [number, number, number], s: [w, 0.035] as [number, number] },
        { p: [-w / 2, 0, 0] as [number, number, number], s: [0.035, h] as [number, number] },
        { p: [w / 2, 0, 0] as [number, number, number], s: [0.035, h] as [number, number] },
      ].map((b, i) => (
        <mesh key={i} position={b.p} material={mat}>
          <planeGeometry args={b.s} />
        </mesh>
      ))}
      {/* handle circle */}
      <mesh position={[w * 0.32, 0, 0]} material={mat}>
        <ringGeometry args={[0.05, 0.075, 20]} />
      </mesh>
    </group>
  );
};

/** wall clock — a symbolic detail that reads instantly */
const WallClock: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; hours: number; minutes: number }> = ({
  position,
  rotation = [0, 0, 0],
  hours,
  minutes,
}) => {
  const { metalMat } = useShared();
  const hourAngle = -((hours % 12) + minutes / 60) * (Math.PI / 6);
  const minuteAngle = -minutes * (Math.PI / 30);
  return (
    <group position={position} rotation={rotation}>
      <mesh material={metalMat}>
        <cylinderGeometry args={[0.46, 0.46, 0.07, 28]} />
      </mesh>
      <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.4, 28]} />
        <meshStandardMaterial color={palette.sick} emissive={palette.sick} emissiveIntensity={0.18} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.07]} rotation={[0, 0, hourAngle]}>
        <planeGeometry args={[0.035, 0.22]} />
        <meshBasicMaterial color={palette.void} />
      </mesh>
      <mesh position={[0, 0, 0.075]} rotation={[0, 0, minuteAngle]}>
        <planeGeometry args={[0.024, 0.34]} />
        <meshBasicMaterial color={palette.blood} />
      </mesh>
    </group>
  );
};

/** the peeking eye on a transparent plane, in the door slit */
const PeekingEye: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  opacity: number;
}> = ({ position, rotation = [0, 0, 0], scale = 1, opacity }) => {
  const tex = useEyeTexture();
  if (!tex) {
    return null;
  }
  return (
    <mesh position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <planeGeometry args={[0.62, 0.62]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// lighting — deterministic, driven by frame
// ---------------------------------------------------------------------------
/** warm cone that sweeps the room like a handheld torch */
const TorchLight: React.FC<{
  frame: number;
  origin: [number, number, number];
  target: [number, number, number];
  intensity: number;
  color?: string;
  angle?: number;
}> = ({ frame, origin, target, intensity, color = '#FFD2A0', angle = 0.46 }) => {
  const group = React.useRef<THREE.Group>(null);
  const light = React.useMemo(() => {
    const l = new THREE.SpotLight(color, 1, 34, angle, 0.42, 1.25);
    l.castShadow = false;
    return l;
  }, [color, angle]);
  const targetObj = React.useMemo(() => new THREE.Object3D(), []);

  React.useLayoutEffect(() => {
    light.target = targetObj;
    light.position.set(origin[0], origin[1], origin[2]);
    targetObj.position.set(target[0], target[1], target[2]);
    targetObj.updateMatrixWorld();
    light.intensity = intensity;
    light.color.set(color);
  }, [light, targetObj, frame, origin, target, intensity, color]);

  return (
    <group ref={group}>
      <primitive object={light} />
      <primitive object={targetObj} />
    </group>
  );
};

/** deterministic flicker: no random, no time — a pure function of frame */
const flickerAt = (frame: number, seed = 0): number => {
  const a = Math.sin(frame * 0.31 + seed);
  const b = Math.sin(frame * 0.073 + seed * 2.7);
  const gate = a * b > 0.55 ? 1 : 0.12;
  return 0.35 + 0.65 * gate;
};

// ---------------------------------------------------------------------------
// scene 0 — hook: corridor, lamps, closed doors
// ---------------------------------------------------------------------------
const SceneCorridor: React.FC<{ frame: number; variant: 'hook' | 'return' }> = ({ frame, variant }) => {
  const isReturn = variant === 'return';
  const bulb = flickerAt(frame, isReturn ? 4 : 0);
  const doorAjar = isReturn ? 0.14 + Math.sin(frame * 0.02) * 0.02 : 0;
  return (
    <group>
      <Floor />
      <Wall position={[-4.2, 3.2, -6]} size={[0.3, 7, 26]} />
      <Wall position={[4.2, 3.2, -6]} size={[0.3, 7, 26]} />
      <Wall position={[0, 3.4, -19]} size={[9, 7.5, 0.4]} dark />
      <Wall position={[0, 6.9, -6]} rotation={[Math.PI / 2, 0, 0]} size={[9, 26, 0.3]} dark />

      {/* three closed doors on the left, two on the right */}
      {[-11, -6.5, -2].map((z, i) => (
        <Door key={`l${i}`} position={[-4.0, 0, z]} rotation={[0, Math.PI / 2, 0]} open={0} glow={0.02} />
      ))}
      {[-9, -4.5].map((z, i) => (
        <Door key={`r${i}`} position={[4.0, 0, z]} rotation={[0, -Math.PI / 2, 0]} open={0} glow={0.02} />
      ))}

      {/* the sixth door, at the far end, slightly ajar on the return scene */}
      <Door position={[0.9, 0, -18.6]} open={doorAjar} glow={isReturn ? 0.5 : 0.16} />

      {/* lamps + light */}
      <Bulb position={[0, 6.4, -4]} intensity={flickerAt(frame, 0)} />
      <Bulb position={[0, 6.4, -13]} intensity={flickerAt(frame, 3)} />
      <pointLight position={[0, 5.2, -4]} color={palette.ember} intensity={bulb * 46} distance={11} decay={1.55} />
      <pointLight position={[0, 5.2, -13]} color={palette.ember} intensity={flickerAt(frame, 3) * 30} distance={10} decay={1.6} />
      <pointLight position={[0.9, 1.5, -18.2]} color={palette.blood} intensity={isReturn ? 34 : 14} distance={9} decay={1.5} />
      <TorchLight frame={frame} origin={[0.35, 1.85, 6.2]} target={[0.2, 1.6, -13]} intensity={isReturn ? 95 : 130} />
      <directionalLight position={[-7, 7.5, -3]} color={palette.moon} intensity={0.42} />
      <directionalLight position={[6, 3, -1]} color="#4C6EA8" intensity={0.6} />
      <directionalLight position={[0, 2, -22]} color={palette.blood} intensity={0.4} />

      <Cracks position={[-4.0, 2.1, -8.2]} rotation={[0, Math.PI / 2, 0]} seed={2} scale={1.2} />
      <Cracks position={[4.0, 1.4, -6.4]} rotation={[0, -Math.PI / 2, 0]} seed={7} scale={0.9} />
      <WallClock position={[4.0, 3.6, -12.5]} rotation={[0, -Math.PI / 2, 0]} hours={0} minutes={isReturn ? 51 : 3} />

      {/* eye in the sixth door slit appears late in the return scene */}
      {isReturn && (
        <PeekingEye
          position={[0.9, 1.55, -18.5]}
          opacity={Math.min(1, Math.max(0, (frame - 2000) / 60)) * 0.9}
          scale={0.9}
        />
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// scene 1 — the wall with the knock (knock scene)
// ---------------------------------------------------------------------------
const SceneKnock: React.FC<{ frame: number }> = ({ frame }) => {
  const shared = useShared();
  const bulb = flickerAt(frame, 1);
  const hits = [360, 402, 444];
  const lastHit = hits.reduce((acc, h) => (frame >= h ? h : acc), 0);
  const impact = lastHit > 0 ? Math.max(0, 1 - (frame - lastHit) / 13) : 0;
  const shake = impact * 0.013;

  // Room is 7.2 x 5.2 with the marked wall at z=-3.6. The camera sits in the
  // opposite corner so TWO walls + ceiling + floor are all in frame: that is
  // what makes an interior read as an interior.
  return (
    <group position={[jitter(frame, 7) * shake, jitter(frame, 8) * shake, 0]}>
      <Floor length={16} count={10} />
      {/* back wall (the marked one) */}
      <Wall position={[0, 1.6, -3.7]} size={[7.4, 3.4, 0.18]} />
      {/* left wall */}
      <Wall position={[-3.7, 1.6, 0.6]} size={[0.18, 3.4, 8.8]} dark />
      {/* ceiling close above the camera line for claustrophobia */}
      <Wall position={[0, 3.25, 0.6]} rotation={[Math.PI / 2, 0, 0]} size={[7.4, 8.8, 0.18]} dark />
      <mesh position={[0, 0.06, -3.5]} material={shared.woodMat}>
        <boxGeometry args={[7.4, 0.12, 0.1]} />
      </mesh>

      {/* the chalk door drawn on the back wall */}
      <group position={[0.45, 1.5, -3.56]} scale={[0.52 + impact * 0.02, 0.52 + impact * 0.02, 1]}>
        <ChalkDoorMark position={[0, 0, 0]} opacity={0.45 + impact * 0.45} />
      </group>
      <Cracks position={[-2.1, 2.1, -3.58]} seed={3} scale={0.72} />
      <Cracks position={[2.3, 2.5, -3.58]} seed={5} scale={0.6} />

      {/* a closed door on the left wall, in perspective */}
      <Door position={[-3.56, 0, -2.0]} rotation={[0, Math.PI / 2, 0]} open={0} glow={0.06} />

      {/* the hanging bulb: light pool on the floor + falloff on both walls */}
      <Bulb position={[1.55, 3.15, -1.6]} intensity={bulb} />
      <pointLight position={[1.55, 2.8, -1.6]} color={palette.ember} intensity={bulb * 30} distance={7.0} decay={1.3} />
      <pointLight position={[-2.6, 1.6, 1.4]} color="#3E5A80" intensity={4.5} distance={4.6} decay={1.6} />
      <directionalLight position={[3, 2.6, 3]} color={palette.moon} intensity={0.16} />
      <pointLight position={[0.45, 1.5, -3.2]} color={palette.blood} intensity={impact * 3.2} distance={2.2} decay={1.8} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// scene 2 — morning: the chalk mark has moved to the other wall
// ---------------------------------------------------------------------------
const SceneChalkMove: React.FC<{ frame: number }> = ({ frame }) => {
  const shared = useShared();
  const revealFrame = 940;
  const revealed = frame >= revealFrame;
  const fromX = -1.35;
  const toX = 1.35;
  const moveX = fromX + Math.min(1, Math.max(0, (frame - revealFrame) / 30)) * (toX - fromX);

  return (
    <group>
      <Floor length={16} count={10} />
      <Wall position={[0, 1.6, -3.7]} size={[7.4, 3.4, 0.18]} />
      <Wall position={[-3.7, 1.6, 0.6]} size={[0.18, 3.4, 8.8]} dark />
      <Wall position={[0, 3.25, 0.6]} rotation={[Math.PI / 2, 0, 0]} size={[7.4, 8.8, 0.18]} dark />
      <mesh position={[0, 0.06, -3.5]} material={shared.woodMat}>
        <boxGeometry args={[7.4, 0.12, 0.1]} />
      </mesh>

      {/* window: the only daylight, raking across the left wall */}
      <mesh position={[-3.6, 2.0, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.7, 1.3]} />
        <meshBasicMaterial color="#B9CCE4" transparent opacity={0.55} />
      </mesh>
      <mesh position={[-3.58, 2.0, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.05, 1.3]} />
        <meshBasicMaterial color="#0B0E14" />
      </mesh>

      {/* the mark: left before the reveal, right after */}
      <group position={[fromX, 1.45, -3.56]} scale={[0.5, 0.5, 1]}>
        <ChalkDoorMark position={[0, 0, 0]} opacity={revealed ? 0.06 : 0.62} />
      </group>
      <group position={[revealed ? moveX : toX, 1.45, -3.54]} scale={[0.5, 0.5, 1]}>
        <ChalkDoorMark position={[0, 0, 0]} opacity={revealed ? 0.7 : 0} />
      </group>

      <Cracks position={[2.4, 2.6, -3.58]} seed={12} scale={0.6} />
      <Cracks position={[-2.6, 2.7, -3.58]} seed={14} scale={0.5} />

      {/* the small table with a dead phone, in the light */}
      <group position={[2.05, 0, -2.35]}>
        <mesh position={[0, 0.68, 0]} material={shared.woodMat}>
          <boxGeometry args={[0.8, 0.05, 0.5]} />
        </mesh>
        {[[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]].map(([x, z], k) => (
          <mesh key={k} position={[x, 0.34, z]} material={shared.woodMat}>
            <boxGeometry args={[0.045, 0.68, 0.045]} />
          </mesh>
        ))}
        <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0.26]}>
          <boxGeometry args={[0.14, 0.26, 0.011]} />
          <meshStandardMaterial color="#0A0E14" roughness={0.3} metalness={0.45} />
        </mesh>
      </group>

      <Bulb position={[-2.35, 3.15, -1.3]} intensity={0.55} />
      <pointLight position={[-2.35, 2.8, -1.3]} color="#FFC98A" intensity={22} distance={6.4} decay={1.4} />
      {/* cold morning key raking in from the window */}
      <spotLight position={[-3.4, 2.9, -0.2]} target-position={[1.4, 0.4, -3.0]} color="#C7D8EE" intensity={95} distance={9} angle={0.62} penumbra={0.75} decay={1.15} />
      <directionalLight position={[2, 3, 4]} color="#7A8CA8" intensity={0.3} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// scene 3 — the sixth door at the end of the corridor, with the eye
// ---------------------------------------------------------------------------
const SceneSixthDoor: React.FC<{ frame: number }> = ({ frame }) => {
  const eyeStart = 1300;
  const eyeOpacity = Math.min(1, Math.max(0, (frame - eyeStart) / 42));
  const blink = frame > 1440 && frame < 1448 ? 0.05 : 1;
  const glow = 0.35 + 0.25 * Math.sin(frame * 0.05);
  return (
    <group>
      <Floor length={34} />
      <Wall position={[-4.2, 3.2, -8]} size={[0.3, 7, 22]} dark />
      <Wall position={[4.2, 3.2, -8]} size={[0.3, 7, 22]} dark />
      <Wall position={[0, 3.4, -19]} size={[9, 7.5, 0.4]} />

      {/* five normal doors + the sixth one that should not exist */}
      {[-12.5, -9.5, -6.5, -3.5].map((z, i) => (
        <Door key={i} position={[-4.0, 0, z]} rotation={[0, Math.PI / 2, 0]} open={0} glow={0.1} />
      ))}
      <Door position={[0.2, 0, -18.5]} open={0.62} glow={glow} />
      {/* faint warm light from the room that should not exist */}
      <pointLight position={[0.2, 1.7, -19.05]} color="#E8A76A" intensity={4} distance={5} decay={1.7} />
      <PeekingEye position={[0.62, 1.62, -18.30]} opacity={eyeOpacity * blink} scale={0.95} />

      <Bulb position={[0, 6.2, -10]} intensity={flickerAt(frame, 9) * 0.6} />
      <pointLight position={[0, 5.2, -10]} color={palette.ember} intensity={flickerAt(frame, 9) * 22} distance={10} decay={1.6} />
      <pointLight position={[0.2, 1.6, -18.1]} color={palette.blood} intensity={12 + glow * 26} distance={9} decay={1.5} />
      <TorchLight frame={frame} origin={[0, 1.9, 2.2]} target={[0.2, 1.55, -18.4]} intensity={95} angle={0.26} />
      <directionalLight position={[-5, 7, 3]} color={palette.moon} intensity={0.45} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// scene 4 — dead air: only a red pin of light in the void
// ---------------------------------------------------------------------------
const SceneVoid: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(frame * 0.028));
  // Dead air: the corridor has emptied out and only the door slit is left.
  // Geometry sits where the camera is already pointing (z ~ -18.5).
  return (
    <group>
      <Floor length={22} />
      <Wall position={[0, 3.3, -19.4]} size={[16, 8, 0.4]} dark />
      <Wall position={[-3.2, 3.2, -15]} size={[0.4, 7, 9]} dark />
      <Wall position={[3.2, 3.2, -15]} size={[0.4, 7, 9]} dark />

      {/* the only light in the frame: a vertical slit */}
      <mesh position={[0.35, 1.66, -19.15]}>
        <planeGeometry args={[0.022 + pulse * 0.012, 2.35]} />
        <meshBasicMaterial color={palette.blood} transparent opacity={0.95} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0.35, 1.66, -19.17]}>
        <planeGeometry args={[0.20 + pulse * 0.10, 2.7]} />
        <meshBasicMaterial color={palette.bloodDeep} transparent opacity={0.22} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight position={[0.35, 1.66, -18.9]} color={palette.blood} intensity={5 + pulse * 7} distance={6} decay={1.7} />
      <fogExp2 attach="fog" args={[palette.void, 0.05]} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// scene 5 — climax: the door opens, the silhouette + eye fill the frame
// ---------------------------------------------------------------------------
const SceneClimax: React.FC<{ frame: number }> = ({ frame }) => {
  // portal geometry — no swinging slab, so the reveal can never be occluded
  const open = Math.min(1, Math.max(0, (frame - 1572) / 130));
  const eyeStart = 1830;
  const eyeOpacity = Math.min(1, Math.max(0, (frame - eyeStart) / 38));
  const sting = frame >= 1968 && frame <= 1970;
  const shared = useShared();
  const shake = frame > 1958 && frame < 1976 ? 1 : 0;
  const sx = shake ? jitter(frame, 31) * 0.045 : 0;
  const sy = shake ? jitter(frame, 32) * 0.045 : 0;

  const w = 1.52;
  const h = 3.1;
  const zDoor = -10.4;
  const revealW = 0.12 + open * (w - 0.24);

  return (
    <group position={[sx, sy, 0]}>
      <Floor length={26} />
      <Wall position={[0, 3.3, -11.6]} size={[17, 8.4, 0.45]} dark />
      <Wall position={[-6.5, 3.2, -5]} size={[0.35, 7.5, 12]} dark />
      <Wall position={[6.5, 3.2, -5]} size={[0.35, 7.5, 12]} dark />

      {/* architrave: jambs + head, so the opening sits in a wall, not in fog */}
      <mesh position={[-w / 2 - 0.16, h / 2, zDoor - 0.05]} material={shared.woodMat}>
        <boxGeometry args={[0.22, h + 0.3, 0.26]} />
      </mesh>
      <mesh position={[w / 2 + 0.16, h / 2, zDoor - 0.05]} material={shared.woodMat}>
        <boxGeometry args={[0.22, h + 0.3, 0.26]} />
      </mesh>
      <mesh position={[0, h + 0.16, zDoor - 0.05]} material={shared.woodMat}>
        <boxGeometry args={[w + 0.54, 0.24, 0.28]} />
      </mesh>
      {/* wall face around the opening (dark plaster, it must stay darker than the floor) */}
      <mesh position={[0, h / 2, zDoor - 0.22]} material={shared.wallDarkMat}>
        <boxGeometry args={[w + 3.6, h + 1.6, 0.3]} />
      </mesh>

      {/* the aperture: pure darkness */}
      <mesh position={[0, h / 2, zDoor - 0.05]}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
        <meshBasicMaterial color="#04060A" toneMapped={false} />
      </mesh>

      {/* hot rim light around the opening — this is the only "lamp" in frame */}
      {[
        { p: [0, h + 0.01, zDoor] as [number, number, number], s: [w + 0.06, 0.028] as [number, number] },
        { p: [0, -0.01, zDoor] as [number, number, number], s: [w + 0.06, 0.05] as [number, number] },
        { p: [-w / 2 - 0.01, h / 2, zDoor] as [number, number, number], s: [0.028, h] as [number, number] },
        { p: [w / 2 + 0.01, h / 2, zDoor] as [number, number, number], s: [0.028, h] as [number, number] },
      ].map((b, i) => (
        <mesh key={i} position={b.p}>
          <planeGeometry args={b.s} />
          <meshBasicMaterial color={palette.blood} transparent opacity={0.85} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* silhouette: shoulders + head, a void shape, never a primitive human */}
      <group position={[0, 0, zDoor + 0.05]} visible={open > 0.25}>
        <mesh position={[0, 0.62, 0]}>
          <planeGeometry args={[revealW * 1.4, 1.7]} />
          <meshBasicMaterial color="#04060A" />
        </mesh>
        <mesh position={[0, 1.82, 0.002]}>
          <planeGeometry args={[0.78, 0.95]} />
          <meshBasicMaterial color="#04060A" transparent opacity={0.55} />
        </mesh>
        {/* the one thing that catches the light */}
        <PeekingEye position={[0.0, 1.9, 0.035]} opacity={eyeOpacity} scale={1.05 + eyeOpacity * 0.45} />
      </group>

      {/* door slabs, split left/right, opening outward like curtains */}
      {/* two leaves that swing fully flat against the wall as it opens */}
      <group position={[-w / 2, h / 2, zDoor + 0.04]} rotation={[0, -open * 1.5, 0]}>
        <mesh position={[w / 4, 0, 0]} material={shared.doorMat}>
          <boxGeometry args={[(w / 2) * (1 - open * 0.55), h, 0.07]} />
        </mesh>
        <mesh position={[w / 4, 0.62, 0.045]} material={shared.woodMat}>
          <boxGeometry args={[w * 0.3 * (1 - open * 0.5), h * 0.3, 0.02]} />
        </mesh>
      </group>
      <group position={[w / 2, h / 2, zDoor + 0.04]} rotation={[0, open * 1.5, 0]}>
        <mesh position={[-w / 4, 0, 0]} material={shared.doorMat}>
          <boxGeometry args={[(w / 2) * (1 - open * 0.55), h, 0.07]} />
        </mesh>
        <mesh position={[-w / 4, -0.62, 0.045]} material={shared.woodMat}>
          <boxGeometry args={[w * 0.3 * (1 - open * 0.5), h * 0.3, 0.02]} />
        </mesh>
      </group>

      <TorchLight frame={frame} origin={[0, 1.95, 2.2]} target={[0, 1.95, zDoor]} intensity={52 + open * 60 + (sting ? 45 : 0)} color={sting ? '#FFD9C2' : '#FFD2A0'} angle={0.5} />
      <pointLight position={[0, h / 2, zDoor + 0.3]} color={palette.blood} intensity={18 + eyeOpacity * 60 + (sting ? 260 : 0)} distance={12} decay={1.6} />
      <directionalLight position={[0, 6, 4]} color={palette.bone} intensity={0.16} />

      {/* dust */}
      {Array.from({ length: 18 }, (_, i) => {
        const x = jitter(i, 41) * 5.4;
        const y = 0.3 + hash(i, 42) * 4.6 + Math.sin(frame * 0.02 + i) * 0.2;
        const z = -1.5 - hash(i, 43) * 7;
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.014, 6, 6]} />
            <meshBasicMaterial color={palette.bone} transparent opacity={sting ? 0.6 : 0.22} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// the exported stage
// ---------------------------------------------------------------------------
export const HorrorStage3D: React.FC<HorrorStageProps> = ({ activeScene, frame }) => {
  return (
    <group>
      <fogExp2 attach="fog" args={[palette.void, 0.026]} />
      <ambientLight color="#6B7C96" intensity={0.34} />
      <hemisphereLight args={["#7E93B3", "#0B0E14", 0.42]} />

      <group visible={activeScene === 0}>
        <SceneCorridor frame={frame} variant="hook" />
      </group>
      <group visible={activeScene === 1}>
        <SceneKnock frame={frame} />
      </group>
      <group visible={activeScene === 2 || activeScene === 3}>
        <SceneChalkMove frame={frame} />
      </group>
      <group visible={activeScene === 4}>
        <SceneSixthDoor frame={frame} />
      </group>
      <group visible={activeScene === 5}>
        <SceneVoid frame={frame} />
      </group>
      <group visible={activeScene === 6}>
        <SceneClimax frame={frame} />
      </group>
      <group visible={activeScene === 7}>
        <SceneCorridor frame={frame} variant="return" />
      </group>
    </group>
  );
};

export default HorrorStage3D;
