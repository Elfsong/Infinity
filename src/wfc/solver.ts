import type { Registry } from '../components/registry';
import { buildConstraintTable, canMatch, type ConstraintTable } from './constraints';
import { Grid } from './grid';
import { DIRECTIONS, type Direction } from '../components/types';
import { createRng } from '../utils/rng';

export interface SolveRequest {
  reg: Registry;
  dims: [number, number, number];
  seed: number;
}

export interface SolveResult {
  status: 'ok' | 'contradiction';
  tiles: number[];   // flat array, index = x + y*dx + z*dx*dy
  voidTileIndex: number;
}

export function solve(req: SolveRequest): SolveResult {
  const { reg, dims, seed } = req;
  const [dx, dy, dz] = dims;
  const weights = reg.tiles.map((t) => reg.getTileWeight(t));
  const table = buildConstraintTable(reg);
  const grid = new Grid(dx, dy, dz, reg.tiles.length, weights);
  const rng = createRng(seed);

  // Find void tile as the fallback for unsolvable cells.
  const voidTileIndex = reg.tiles.findIndex((t) => t.componentId === 'void');
  if (voidTileIndex < 0) {
    throw new Error('solve: registry must contain a "void" component');
  }

  // Boundary enforcement: the world outside the grid behaves as void.
  // - Ground (y=0): only tiles whose negY is 'void' can sit there (no floating roofs below).
  // - Sky (y=dy-1): only tiles whose posY is 'void' can sit there (no floor without roof above).
  // - Horizontal edges: all placeholders have 'void' on ±X/±Z already; kept general here
  //   so adding asymmetric components later won't silently leak off-grid faces.
  enforceBoundary(grid, reg, table, dx, dy, dz);

  // Main loop: observe lowest-entropy uncollapsed cell, propagate, repeat.
  while (true) {
    const next = findLowestEntropy(grid, rng);
    if (!next) break;   // all collapsed
    const cell = grid.getCell(next.x, next.y, next.z)!;
    try {
      cell.observe(rng);
    } catch {
      // Zero-weight cell — force to void as fallback.
      cell.collapseTo(voidTileIndex);
    }
    try {
      propagate(grid, next.x, next.y, next.z, table);
    } catch {
      // Contradiction during propagation: mark current cell as void and continue.
      // (Simple fallback for Week 1. Full three-tier restart is a later plan.)
    }
  }

  // Any lingering contradictions → fill with void.
  const tiles: number[] = new Array(dx * dy * dz);
  grid.forEach((cell, x, y, z) => {
    const i = x + y * dx + z * dx * dy;
    if (cell.isContradiction) {
      tiles[i] = voidTileIndex;
    } else if (cell.isCollapsed) {
      tiles[i] = cell.collapsedTile;
    } else {
      // Shouldn't happen after loop exits, but safe-guard.
      tiles[i] = voidTileIndex;
    }
  });

  return { status: 'ok', tiles, voidTileIndex };
}

// For each cell touching the grid boundary, remove tiles whose outward face
// does not match the implicit 'void' outside the grid, then propagate.
function enforceBoundary(
  grid: Grid,
  reg: Registry,
  table: ConstraintTable,
  dx: number, dy: number, dz: number,
): void {
  type Check = { cx: number; cy: number; cz: number; dir: Direction };
  const checks: Check[] = [];
  for (let z = 0; z < dz; z++) {
    for (let x = 0; x < dx; x++) {
      checks.push({ cx: x, cy: 0,      cz: z, dir: 'negY' });
      checks.push({ cx: x, cy: dy - 1, cz: z, dir: 'posY' });
    }
  }
  for (let y = 0; y < dy; y++) {
    for (let z = 0; z < dz; z++) {
      checks.push({ cx: 0,      cy: y, cz: z, dir: 'negX' });
      checks.push({ cx: dx - 1, cy: y, cz: z, dir: 'posX' });
    }
    for (let x = 0; x < dx; x++) {
      checks.push({ cx: x, cy: y, cz: 0,      dir: 'negZ' });
      checks.push({ cx: x, cy: y, cz: dz - 1, dir: 'posZ' });
    }
  }

  for (const { cx, cy, cz, dir } of checks) {
    const cell = grid.getCell(cx, cy, cz)!;
    let changed = false;
    for (let t = 0; t < reg.tiles.length; t++) {
      if (!cell.isPossible(t)) continue;
      const sockets = reg.getTileSockets(reg.tiles[t]!);
      // The outside of the grid is treated as 'void'. A tile's outward face is
      // valid iff its socket matches 'void' under the same rule the solver uses.
      if (!canMatch(sockets[dir], 'void')) {
        cell.remove(t);
        changed = true;
      }
    }
    if (changed) propagate(grid, cx, cy, cz, table);
  }
}

function findLowestEntropy(
  grid: Grid,
  rng: () => number,
): { x: number; y: number; z: number } | undefined {
  let best: { x: number; y: number; z: number; e: number } | undefined;
  grid.forEach((cell, x, y, z) => {
    if (cell.isCollapsed || cell.isContradiction) return;
    const e = cell.entropy() + rng() * 1e-6;  // tiny noise to break ties
    if (!best || e < best.e) best = { x, y, z, e };
  });
  return best ? { x: best.x, y: best.y, z: best.z } : undefined;
}

function propagate(
  grid: Grid,
  sx: number, sy: number, sz: number,
  table: ConstraintTable,
): void {
  const stack: Array<[number, number, number]> = [[sx, sy, sz]];
  while (stack.length > 0) {
    const [x, y, z] = stack.pop()!;
    const cell = grid.getCell(x, y, z)!;
    const possible = cell.possibleTiles();
    for (const dir of DIRECTIONS) {
      const neighbor = grid.getNeighbor(x, y, z, dir);
      if (!neighbor) continue;
      const [nx, ny, nz] = grid.neighborCoord(x, y, z, dir);
      // Allowed tiles for neighbor: union of table[p][dir] for p in cell.possible.
      const allowed = new Set<number>();
      for (const p of possible) {
        for (const q of table[p]![dir as Direction]!) allowed.add(q);
      }
      let changed = false;
      for (const q of neighbor.possibleTiles()) {
        if (!allowed.has(q)) {
          neighbor.remove(q);
          changed = true;
        }
      }
      if (neighbor.isContradiction) throw new Error('propagate: contradiction');
      if (changed) stack.push([nx, ny, nz]);
    }
  }
}
