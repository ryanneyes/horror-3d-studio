import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import tokens from '../../../design_tokens.json';

const E = tokens.palette.environment;

interface HouseSpec {
  x: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  d: number;
  body: string;
  roof: string;
  bakery?: boolean;
}

const HOUSES: HouseSpec[] = [
  { x: -4.6, z: -3.2, rotY: 0.5, w: 2.4, h: 2.2, d: 2.2, body: '#FF595E', roof: '#8C2F2F' },
  { x: 4.9, z: -2.8, rotY: -0.4, w: 2.2, h: 2.6, d: 2.2, body: '#1982C4', roof: '#0E4F82' },
  { x: -5.6, z: 2.4, rotY: 1.1, w: 2.6, h: 2.0, d: 2.4, body: '#FFCA3A', roof: '#C9971B' },
  { x: 5.4, z: 3.0, rotY: -1.0, w: 2.8, h: 2.3, d: 2.4, body: '#F15BB5', roof: '#B03A84', bakery: true },
  { x: -1.6, z: -6.2, rotY: 0.1, w: 2.0, h: 1.9, d: 2.0, body: '#8AC926', roof: '#5C8C13' },
  { x: 1.9, z: 6.0, rotY: Math.PI + 0.2, w: 2.3, h: 2.1, d: 2.1, body: '#00BBF9', roof: '#0685A8' },
];

/**
 * Procedural fallback for `env_house_pack` — beveled toy houses ringing the plaza
 * (standing plane y = 4.0). `withRopes` adds the SH08 emergency red straps.
 */
export const HouseCluster: React.FC<{ withRopes?: boolean }> = ({ withRopes = false }) => {
  const geos = useMemo(
    () => ({
      body: new RoundedBoxGeometry(1, 1, 1, 3, 0.08),
      roof: new THREE.ConeGeometry(0.78, 0.75, 4, 1),
      door: new RoundedBoxGeometry(0.5, 0.8, 0.08, 2, 0.04),
      window: new THREE.PlaneGeometry(0.5, 0.5),
      flowerBox: new RoundedBoxGeometry(0.6, 0.16, 0.16, 2, 0.04),
      strap: new RoundedBoxGeometry(0.16, 1, 0.16, 2, 0.05),
      awning: new RoundedBoxGeometry(1.4, 0.1, 0.7, 2, 0.04),
      chimney: new RoundedBoxGeometry(0.3, 0.6, 0.3, 2, 0.05),
    }),
    []
  );

  return (
    <group>
      {HOUSES.map((house, i) => {
        const strapLen = Math.sqrt(house.w * house.w + house.h * house.h) * 1.02;
        const strapRot = Math.atan2(house.h, house.w);
        return (
          <group key={i} position={[house.x, 4.0, house.z]} rotation={[0, house.rotY, 0]}>
            {/* body — bottom exactly on the plaza */}
            <mesh geometry={geos.body} position={[0, house.h / 2, 0]} scale={[house.w, house.h, house.d]} castShadow receiveShadow>
              <meshStandardMaterial color={house.body} roughness={tokens.materials.toyPlastic.roughness} />
            </mesh>
            {/* beveled pyramid roof (4-seg cone rotated 45°) */}
            <mesh
              geometry={geos.roof}
              position={[0, house.h + 0.36, 0]}
              rotation={[0, Math.PI / 4, 0]}
              scale={[house.w * 1.05, 1, house.d * 1.05]}
              castShadow
            >
              <meshStandardMaterial color={house.roof} roughness={0.75} />
            </mesh>
            {/* chimney */}
            <mesh geometry={geos.chimney} position={[house.w * 0.25, house.h + 0.5, -house.d * 0.2]} castShadow>
              <meshStandardMaterial color={E.woodDark} roughness={0.9} />
            </mesh>
            {/* door */}
            <mesh geometry={geos.door} position={[0, 0.4, house.d / 2 + 0.03]}>
              <meshStandardMaterial color={E.woodDark} roughness={0.8} />
            </mesh>
            {/* glowing windows (emissive clamped — exposure guard) */}
            {[-0.55, 0.55].map((wx) => (
              <mesh key={wx} geometry={geos.window} position={[wx * house.w * 0.6, house.h * 0.62, house.d / 2 + 0.045]}>
                <meshStandardMaterial
                  color="#FFE9A8"
                  emissive="#FFCA28"
                  emissiveIntensity={0.8}
                  roughness={0.2}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* flower box */}
            <mesh geometry={geos.flowerBox} position={[0.55 * house.w * 0.6, house.h * 0.62 - 0.4, house.d / 2 + 0.1]}>
              <meshStandardMaterial color={E.woodWarm} roughness={0.85} />
            </mesh>
            {house.bakery && (
              <mesh geometry={geos.awning} position={[0, house.h * 0.45, house.d / 2 + 0.32]} rotation={[0.5, 0, 0]}>
                <meshStandardMaterial color="#FFF8F0" roughness={0.7} />
              </mesh>
            )}

            {/* SH08: emergency red rope strapped diagonally across the house */}
            {withRopes && (
              <mesh geometry={geos.strap} position={[0, house.h / 2, house.d / 2 + 0.1]} rotation={[0, 0, strapRot]} scale={[1, strapLen, 1]}>
                <meshStandardMaterial color="#E03131" roughness={0.55} emissive="#E03131" emissiveIntensity={0.15} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};
