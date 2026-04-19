import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// Radial vignette — darkens the frame's corners toward a warm parchment tone.
// Keeps focus on the scene center and reinforces the "scroll painting" feel.
export function createVignettePass(): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      strength: { value: 0.28 },
      radius: { value: 1.1 },
      softness: { value: 0.75 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float strength;
      uniform float radius;
      uniform float softness;
      varying vec2 vUv;

      void main() {
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        vec2 d = vUv - 0.5;
        float dist = length(d);
        float vig = smoothstep(radius, radius - softness, dist);
        // Blend toward a slightly-warmer parchment color at edges (not pure black).
        vec3 edgeTint = vec3(0.82, 0.78, 0.7);
        col = mix(col * edgeTint, col, vig * 0.5 + 0.5 + (1.0 - strength) * 0.5);
        // Multiply-darken at corners
        col *= mix(1.0 - strength, 1.0, vig);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
