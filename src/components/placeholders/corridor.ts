import type { Component } from '../types';

export const corridorComponent: Component = {
  id: 'corridor',
  weight: 1.5,
  symmetry: 'rot4',
  sockets: {
    posX: 'wall',                        // sides (closed)
    negX: 'wall',
    posY: 'roof-seat',
    negY: 'base-top',
    posZ: 'post-open',                   // connects to hall or another corridor
    negZ: 'post-open',
  },
};
