import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { createOutlinePass } from './passes/outline';
import { createPaperGrainPass } from './passes/paperGrain';
import { createVignettePass } from './passes/vignette';

export interface RenderContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  canvas: HTMLCanvasElement;
  // Handles the frame loop may want to touch.
  fog: THREE.FogExp2;
  paperGrainPass: ShaderPass;
}

const PAPER_COLOR = 0xf4f0e8;

export function createRenderer(): RenderContext {
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  if (!canvas) throw new Error('Canvas #stage not found');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAPER_COLOR);
  const fog = new THREE.FogExp2(PAPER_COLOR, 0.022);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    500,
  );

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Composer order matters:
  //  1. RenderPass         → draw the scene
  //  2. Outline             → Sobel ink-line edges on 3D content
  //  3. Paper grain         → grain on the painted surface (after outline, so
  //                           outlines also get paper texture over them)
  //  4. Vignette            → radial darkening around the frame
  //  5. Output              → sRGB + tone-mapping handoff
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const outlinePass = createOutlinePass();
  composer.addPass(outlinePass);
  const paperGrainPass = createPaperGrainPass();
  composer.addPass(paperGrainPass);
  const vignettePass = createVignettePass();
  composer.addPass(vignettePass);
  composer.addPass(new OutputPass());

  const onResize = (): void => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    if (outlinePass.uniforms.resolution) {
      (outlinePass.uniforms.resolution.value as THREE.Vector2).set(
        window.innerWidth,
        window.innerHeight,
      );
    }
  };
  window.addEventListener('resize', onResize);

  return { scene, camera, renderer, composer, canvas, fog, paperGrainPass };
}
