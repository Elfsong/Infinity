// A socket's tag. Two sockets connect iff they share the same tag.
export type SocketTag = string;

// Six faces of a 1×1×1 voxel cell.
export type Direction = 'posX' | 'negX' | 'posY' | 'negY' | 'posZ' | 'negZ';

export const DIRECTIONS: readonly Direction[] = [
  'posX', 'negX', 'posY', 'negY', 'posZ', 'negZ',
] as const;

// Opposite direction lookup — a cell's posX face meets its neighbor's negX face.
export const OPPOSITE: Readonly<Record<Direction, Direction>> = {
  posX: 'negX', negX: 'posX',
  posY: 'negY', negY: 'posY',
  posZ: 'negZ', negZ: 'posZ',
};

// Horizontal unit step for each direction in grid coords.
export const STEP: Readonly<Record<Direction, readonly [number, number, number]>> = {
  posX: [1, 0, 0],  negX: [-1, 0, 0],
  posY: [0, 1, 0],  negY: [0, -1, 0],
  posZ: [0, 0, 1],  negZ: [0, 0, -1],
};

// Allowed symmetries. 'none' = only original orientation. 'rot4' = 4 rotations around Y.
export type Symmetry = 'none' | 'rot4';

export interface Sockets {
  posX: SocketTag;
  negX: SocketTag;
  posY: SocketTag;
  negY: SocketTag;
  posZ: SocketTag;
  negZ: SocketTag;
}

export interface Component {
  id: string;
  weight: number;
  symmetry: Symmetry;
  sockets: Sockets;
  tags?: readonly string[];
}

// A specific (component, rotation) pair. rotation ∈ {0, 1, 2, 3} = 0°, 90°, 180°, 270° around Y.
export interface Tile {
  componentId: string;
  rotation: 0 | 1 | 2 | 3;
}

// Socket-after-rotation: apply rotation to a component's sockets to get the tile's effective sockets.
export function rotatedSockets(base: Sockets, rotation: 0 | 1 | 2 | 3): Sockets {
  // posY/negY don't rotate under Y rotation.
  // Horizontal ring: posZ → posX → negZ → negX → posZ (for rotation = 1).
  const ring: Direction[] = ['posZ', 'posX', 'negZ', 'negX'];
  const out: Sockets = { ...base };
  for (let i = 0; i < 4; i++) {
    const from = ring[i]!;
    const to = ring[(i + rotation) % 4]!;
    out[to] = base[from];
  }
  return out;
}
