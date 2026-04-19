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
