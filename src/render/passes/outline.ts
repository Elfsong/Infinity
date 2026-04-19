import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// Sobel edge detection over luminance. Outputs original + black outline where edges are strong.
export function createOutlinePass(): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      edgeStrength: { value: 1.2 },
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
      uniform vec2 resolution;
      uniform float edgeStrength;
      varying vec2 vUv;

      float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

      void main() {
        vec2 px = 1.0 / resolution;
        float tl = lum(texture2D(tDiffuse, vUv + vec2(-px.x,  px.y)).rgb);
        float t  = lum(texture2D(tDiffuse, vUv + vec2( 0.0 ,  px.y)).rgb);
        float tr = lum(texture2D(tDiffuse, vUv + vec2( px.x,  px.y)).rgb);
        float l  = lum(texture2D(tDiffuse, vUv + vec2(-px.x,  0.0 )).rgb);
        float r  = lum(texture2D(tDiffuse, vUv + vec2( px.x,  0.0 )).rgb);
        float bl = lum(texture2D(tDiffuse, vUv + vec2(-px.x, -px.y)).rgb);
        float b  = lum(texture2D(tDiffuse, vUv + vec2( 0.0 , -px.y)).rgb);
        float br = lum(texture2D(tDiffuse, vUv + vec2( px.x, -px.y)).rgb);

        float gx = -tl - 2.0*l - bl + tr + 2.0*r + br;
        float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;
        float g = sqrt(gx*gx + gy*gy) * edgeStrength;
        float edge = smoothstep(0.25, 0.55, g);

        vec3 src = texture2D(tDiffuse, vUv).rgb;
        vec3 col = mix(src, vec3(0.05, 0.05, 0.05), edge);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
