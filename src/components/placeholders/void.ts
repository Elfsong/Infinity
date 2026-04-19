import type { Component } from '../types';

export const voidComponent: Component = {
  id: 'void',
  weight: 4.0,                           // common — fills most empty cells
  symmetry: 'none',
  sockets: {
    posX: 'void', negX: 'void',
    posY: 'void', negY: 'void',
    posZ: 'void', negZ: 'void',
  },
};
