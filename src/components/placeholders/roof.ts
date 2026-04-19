import type { Component } from '../types';

export const roofComponent: Component = {
  id: 'roof',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'void', negX: 'void',          // air on sides
    posY: 'void',                        // sky above
    negY: 'roof-seat',                   // sits on a hall or corridor
    posZ: 'void', negZ: 'void',
  },
};
