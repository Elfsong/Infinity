// Component Inspector: lets you preview a single tile in isolation, see its
// six socket tags mapped onto the cell faces, and orbit around it.
//
// URL: /inspect.html  (built as a second Vite entry)
// Query params:
//   ?id=<componentId>          preselect a component
//   ?rot=<0|1|2|3>             preselect rotation

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { placeholderComponents } from './components/placeholders';
import { createRegistry } from './components/registry';
import { buildTileMesh, CELL_SIZE } from './components/meshes';
import { DIRECTIONS, type Direction } from './components/types';

const PAPER = 0xf4f0e8;

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const componentSelect = document.getElementById('component') as HTMLSelectElement;
const rotationSelect = document.getElementById('rotation') as HTMLSelectElement;
const weightValue = document.getElementById('weight-value')!;
const symmetryValue = document.getElementById('symmetry-value')!;
const socketsDiv = document.getElementById('sockets')!;

const scene = new THREE.Scene();
scene.background = new THREE.Color(PAPER);
scene.fog = new THREE.FogExp2(PAPER, 0.02);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
camera.position.set(CELL_SIZE * 1.8, CELL_SIZE * 1.4, CELL_SIZE * 2.4);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.minDistance = CELL_SIZE * 0.8;
controls.maxDistance = CELL_SIZE * 6;

scene.add(new THREE.AmbientLight(0xffffff, 1.0));

// Unit cube wireframe to show the voxel cell boundary.
const cellBoxGeom = new THREE.BoxGeometry(CELL_SIZE, CELL_SIZE, CELL_SIZE);
const cellEdges = new THREE.EdgesGeometry(cellBoxGeom);
const cellWire = new THREE.LineSegments(
  cellEdges,
  new THREE.LineBasicMaterial({ color: 0xaaaaaa, transparent: true, opacity: 0.5 }),
);
scene.add(cellWire);

// Face labels (text billboards) for each direction. Rebuilt every time the tile changes.
let labelGroup = new THREE.Group();
scene.add(labelGroup);

let tileMesh: THREE.Object3D | null = null;

const registry = createRegistry(placeholderComponents);

// ─── UI population ────────────────────────────────────────────────────────────
for (const c of placeholderComponents) {
  const opt = document.createElement('option');
  opt.value = c.id;
  opt.textContent = c.id;
  componentSelect.appendChild(opt);
}
for (const r of [0, 1, 2, 3]) {
  const opt = document.createElement('option');
  opt.value = `${r}`;
  opt.textContent = `${r * 90}° (rot=${r})`;
  rotationSelect.appendChild(opt);
}

// ─── Initial selection from URL ──────────────────────────────────────────────
const params = new URLSearchParams(window.location.search);
const initialId = params.get('id') ?? placeholderComponents[0]!.id;
const initialRot = parseInt(params.get('rot') ?? '0', 10) as 0 | 1 | 2 | 3;
componentSelect.value = initialId;
rotationSelect.value = `${initialRot}`;

componentSelect.addEventListener('change', rebuild);
rotationSelect.addEventListener('change', rebuild);

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    const idx = Math.floor(Math.random() * placeholderComponents.length);
    const rot = Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3;
    componentSelect.value = placeholderComponents[idx]!.id;
    rotationSelect.value = `${rot}`;
    rebuild();
  }
});

// Colored label planes for each socket tag so you can see them from outside the cube.
// Using canvas textures so we can print the text tag.
function makeTextTexture(text: string, bg: string): THREE.Texture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(0,0,0,0.5)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, size - 4, size - 4);
  g.fillStyle = '#111';
  g.font = 'bold 38px ui-sans-serif, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function socketColor(tag: string): string {
  // Pastel hue bucketed by tag so same tags share a color across faces.
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue}, 55%, 78%)`;
}

const FACE_DIRS: Record<Direction, [number, number, number]> = {
  posX: [1, 0, 0],  negX: [-1, 0, 0],
  posY: [0, 1, 0],  negY: [0, -1, 0],
  posZ: [0, 0, 1],  negZ: [0, 0, -1],
};

function rebuild(): void {
  const id = componentSelect.value;
  const rot = parseInt(rotationSelect.value, 10) as 0 | 1 | 2 | 3;

  const comp = placeholderComponents.find((c) => c.id === id);
  if (!comp) return;

  // Effective rotation to request — respect the component's symmetry.
  const effectiveRot = (comp.symmetry === 'rot4' ? rot : 0) as 0 | 1 | 2 | 3;
  const tile = { componentId: id, rotation: effectiveRot };

  // Remove previous mesh
  if (tileMesh) scene.remove(tileMesh);
  tileMesh = buildTileMesh(tile);
  scene.add(tileMesh);

  // Rebuild labels
  scene.remove(labelGroup);
  labelGroup = new THREE.Group();
  const sockets = registry.getTileSockets(tile);
  const rows: string[] = [];
  for (const dir of DIRECTIONS) {
    const tag = sockets[dir];
    rows.push(`<div class="k">${dir}</div><div class="v" style="color: ${tagCssColor(tag)}">${tag}</div>`);
    // Put a labeled plane on each face of the cell box.
    const [nx, ny, nz] = FACE_DIRS[dir];
    const tex = makeTextTexture(tag, socketColor(tag));
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(CELL_SIZE * 0.6, CELL_SIZE * 0.6), mat);
    plane.position.set(nx * CELL_SIZE * 0.55, ny * CELL_SIZE * 0.55, nz * CELL_SIZE * 0.55);
    // Point the plane's +Z toward the outward normal.
    const normal = new THREE.Vector3(nx, ny, nz);
    const target = new THREE.Vector3().copy(plane.position).add(normal);
    plane.lookAt(target);
    labelGroup.add(plane);
  }
  scene.add(labelGroup);
  socketsDiv.innerHTML = rows.join('');
  weightValue.textContent = `weight ${comp.weight}`;
  symmetryValue.textContent = `symmetry ${comp.symmetry}`;

  // Sync URL for easy sharing
  const u = new URL(window.location.href);
  u.searchParams.set('id', id);
  u.searchParams.set('rot', `${rot}`);
  window.history.replaceState(null, '', u.toString());
}

function tagCssColor(tag: string): string {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360}, 55%, 40%)`;
}

// ─── Resize + loop ────────────────────────────────────────────────────────────
function onResize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);
onResize();

function loop(): void {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
rebuild();
loop();
