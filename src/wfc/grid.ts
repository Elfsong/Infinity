import { Cell } from './cell';
import { STEP, type Direction } from '../components/types';

export class Grid {
  public readonly dims: readonly [number, number, number];
  private readonly cells: Cell[];

  constructor(dx: number, dy: number, dz: number, numTiles: number, weights: readonly number[]) {
    this.dims = [dx, dy, dz];
    this.cells = new Array(dx * dy * dz);
    for (let i = 0; i < this.cells.length; i++) {
      this.cells[i] = new Cell(numTiles, weights);
    }
  }

  private idx(x: number, y: number, z: number): number {
    const [dx, dy] = this.dims;
    return x + y * dx + z * dx * dy;
  }

  inBounds(x: number, y: number, z: number): boolean {
    const [dx, dy, dz] = this.dims;
    return x >= 0 && x < dx && y >= 0 && y < dy && z >= 0 && z < dz;
  }

  getCell(x: number, y: number, z: number): Cell | undefined {
    if (!this.inBounds(x, y, z)) return undefined;
    return this.cells[this.idx(x, y, z)];
  }

  getNeighbor(x: number, y: number, z: number, dir: Direction): Cell | undefined {
    const [sx, sy, sz] = STEP[dir];
    return this.getCell(x + sx, y + sy, z + sz);
  }

  neighborCoord(x: number, y: number, z: number, dir: Direction): [number, number, number] {
    const [sx, sy, sz] = STEP[dir];
    return [x + sx, y + sy, z + sz];
  }

  forEach(fn: (cell: Cell, x: number, y: number, z: number) => void): void {
    const [dx, dy, dz] = this.dims;
    for (let z = 0; z < dz; z++) {
      for (let y = 0; y < dy; y++) {
        for (let x = 0; x < dx; x++) {
          fn(this.cells[this.idx(x, y, z)]!, x, y, z);
        }
      }
    }
  }
}
