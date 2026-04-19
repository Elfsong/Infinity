import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// Paper-grain overlay: adds low-frequency large-scale paper fiber + high-frequency
// per-frame sparkle noise, multiplied with a gentle tint bias. Keeps the overall
// luminance close to the input, just breaks up flat regions.
export function createPaperGrainPass(): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      grainStrength: { value: 0.1 },
      fiberStrength: { value: 0.06 },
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
      uniform float time;
      uniform float grainStrength;
      uniform float fiberStrength;
      varying vec2 vUv;

      // Cheap hash / noise
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 col = texture2D(tDiffuse, vUv).rgb;

        // Per-frame fine noise (TV grain)
        float fine = hash21(vUv * 1920.0 + time * 0.13);
        col += (fine - 0.5) * grainStrength;

        // Static low-frequency paper fiber (independent of time)
        float fib = valueNoise(vUv * 180.0);
        col *= 1.0 - (fib - 0.5) * fiberStrength * 2.0;

        // Stronger long streaks to evoke rice-paper grain
        float streak = valueNoise(vec2(vUv.x * 4.0, vUv.y * 400.0));
        col *= 1.0 - (streak - 0.5) * fiberStrength;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
