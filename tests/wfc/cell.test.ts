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
