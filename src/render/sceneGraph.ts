import * as THREE from 'three';
import { buildTileMesh, CELL_SIZE } from '../components/meshes';
import type { Registry } from '../components/registry';

export function buildScene(
  reg: Registry,
  dims: [number, number, number],
  tiles: number[],
): THREE.Object3D {
  const root = new THREE.Group();
  const [dx, dy, dz] = dims;
  for (let z = 0; z < dz; z++) {
    for (let y = 0; y < dy; y++) {
      for (let x = 0; x < dx; x++) {
        const tileIdx = tiles[x + y * dx + z * dx * dy]!;
        const tile = reg.tiles[tileIdx]!;
        const mesh = buildTileMesh(tile);
        mesh.position.set(
          x * CELL_SIZE,
          y * CELL_SIZE,
          z * CELL_SIZE,
        );
        root.add(mesh);
      }
    }
  }
  return root;
}
