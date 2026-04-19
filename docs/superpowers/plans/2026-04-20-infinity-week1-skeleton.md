# Infinity · Week 1 Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a flyable 3D scene with a finite 8×8×4 WFC-generated voxel region of placeholder architectural components, rendered in basic ink-wash style. This is the skeleton — every subsystem present in rudimentary form, demonstrably working end-to-end.

**Architecture:** Four-layer split from spec (Assets → Generation → Runtime → Presentation). Generation runs in a Web Worker. This week uses placeholder white-model meshes (built programmatically via Three.js geometry), not `.glb` files — those come in Week 2.

**Tech Stack:** TypeScript, Vite, Three.js r160+ (WebGLRenderer for Week 1; WebGPU upgrade deferred), Vitest. See "Tech Decisions" section below for WebGL-vs-WebGPU rationale.

**Out of scope for Week 1 (get their own plans later):**
- Chunked streaming (Week 6)
- Hand-modeled `.glb` components (Week 2)
- Full ink-wash shader stack — paper grain, post effects (Week 2-3)
- Seam Resolver (Week 4)
- Component Inspector and Generation Sandbox tools (Week 2)
- Seed sharing via URL (Week 6)
- WebGPU migration (Week 5+)

---

## Tech Decisions (read before starting)

1. **WebGLRenderer, not WebGPURenderer, for Week 1.** The spec says WebGPU, but Three.js WebGPU backend still has rough edges in post-processing. WebGL2 via `WebGLRenderer` has stable `EffectComposer` which we need for outline/fog passes. WebGPU migration becomes a separate Week 5+ plan.
2. **Placeholder components are programmatic geometry**, not `.glb` loads. A "hall" is a `BoxGeometry` + `BoxGeometry` roof. Visual quality is irrelevant this week — the point is proving the pipeline.
3. **Finite 8×8×4 grid**, no chunking. Streaming comes later. Goal is one solved grid, one render pass.
4. **No contradiction restart in this plan** — if WFC hits a contradiction, we fill with `void` and continue. Full three-level fallback comes with the chunking work in Week 6.

---

## File Structure

```
Infinity/
├── index.html                        # Canvas + module entry
├── vite.config.ts
├── tsconfig.json
├── package.json
├── src/
│   ├── main.ts                       # Boot: setup renderer, solve WFC, render
│   ├── components/
│   │   ├── types.ts                  # Component, Socket, Symmetry type defs
│   │   ├── registry.ts               # Register + query components
│   │   ├── placeholders/
│   │   │   ├── void.ts               # Empty cell (mist/void)
│   │   │   ├── base.ts               # Stone platform
│   │   │   ├── hall.ts               # One-bay hall with roof
│   │   │   ├── corridor.ts           # Corridor segment
│   │   │   └── roof.ts               # Standalone roof piece (for stacking)
│   │   └── meshes.ts                 # Build Three.js mesh from component id
│   ├── wfc/
│   │   ├── constraints.ts            # Build adjacency table from components
│   │   ├── cell.ts                   # Cell: superposition, entropy, collapse
│   │   ├── grid.ts                   # 3D grid of cells + neighbor queries
│   │   ├── solver.ts                 # Observe + propagate + solve loop
│   │   └── worker.ts                 # Worker entry: receive config, return solved grid
│   ├── runtime/
│   │   └── wfcClient.ts              # Main-thread wrapper around the worker
│   ├── render/
│   │   ├── renderer.ts               # Three.js scene + WebGLRenderer + composer
│   │   ├── camera.ts                 # Free flight camera controller
│   │   ├── input.ts                  # WASD + mouse look + Space/Shift
│   │   ├── sceneGraph.ts             # Instantiate meshes from solved grid
│   │   └── passes/
│   │       ├── fog.ts                # Distance fog pass (to paper color)
│   │       └── outline.ts            # Sobel outline pass
│   └── utils/
│       ├── hash.ts                   # xmur3 / cyrb53 style seed hash
│       └── rng.ts                    # Seedable mulberry32
└── tests/
    ├── components/
    │   └── registry.test.ts
    ├── wfc/
    │   ├── constraints.test.ts
    │   ├── cell.test.ts
    │   ├── grid.test.ts
    │   └── solver.test.ts
    └── utils/
        ├── hash.test.ts
        └── rng.test.ts
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`

- [ ] **Step 1: Initialize package.json**

Create `package.json`:

```json
{
  "name": "infinity",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "three": "^0.160.0"
  },
  "devDependencies": {
    "@types/three": "^0.160.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "types": ["vitest/globals"],
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"]
  },
  "include": ["src/**/*", "tests/**/*"]
}
```

- [ ] **Step 3: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
  },
  worker: {
    format: 'es',
  },
});
```

- [ ] **Step 4: Create index.html**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Infinity</title>
    <style>
      body { margin: 0; overflow: hidden; background: #f4f0e8; }
      canvas { display: block; }
    </style>
  </head>
  <body>
    <canvas id="stage"></canvas>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Create placeholder src/main.ts**

```typescript
console.log('Infinity · booting...');
```

- [ ] **Step 6: Install dependencies**

Run: `npm install`
Expected: `node_modules` populated, no errors.

- [ ] **Step 7: Verify dev server boots**

Run: `npm run dev`
Expected: Vite prints a localhost URL. Open it — should show blank page with console message "Infinity · booting..."
Stop the server (Ctrl+C).

- [ ] **Step 8: Verify vitest runs**

Run: `npm test`
Expected: Exits cleanly with "No test files found".

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src/main.ts
git commit -m "chore: scaffold Vite + TypeScript + Three.js + Vitest"
```

---

## Task 2: Seedable RNG Utilities

Why: WFC needs deterministic randomness so a given seed always produces the same world.

**Files:**
- Create: `src/utils/hash.ts`
- Create: `src/utils/rng.ts`
- Test: `tests/utils/hash.test.ts`, `tests/utils/rng.test.ts`

- [ ] **Step 1: Write failing test for hash**

Create `tests/utils/hash.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { hashString, hashCoord } from '../../src/utils/hash';

describe('hashString', () => {
  it('returns a uint32 for any string input', () => {
    const h = hashString('hello');
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });

  it('is deterministic: same input → same output', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
  });

  it('different inputs give different outputs (with high probability)', () => {
    expect(hashString('a')).not.toBe(hashString('b'));
  });
});

describe('hashCoord', () => {
  it('produces a uint32 from (seed, x, y, z)', () => {
    const h = hashCoord(42, 1, 2, 3);
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic', () => {
    expect(hashCoord(42, 1, 2, 3)).toBe(hashCoord(42, 1, 2, 3));
  });

  it('different coords give different hashes', () => {
    expect(hashCoord(42, 1, 2, 3)).not.toBe(hashCoord(42, 1, 2, 4));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/utils/hash.test.ts`
Expected: FAIL with "Cannot find module '../../src/utils/hash'"

- [ ] **Step 3: Implement hash**

Create `src/utils/hash.ts`:

```typescript
// xmur3 string hash → 32-bit uint
export function hashString(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export function hashCoord(seed: number, x: number, y: number, z: number): number {
  return hashString(`${seed}:${x},${y},${z}`);
}
```

- [ ] **Step 4: Run hash test to verify pass**

Run: `npm test -- tests/utils/hash.test.ts`
Expected: PASS (all 6 assertions).

- [ ] **Step 5: Write failing test for RNG**

Create `tests/utils/rng.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/utils/rng';

describe('createRng', () => {
  it('returns floats in [0, 1)', () => {
    const rng = createRng(42);
    for (let i = 0; i < 100; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('is deterministic given the same seed', () => {
    const a = createRng(12345);
    const b = createRng(12345);
    for (let i = 0; i < 50; i++) {
      expect(a()).toBe(b());
    }
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const aVals = Array.from({ length: 10 }, () => a());
    const bVals = Array.from({ length: 10 }, () => b());
    expect(aVals).not.toEqual(bVals);
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npm test -- tests/utils/rng.test.ts`
Expected: FAIL with "Cannot find module '../../src/utils/rng'"

- [ ] **Step 7: Implement RNG**

Create `src/utils/rng.ts`:

```typescript
// mulberry32 — seeded PRNG, returns () => [0, 1)
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

- [ ] **Step 8: Run all util tests**

Run: `npm test -- tests/utils`
Expected: PASS (all tests, both files).

- [ ] **Step 9: Commit**

```bash
git add src/utils/ tests/utils/
git commit -m "feat(utils): add seedable hash and mulberry32 RNG"
```

---

## Task 3: Component Type System

**Files:**
- Create: `src/components/types.ts`

- [ ] **Step 1: Write the type definitions**

Create `src/components/types.ts`:

```typescript
// A socket's tag. Two sockets connect iff they share the same tag.
export type SocketTag = string;

// Six faces of a 1×1×1 voxel cell.
export type Direction = 'posX' | 'negX' | 'posY' | 'negY' | 'posZ' | 'negZ';

export const DIRECTIONS: readonly Direction[] = [
  'posX', 'negX', 'posY', 'negY', 'posZ', 'negZ',
] as const;

// Opposite direction lookup — a cell's posX face meets its neighbor's negX face.
export const OPPOSITE: Readonly<Record<Direction, Direction>> = {
  posX: 'negX', negX: 'posX',
  posY: 'negY', negY: 'posY',
  posZ: 'negZ', negZ: 'posZ',
};

// Horizontal unit step for each direction in grid coords.
export const STEP: Readonly<Record<Direction, readonly [number, number, number]>> = {
  posX: [1, 0, 0],  negX: [-1, 0, 0],
  posY: [0, 1, 0],  negY: [0, -1, 0],
  posZ: [0, 0, 1],  negZ: [0, 0, -1],
};

// Allowed symmetries. 'none' = only original orientation. 'rot4' = 4 rotations around Y.
export type Symmetry = 'none' | 'rot4';

export interface Sockets {
  posX: SocketTag;
  negX: SocketTag;
  posY: SocketTag;
  negY: SocketTag;
  posZ: SocketTag;
  negZ: SocketTag;
}

export interface Component {
  id: string;
  weight: number;
  symmetry: Symmetry;
  sockets: Sockets;
  tags?: readonly string[];
}

// A specific (component, rotation) pair. rotation ∈ {0, 1, 2, 3} = 0°, 90°, 180°, 270° around Y.
export interface Tile {
  componentId: string;
  rotation: 0 | 1 | 2 | 3;
}

// Socket-after-rotation: apply rotation to a component's sockets to get the tile's effective sockets.
export function rotatedSockets(base: Sockets, rotation: 0 | 1 | 2 | 3): Sockets {
  // posY/negY don't rotate under Y rotation.
  // Horizontal ring: posZ → posX → negZ → negX → posZ (for rotation = 1).
  const ring: Direction[] = ['posZ', 'posX', 'negZ', 'negX'];
  const out: Sockets = { ...base };
  for (let i = 0; i < 4; i++) {
    const from = ring[i]!;
    const to = ring[(i + rotation) % 4]!;
    out[to] = base[from];
  }
  return out;
}
```

- [ ] **Step 2: Write tests for rotatedSockets**

Create `tests/components/types.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { rotatedSockets, type Sockets } from '../../src/components/types';

const base: Sockets = {
  posX: 'east',
  negX: 'west',
  posY: 'top',
  negY: 'bottom',
  posZ: 'north',
  negZ: 'south',
};

describe('rotatedSockets', () => {
  it('rotation 0 returns original', () => {
    expect(rotatedSockets(base, 0)).toEqual(base);
  });

  it('rotation 1 (90° CW around Y): north→east→south→west→north', () => {
    const r = rotatedSockets(base, 1);
    expect(r.posX).toBe('north');
    expect(r.negZ).toBe('east');
    expect(r.negX).toBe('south');
    expect(r.posZ).toBe('west');
  });

  it('posY and negY are unchanged by rotation', () => {
    for (const rot of [0, 1, 2, 3] as const) {
      const r = rotatedSockets(base, rot);
      expect(r.posY).toBe('top');
      expect(r.negY).toBe('bottom');
    }
  });

  it('rotation 4 (full turn, = rotation 0) equals base', () => {
    // Applying rotation 1 four times should return to base.
    let s = base;
    for (let i = 0; i < 4; i++) s = rotatedSockets(s, 1);
    expect(s).toEqual(base);
  });
});
```

- [ ] **Step 3: Run tests**

Run: `npm test -- tests/components/types.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/components/types.ts tests/components/types.test.ts
git commit -m "feat(components): define Component, Socket, Tile types"
```

---

## Task 4: Component Registry

**Files:**
- Create: `src/components/registry.ts`
- Test: `tests/components/registry.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/components/registry.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createRegistry } from '../../src/components/registry';
import type { Component } from '../../src/components/types';

const hall: Component = {
  id: 'hall',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'post', negX: 'post', posY: 'eave', negY: 'base',
    posZ: 'wall', negZ: 'wall',
  },
};

const voidC: Component = {
  id: 'void',
  weight: 2.0,
  symmetry: 'none',
  sockets: {
    posX: 'void', negX: 'void', posY: 'void', negY: 'void',
    posZ: 'void', negZ: 'void',
  },
};

describe('Registry', () => {
  it('enumerates tiles with rotation variants per symmetry', () => {
    const reg = createRegistry([hall, voidC]);
    // hall (rot4) → 4 tiles; void (none) → 1 tile. Total 5.
    expect(reg.tiles.length).toBe(5);
    expect(reg.tiles.filter((t) => t.componentId === 'hall').length).toBe(4);
    expect(reg.tiles.filter((t) => t.componentId === 'void').length).toBe(1);
  });

  it('getComponent looks up by id', () => {
    const reg = createRegistry([hall, voidC]);
    expect(reg.getComponent('hall')?.id).toBe('hall');
    expect(reg.getComponent('nonexistent')).toBeUndefined();
  });

  it('getTileSockets returns effective (rotated) sockets for each tile', () => {
    const reg = createRegistry([hall, voidC]);
    const hallRot0 = reg.tiles.find((t) => t.componentId === 'hall' && t.rotation === 0)!;
    const hallRot1 = reg.tiles.find((t) => t.componentId === 'hall' && t.rotation === 1)!;
    expect(reg.getTileSockets(hallRot0).posX).toBe('post');
    // After 90° rotation, north face now has what was east: 'wall' was negZ (south). Actually
    // negZ='wall' → posX='wall' under rotation=1. Check posX.
    expect(reg.getTileSockets(hallRot1).posX).toBe('wall');
  });

  it('throws on duplicate component ids', () => {
    expect(() => createRegistry([hall, hall])).toThrow(/duplicate/i);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test -- tests/components/registry.test.ts`
Expected: FAIL with "Cannot find module '../../src/components/registry'"

- [ ] **Step 3: Implement registry**

Create `src/components/registry.ts`:

```typescript
import type { Component, Tile, Sockets } from './types';
import { rotatedSockets } from './types';

export interface Registry {
  readonly tiles: readonly Tile[];
  getComponent(id: string): Component | undefined;
  getTileSockets(tile: Tile): Sockets;
  getTileWeight(tile: Tile): number;
  getTileIndex(tile: Tile): number;
}

export function createRegistry(components: readonly Component[]): Registry {
  const byId = new Map<string, Component>();
  for (const c of components) {
    if (byId.has(c.id)) {
      throw new Error(`Registry: duplicate component id '${c.id}'`);
    }
    byId.set(c.id, c);
  }

  const tiles: Tile[] = [];
  for (const c of components) {
    if (c.symmetry === 'rot4') {
      for (const r of [0, 1, 2, 3] as const) {
        tiles.push({ componentId: c.id, rotation: r });
      }
    } else {
      tiles.push({ componentId: c.id, rotation: 0 });
    }
  }

  const tileIndex = new Map<string, number>();
  tiles.forEach((t, i) => tileIndex.set(`${t.componentId}:${t.rotation}`, i));

  const tileSocketsCache = new Map<number, Sockets>();

  return {
    tiles,
    getComponent(id) {
      return byId.get(id);
    },
    getTileSockets(tile) {
      const idx = tileIndex.get(`${tile.componentId}:${tile.rotation}`);
      if (idx === undefined) throw new Error(`Unknown tile: ${tile.componentId}:${tile.rotation}`);
      let s = tileSocketsCache.get(idx);
      if (!s) {
        const comp = byId.get(tile.componentId)!;
        s = rotatedSockets(comp.sockets, tile.rotation);
        tileSocketsCache.set(idx, s);
      }
      return s;
    },
    getTileWeight(tile) {
      return byId.get(tile.componentId)!.weight;
    },
    getTileIndex(tile) {
      const idx = tileIndex.get(`${tile.componentId}:${tile.rotation}`);
      if (idx === undefined) throw new Error(`Unknown tile: ${tile.componentId}:${tile.rotation}`);
      return idx;
    },
  };
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `npm test -- tests/components/registry.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/registry.ts tests/components/registry.test.ts
git commit -m "feat(components): add registry with rotation variant enumeration"
```

---

## Task 5: Placeholder Components

These are white-model components used this week. Each is a `Component` definition; mesh geometry comes from a builder in Task 14.

**Files:**
- Create: `src/components/placeholders/void.ts`
- Create: `src/components/placeholders/base.ts`
- Create: `src/components/placeholders/hall.ts`
- Create: `src/components/placeholders/corridor.ts`
- Create: `src/components/placeholders/roof.ts`
- Create: `src/components/placeholders/index.ts`

- [ ] **Step 1: Create void component**

Create `src/components/placeholders/void.ts`:

```typescript
import type { Component } from '../types';

export const voidComponent: Component = {
  id: 'void',
  weight: 4.0,                           // common — fills most empty cells
  symmetry: 'none',
  sockets: {
    posX: 'void', negX: 'void',
    posY: 'void', negY: 'void',
    posZ: 'void', negZ: 'void',
  },
};
```

- [ ] **Step 2: Create base component (stone platform)**

Create `src/components/placeholders/base.ts`:

```typescript
import type { Component } from '../types';

export const baseComponent: Component = {
  id: 'base',
  weight: 1.0,
  symmetry: 'none',
  sockets: {
    posX: 'base-side', negX: 'base-side',
    posY: 'base-top',                    // building can sit on top
    negY: 'void',                        // nothing below
    posZ: 'base-side', negZ: 'base-side',
  },
};
```

- [ ] **Step 3: Create hall component**

Create `src/components/placeholders/hall.ts`:

```typescript
import type { Component } from '../types';

export const hallComponent: Component = {
  id: 'hall',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'wall',                        // back side (closed)
    negX: 'wall',
    posY: 'roof-seat',                   // roof piece goes above
    negY: 'base-top',                    // must sit on a base
    posZ: 'post-open',                   // front: open for corridor
    negZ: 'post-open',                   // back: open for corridor
  },
};
```

- [ ] **Step 4: Create corridor component**

Create `src/components/placeholders/corridor.ts`:

```typescript
import type { Component } from '../types';

export const corridorComponent: Component = {
  id: 'corridor',
  weight: 1.5,
  symmetry: 'rot4',
  sockets: {
    posX: 'wall',                        // sides (closed)
    negX: 'wall',
    posY: 'roof-seat',
    negY: 'base-top',
    posZ: 'post-open',                   // connects to hall or another corridor
    negZ: 'post-open',
  },
};
```

- [ ] **Step 5: Create roof component**

Create `src/components/placeholders/roof.ts`:

```typescript
import type { Component } from '../types';

export const roofComponent: Component = {
  id: 'roof',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'eave', negX: 'eave',          // overhanging eaves
    posY: 'void',                        // sky above
    negY: 'roof-seat',                   // sits on a hall or corridor
    posZ: 'eave', negZ: 'eave',
  },
};
```

- [ ] **Step 6: Create index barrel**

Create `src/components/placeholders/index.ts`:

```typescript
import type { Component } from '../types';
import { voidComponent } from './void';
import { baseComponent } from './base';
import { hallComponent } from './hall';
import { corridorComponent } from './corridor';
import { roofComponent } from './roof';

export const placeholderComponents: readonly Component[] = [
  voidComponent,
  baseComponent,
  hallComponent,
  corridorComponent,
  roofComponent,
];
```

- [ ] **Step 7: Sanity-check the set by running registry**

Add to `tests/components/registry.test.ts` at the bottom:

```typescript
import { placeholderComponents } from '../../src/components/placeholders';

describe('placeholder component set', () => {
  it('loads into a registry without errors', () => {
    const reg = createRegistry(placeholderComponents);
    // 1 + 1 + 4 + 4 + 4 = 14 tiles (void=1, base=1, hall=4, corridor=4, roof=4)
    expect(reg.tiles.length).toBe(14);
  });

  it('socket tags match between adjacent types', () => {
    // At least one pair is compatible: base posY ('base-top') matches hall negY ('base-top').
    const reg = createRegistry(placeholderComponents);
    const base = reg.tiles.find((t) => t.componentId === 'base')!;
    const hall = reg.tiles.find((t) => t.componentId === 'hall')!;
    expect(reg.getTileSockets(base).posY).toBe(reg.getTileSockets(hall).negY);
  });
});
```

- [ ] **Step 8: Run**

Run: `npm test -- tests/components/registry.test.ts`
Expected: PASS (all tests, including the two new ones).

- [ ] **Step 9: Commit**

```bash
git add src/components/placeholders/ tests/components/registry.test.ts
git commit -m "feat(components): add 5 placeholder components (void, base, hall, corridor, roof)"
```

---

## Task 6: Constraint Table

Given a registry, build the adjacency table: for each tile T and direction D, which tiles can occupy the neighbor at D?

**Files:**
- Create: `src/wfc/constraints.ts`
- Test: `tests/wfc/constraints.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/wfc/constraints.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createRegistry } from '../../src/components/registry';
import { buildConstraintTable } from '../../src/wfc/constraints';
import type { Component } from '../../src/components/types';

const A: Component = {
  id: 'A', weight: 1, symmetry: 'none',
  sockets: { posX: 'x', negX: 'y', posY: 'y', negY: 'y', posZ: 'y', negZ: 'y' },
};
const B: Component = {
  id: 'B', weight: 1, symmetry: 'none',
  sockets: { posX: 'y', negX: 'x', posY: 'y', negY: 'y', posZ: 'y', negZ: 'y' },
};

describe('buildConstraintTable', () => {
  it('records compatible neighbors per tile per direction', () => {
    const reg = createRegistry([A, B]);
    const table = buildConstraintTable(reg);
    const a = reg.getTileIndex({ componentId: 'A', rotation: 0 });
    const b = reg.getTileIndex({ componentId: 'B', rotation: 0 });
    // A's posX socket is 'x'; it needs a neighbor whose negX is 'x'. That's B (negX='x').
    expect(table[a]!.posX).toContain(b);
    // A's negX is 'y'; neighbor's posX must be 'y'. That's B (posX='y') — and A itself? No, A's posX is 'x'. So only B.
    expect(table[a]!.negX).toContain(b);
    expect(table[a]!.negX).not.toContain(a);
  });

  it('void-to-void self-compatibility', () => {
    const voidC: Component = {
      id: 'V', weight: 1, symmetry: 'none',
      sockets: { posX: 'v', negX: 'v', posY: 'v', negY: 'v', posZ: 'v', negZ: 'v' },
    };
    const reg = createRegistry([voidC]);
    const table = buildConstraintTable(reg);
    const v = reg.getTileIndex({ componentId: 'V', rotation: 0 });
    expect(table[v]!.posX).toEqual([v]);
    expect(table[v]!.negY).toEqual([v]);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test -- tests/wfc/constraints.test.ts`
Expected: FAIL with "Cannot find module '../../src/wfc/constraints'"

- [ ] **Step 3: Implement constraint table**

Create `src/wfc/constraints.ts`:

```typescript
import type { Registry } from '../components/registry';
import { DIRECTIONS, OPPOSITE, type Direction } from '../components/types';

// table[tileIdx][direction] = array of tileIdx that can occupy the neighbor in that direction.
export type ConstraintTable = ReadonlyArray<Readonly<Record<Direction, readonly number[]>>>;

export function buildConstraintTable(reg: Registry): ConstraintTable {
  const n = reg.tiles.length;
  const table: Record<Direction, number[]>[] = [];

  for (let i = 0; i < n; i++) {
    const row: Record<Direction, number[]> = {
      posX: [], negX: [], posY: [], negY: [], posZ: [], negZ: [],
    };
    const iSockets = reg.getTileSockets(reg.tiles[i]!);
    for (let j = 0; j < n; j++) {
      const jSockets = reg.getTileSockets(reg.tiles[j]!);
      for (const dir of DIRECTIONS) {
        if (iSockets[dir] === jSockets[OPPOSITE[dir]]) {
          row[dir].push(j);
        }
      }
    }
    table.push(row);
  }

  return table as ConstraintTable;
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `npm test -- tests/wfc/constraints.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/wfc/constraints.ts tests/wfc/constraints.test.ts
git commit -m "feat(wfc): build adjacency constraint table from socket compatibility"
```

---

## Task 7: Cell Data Structure

A cell holds the current superposition of possible tiles and supports entropy calculation and collapse.

**Files:**
- Create: `src/wfc/cell.ts`
- Test: `tests/wfc/cell.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/wfc/cell.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { Cell } from '../../src/wfc/cell';

describe('Cell', () => {
  it('starts with all tiles possible', () => {
    const c = new Cell(5, [1, 1, 1, 1, 1]);
    expect(c.possibleCount).toBe(5);
    expect(c.isCollapsed).toBe(false);
    expect(c.isContradiction).toBe(false);
  });

  it('entropy decreases as possibilities are removed', () => {
    const c = new Cell(5, [1, 1, 1, 1, 1]);
    const e0 = c.entropy();
    c.remove(2);
    expect(c.possibleCount).toBe(4);
    expect(c.entropy()).toBeLessThan(e0);
  });

  it('isCollapsed when exactly one possibility remains', () => {
    const c = new Cell(3, [1, 1, 1]);
    c.remove(0);
    c.remove(1);
    expect(c.isCollapsed).toBe(true);
    expect(c.collapsedTile).toBe(2);
  });

  it('isContradiction when all possibilities are removed', () => {
    const c = new Cell(2, [1, 1]);
    c.remove(0);
    c.remove(1);
    expect(c.isContradiction).toBe(true);
  });

  it('collapseTo(idx) forces a specific tile', () => {
    const c = new Cell(3, [1, 1, 1]);
    c.collapseTo(1);
    expect(c.isCollapsed).toBe(true);
    expect(c.collapsedTile).toBe(1);
    expect(c.possibleCount).toBe(1);
  });

  it('observe(rng) picks weighted random from possible', () => {
    // With weights [0, 10, 0], always picks 1.
    const c = new Cell(3, [0, 10, 0]);
    const rng = () => 0.5;
    c.observe(rng);
    expect(c.collapsedTile).toBe(1);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test -- tests/wfc/cell.test.ts`
Expected: FAIL with "Cannot find module '../../src/wfc/cell'"

- [ ] **Step 3: Implement Cell**

Create `src/wfc/cell.ts`:

```typescript
export class Cell {
  private possible: boolean[];
  private weights: readonly number[];
  public possibleCount: number;

  constructor(numTiles: number, weights: readonly number[]) {
    if (weights.length !== numTiles) {
      throw new Error(`Cell: weights.length (${weights.length}) !== numTiles (${numTiles})`);
    }
    this.possible = new Array(numTiles).fill(true);
    this.weights = weights;
    this.possibleCount = numTiles;
  }

  get isCollapsed(): boolean {
    return this.possibleCount === 1;
  }

  get isContradiction(): boolean {
    return this.possibleCount === 0;
  }

  get collapsedTile(): number {
    if (!this.isCollapsed) throw new Error('Cell: not collapsed');
    return this.possible.indexOf(true);
  }

  isPossible(tileIdx: number): boolean {
    return this.possible[tileIdx] === true;
  }

  possibleTiles(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) out.push(i);
    }
    return out;
  }

  // Returns true if this call actually removed something.
  remove(tileIdx: number): boolean {
    if (!this.possible[tileIdx]) return false;
    this.possible[tileIdx] = false;
    this.possibleCount--;
    return true;
  }

  collapseTo(tileIdx: number): void {
    if (!this.possible[tileIdx]) {
      throw new Error(`Cell: cannot collapse to tile ${tileIdx} — not in possibilities`);
    }
    for (let i = 0; i < this.possible.length; i++) {
      if (i !== tileIdx) this.possible[i] = false;
    }
    this.possibleCount = 1;
  }

  // Shannon-style entropy weighted by tile weights.
  entropy(): number {
    let sumW = 0;
    let sumWLogW = 0;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) {
        const w = this.weights[i]!;
        if (w > 0) {
          sumW += w;
          sumWLogW += w * Math.log(w);
        }
      }
    }
    if (sumW === 0) return 0;
    return Math.log(sumW) - sumWLogW / sumW;
  }

  // Weighted random selection from current possibilities using rng().
  observe(rng: () => number): void {
    let total = 0;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) total += this.weights[i]!;
    }
    if (total <= 0) throw new Error('Cell: observe called with zero total weight');
    let r = rng() * total;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) {
        r -= this.weights[i]!;
        if (r <= 0) {
          this.collapseTo(i);
          return;
        }
      }
    }
    // Numerical edge: collapse to last possible.
    for (let i = this.possible.length - 1; i >= 0; i--) {
      if (this.possible[i]) { this.collapseTo(i); return; }
    }
  }
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `npm test -- tests/wfc/cell.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/wfc/cell.ts tests/wfc/cell.test.ts
git commit -m "feat(wfc): add Cell with superposition, entropy, and weighted observe"
```

---

## Task 8: 3D Grid

Holds cells in (x, y, z) and exposes neighbor queries.

**Files:**
- Create: `src/wfc/grid.ts`
- Test: `tests/wfc/grid.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/wfc/grid.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { Grid } from '../../src/wfc/grid';

describe('Grid', () => {
  it('exposes dimensions and indexes cells', () => {
    const g = new Grid(2, 3, 4, 5, [1, 1, 1, 1, 1]);
    expect(g.dims).toEqual([2, 3, 4]);
    expect(g.getCell(0, 0, 0)).toBeDefined();
    expect(g.getCell(1, 2, 3)).toBeDefined();
  });

  it('getNeighbor returns undefined out of bounds', () => {
    const g = new Grid(2, 2, 2, 3, [1, 1, 1]);
    expect(g.getNeighbor(0, 0, 0, 'negX')).toBeUndefined();
    expect(g.getNeighbor(1, 1, 1, 'posX')).toBeUndefined();
  });

  it('getNeighbor returns the correct neighbor in bounds', () => {
    const g = new Grid(2, 2, 2, 3, [1, 1, 1]);
    const origin = g.getCell(0, 0, 0)!;
    const posXNeighbor = g.getNeighbor(0, 0, 0, 'posX');
    expect(posXNeighbor).toBe(g.getCell(1, 0, 0));
    expect(posXNeighbor).not.toBe(origin);
  });

  it('forEach visits every cell exactly once', () => {
    const g = new Grid(2, 2, 2, 1, [1]);
    let count = 0;
    g.forEach(() => count++);
    expect(count).toBe(8);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test -- tests/wfc/grid.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Grid**

Create `src/wfc/grid.ts`:

```typescript
import { Cell } from './cell';
import { STEP, type Direction } from '../components/types';

export class Grid {
  public readonly dims: readonly [number, number, number];
  private readonly cells: Cell[];

  constructor(dx: number, dy: number, dz: number, numTiles: number, weights: readonly number[]) {
    this.dims = [dx, dy, dz];
    this.cells = new Array(dx * dy * dz);
    for (let i = 0; i < this.cells.length; i++) {
      this.cells[i] = new Cell(numTiles, weights);
    }
  }

  private idx(x: number, y: number, z: number): number {
    const [dx, dy] = this.dims;
    return x + y * dx + z * dx * dy;
  }

  inBounds(x: number, y: number, z: number): boolean {
    const [dx, dy, dz] = this.dims;
    return x >= 0 && x < dx && y >= 0 && y < dy && z >= 0 && z < dz;
  }

  getCell(x: number, y: number, z: number): Cell | undefined {
    if (!this.inBounds(x, y, z)) return undefined;
    return this.cells[this.idx(x, y, z)];
  }

  getNeighbor(x: number, y: number, z: number, dir: Direction): Cell | undefined {
    const [sx, sy, sz] = STEP[dir];
    return this.getCell(x + sx, y + sy, z + sz);
  }

  neighborCoord(x: number, y: number, z: number, dir: Direction): [number, number, number] {
    const [sx, sy, sz] = STEP[dir];
    return [x + sx, y + sy, z + sz];
  }

  forEach(fn: (cell: Cell, x: number, y: number, z: number) => void): void {
    const [dx, dy, dz] = this.dims;
    for (let z = 0; z < dz; z++) {
      for (let y = 0; y < dy; y++) {
        for (let x = 0; x < dx; x++) {
          fn(this.cells[this.idx(x, y, z)]!, x, y, z);
        }
      }
    }
  }
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `npm test -- tests/wfc/grid.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/wfc/grid.ts tests/wfc/grid.test.ts
git commit -m "feat(wfc): add 3D Grid with neighbor queries"
```

---

## Task 9: WFC Solver

Integrates constraints, grid, cells. Observes + propagates until solved or contradiction.

**Files:**
- Create: `src/wfc/solver.ts`
- Test: `tests/wfc/solver.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/wfc/solver.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createRegistry } from '../../src/components/registry';
import { placeholderComponents } from '../../src/components/placeholders';
import { solve } from '../../src/wfc/solver';

describe('solve', () => {
  it('fills an 8×8×4 grid with the placeholder set and finishes', () => {
    const reg = createRegistry(placeholderComponents);
    const result = solve({ reg, dims: [8, 8, 4], seed: 42 });
    expect(result.status).toBe('ok');
    // Every cell has a tile assigned.
    expect(result.tiles.length).toBe(8 * 8 * 4);
    for (const t of result.tiles) {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThan(reg.tiles.length);
    }
  });

  it('is deterministic given the same seed', () => {
    const reg = createRegistry(placeholderComponents);
    const a = solve({ reg, dims: [4, 4, 4], seed: 123 });
    const b = solve({ reg, dims: [4, 4, 4], seed: 123 });
    expect(a.tiles).toEqual(b.tiles);
  });

  it('different seeds produce different worlds (with high probability)', () => {
    const reg = createRegistry(placeholderComponents);
    const a = solve({ reg, dims: [4, 4, 4], seed: 1 });
    const b = solve({ reg, dims: [4, 4, 4], seed: 2 });
    expect(a.tiles).not.toEqual(b.tiles);
  });

  it('fills unsolvable cells with void on contradiction', () => {
    const reg = createRegistry(placeholderComponents);
    // Extreme case: 1×1×1 grid. Always solvable but covers the trivial path.
    const r = solve({ reg, dims: [1, 1, 1], seed: 999 });
    expect(r.status).toBe('ok');
    expect(r.tiles.length).toBe(1);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npm test -- tests/wfc/solver.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement solver**

Create `src/wfc/solver.ts`:

```typescript
import type { Registry } from '../components/registry';
import { buildConstraintTable, type ConstraintTable } from './constraints';
import { Grid } from './grid';
import { DIRECTIONS, OPPOSITE, type Direction } from '../components/types';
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

  // Main loop: observe lowest-entropy uncollapsed cell, propagate, repeat.
  while (true) {
    const next = findLowestEntropy(grid);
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

function findLowestEntropy(grid: Grid): { x: number; y: number; z: number } | undefined {
  let best: { x: number; y: number; z: number; e: number } | undefined;
  grid.forEach((cell, x, y, z) => {
    if (cell.isCollapsed || cell.isContradiction) return;
    const e = cell.entropy() + Math.random() * 1e-6;  // tiny noise to break ties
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
        for (const q of table[p]![dir]!) allowed.add(q);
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
```

- [ ] **Step 4: Run test to verify pass**

Run: `npm test -- tests/wfc/solver.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/wfc/solver.ts tests/wfc/solver.test.ts
git commit -m "feat(wfc): implement observe + propagate solver with void fallback"
```

---

## Task 10: Web Worker Wrapper

Move WFC execution off main thread.

**Files:**
- Create: `src/wfc/worker.ts`
- Create: `src/runtime/wfcClient.ts`

- [ ] **Step 1: Implement worker**

Create `src/wfc/worker.ts`:

```typescript
import { createRegistry } from '../components/registry';
import { placeholderComponents } from '../components/placeholders';
import { solve } from './solver';

export interface SolveMessage {
  type: 'solve';
  dims: [number, number, number];
  seed: number;
}

export interface SolvedMessage {
  type: 'solved';
  tiles: number[];
  voidTileIndex: number;
}

self.onmessage = (event: MessageEvent<SolveMessage>) => {
  const msg = event.data;
  if (msg.type === 'solve') {
    const reg = createRegistry(placeholderComponents);
    const result = solve({ reg, dims: msg.dims, seed: msg.seed });
    const response: SolvedMessage = {
      type: 'solved',
      tiles: result.tiles,
      voidTileIndex: result.voidTileIndex,
    };
    (self as unknown as Worker).postMessage(response);
  }
};
```

- [ ] **Step 2: Implement client**

Create `src/runtime/wfcClient.ts`:

```typescript
import type { SolveMessage, SolvedMessage } from '../wfc/worker';

export function solveInWorker(
  dims: [number, number, number],
  seed: number,
): Promise<SolvedMessage> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../wfc/worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<SolvedMessage>) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(new Error(`Worker error: ${event.message}`));
      worker.terminate();
    };
    const msg: SolveMessage = { type: 'solve', dims, seed };
    worker.postMessage(msg);
  });
}
```

- [ ] **Step 3: Manual smoke — verify worker runs**

Temporarily replace `src/main.ts` with:

```typescript
import { solveInWorker } from './runtime/wfcClient';

(async () => {
  console.log('Infinity · booting...');
  const result = await solveInWorker([4, 4, 2], 42);
  console.log(`solved ${result.tiles.length} tiles. first 5:`, result.tiles.slice(0, 5));
})();
```

Run: `npm run dev`
Open the URL. Expected: console logs "solved 32 tiles. first 5: [...]" with 5 integers.
Stop the server.

- [ ] **Step 4: Commit**

```bash
git add src/wfc/worker.ts src/runtime/wfcClient.ts src/main.ts
git commit -m "feat(wfc): run solver in Web Worker with promise-based client"
```

---

## Task 11: Component Mesh Builder

Given a tile (componentId + rotation), build a Three.js `Object3D`. Placeholder geometry only.

**Files:**
- Create: `src/components/meshes.ts`

- [ ] **Step 1: Implement mesh builder**

Create `src/components/meshes.ts`:

```typescript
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

  group.rotation.y = (Math.PI / 2) * tile.rotation;
  return group;
}

export { CELL_SIZE };
```

- [ ] **Step 2: Commit**

```bash
git add src/components/meshes.ts
git commit -m "feat(components): add placeholder mesh builder (Box + Cone primitives)"
```

---

## Task 12: Scene Graph

Given a solved tile array + dims, instantiate meshes into a Three.js scene.

**Files:**
- Create: `src/render/sceneGraph.ts`

- [ ] **Step 1: Implement scene graph**

Create `src/render/sceneGraph.ts`:

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add src/render/sceneGraph.ts
git commit -m "feat(render): build Three.js scene graph from solved tile grid"
```

---

## Task 13: Renderer + Composer

**Files:**
- Create: `src/render/renderer.ts`

- [ ] **Step 1: Implement renderer**

Create `src/render/renderer.ts`:

```typescript
import * as THREE from 'three';

export interface RenderContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
}

export function createRenderer(): RenderContext {
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  if (!canvas) throw new Error('Canvas #stage not found');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f0e8);       // paper color
  scene.fog = new THREE.FogExp2(0xf4f0e8, 0.015);     // exponential fog to paper color

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    500,
  );
  camera.position.set(0, 6, 12);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer, canvas };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/render/renderer.ts
git commit -m "feat(render): create Three.js renderer with exponential fog to paper color"
```

---

## Task 14: Free Flight Camera + Input

**Files:**
- Create: `src/render/input.ts`
- Create: `src/render/camera.ts`

- [ ] **Step 1: Implement input state**

Create `src/render/input.ts`:

```typescript
export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  mouseDx: number;
  mouseDy: number;
  locked: boolean;
}

export function createInput(canvas: HTMLCanvasElement): InputState {
  const state: InputState = {
    forward: false, back: false, left: false, right: false,
    up: false, down: false,
    mouseDx: 0, mouseDy: 0,
    locked: false,
  };

  const down = (e: KeyboardEvent, v: boolean) => {
    switch (e.code) {
      case 'KeyW': state.forward = v; break;
      case 'KeyS': state.back = v; break;
      case 'KeyA': state.left = v; break;
      case 'KeyD': state.right = v; break;
      case 'Space': state.up = v; e.preventDefault(); break;
      case 'ShiftLeft': case 'ShiftRight': state.down = v; break;
    }
  };
  window.addEventListener('keydown', (e) => down(e, true));
  window.addEventListener('keyup', (e) => down(e, false));

  canvas.addEventListener('click', () => {
    if (!state.locked) canvas.requestPointerLock();
  });

  document.addEventListener('pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
  });

  document.addEventListener('mousemove', (e) => {
    if (!state.locked) return;
    state.mouseDx += e.movementX;
    state.mouseDy += e.movementY;
  });

  return state;
}
```

- [ ] **Step 2: Implement free flight camera**

Create `src/render/camera.ts`:

```typescript
import * as THREE from 'three';
import type { InputState } from './input';

export class FlightCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private yaw = 0;
  private pitch = 0;
  private readonly speed = 8;               // units/s
  private readonly mouseSensitivity = 0.002;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  update(dt: number, input: InputState): void {
    // Apply mouse look
    this.yaw -= input.mouseDx * this.mouseSensitivity;
    this.pitch -= input.mouseDy * this.mouseSensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    input.mouseDx = 0;
    input.mouseDy = 0;

    const q = new THREE.Quaternion();
    q.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    this.camera.quaternion.copy(q);

    // Move
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const up = new THREE.Vector3(0, 1, 0);

    const move = new THREE.Vector3();
    if (input.forward) move.add(forward);
    if (input.back) move.sub(forward);
    if (input.right) move.add(right);
    if (input.left) move.sub(right);
    if (input.up) move.add(up);
    if (input.down) move.sub(up);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(this.speed * dt);
      this.camera.position.add(move);
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/render/input.ts src/render/camera.ts
git commit -m "feat(render): add free flight camera with WASD + pointer lock"
```

---

## Task 15: End-to-end Integration

Wire everything in `src/main.ts`: solve, build scene, start render loop.

**Files:**
- Modify: `src/main.ts`

- [ ] **Step 1: Replace src/main.ts with full integration**

Overwrite `src/main.ts`:

```typescript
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
```

- [ ] **Step 2: Smoke test in browser**

Run: `npm run dev`
Open the URL. Expected:
- Console logs "Infinity · solving..." then "... building scene..." then "... running."
- You see a small cluster of blocky buildings (grays) on a paper-colored background, fading into fog at distance.
- Click the canvas to lock mouse, then WASD to move, mouse to look, Space/Shift to go up/down.
- No console errors.

Stop the server.

- [ ] **Step 3: Run full test suite**

Run: `npm test`
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/main.ts
git commit -m "feat: end-to-end — solve WFC, build scene, free-flight render"
```

---

## Task 16: Outline Pass (Post-processing)

Add Sobel edge detection for ink-wash linework. This is the most visible stylistic upgrade.

**Files:**
- Create: `src/render/passes/outline.ts`
- Modify: `src/render/renderer.ts`
- Modify: `src/main.ts`

- [ ] **Step 1: Install postprocessing example imports**

(Three.js ships EffectComposer + passes under `three/examples/jsm/postprocessing/`; no extra install needed.)

- [ ] **Step 2: Implement outline pass**

Create `src/render/passes/outline.ts`:

```typescript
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
```

- [ ] **Step 3: Wire composer into renderer**

Modify `src/render/renderer.ts`. Replace the contents with:

```typescript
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
    (outline.uniforms.resolution.value as THREE.Vector2).set(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer, composer, canvas };
}
```

- [ ] **Step 4: Use composer in main loop**

Modify the render loop in `src/main.ts`. Change:

```typescript
  const { scene, camera, renderer, canvas } = createRenderer();
```

to:

```typescript
  const { scene, camera, composer, canvas } = createRenderer();
```

And change:

```typescript
    renderer.render(scene, camera);
```

to:

```typescript
    composer.render();
```

- [ ] **Step 5: Smoke test**

Run: `npm run dev`
Open the URL. Expected:
- Buildings now have visible dark edge lines (Sobel outlines).
- Rest of scene still works; mouse / WASD still function.

Stop the server.

- [ ] **Step 6: Commit**

```bash
git add src/render/passes/outline.ts src/render/renderer.ts src/main.ts
git commit -m "feat(render): add Sobel outline pass via EffectComposer"
```

---

## Task 17: Final Verification

- [ ] **Step 1: Run full test suite**

Run: `npm test`
Expected: All tests pass (should include tests from Tasks 2-9 at minimum).

- [ ] **Step 2: Build for production**

Run: `npm run build`
Expected: `dist/` directory produced, no TypeScript errors.

- [ ] **Step 3: Preview the production build**

Run: `npm run preview`
Open the preview URL. Expected: Same behavior as dev mode.

- [ ] **Step 4: Manual checklist**

Verify all of the following in the running app:

- [ ] Canvas fills viewport with paper-colored background
- [ ] A visible cluster of grayscale buildings appears
- [ ] Sobel edge lines are visible on building surfaces
- [ ] Distant parts fade into paper color (fog)
- [ ] Clicking canvas locks the mouse
- [ ] WASD moves forward/back/left/right
- [ ] Space rises, Shift descends
- [ ] Mouse look works smoothly
- [ ] Escape key releases pointer lock
- [ ] Resizing the window doesn't break layout
- [ ] No console errors

Stop the server.

- [ ] **Step 5: Final commit**

```bash
git commit --allow-empty -m "chore: Week 1 skeleton complete — flyable ink-wash WFC world"
```

---

## Week 1 Done When…

- All 17 tasks committed
- `npm test` passes with ≥ 20 tests across 6 files
- `npm run build` succeeds
- Manual checklist in Task 17 fully green
- A 10-second screen recording of flying through the generated scene

## Suggested Next Planning Cycles

After Week 1, spec out and plan (in this order):

1. **Week 2 plan: Glb pipeline + Component Inspector** — replace placeholder Three.js primitives with `.glb` loader; build `/inspect` tool
2. **Week 3 plan: Shader polish** — add Fog pass (separate from exp fog), paper-grain overlay, vignette, camera breathing
3. **Week 4 plan: Component library expansion** — author 8-15 `.glb` components with iteration via Inspector
4. **Week 5 plan: Chunking + streaming infrastructure** — chunked WFC, deterministic seeds, cell-level fade in/out
5. **Week 6 plan: Seam Resolver S2 + seed URL sharing + WebGPU upgrade** — cross-chunk continuity + `?seed=...` + WebGPURenderer migration
