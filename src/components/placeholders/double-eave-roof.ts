import type { Component } from '../types';

// Two-tier curved roof. Sits on a hall just like the plain 'roof' — same
// socket interface — but reads as a grander building from far away.
// Lower weight so it's a special sight, not every rooftop.
export const doubleEaveRoofComponent: Component = {
  id: 'double-eave-roof',
  weight: 0.3,
  symmetry: 'rot4',
  sockets: {
    posX: 'void', negX: 'void',
    posY: 'void',                        // sky above
    negY: 'roof-seat',                   // sits on a hall or corridor
    posZ: 'void', negZ: 'void',
  },
};
