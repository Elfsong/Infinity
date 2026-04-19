import type { Component } from '../types';

export const baseComponent: Component = {
  id: 'base',
  weight: 1.0,
  symmetry: 'none',
  sockets: {
    posX: 'void', negX: 'void',          // air on sides (isolated platforms)
    posY: 'base-top',                    // building sits on top
    negY: 'void',                        // nothing below
    posZ: 'void', negZ: 'void',
  },
};
