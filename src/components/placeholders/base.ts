import type { Component } from '../types';

export const baseComponent: Component = {
  id: 'base',
  weight: 1.0,
  symmetry: 'none',
  sockets: {
    posX: 'base-side', negX: 'base-side',
    posY: 'base-top',                    // building can sit on top
    negY: 'void',                        // nothing below
    posZ: 'base-side', negZ: 'base-side',
  },
};
