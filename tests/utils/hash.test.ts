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
