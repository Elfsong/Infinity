import type { Component, Tile, Sockets } from './types';
import { rotatedSockets } from './types';

export interface Registry {
  readonly tiles: readonly Tile[];
  getComponent(id: string): Component | undefined;
  getTileSockets(tile: Tile): Sockets;
  getTileWeight(tile: Tile): number;
  getTileIndex(tile: Tile): number;
}

export function createRegistry(components: readonly Component[]): Registry {
  const byId = new Map<string, Component>();
  for (const c of components) {
    if (byId.has(c.id)) {
      throw new Error(`Registry: duplicate component id '${c.id}'`);
    }
    byId.set(c.id, c);
  }

  const tiles: Tile[] = [];
  for (const c of components) {
    if (c.symmetry === 'rot4') {
      for (const r of [0, 1, 2, 3] as const) {
        tiles.push({ componentId: c.id, rotation: r });
      }
    } else {
      tiles.push({ componentId: c.id, rotation: 0 });
    }
  }

  const tileIndex = new Map<string, number>();
  tiles.forEach((t, i) => tileIndex.set(`${t.componentId}:${t.rotation}`, i));

  const tileSocketsCache = new Map<number, Sockets>();

  return {
    tiles,
    getComponent(id) {
      return byId.get(id);
    },
    getTileSockets(tile) {
      const idx = tileIndex.get(`${tile.componentId}:${tile.rotation}`);
      if (idx === undefined) throw new Error(`Unknown tile: ${tile.componentId}:${tile.rotation}`);
      let s = tileSocketsCache.get(idx);
      if (!s) {
        const comp = byId.get(tile.componentId)!;
        s = rotatedSockets(comp.sockets, tile.rotation);
        tileSocketsCache.set(idx, s);
      }
      return s;
    },
    getTileWeight(tile) {
      return byId.get(tile.componentId)!.weight;
    },
    getTileIndex(tile) {
      const idx = tileIndex.get(`${tile.componentId}:${tile.rotation}`);
      if (idx === undefined) throw new Error(`Unknown tile: ${tile.componentId}:${tile.rotation}`);
      return idx;
    },
  };
}
