export class Cell {
  private possible: boolean[];
  private weights: readonly number[];
  public possibleCount: number;

  constructor(numTiles: number, weights: readonly number[]) {
    if (weights.length !== numTiles) {
      throw new Error(`Cell: weights.length (${weights.length}) !== numTiles (${numTiles})`);
    }
    this.possible = new Array(numTiles).fill(true);
    this.weights = weights;
    this.possibleCount = numTiles;
  }

  get isCollapsed(): boolean {
    return this.possibleCount === 1;
  }

  get isContradiction(): boolean {
    return this.possibleCount === 0;
  }

  get collapsedTile(): number {
    if (!this.isCollapsed) throw new Error('Cell: not collapsed');
    return this.possible.indexOf(true);
  }

  isPossible(tileIdx: number): boolean {
    return this.possible[tileIdx] === true;
  }

  possibleTiles(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) out.push(i);
    }
    return out;
  }

  // Returns true if this call actually removed something.
  remove(tileIdx: number): boolean {
    if (!this.possible[tileIdx]) return false;
    this.possible[tileIdx] = false;
    this.possibleCount--;
    return true;
  }

  collapseTo(tileIdx: number): void {
    if (!this.possible[tileIdx]) {
      throw new Error(`Cell: cannot collapse to tile ${tileIdx} — not in possibilities`);
    }
    for (let i = 0; i < this.possible.length; i++) {
      if (i !== tileIdx) this.possible[i] = false;
    }
    this.possibleCount = 1;
  }

  // Shannon-style entropy weighted by tile weights.
  entropy(): number {
    let sumW = 0;
    let sumWLogW = 0;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) {
        const w = this.weights[i]!;
        if (w > 0) {
          sumW += w;
          sumWLogW += w * Math.log(w);
        }
      }
    }
    if (sumW === 0) return 0;
    return Math.log(sumW) - sumWLogW / sumW;
  }

  // Weighted random selection from current possibilities using rng().
  observe(rng: () => number): void {
    let total = 0;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) total += this.weights[i]!;
    }
    if (total <= 0) throw new Error('Cell: observe called with zero total weight');
    let r = rng() * total;
    for (let i = 0; i < this.possible.length; i++) {
      if (this.possible[i]) {
        r -= this.weights[i]!;
        if (r <= 0) {
          this.collapseTo(i);
          return;
        }
      }
    }
    // Numerical edge: collapse to last possible.
    for (let i = this.possible.length - 1; i >= 0; i--) {
      if (this.possible[i]) { this.collapseTo(i); return; }
    }
  }
}
