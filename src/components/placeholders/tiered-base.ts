import type { Component } from '../types';

// Grander two-step stone platform. Acts like 'base' but visually taller.
// Rare (low weight) so it doesn't flood the world.
export const tieredBaseComponent: Component = {
  id: 'tiered-base',
  weight: 0.4,
  symmetry: 'none',
  sockets: {
    posX: 'void', negX: 'void',
    posY: 'base-top',                    // building goes on top, same as plain base
    negY: 'void',                        // ground
    posZ: 'void', negZ: 'void',
  },
};
