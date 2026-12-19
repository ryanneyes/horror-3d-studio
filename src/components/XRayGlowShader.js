import * as THREE from 'three';

/**
 * Custom GLSL Fresnel + Inner Pulse X-Ray material.
 * Dipakai untuk perut bercahaya racun pederin, panas tubuh, atau sensor bulu serangga.
 * WAJIB perbarui `material.uniforms.uTime.value = frame / fps` setiap frame agar deterministik!
 */
export function createXRayGlowMaterial({
  coreColor = '#FFF066',
  rimColor = '#FF8A00',
  power = 2.2,
  intensity = 1.6,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCoreColor: { value: new THREE.Color(coreColor) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uPower: { value: power },
      uIntensity: { value: intensity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform float uPower;
      uniform float uIntensity;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), uPower);
        float pulse = 0.85 + 0.15 * sin(uTime * 5.0);
        vec3 col = mix(uCoreColor, uRimColor, fresnel) * uIntensity * pulse;
        float alpha = clamp(0.32 + fresnel * 0.68, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
