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
