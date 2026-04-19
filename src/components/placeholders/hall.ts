import type { Component } from '../types';

export const hallComponent: Component = {
  id: 'hall',
  weight: 1.0,
  symmetry: 'rot4',
  sockets: {
    posX: 'wall',                        // back side (closed)
    negX: 'wall',
    posY: 'roof-seat',                   // roof piece goes above
    negY: 'base-top',                    // must sit on a base
    posZ: 'post-open',                   // front: open for corridor
    negZ: 'post-open',                   // back: open for corridor
  },
};
