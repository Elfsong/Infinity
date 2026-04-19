import type { Component } from '../types';

export const hallComponent: Component = {
  id: 'hall',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'void', negX: 'void',          // air on sides (isolated halls)
    posY: 'roof-seat',                   // roof piece goes above
    negY: 'base-top',                    // must sit on a base
    posZ: 'void', negZ: 'void',
  },
};
