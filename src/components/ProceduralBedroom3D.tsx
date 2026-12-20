import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

const MAT = {
  wall: new THREE.MeshStandardMaterial({color: '#303747', roughness: 0.92}),
  floor: new THREE.MeshStandardMaterial({color: '#171d27', roughness: 0.78}),
  wood: new THREE.MeshStandardMaterial({color: '#553b2b', roughness: 0.7}),
  sheet: new THREE.MeshStandardMaterial({color: '#9b9ba0', roughness: 0.94}),
  pillow: new THREE.MeshStandardMaterial({color: '#b9b4a9', roughness: 0.95}),
  skin: new THREE.MeshStandardMaterial({color: '#bd8062', roughness: 0.72}),
  skin2: new THREE.MeshStandardMaterial({color: '#d1a080', roughness: 0.73}),
  hair: new THREE.MeshStandardMaterial({color: '#171617', roughness: 0.84}),
  shirt: new THREE.MeshStandardMaterial({color: '#222e42', roughness: 0.88}),
  shirt2: new THREE.MeshStandardMaterial({color: '#c4bda9', roughness: 0.88}),
  metal: new THREE.MeshStandardMaterial({color: '#566576', roughness: 0.3, metalness: 0.78}),
  chitin: new THREE.MeshStandardMaterial({color: '#182126', roughness: 0.25, metalness: 0.22}),
  wing: new THREE.MeshStandardMaterial({color: '#b9d8dc', roughness: 0.24, metalness: 0.04, transparent: true, opacity: 0.5, side: THREE.DoubleSide}),
  lamp: new THREE.MeshStandardMaterial({color: '#ffbd68', roughness: 0.4, emissive: '#ff932d', emissiveIntensity: 1.25}),
};

const Box = ({position, scale, material, radius = 0}: {position: [number, number, number]; scale: [number, number, number]; material: THREE.Material; radius?: number}) => <mesh position={position} castShadow receiveShadow material={material}>
  <boxGeometry args={scale} />
</mesh>;
const Orb = ({position, scale, material}: {position: [number, number, number]; scale: [number, number, number]; material: THREE.Material}) => <mesh position={position} scale={scale} castShadow receiveShadow material={material}>
  <sphereGeometry args={[1, 20, 14]} />
</mesh>;

const Sleeper = ({x, light}: {x: number; light: boolean}) => {
  const shirt = light ? MAT.shirt2 : MAT.shirt;
  const skin = light ? MAT.skin2 : MAT.skin;
  return <group>
    <Orb position={[x, 0.88, 0.46]} scale={[0.29, 0.27, 0.33]} material={skin} />
    <Orb position={[x, 1.07, 0.57]} scale={[0.3, 0.12, 0.29]} material={MAT.hair} />
    <Orb position={[x, 0.76, -0.18]} scale={[0.53, 0.25, 0.86]} material={shirt} />
    <Orb position={[x + (light ? -0.5 : 0.5), 0.78, -0.07]} scale={[0.52, 0.105, 0.14]} material={shirt} />
    <Orb position={[x + (light ? -0.85 : 0.85), 0.72, -0.34]} scale={[0.42, 0.095, 0.105]} material={skin} />
    <Box position={[x, 0.53, -1.05]} scale={[0.9, 0.22, 0.74]} material={shirt} />
    <Orb position={[x, 0.91, 0.79]} scale={[0.32, 0.14, 0.25]} material={MAT.pillow} />
  </group>;
};

const Mosquito = () => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 60 * Math.PI * 2 * 1.1) * 0.08;
  const wingBeat = Math.sin(frame / 60 * Math.PI * 2 * 24) * 0.13;
  return <group position={[0.26 + Math.sin(frame / 60 * 1.1) * 0.13, 1.48 + bob, -1.18]} rotation={[0.05, -0.24, 0.15]}>
    <Orb position={[0, 0, 0]} scale={[0.09, 0.095, 0.19]} material={MAT.chitin} />
    <Orb position={[0, 0, 0.2]} scale={[0.105, 0.1, 0.13]} material={MAT.chitin} />
    <Orb position={[0, 0, 0.34]} scale={[0.075, 0.07, 0.075]} material={MAT.chitin} />
    <mesh position={[0, -0.006, 0.47]} rotation={[Math.PI / 2, 0, 0]} material={MAT.chitin}><cylinderGeometry args={[0.006, 0.009, 0.25, 8]} /></mesh>
    {[-1, 1].map((side) => <React.Fragment key={side}>
      {[0, 1, 2].map((leg) => <mesh key={leg} position={[side * (0.045 + leg * 0.018), -0.1, 0.02 - leg * 0.065]} rotation={[0, 0, side * (-0.6 + leg * 0.28)]} material={MAT.chitin}>
        <cylinderGeometry args={[0.006, 0.009, 0.24, 6]} />
      </mesh>)}
      <mesh position={[side * (0.1 + wingBeat), 0.06, 0.08]} scale={[0.19, 0.018, 0.07]} rotation={[0.08, side * 0.16, side * 0.14]} material={MAT.wing}>
        <sphereGeometry args={[1, 12, 8]} />
      </mesh>
    </React.Fragment>)}
    <pointLight color="#c5eeff" intensity={0.3} distance={1.2} />
  </group>;
};

const BedroomScene = () => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const t = frame / 60;
  camera.position.set(Math.sin(t * 0.18) * 0.12, 2.7 + Math.sin(t * 0.23) * 0.045, -7.7);
  camera.lookAt(0, 1.15, -0.15);
  return <>
    <color attach="background" args={['#101722']} />
    <fog attach="fog" args={['#101722', 7, 15]} />
    <ambientLight intensity={0.72} color="#b6c9e8" />
    <hemisphereLight intensity={0.48} color="#b8c9e6" groundColor="#1b1514" />
    <directionalLight position={[-3, 5, -2]} intensity={1.45} color="#f4d3b0" />
    <pointLight position={[-2.1, 1.8, 1.1]} intensity={68} distance={5} color="#ffad62" />
    <pointLight position={[2.4, 2.9, -0.6]} intensity={34} distance={5.5} color="#5e8ccd" />
    <Box position={[0, -0.08, 0]} scale={[6, 0.16, 6]} material={MAT.floor} />
    <Box position={[0, 2, 2.45]} scale={[6, 4, 0.14]} material={MAT.wall} />
    <Box position={[-3, 2, 0]} scale={[0.14, 4, 5]} material={MAT.wall} />
    <Box position={[0, 0.2, -0.1]} scale={[4.4, 0.32, 3.1]} material={MAT.wood} />
    <Box position={[0, 0.48, -0.1]} scale={[4.18, 0.25, 2.92]} material={MAT.sheet} />
    <Box position={[0, 1.0, 1.14]} scale={[4.42, 1.25, 0.2]} material={MAT.wood} />
    <Sleeper x={-0.98} light={false} />
    <Sleeper x={0.98} light />
    <Box position={[-2.2, 0.48, 0.94]} scale={[0.72, 0.92, 0.68]} material={MAT.wood} />
    <Orb position={[-2.2, 1.18, 0.94]} scale={[0.23, 0.3, 0.23]} material={MAT.lamp} />
    <mesh position={[1.88, 0.18, -0.15]} material={MAT.metal}>
      <cylinderGeometry args={[0.4, 0.44, 0.14, 24]} />
    </mesh>
    <mesh position={[1.88, 0.95, -0.15]} material={MAT.metal}><cylinderGeometry args={[0.06, 0.075, 1.4, 12]} /></mesh>
    <mesh position={[1.88, 1.72, -0.15]} rotation={[Math.PI / 2, 0, 0]} material={MAT.metal}><torusGeometry args={[0.4, 0.045, 8, 24]} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[1.88, 1.72, -0.15]} rotation={[0, 0, i * Math.PI * 2 / 3]} material={MAT.metal}><boxGeometry args={[0.08, 0.66, 0.035]} /></mesh>)}
    <Mosquito />
  </>;
};

export const ProceduralBedroom3D: React.FC<{width?: number; height?: number}> = ({width = 1080, height = 1920}) => <ThreeCanvas width={width} height={height} dpr={1} gl={{antialias: false, powerPreference: 'low-power'}} camera={{fov: 39, near: 0.1, far: 30, position: [0, 2.7, -7.7]}}>
  <BedroomScene />
</ThreeCanvas>;
