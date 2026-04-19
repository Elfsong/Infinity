import { describe, it, expect } from 'vitest';
import { createRegistry } from '../../src/components/registry';
import { buildConstraintTable, canMatch } from '../../src/wfc/constraints';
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
      sockets: { posX: 'void', negX: 'void', posY: 'void', negY: 'void', posZ: 'void', negZ: 'void' },
    };
    const reg = createRegistry([voidC]);
    const table = buildConstraintTable(reg);
    const v = reg.getTileIndex({ componentId: 'V', rotation: 0 });
    expect(table[v]!.posX).toEqual([v]);
    expect(table[v]!.negY).toEqual([v]);
  });
});

describe('canMatch', () => {
  it('matches identical tags', () => {
    expect(canMatch('wall', 'wall')).toBe(true);
    expect(canMatch('portal', 'portal')).toBe(true);
  });

  it('does not match arbitrary different tags', () => {
    expect(canMatch('wall', 'portal')).toBe(false);
    expect(canMatch('base-top', 'roof-seat')).toBe(false);
  });

  it('lets portal match void (so chains can terminate into air)', () => {
    expect(canMatch('portal', 'void')).toBe(true);
    expect(canMatch('void', 'portal')).toBe(true);
  });

  it('lets void-compat match void', () => {
    expect(canMatch('void-compat', 'void')).toBe(true);
    expect(canMatch('void', 'void-compat')).toBe(true);
  });
});

// Asymmetric component: catches the latent rotation-direction bug.
// A hall with posZ='portal', negZ='wall' and rot4 symmetry should, at rotation 1
// (90° CW around Y), have its 'portal' face at posX (because posZ → posX under
// CW rotation when viewed from +Y).
describe('rotation direction under rot4', () => {
  const asymHall: Component = {
    id: 'asym-hall', weight: 1, symmetry: 'rot4',
    sockets: {
      posX: 'wall', negX: 'wall',
      posY: 'void', negY: 'void',
      posZ: 'portal', negZ: 'wall',
    },
  };

  it("rotation 1 puts original posZ ('portal') on posX", () => {
    const reg = createRegistry([asymHall]);
    const rot1 = { componentId: 'asym-hall', rotation: 1 as const };
    const s = reg.getTileSockets(rot1);
    // Under CW rotation (ring: posZ→posX→negZ→negX→posZ):
    // - original posZ ('portal') moves to posX
    // - original posX ('wall') moves to negZ
    // - original negZ ('wall') moves to negX
    // - original negX ('wall') moves to posZ
    expect(s.posX).toBe('portal');
    expect(s.negZ).toBe('wall');
    expect(s.negX).toBe('wall');
    expect(s.posZ).toBe('wall');
  });
});
