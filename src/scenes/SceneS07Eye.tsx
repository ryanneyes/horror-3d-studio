/**
 * SceneS07Eye — 1650..1920 (9 s)
 * ---------------------------------------------------------------------------
 * PURPOSE: certainty. There is something behind the door that is not on the plan.
 *
 * The shot is a DOLLY-ZOOM: the camera moves in while the field of view narrows,
 * which makes the background appear to press inward. It is the visual equivalent
 * of the floor dropping out.
 *
 * MOTION BUDGET
 *   primary   : camera dolly-zoom (CameraRig)
 *   secondary : the eye's pupils dilate twenty seconds after the blink; the lids
 *               close slowly (9 frames, not 2 — a slow blink is far worse)
 *   tertiary  : dust being pushed AWAY from the door (air escaping), the light
 *               in the slit breathing on a heartbeat curve
 */
import React from 'react';
import { heartbeat, c01 } from '../motion/primitives';
import type { SceneProps } from '../motion/cues';
import { at } from '../motion/cues';
import { Dust, Floor, Wall } from '../components/3d/kit';
import { palette } from '../theme/horrorTheme';
import * as THREE from 'three';
import { useMemo } from 'react';

/* the eye is drawn once into a CanvasTexture and reused forever */
const useEyeTex = (pupil: number) =>
  useMemo(() => {
    if (typeof document === 'undefined') return null;
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const g = c.getContext('2d')!;
    const cx = S / 2;
    const cy = S / 2;

    // sclera
    const sclera = g.createRadialGradient(cx, cy, 40, cx, cy, 210);
    sclera.addColorStop(0, '#A99F8C');
    sclera.addColorStop(0.7, '#8C8272');
    sclera.addColorStop(1, '#5C5449');
    g.beginPath();
    g.ellipse(cx, cy, 208, 116, 0, 0, Math.PI * 2);
    g.fillStyle = sclera;
    g.fill();

    // bloodshot veins: deterministic
    g.strokeStyle = 'rgba(120, 16, 16, 0.5)';
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      g.lineWidth = 1.2 + (i % 3) * 0.9;
      const y0 = cy + Math.sin(i * 2.4) * 52;
      g.beginPath();
      g.moveTo(22 + t * 60, y0);
      g.quadraticCurveTo(120, y0 + Math.sin(i * 1.7) * 30, cx - 96, cy + Math.sin(i * 3.1) * 26);
      g.stroke();
    }

    // iris
    const irisR = 96;
    const iris = g.createRadialGradient(cx, cy - 12, 8, cx, cy, irisR);
    iris.addColorStop(0, '#C0453E');
    iris.addColorStop(0.45, '#7A1414');
    iris.addColorStop(0.8, '#38060A');
    iris.addColorStop(1, '#080101');
    g.beginPath();
    g.arc(cx, cy, irisR, 0, Math.PI * 2);
    g.fillStyle = iris;
    g.fill();

    // iris fibres
    g.strokeStyle = 'rgba(255, 150, 120, 0.16)';
    g.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (pupil + 4), cy + Math.sin(a) * (pupil + 4));
      g.lineTo(cx + Math.cos(a) * irisR * 0.94, cy + Math.sin(a) * irisR * 0.94);
      g.stroke();
    }

    // pupil
    g.beginPath();
    g.arc(cx, cy, pupil, 0, Math.PI * 2);
    g.fillStyle = '#000000';
    g.fill();

    // wet specular: two highlights of different sizes read as a wet surface
    g.beginPath();
    g.arc(cx - 30, cy - 34, 17, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fill();
    g.beginPath();
    g.arc(cx + 26, cy + 22, 6, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fill();

    // carve the lids out
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.ellipse(cx, cy - 150, 250, 66, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx, cy + 150, 250, 66, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [pupil]);

export const SceneS07Eye: React.FC<SceneProps> = ({ f, cues }) => {
  const t = f;

  const beat = heartbeat(t, 62);
  const slit = 0.3 + beat * 0.55;

  // A slow blink (statements happen in 2 frames; this takes 11) is far more
  // unsettling than a fast one, because the audience sees the lids moving and
  // has time to dread what will be there when they open. Then the pupil dilates.
  const BLINK = at(cues, 'blink', 0, 70);
  const blinkT = Math.min(1, Math.max(0, (t - BLINK) / 11));
  const lidClose = blinkT > 0 && blinkT < 1 ? Math.sin(blinkT * Math.PI) : 0;
  const pupil = t > BLINK + 11 ? 76 : 60;

  const tex = useEyeTex(pupil);

  return (
    <group>
      {/* ---------------- the corridor stub ---------------- */}
      <Floor frame={f} length={14} count={10} />
      <Wall position={[-1.9, 2.4, -4.2]} size={[0.2, 5, 9]} dark />
      <Wall position={[2.6, 2.4, -4.2]} size={[0.2, 5, 9]} dark />

      {/*
        EXPLICIT DIMENSIONS — this shot was rebuilt because the first version put
        the eye at x=0.98 while the door leaf covered x=-1.0..1.0, i.e. the eye was
        BEHIND the leaf and never visible. Everything below is in world units and
        every number is derived from the two that matter:

          DOOR_Z   = -8.40   the door plane
          GAP_X    =  1.08   the gap is the strip x = 0.94 .. 1.18
          EYE_Z    = -8.58   the eye sits 18 cm behind the door plane

        The eye plane is 1.3 wide, so it is almost entirely hidden by the door; the
        audience sees a vertical slice of it through the gap. That is the shot.
      */}
      <group position={[0, 0, -8.4]}>
        {/* the wall the door is set into, with the opening punched out */}
        <mesh position={[-1.75, 1.8, 0.02]} material={M().wallDark}>
          <boxGeometry args={[1.1, 3.9, 0.26]} />
        </mesh>
        <mesh position={[1.66, 1.8, 0.02]} material={M().wallDark}>
          <boxGeometry args={[1.5, 3.9, 0.26]} />
        </mesh>
        <mesh position={[0, 3.86, 0.02]} material={M().wallDark}>
          <boxGeometry args={[4.6, 0.9, 0.26]} />
        </mesh>
        {/* architrave: a dark reveal so the opening has depth */}
        <mesh position={[-1.18, 1.74, 0.15]} material={M().wood}>
          <boxGeometry args={[0.1, 3.5, 0.1]} />
        </mesh>
        <mesh position={[1.18, 1.74, 0.15]} material={M().wood}>
          <boxGeometry args={[0.1, 3.5, 0.1]} />
        </mesh>
        <mesh position={[0, 3.44, 0.15]} material={M().wood}>
          <boxGeometry args={[2.46, 0.1, 0.1]} />
        </mesh>

        {/* THE LEAF. Closed, spanning x = -1.18 .. 0.94. The 24 cm strip from
            0.94 to 1.18 is the gap, and it is the only place the eye exists. */}
        <group position={[-1.18, 0, 0.06]}>
          <mesh position={[1.06, 1.74, 0]} material={M().door}>
            <boxGeometry args={[2.12, 3.44, 0.075]} />
          </mesh>
          {[0.33, 0.67].map((t, i) => (
            <mesh key={i} position={[1.06, 3.44 * t, 0.05]} material={M().wood}>
              <boxGeometry args={[1.5, 0.9, 0.022]} />
            </mesh>
          ))}
          {/* the handle, on the gap side */}
          <mesh position={[1.96, 1.52, 0.1]} material={M().brass}>
            <sphereGeometry args={[0.05, 12, 12]} />
          </mesh>
        </group>

        {/* the light in the gap: a true vertical strip, and it is THIN */}
        <mesh position={[1.06, 1.70, 0.1]}>
          <planeGeometry args={[0.055 + beat * 0.014, 3.36]} />
          <meshBasicMaterial color="#F0B8AE" transparent opacity={slit * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* a very tight bloom, so it reads as light escaping and never as a panel */}
        <mesh position={[1.06, 1.70, 0.09]}>
          <planeGeometry args={[0.20 + beat * 0.05, 3.4]} />
          <meshBasicMaterial color={palette.bloodDeep} transparent opacity={0.13} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* ---------------- the eye, 18 cm behind the gap, in the gap's x ---------------- */}
      {tex && (
        <group position={[1.06, 1.76, -8.58]}>
          <mesh scale={[1.0, Math.max(0.03, 1 - lidClose), 1]}>
            <planeGeometry args={[1.3, 1.3]} />
            <meshBasicMaterial map={tex} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
          </mesh>
          {/* its own light, small and dim: it must glow inside the gap, not flood
              the corridor (the first version used intensity 3.4 at distance 3 with
              decay 1.6, which turned the whole door red) */}
          <pointLight position={[0, 0, 0.16]} color="#C4584C" intensity={0.9} distance={1.5} decay={2} />
        </group>
      )}

      {/* ---------------- dust being pushed out of the gap ---------------- */}
      <Dust frame={f} count={130} area={[2.6, 3, 4]} center={[0.7, 1.6, -6.8]} speed={0.006} size={0.011} opacity={0.4} dir="out" />
    </group>
  );
};

/* shared materials for the door in this scene */
let _m: ReturnType<typeof makeM> | null = null;
const makeM = () => ({
  wallDark: new THREE.MeshStandardMaterial({ color: '#1C222C', roughness: 0.97 }),
  door: new THREE.MeshStandardMaterial({ color: '#3A2A20', roughness: 0.78 }),
  wood: new THREE.MeshStandardMaterial({ color: '#2E211A', roughness: 0.85 }),
  brass: new THREE.MeshStandardMaterial({ color: '#8C6B3F', roughness: 0.42, metalness: 0.7 }),
});
const M = () => {
  if (!_m) _m = makeM();
  return _m;
};

export default SceneS07Eye;
