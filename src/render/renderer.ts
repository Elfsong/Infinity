import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createOutlinePass } from './passes/outline';

export interface RenderContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  canvas: HTMLCanvasElement;
}

export function createRenderer(): RenderContext {
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  if (!canvas) throw new Error('Canvas #stage not found');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f0e8);
  scene.fog = new THREE.FogExp2(0xf4f0e8, 0.015);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    500,
  );

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const outline = createOutlinePass();
  composer.addPass(outline);
  composer.addPass(new OutputPass());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    if (outline.uniforms.resolution) {
      (outline.uniforms.resolution.value as THREE.Vector2).set(window.innerWidth, window.innerHeight);
    }
  });

  return { scene, camera, renderer, composer, canvas };
}
