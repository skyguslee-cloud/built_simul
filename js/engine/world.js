// 격자 데이터 모델 + 실행 취소
// item: { m: 재료 id, s: 모양, r: 회전 0~3, c: 칠한 색 index|null, g: 건물 그룹 id|null }

export class World {
  constructor(size) {
    this.size = size; // {x, y, z}
    this.cells = new Map();
    this.groups = new Map(); // g -> { type, x, z, r }
    this.undoStack = [];
    this.redoStack = [];
    this.version = 0;
    this.nextGroup = 1;
  }
  static key(x, y, z) { return x + ',' + y + ',' + z; }
  static parse(k) { return k.split(',').map(Number); }
  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.size.x && y < this.size.y && z < this.size.z;
  }
  get(x, y, z) { return this.cells.get(World.key(x, y, z)) || null; }

  // 변경 묶음 적용: cells [[key, after]], groups [[g, after]]
  apply(cellChanges, groupChanges = [], record = true) {
    const op = { cells: [], groups: [] };
    for (const [k, after] of cellChanges) {
      const before = this.cells.get(k) || null;
      if (sameItem(before, after)) continue;
      op.cells.push([k, before, after]);
      if (after) this.cells.set(k, after); else this.cells.delete(k);
    }
    for (const [g, after] of groupChanges) {
      const before = this.groups.get(g) || null;
      op.groups.push([g, before, after]);
      if (after) this.groups.set(g, after); else this.groups.delete(g);
    }
    if (!op.cells.length && !op.groups.length) return false;
    if (record) {
      this.undoStack.push(op);
      if (this.undoStack.length > 300) this.undoStack.shift();
      this.redoStack.length = 0;
    }
    this.version++;
    return true;
  }
  undo() { return this._swap(this.undoStack, this.redoStack, true); }
  redo() { return this._swap(this.redoStack, this.undoStack, false); }
  _swap(from, to, back) {
    const op = from.pop();
    if (!op) return false;
    for (const [k, before, after] of op.cells) {
      const v = back ? before : after;
      if (v) this.cells.set(k, v); else this.cells.delete(k);
    }
    for (const [g, before, after] of op.groups) {
      const v = back ? before : after;
      if (v) this.groups.set(g, v); else this.groups.delete(g);
    }
    to.push(op);
    this.version++;
    return true;
  }
  newGroupId() {
    while (this.groups.has('b' + this.nextGroup)) this.nextGroup++;
    return 'b' + this.nextGroup++;
  }
  toJSON() {
    const blocks = [];
    for (const [k, it] of this.cells) {
      const [x, y, z] = World.parse(k);
      blocks.push([x, y, z, it.m, it.s, it.r || 0, it.c ?? null, it.g ?? null]);
    }
    return { size: this.size, blocks, groups: [...this.groups.entries()] };
  }
  static fromJSON(o) {
    const w = new World(o.size);
    for (const b of o.blocks || []) {
      const [x, y, z, m, s, r, c, g] = b;
      w.cells.set(World.key(x, y, z), { m, s, r: r || 0, c: c ?? null, g: g ?? null });
    }
    for (const [g, v] of o.groups || []) w.groups.set(g, v);
    return w;
  }
}

export function sameItem(a, b) {
  if (!a || !b) return a === b;
  return a.m === b.m && a.s === b.s && (a.r || 0) === (b.r || 0) && (a.c ?? null) === (b.c ?? null) && (a.g ?? null) === (b.g ?? null);
}

// 설계도 블록 회전: 발자국(w×d) 안에서 시계 반대 90°×R
export function rotateBlocks(blocks, w, d, R) {
  let out = blocks.map(b => [...b]);
  let cw = w, cd = d;
  for (let i = 0; i < ((R % 4) + 4) % 4; i++) {
    out = out.map(([x, y, z, m, s, r]) => [z, y, cw - 1 - x, m, s, ((r || 0) + 1) % 4]);
    [cw, cd] = [cd, cw];
  }
  return { blocks: out, w: cw, d: cd };
}
