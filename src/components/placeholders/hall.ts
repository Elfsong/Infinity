import type { Component } from '../types';

export const hallComponent: Component = {
  id: 'hall',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'void', negX: 'void',          // air on sides (or a roof's eave above)
    posY: 'roof-seat',                   // roof piece goes above
    negY: 'base-top',                    // must sit on a base
    posZ: 'portal', negZ: 'portal',      // chains to corridor / another hall OR terminates into void
  },
};
