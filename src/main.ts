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
  const { scene, camera, composer, canvas, fog, paperGrainPass } = createRenderer();

  // Position camera outside the grid, slightly above, looking at the scene center.
  const dims: [number, number, number] = [8, 4, 8];
  const sceneCenter = new THREE.Vector3(
    (dims[0] * CELL_SIZE) / 2,
    (dims[1] * CELL_SIZE) / 2,
    (dims[2] * CELL_SIZE) / 2,
  );
  camera.position.set(
    sceneCenter.x,
    sceneCenter.y + dims[1] * CELL_SIZE * 0.6,
    sceneCenter.z + dims[2] * CELL_SIZE * 1.4,
  );
  camera.lookAt(sceneCenter);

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

  const input = createInput(canvas);
  const flight = new FlightCamera(camera);

  // Base fog density (idle) + speed bump. Linear ramp up to ~2× when flying.
  const baseFogDensity = fog.density;
  const maxFogDensity = baseFogDensity * 2.0;

  let last = performance.now();
  function frame(now: number): void {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    const tel = flight.update(dt, input);

    // Drive paper-grain time uniform so the TV-noise advances per frame.
    if (paperGrainPass.uniforms.time) {
      paperGrainPass.uniforms.time.value = tel.time;
    }

    // Speed-coupled fog. Lerp toward maxFog when moving, back toward base when idle.
    // Use dt-smoothed approach so transitions are gentle.
    const targetDensity = tel.speed > 0 ? maxFogDensity : baseFogDensity;
    fog.density += (targetDensity - fog.density) * Math.min(1, dt * 1.2);

    composer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  console.log('Infinity · running. Click the canvas to capture mouse.');
}

main().catch((err) => {
  console.error('Infinity · failed:', err);
});
