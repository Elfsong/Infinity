import type { Component } from '../types';

export const corridorComponent: Component = {
  id: 'corridor',
  weight: 1.5,
  symmetry: 'rot4',
  sockets: {
    posX: 'void', negX: 'void',          // air on sides
    posY: 'roof-seat',
    negY: 'base-top',
    posZ: 'portal', negZ: 'portal',      // connects halls / other corridors
  },
};
