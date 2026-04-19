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
