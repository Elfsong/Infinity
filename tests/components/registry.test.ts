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

import { placeholderComponents } from '../../src/components/placeholders';

describe('placeholder component set', () => {
  it('loads into a registry without errors', () => {
    const reg = createRegistry(placeholderComponents);
    // 1 + 1 + 1 + 4 + 4 + 1 + 4 + 4 = 20 tiles
    // (void, base, tiered-base, hall×4, corridor×4, corner-pavilion, roof×4, double-eave-roof×4)
    expect(reg.tiles.length).toBe(20);
  });

  it('socket tags match between adjacent types', () => {
    // At least one pair is compatible: base posY ('base-top') matches hall negY ('base-top').
    const reg = createRegistry(placeholderComponents);
    const base = reg.tiles.find((t) => t.componentId === 'base')!;
    const hall = reg.tiles.find((t) => t.componentId === 'hall')!;
    expect(reg.getTileSockets(base).posY).toBe(reg.getTileSockets(hall).negY);
  });
});
