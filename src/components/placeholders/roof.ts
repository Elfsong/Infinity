import type { Component } from '../types';

export const roofComponent: Component = {
  id: 'roof',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'eave', negX: 'eave',          // overhanging eaves
    posY: 'void',                        // sky above
    negY: 'roof-seat',                   // sits on a hall or corridor
    posZ: 'eave', negZ: 'eave',
  },
};
