import type { Component } from '../types';

// Square pyramid-roof pavilion (攒尖顶). Self-contained — includes its own
// roof, so it does NOT need a separate roof above it (posY='void').
// Sides are 'void' so it's always a standalone structure.
export const cornerPavilionComponent: Component = {
  id: 'corner-pavilion',
  weight: 0.6,
  symmetry: 'none',                      // rotational symmetry: 4-fold, visually identical
  sockets: {
    posX: 'void', negX: 'void',
    posY: 'void',                        // roof is built in, nothing above
    negY: 'base-top',                    // sits on a base
    posZ: 'void', negZ: 'void',
  },
};
