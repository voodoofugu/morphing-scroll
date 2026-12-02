/** Positions a sparse, measured one-axis list without mounting every item. */
export class VariableAxisLayout {
  private readonly sizes: number[];
  private readonly tree: number[];

  constructor(count: number, readonly estimate: number, readonly gap: number) {
    this.sizes = Array(count).fill(estimate);
    this.tree = Array(count + 1).fill(0);
    for (let index = 0; index < count; index++) this.add(index, estimate + gap);
  }

  get count() { return this.sizes.length; }

  getSize(index: number) { return this.sizes[index] ?? 0; }

  setSize(index: number, size: number): boolean {
    if (index < 0 || index >= this.count || !Number.isFinite(size) || size <= 0) return false;
    const previous = this.sizes[index]!;
    if (Math.abs(previous - size) < 0.5) return false;
    this.sizes[index] = size;
    this.add(index, size - previous);
    return true;
  }

  offset(index: number): number {
    let result = 0;
    for (let cursor = Math.max(0, Math.min(index, this.count)); cursor > 0; cursor -= cursor & -cursor) {
      result += this.tree[cursor]!;
    }
    return result;
  }

  total(): number {
    return Math.max(0, this.offset(this.count) - (this.count ? this.gap : 0));
  }

  range(position: number, viewport: number, margin = 0): [first: number, end: number] {
    if (!this.count || viewport <= 0) return [0, 0];
    const start = Math.max(0, position - margin);
    const stop = position + viewport + margin;
    let low = 0;
    let high = this.count;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (this.offset(middle + 1) <= start) low = middle + 1;
      else high = middle;
    }
    const first = Math.min(low, this.count - 1);
    low = first;
    high = this.count;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (this.offset(middle) < stop) low = middle + 1;
      else high = middle;
    }
    return [first, Math.max(first + 1, low)];
  }

  private add(index: number, delta: number) {
    for (let cursor = index + 1; cursor < this.tree.length; cursor += cursor & -cursor) {
      this.tree[cursor] += delta;
    }
  }
}
