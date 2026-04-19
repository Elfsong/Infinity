import type { Registry } from '../components/registry';
import { DIRECTIONS, OPPOSITE, type Direction, type SocketTag } from '../components/types';

// table[tileIdx][direction] = array of tileIdx that can occupy the neighbor in that direction.
export type ConstraintTable = ReadonlyArray<Readonly<Record<Direction, readonly number[]>>>;

// Socket matching: two sockets on touching faces are compatible iff this returns true.
//
// Default rule: exact string equality. Plus two flexible rules:
//   - 'void' matches 'void-compat' (and vice versa): sockets tagged 'void-compat'
//     look like an open face and can connect to empty air OR to each other.
//   - 'portal' matches 'portal' OR 'void': buildings with a 'portal' face can chain
//     to another building's 'portal' face, OR terminate into open air ('void').
export function canMatch(a: SocketTag, b: SocketTag): boolean {
  if (a === b) return true;
  if ((a === 'portal' && b === 'void') || (a === 'void' && b === 'portal')) return true;
  if ((a === 'void-compat' && b === 'void') || (a === 'void' && b === 'void-compat')) return true;
  return false;
}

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
        if (canMatch(iSockets[dir], jSockets[OPPOSITE[dir]])) {
          row[dir].push(j);
        }
      }
    }
    table.push(row);
  }

  return table as ConstraintTable;
}
