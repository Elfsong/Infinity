import * as THREE from 'three';
import { createRegistry } from './components/registry';
import { placeholderComponents } from './components/placeholders';
import { solveInWorker } from './runtime/wfcClient';
import { buildScene } from './render/sceneGraph';
import { createRenderer } from './render/renderer';
import { createInput } from './render/input';
import { FlightCamera } from './render/camera';
import { CELL_SIZE } from './components/meshes';

async function main(): Promise<void> {
  const { scene, camera, renderer, canvas } = createRenderer();

  // Put camera near the center of the grid, slightly above.
  const dims: [number, number, number] = [8, 4, 8];
  camera.position.set(
    (dims[0] * CELL_SIZE) / 2,
    dims[1] * CELL_SIZE + 4,
    (dims[2] * CELL_SIZE) / 2 + 16,
  );

  // Subtle ambient so placeholder MeshBasic still reads.
  scene.add(new THREE.AmbientLight(0xffffff, 1.0));

  // Solve WFC.
  const seed = 42;
  console.log('Infinity · solving...');
  const solved = await solveInWorker(dims, seed);
  console.log('Infinity · building scene...');
  const reg = createRegistry(placeholderComponents);
  const world = buildScene(reg, dims, solved.tiles);
  scene.add(world);

  // Input + camera.
  const input = createInput(canvas);
  const flight = new FlightCamera(camera);

  // Render loop.
  let last = performance.now();
  function frame(now: number): void {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    flight.update(dt, input);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  console.log('Infinity · running. Click the canvas to capture mouse.');
}

main().catch((err) => {
  console.error('Infinity · failed:', err);
});
