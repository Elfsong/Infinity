import type { Registry } from '../components/registry';
import { DIRECTIONS, OPPOSITE, type Direction } from '../components/types';

// table[tileIdx][direction] = array of tileIdx that can occupy the neighbor in that direction.
export type ConstraintTable = ReadonlyArray<Readonly<Record<Direction, readonly number[]>>>;

export function buildConstraintTable(reg: Registry): ConstraintTable {
  const n = reg.tiles.length;
  const table: Record<Direction, number[]>[] = [];

  for (let i = 0; i < n; i++) {
    const row: Record<Direction, number[]> = {
      posX: [], negX: [], posY: [], negY: [], posZ: [], negZ: [],
    };
    const iSockets = reg.getTileSockets(reg.tiles[i]!);
    for (let j = 0; j < n; j++) {
      const jSockets = reg.getTileSockets(reg.tiles[j]!);
      for (const dir of DIRECTIONS) {
        if (iSockets[dir] === jSockets[OPPOSITE[dir]]) {
          row[dir].push(j);
        }
      }
    }
    table.push(row);
  }

  return table as ConstraintTable;
}
