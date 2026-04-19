import * as THREE from 'three';
import type { Tile } from './types';

const CELL_SIZE = 4;                      // world units per voxel cell

// Shared materials — 3-step grayscale placeholders.
const matBase = new THREE.MeshBasicMaterial({ color: 0x999999 });      // stone
const matPost = new THREE.MeshBasicMaterial({ color: 0x333333 });      // dark wood
const matRoof = new THREE.MeshBasicMaterial({ color: 0x222222 });      // near-black roof
const matCorridor = new THREE.MeshBasicMaterial({ color: 0x444444 });

export function buildTileMesh(tile: Tile): THREE.Object3D {
  const group = new THREE.Group();

  switch (tile.componentId) {
    case 'void':
      // empty — return empty group.
      break;

    case 'base': {
      const geom = new THREE.BoxGeometry(CELL_SIZE * 0.95, CELL_SIZE * 0.3, CELL_SIZE * 0.95);
      const mesh = new THREE.Mesh(geom, matBase);
      mesh.position.y = -CELL_SIZE * 0.35;    // sits at cell bottom
      group.add(mesh);
      break;
    }

    case 'hall': {
      // Four posts + simple floor.
      const postGeom = new THREE.BoxGeometry(0.3, CELL_SIZE * 0.9, 0.3);
      const p = CELL_SIZE * 0.4;
      for (const [dx, dz] of [[p, p], [-p, p], [p, -p], [-p, -p]] as const) {
        const post = new THREE.Mesh(postGeom, matPost);
        post.position.set(dx, 0, dz);
        group.add(post);
      }
      const floorGeom = new THREE.BoxGeometry(CELL_SIZE * 0.9, 0.15, CELL_SIZE * 0.9);
      const floor = new THREE.Mesh(floorGeom, matBase);
      floor.position.y = -CELL_SIZE * 0.45;
      group.add(floor);
      break;
    }

    case 'corridor': {
      const floorGeom = new THREE.BoxGeometry(CELL_SIZE * 0.9, 0.1, CELL_SIZE * 0.6);
      const floor = new THREE.Mesh(floorGeom, matCorridor);
      floor.position.y = -CELL_SIZE * 0.45;
      group.add(floor);
      const postGeom = new THREE.BoxGeometry(0.2, CELL_SIZE * 0.8, 0.2);
      for (const dx of [-CELL_SIZE * 0.4, CELL_SIZE * 0.4]) {
        for (const dz of [-CELL_SIZE * 0.2, CELL_SIZE * 0.2]) {
          const post = new THREE.Mesh(postGeom, matPost);
          post.position.set(dx, 0, dz);
          group.add(post);
        }
      }
      break;
    }

    case 'roof': {
      // Pyramidal roof top.
      const roofGeom = new THREE.ConeGeometry(CELL_SIZE * 0.65, CELL_SIZE * 0.7, 4);
      const roof = new THREE.Mesh(roofGeom, matRoof);
      roof.rotation.y = Math.PI / 4;     // flat facets face ±X, ±Z
      roof.position.y = -CELL_SIZE * 0.05;
      group.add(roof);
      break;
    }

    default:
      console.warn('buildTileMesh: unknown componentId', tile.componentId);
  }

  // rotatedSockets() in types.ts uses CW-around-Y semantics (looking from +Y down).
  // Three.js's default Y-rotation is CCW when viewed from +Y. To keep the rendered
  // orientation consistent with the socket table, we apply the opposite sign here.
  group.rotation.y = -(Math.PI / 2) * tile.rotation;
  return group;
}

export { CELL_SIZE };
