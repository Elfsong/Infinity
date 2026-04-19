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
