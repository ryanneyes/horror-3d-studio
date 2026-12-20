// Blender is the production 3D renderer; this helper is retained for optional Three.js/R3F porting.
export const xrayGlowFragmentShader = `
  uniform vec3 uCoreColor;
  uniform vec3 uRimColor;
  uniform float uPower;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), uPower);
    float pulse = 0.85 + 0.15 * sin(uTime * 5.0);
    vec3 color = mix(uCoreColor, uRimColor, fresnel) * uIntensity * pulse;
    float alpha = clamp(0.32 + fresnel * 0.68, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;
