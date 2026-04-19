import * as THREE from 'three';
import type { Tile } from './types';

const CELL_SIZE = 4;                        // world units per voxel cell

// Three grayscale materials — the "3-step" of the design spec.
// MeshBasicMaterial = unlit; shading comes from the Sobel outline + fog.
const matStone = new THREE.MeshBasicMaterial({ color: 0xa09a8e });    // platform / base
const matWood = new THREE.MeshBasicMaterial({ color: 0x3a3027 });     // post, beam, railing
const matRoof = new THREE.MeshBasicMaterial({ color: 0x1d1814 });     // roof tiles (darkest)
const matRail = new THREE.MeshBasicMaterial({ color: 0x4a3e32 });

//
// ─── Building blocks (reused across components) ──────────────────────────────
//

// Stepped stone platform. `height` is vertical size, `footprint` is side length,
// `steps` are number of setbacks (1 = flat slab, 2 = two-tier, etc.).
function buildStonePlatform(
  footprint: number,
  height: number,
  steps: number,
  yCenter: number,
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const size = footprint * (1 - t * 0.12);
    const stepH = height / steps;
    const geom = new THREE.BoxGeometry(size, stepH, size);
    const mesh = new THREE.Mesh(geom, matStone);
    mesh.position.y = yCenter - height / 2 + stepH * (i + 0.5);
    g.add(mesh);
  }
  return g;
}

// Four corner wooden posts spanning from `yBottom` to `yTop`, inset from the cell
// edge by `inset` (so the hall sits on the platform, not flush).
function buildCornerPosts(
  inset: number,
  yBottom: number,
  yTop: number,
  postWidth: number,
): THREE.Group {
  const g = new THREE.Group();
  const h = yTop - yBottom;
  const yc = (yBottom + yTop) / 2;
  const half = CELL_SIZE / 2 - inset;
  const postGeom = new THREE.BoxGeometry(postWidth, h, postWidth);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const post = new THREE.Mesh(postGeom, matWood);
    post.position.set(half * sx, yc, half * sz);
    g.add(post);
  }
  return g;
}

// Horizontal beam ring connecting the post tops. Makes the frame read clearly.
function buildBeamRing(
  inset: number,
  yCenter: number,
  beamHeight: number,
  beamThick: number,
): THREE.Group {
  const g = new THREE.Group();
  const span = CELL_SIZE - 2 * inset;
  const half = CELL_SIZE / 2 - inset;
  const beamXGeom = new THREE.BoxGeometry(span, beamHeight, beamThick);
  const beamZGeom = new THREE.BoxGeometry(beamThick, beamHeight, span);
  for (const sz of [1, -1]) {
    const b = new THREE.Mesh(beamXGeom, matWood);
    b.position.set(0, yCenter, half * sz);
    g.add(b);
  }
  for (const sx of [1, -1]) {
    const b = new THREE.Mesh(beamZGeom, matWood);
    b.position.set(half * sx, yCenter, 0);
    g.add(b);
  }
  return g;
}

// Low railing around all four sides with evenly-spaced vertical slats.
function buildRailing(
  inset: number,
  yBottom: number,
  yTop: number,
  slats: number,
): THREE.Group {
  const g = new THREE.Group();
  const span = CELL_SIZE - 2 * inset;
  const half = CELL_SIZE / 2 - inset;
  const h = yTop - yBottom;
  const yc = (yBottom + yTop) / 2;

  // Top and bottom rails (thin bars)
  const railGeomX = new THREE.BoxGeometry(span, 0.08, 0.08);
  const railGeomZ = new THREE.BoxGeometry(0.08, 0.08, span);
  for (const y of [yBottom + 0.06, yTop - 0.06]) {
    for (const sz of [1, -1]) {
      const r = new THREE.Mesh(railGeomX, matRail);
      r.position.set(0, y, half * sz);
      g.add(r);
    }
    for (const sx of [1, -1]) {
      const r = new THREE.Mesh(railGeomZ, matRail);
      r.position.set(half * sx, y, 0);
      g.add(r);
    }
  }

  // Vertical slats
  const slatGeom = new THREE.BoxGeometry(0.06, h - 0.12, 0.06);
  for (let i = 0; i <= slats; i++) {
    const f = i / slats;
    const x = -half + f * span;
    for (const sz of [1, -1]) {
      const s = new THREE.Mesh(slatGeom, matRail);
      s.position.set(x, yc, half * sz);
      g.add(s);
    }
    const z = -half + f * span;
    for (const sx of [1, -1]) {
      const s = new THREE.Mesh(slatGeom, matRail);
      s.position.set(half * sx, yc, z);
      g.add(s);
    }
  }
  return g;
}

// Curved Chinese roof built from two crossing LatheGeometry profiles.
// The profile rises then curves down with upturned flying eaves at the edges.
// `span` = horizontal span (edge to edge). `height` = vertical extent.
// `eaveOverhang` = how far the eave extends beyond `span/2`.
function buildCurvedRoof(
  span: number,
  height: number,
  eaveOverhang: number,
  yBottom: number,
): THREE.Group {
  const g = new THREE.Group();
  const halfSpan = span / 2 + eaveOverhang;

  // Profile points for a half-section: (r, y) from center (r=0) out to eave.
  // Chinese roof curve: steep at center, gentler sloping out, slight upturn at tip.
  const profile: THREE.Vector2[] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = t * halfSpan;
    // Shape: y = height * (1 - t^1.8), with a small upturn near the eave.
    let y = height * (1 - Math.pow(t, 1.8));
    if (t > 0.85) {
      // Upturn at the outer 15%
      const u = (t - 0.85) / 0.15;
      y += height * 0.18 * u * u;
    }
    profile.push(new THREE.Vector2(r, y + yBottom));
  }

  // LatheGeometry rotates the profile around Y. We use it as the base dome.
  // But a Chinese roof is pyramidal (square plan), not a cone of revolution.
  // So we use 4 radial segments and rotate it by 45° to get a proper
  // hip-roof pyramid with 4 visible facets.
  const roofGeom = new THREE.LatheGeometry(profile, 4);
  const roof = new THREE.Mesh(roofGeom, matRoof);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  // Thin ridge line along the top for visual definition
  const ridgeGeom = new THREE.BoxGeometry(span * 0.3, 0.06, 0.06);
  const ridge1 = new THREE.Mesh(ridgeGeom, matRoof);
  ridge1.position.y = yBottom + height * 0.02;
  g.add(ridge1);
  const ridge2 = new THREE.Mesh(ridgeGeom.clone(), matRoof);
  ridge2.rotation.y = Math.PI / 2;
  ridge2.position.y = yBottom + height * 0.02;
  g.add(ridge2);

  return g;
}

//
// ─── Tile builder ────────────────────────────────────────────────────────────
//

export function buildTileMesh(tile: Tile): THREE.Object3D {
  const group = new THREE.Group();

  switch (tile.componentId) {
    case 'void':
      // empty — return empty group
      break;

    case 'base': {
      // Simple stone platform, single tier, slightly below mid-cell
      const plat = buildStonePlatform(CELL_SIZE * 0.96, CELL_SIZE * 0.5, 1, -CELL_SIZE * 0.25);
      group.add(plat);
      break;
    }

    case 'tiered-base': {
      // Grander stepped platform (2 tiers) — taller than 'base'
      const plat = buildStonePlatform(CELL_SIZE * 0.96, CELL_SIZE * 0.7, 2, -CELL_SIZE * 0.15);
      group.add(plat);
      break;
    }

    case 'hall': {
      const yBottom = -CELL_SIZE * 0.48;
      const yPostTop = CELL_SIZE * 0.3;
      const inset = 0.35;

      // Thin stone under-floor
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.16, CELL_SIZE * 0.92),
        matStone,
      );
      floor.position.y = yBottom + 0.08;
      group.add(floor);

      // Posts
      group.add(buildCornerPosts(inset, yBottom + 0.16, yPostTop, 0.22));
      // Beam ring
      group.add(buildBeamRing(inset, yPostTop - 0.1, 0.18, 0.16));
      // Low railing around the bottom half
      group.add(buildRailing(inset + 0.05, yBottom + 0.16, yBottom + 0.16 + CELL_SIZE * 0.22, 6));
      break;
    }

    case 'corridor': {
      // Thinner version of hall — open on Z axis (chains along Z).
      // Narrower footprint in X, full span in Z.
      const yBottom = -CELL_SIZE * 0.48;
      const yPostTop = CELL_SIZE * 0.28;
      const insetX = 0.6;
      const insetZ = 0.1;

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_SIZE - 2 * insetX, 0.1, CELL_SIZE - 2 * insetZ),
        matStone,
      );
      floor.position.y = yBottom + 0.05;
      group.add(floor);

      // Two rows of posts along the X edges
      const halfX = CELL_SIZE / 2 - insetX;
      const postGeom = new THREE.BoxGeometry(0.16, yPostTop - (yBottom + 0.1), 0.16);
      for (const sx of [1, -1]) {
        for (const fz of [-0.35, 0.35]) {
          const post = new THREE.Mesh(postGeom, matWood);
          post.position.set(halfX * sx, (yBottom + 0.1 + yPostTop) / 2, fz * CELL_SIZE);
          group.add(post);
        }
      }

      // Top beam along Z on each side
      const beamGeom = new THREE.BoxGeometry(0.14, 0.14, CELL_SIZE - 2 * insetZ);
      for (const sx of [1, -1]) {
        const beam = new THREE.Mesh(beamGeom, matWood);
        beam.position.set(halfX * sx, yPostTop - 0.07, 0);
        group.add(beam);
      }

      // Railings only on the X sides (open ends along Z)
      const railGeom = new THREE.BoxGeometry(0.04, 0.04, CELL_SIZE - 2 * insetZ);
      for (const sx of [1, -1]) {
        const r1 = new THREE.Mesh(railGeom, matRail);
        r1.position.set(halfX * sx, yBottom + 0.5, 0);
        group.add(r1);
      }
      break;
    }

    case 'corner-pavilion': {
      // Square 4-post pavilion with pyramid roof (攒尖顶). Shorter than hall.
      const yBottom = -CELL_SIZE * 0.48;
      const yPostTop = CELL_SIZE * 0.15;
      const inset = 0.5;

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_SIZE * 0.8, 0.1, CELL_SIZE * 0.8),
        matStone,
      );
      floor.position.y = yBottom + 0.05;
      group.add(floor);

      group.add(buildCornerPosts(inset, yBottom + 0.1, yPostTop, 0.18));
      group.add(buildBeamRing(inset, yPostTop - 0.08, 0.14, 0.14));

      // Steep pyramid roof right on top
      const pyramidRoof = buildCurvedRoof(
        CELL_SIZE * 0.75,
        CELL_SIZE * 0.35,
        0.35,
        yPostTop,
      );
      group.add(pyramidRoof);
      break;
    }

    case 'roof': {
      // Single-eave curved roof sitting on a hall below.
      const span = CELL_SIZE * 0.9;
      const height = CELL_SIZE * 0.45;
      const yBottom = -CELL_SIZE * 0.4;

      // Thin plinth where roof meets the hall below
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(span + 0.2, 0.12, span + 0.2),
        matWood,
      );
      plinth.position.y = yBottom - 0.06;
      group.add(plinth);

      group.add(buildCurvedRoof(span, height, 0.6, yBottom));
      break;
    }

    case 'double-eave-roof': {
      // Two-tier curved roof for grander halls. Taller, two visible eaves.
      const yBottom = -CELL_SIZE * 0.45;

      // Lower (wider) eave
      const plinth1 = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_SIZE * 0.94, 0.12, CELL_SIZE * 0.94),
        matWood,
      );
      plinth1.position.y = yBottom - 0.06;
      group.add(plinth1);
      group.add(buildCurvedRoof(CELL_SIZE * 0.88, CELL_SIZE * 0.24, 0.55, yBottom));

      // Short wall ring between the two eaves
      const wallRing = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_SIZE * 0.6, CELL_SIZE * 0.16, CELL_SIZE * 0.6),
        matWood,
      );
      wallRing.position.y = yBottom + CELL_SIZE * 0.3;
      group.add(wallRing);

      // Upper (narrower) eave
      group.add(
        buildCurvedRoof(CELL_SIZE * 0.7, CELL_SIZE * 0.36, 0.4, yBottom + CELL_SIZE * 0.36),
      );
      break;
    }

    default:
      console.warn('buildTileMesh: unknown componentId', tile.componentId);
  }

  // See Week-2 note in the plan: the socket table rotates CW around +Y, while
  // Three.js rotates CCW by default, so we negate here to keep them consistent.
  group.rotation.y = -(Math.PI / 2) * tile.rotation;
  return group;
}

export { CELL_SIZE };
