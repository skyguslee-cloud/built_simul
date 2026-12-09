// 기본 설계도 (주택 + 동네 시설). blocks: [x, y, z, m, s, r]
class B {
  constructor(w, h, d) { this.w = w; this.h = h; this.d = d; this.map = new Map(); }
  set(x, y, z, m, s = 'cube', r = 0) { this.map.set(x + ',' + y + ',' + z, [x, y, z, m, s, r]); return this; }
  del(x, y, z) { this.map.delete(x + ',' + y + ',' + z); return this; }
  box(x0, y0, z0, x1, y1, z1, m, s = 'cube', r = 0) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, m, s, r);
    return this;
  }
  walls(x0, z0, x1, z1, y0, y1, m) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++)
      if (x === x0 || x === x1 || z === z0 || z === z1) this.set(x, y, z, m);
    return this;
  }
  // 박공지붕: z 방향으로 경사, 양쪽 박공벽은 wall 재료
  gable(x0, z0, x1, z1, y, m, wall) {
    for (let i = 0; z0 + i <= z1 - i; i++) {
      const yy = y + i;
      const a = z0 + i, b = z1 - i;
      for (let x = x0; x <= x1; x++) {
        if (a === b) this.set(x, yy, a, m, 'ridge', 0);
        else { this.set(x, yy, a, m, 'slope', 2); this.set(x, yy, b, m, 'slope', 0); }
      }
      if (wall) for (let z = a + 1; z < b; z++) { this.set(x0, yy, z, wall); this.set(x1, yy, z, wall); }
    }
    return this;
  }
  done() { return [...this.map.values()]; }
}

function hut() {
  const b = new B(5, 6, 5);
  b.box(0, 0, 0, 4, 0, 4, 'plank');
  b.walls(0, 0, 4, 4, 1, 2, 'log');
  b.set(2, 1, 4, 'door', 'item', 0);
  b.set(0, 2, 2, 'shutter', 'item', 1);
  b.set(4, 2, 2, 'shutter', 'item', 1);
  b.set(2, 2, 0, 'shutter', 'item', 0);
  b.gable(0, 0, 4, 4, 3, 'thatch', 'log');
  b.set(1, 1, 1, 'bedroll', 'item', 0);
  b.set(3, 1, 1, 'hearth', 'item', 2);
  b.set(3, 1, 3, 'chest', 'item', 2);
  b.set(1, 1, 3, 'oillamp', 'item', 0);
  return b.done();
}

function choga() {
  const b = new B(7, 6, 5);
  b.box(0, 0, 0, 6, 0, 4, 'fieldstone');
  b.walls(0, 0, 6, 4, 1, 2, 'mudwall');
  b.box(3, 1, 1, 3, 2, 3, 'mudwall'); // 칸막이
  b.set(3, 1, 2, 'door', 'item', 1);
  b.set(1, 1, 4, 'door', 'item', 0);
  b.set(5, 2, 4, 'paperwin', 'item', 0);
  b.set(1, 2, 0, 'paperwin', 'item', 0);
  b.set(0, 2, 2, 'paperwin', 'item', 1);
  b.set(6, 2, 2, 'paperwin', 'item', 1);
  b.gable(0, 0, 6, 4, 3, 'thatch', 'mudwall');
  b.set(1, 1, 1, 'hearth', 'item', 0);
  b.set(2, 1, 3, 'waterjar', 'item', 0);
  b.set(4, 1, 3, 'lowtable', 'item', 0);
  b.set(5, 1, 1, 'bedroll', 'item', 0);
  b.set(4, 1, 1, 'chest', 'item', 0);
  b.set(5, 1, 3, 'oillamp', 'item', 0);
  return b.done();
}

function twostory() {
  const b = new B(7, 9, 7);
  b.box(0, 0, 0, 6, 0, 6, 'cutstone');
  b.walls(0, 0, 6, 6, 1, 2, 'plank');
  b.box(0, 3, 0, 6, 3, 6, 'plank'); // 2층 바닥
  b.walls(0, 0, 6, 6, 4, 5, 'plank');
  // 계단 (1층 → 2층) : x=5, z=1..2
  b.set(5, 1, 3, 'stairs', 'stair', 0);
  b.set(5, 2, 2, 'stairs', 'stair', 0);
  b.set(5, 3, 1, 'stairs', 'stair', 0);
  b.del(5, 3, 2); b.del(5, 3, 3);
  b.set(3, 1, 6, 'door', 'item', 0);
  for (const [x, y, z, r] of [[1, 2, 6, 0], [5, 2, 6, 0], [0, 2, 3, 1], [6, 2, 4, 1], [1, 5, 0, 0], [4, 5, 0, 0], [1, 5, 6, 0], [5, 5, 6, 0], [0, 5, 3, 1], [6, 5, 3, 1]]) b.set(x, y, z, 'glass', 'item', r);
  b.gable(0, 0, 6, 6, 6, 'shingle', 'plank');
  // 1층: 주방·식사
  b.set(1, 1, 1, 'counter', 'item', 0);
  b.set(2, 1, 1, 'hearth', 'item', 0);
  b.set(3, 1, 1, 'cupboard', 'item', 0);
  b.set(2, 1, 4, 'table', 'item', 0);
  b.set(1, 1, 4, 'chair', 'item', 1);
  b.set(3, 1, 4, 'chair', 'item', 3);
  b.set(5, 1, 5, 'oillamp', 'item', 0);
  // 2층: 침실
  b.set(1, 4, 1, 'bed', 'item', 0);
  b.set(2, 4, 1, 'bed', 'item', 0);
  b.set(3, 4, 1, 'wardrobe', 'item', 0);
  b.set(1, 4, 5, 'bookcase', 'item', 1);
  b.set(3, 4, 4, 'rug', 'item', 0);
  b.set(5, 4, 5, 'candle', 'item', 0);
  return b.done();
}

function giwa() {
  const b = new B(9, 7, 5);
  b.box(0, 0, 0, 8, 0, 4, 'cutstone');
  b.box(1, 0, 1, 7, 0, 3, 'ondol');
  b.walls(0, 0, 8, 4, 1, 2, 'plaster');
  b.box(4, 1, 1, 4, 2, 3, 'plaster');
  b.set(4, 1, 2, 'sliding', 'item', 1);
  b.set(2, 1, 4, 'sliding', 'item', 0);
  b.set(6, 1, 4, 'door', 'item', 0);
  for (const [x, z, r] of [[1, 0, 0], [3, 0, 0], [5, 0, 0], [7, 0, 0], [0, 2, 1], [8, 2, 1]]) b.set(x, 2, z, 'paperwin', 'item', r);
  b.set(3, 2, 4, 'paperwin', 'item', 0);
  b.set(7, 2, 4, 'paperwin', 'item', 0);
  b.gable(0, 0, 8, 4, 3, 'giwa', 'plaster');
  b.set(1, 1, 1, 'bedroll', 'item', 0);
  b.set(2, 1, 1, 'wardrobe', 'item', 0);
  b.set(3, 1, 2, 'cushion', 'item', 0);
  b.set(3, 1, 3, 'lowtable', 'item', 0);
  b.set(5, 1, 1, 'hearth', 'item', 0);
  b.set(6, 1, 1, 'cupboard', 'item', 0);
  b.set(7, 1, 1, 'waterjar', 'item', 0);
  b.set(7, 1, 3, 'pot', 'item', 0);
  b.set(5, 1, 3, 'candle', 'item', 0);
  return b.done();
}

function bright() {
  const b = new B(7, 6, 5);
  b.box(0, 0, 0, 6, 0, 4, 'cutstone');
  b.box(1, 0, 1, 5, 0, 3, 'maru');
  b.walls(0, 0, 6, 4, 1, 2, 'brick');
  for (const x of [1, 2, 4, 5]) { b.set(x, 2, 0, 'glass', 'item', 0); b.set(x, 2, 4, 'glass', 'item', 0); }
  b.set(0, 2, 2, 'glass', 'item', 1); b.set(6, 2, 2, 'glass', 'item', 1);
  b.set(3, 1, 4, 'door', 'item', 0);
  b.gable(0, 0, 6, 4, 3, 'shingle', 'brick');
  b.set(1, 1, 1, 'bed', 'item', 0);
  b.set(2, 1, 1, 'nightstand', 'item', 0);
  b.set(5, 1, 1, 'shelf', 'item', 0);
  b.set(4, 1, 1, 'table', 'item', 0);
  b.set(3, 1, 1, 'chair', 'item', 1);
  b.set(1, 1, 3, 'pot', 'item', 0);
  b.set(5, 1, 3, 'hearth', 'item', 2);
  b.set(2, 1, 3, 'oillamp', 'item', 0);
  return b.done();
}

function shed() {
  const b = new B(4, 5, 4);
  b.box(0, 0, 0, 3, 0, 3, 'packed');
  b.walls(0, 0, 3, 3, 1, 2, 'plank');
  b.set(1, 1, 3, 'door', 'item', 0);
  b.gable(0, 0, 3, 3, 3, 'shingle', 'plank');
  b.set(1, 1, 1, 'chest', 'item', 0);
  b.set(2, 1, 1, 'shelf', 'item', 0);
  return b.done();
}

// ── 동네 시설 ──
function field(crop = 'garden') {
  const b = new B(5, 1, 5);
  b.box(0, 0, 0, 4, 0, 4, crop, 'item');
  return b.done();
}
function paddy() {
  const b = new B(6, 1, 5);
  for (let x = 0; x < 6; x++) for (let z = 0; z < 5; z++) {
    if (x === 0 || x === 5 || z === 0 || z === 4) b.set(x, 0, z, 'packed', 'slab');
    else b.set(x, 0, z, 'water', 'slab');
  }
  b.set(2, 0, 2, 'garden', 'item'); b.set(3, 0, 2, 'garden', 'item');
  return b.done();
}
function orchard() {
  const b = new B(5, 3, 5);
  b.box(0, 0, 0, 4, 0, 4, 'grass', 'flat');
  for (const [x, z] of [[0, 0], [2, 0], [4, 0], [1, 2], [3, 2], [0, 4], [2, 4], [4, 4]]) b.set(x, 0, z, 'tree', 'item');
  return b.done();
}
function greenhouse() {
  const b = new B(6, 4, 4);
  b.box(0, 0, 0, 5, 0, 3, 'packed');
  for (let x = 0; x < 6; x++) { b.set(x, 1, 0, 'bigglass', 'item', 0); b.set(x, 1, 3, 'bigglass', 'item', 0); }
  b.set(0, 1, 1, 'bigglass', 'item', 1); b.set(0, 1, 2, 'bigglass', 'item', 1);
  b.set(5, 1, 1, 'door', 'item', 1); b.set(5, 1, 2, 'bigglass', 'item', 1);
  for (let x = 0; x < 6; x++) { b.set(x, 2, 0, 'tin', 'slope', 2); b.set(x, 2, 3, 'tin', 'slope', 0); b.set(x, 2, 1, 'tin', 'slab'); b.set(x, 2, 2, 'tin', 'slab'); }
  for (let x = 1; x < 5; x++) { b.set(x, 1, 1, 'garden', 'item'); b.set(x, 1, 2, 'garden', 'item'); }
  return b.done();
}
function barn() {
  const b = new B(6, 6, 5);
  b.box(0, 0, 0, 5, 0, 4, 'packed');
  b.walls(0, 0, 5, 4, 1, 2, 'plank_dark');
  b.set(2, 1, 4, 'door', 'item', 0); b.set(3, 1, 4, 'door', 'item', 0);
  b.set(0, 2, 2, 'shutter', 'item', 1); b.set(5, 2, 2, 'shutter', 'item', 1);
  b.gable(0, 0, 5, 4, 3, 'shingle', 'plank_dark');
  for (let x = 1; x < 5; x++) b.set(x, 1, 1, 'fence', 'item', 0);
  return b.done();
}
function coop() {
  const b = new B(4, 4, 4);
  for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) if (x === 0 || x === 3 || z === 0 || z === 3) b.set(x, 0, z, 'fence', 'item', z === 0 || z === 3 ? 0 : 1);
  b.box(1, 0, 1, 2, 0, 1, 'plank');
  b.box(1, 1, 1, 2, 1, 1, 'plank');
  b.box(1, 2, 1, 2, 2, 1, 'thatch', 'slab');
  return b.done();
}
function lumber() {
  const b = new B(6, 3, 5);
  b.box(0, 0, 0, 5, 0, 4, 'packed', 'flat');
  for (const [x, z] of [[0, 0], [1, 4], [5, 0], [5, 4], [0, 3]]) b.set(x, 0, z, 'pine', 'item');
  b.box(2, 0, 1, 4, 0, 1, 'log', 'cube', 1); b.box(2, 1, 1, 3, 1, 1, 'log', 'cube', 1);
  b.set(3, 0, 3, 'chest', 'item');
  return b.done();
}
function nursery() {
  const b = new B(5, 2, 5);
  b.box(0, 0, 0, 4, 0, 4, 'dirt', 'flat');
  for (let x = 0; x < 5; x += 2) for (let z = 0; z < 5; z += 2) b.set(x, 0, z, 'bush', 'item');
  return b.done();
}
function pier() {
  const b = new B(4, 2, 7);
  b.box(0, 0, 3, 3, 0, 6, 'water', 'slab');
  b.box(1, 0, 0, 2, 0, 6, 'bridge', 'flat');
  b.set(0, 0, 0, 'fence', 'item', 1); b.set(3, 0, 0, 'fence', 'item', 1);
  return b.done();
}
function fishhouse() {
  const b = new B(4, 5, 4);
  b.box(0, 0, 0, 3, 0, 3, 'plank');
  b.walls(0, 0, 3, 3, 1, 2, 'plank_light');
  b.set(1, 1, 3, 'door', 'item', 0);
  b.gable(0, 0, 3, 3, 3, 'tin', 'plank_light');
  b.set(1, 1, 1, 'chest', 'item'); b.set(2, 1, 1, 'waterjar', 'item');
  return b.done();
}
function granary() {
  const b = new B(5, 6, 4);
  for (const x of [0, 4]) for (const z of [0, 3]) b.set(x, 0, z, 'fieldstone', 'pillar');
  b.box(0, 1, 0, 4, 1, 3, 'plank');
  b.walls(0, 0, 4, 3, 2, 3, 'plank_dark');
  b.set(2, 2, 3, 'door', 'item', 0);
  b.gable(0, 0, 4, 3, 4, 'thatch', 'plank_dark');
  b.set(1, 2, 1, 'chest', 'item'); b.set(3, 2, 1, 'chest', 'item');
  return b.done();
}
function mill() {
  const b = new B(5, 6, 5);
  b.box(0, 0, 0, 4, 0, 4, 'cutstone');
  b.walls(0, 0, 4, 4, 1, 2, 'wallstone');
  b.set(2, 1, 4, 'door', 'item', 0);
  b.gable(0, 0, 4, 4, 3, 'shingle', 'wallstone');
  b.set(2, 1, 2, 'fieldstone', 'slab');
  b.set(1, 1, 1, 'chest', 'item'); b.set(3, 1, 1, 'chest', 'item');
  return b.done();
}
function well() {
  const b = new B(3, 3, 3);
  for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) if (!(x === 1 && z === 1)) b.set(x, 0, z, 'fieldstone', 'slab');
  b.set(1, 0, 1, 'water', 'slab');
  b.set(0, 1, 1, 'beam', 'pillar'); b.set(2, 1, 1, 'beam', 'pillar');
  b.set(0, 2, 1, 'thatch', 'slope', 3); b.set(1, 2, 1, 'thatch', 'ridge', 1); b.set(2, 2, 1, 'thatch', 'slope', 1);
  return b.done();
}
function watertank() {
  const b = new B(3, 4, 3);
  for (const x of [0, 2]) for (const z of [0, 2]) b.box(x, 0, z, x, 1, z, 'beam', 'pillar');
  b.box(0, 2, 0, 2, 3, 2, 'plank_dark');
  return b.done();
}
function hall() {
  const b = new B(9, 7, 7);
  b.box(0, 0, 0, 8, 0, 6, 'cutstone');
  b.walls(0, 0, 8, 6, 1, 2, 'brick');
  b.set(4, 1, 6, 'door', 'item', 0); b.set(3, 1, 6, 'door', 'item', 0);
  for (const x of [1, 2, 6, 7]) { b.set(x, 2, 0, 'glass', 'item', 0); b.set(x, 2, 6, 'glass', 'item', 0); }
  b.gable(0, 0, 8, 6, 3, 'giwa', 'brick');
  for (const x of [2, 4, 6]) b.set(x, 1, 3, 'table', 'item');
  for (const x of [2, 4, 6]) { b.set(x, 1, 2, 'chair', 'item', 0); b.set(x, 1, 4, 'chair', 'item', 2); }
  b.set(1, 1, 1, 'bookcase', 'item'); b.set(7, 1, 1, 'clock', 'item');
  return b.done();
}
function pavilion() {
  const b = new B(4, 4, 4);
  b.box(0, 0, 0, 3, 0, 3, 'maru', 'slab');
  for (const x of [0, 3]) for (const z of [0, 3]) b.set(x, 1, z, 'beam', 'pillar');
  b.gable(0, 0, 3, 3, 2, 'giwa');
  b.set(1, 1, 1, 'lowtable', 'item');
  return b.done();
}
function board() {
  const b = new B(2, 2, 1);
  b.set(0, 0, 0, 'beam', 'pillar'); b.set(1, 0, 0, 'beam', 'pillar');
  b.set(0, 1, 0, 'plank', 'slab'); b.set(1, 1, 0, 'plank', 'slab');
  return b.done();
}
function plaza() {
  const b = new B(6, 2, 6);
  b.box(0, 0, 0, 5, 0, 5, 'sand', 'flat');
  b.set(0, 0, 0, 'tree', 'item'); b.set(5, 0, 5, 'tree', 'item');
  return b.done();
}

function size(blocks) {
  let w = 0, h = 0, d = 0;
  for (const [x, y, z] of blocks) { w = Math.max(w, x + 1); h = Math.max(h, y + 1); d = Math.max(d, z + 1); }
  return { w, h, d };
}
function make(def) {
  const blocks = def.build();
  return { ...def, blocks, ...size(blocks) };
}

// 주택 설계도 (가이드·동네 배치 공용)
export const HOUSE_BLUEPRINTS = [
  { id: 'hut', name: '통나무 오두막', desc: '5×5 크기의 가장 작은 집. 처음 짓기 좋습니다.', build: hut, capacity: 2, level: '쉬움' },
  { id: 'choga', name: '초가집', desc: '흙벽과 초가지붕, 방 두 칸(부엌·방)으로 나뉜 집.', build: choga, capacity: 3, level: '보통' },
  { id: 'bright', name: '창 많은 벽돌집', desc: '유리창을 사방에 내어 채광이 좋은 집.', build: bright, capacity: 2, level: '보통' },
  { id: 'twostory', name: '2층 목조주택', desc: '1층은 주방·식사, 2층은 침실. 계단으로 연결.', build: twostory, capacity: 4, level: '어려움' },
  { id: 'giwa', name: '기와집', desc: '온돌·미닫이문·창호지 창을 갖춘 한옥풍 집.', build: giwa, capacity: 3, level: '어려움' },
  { id: 'shed', name: '작은 창고', desc: '4×4 수납용 창고.', build: shed, capacity: 0, level: '쉬움' },
].map(make);

// 동네 시설: cat = house | farm | livestock | forest | fish | storage | water | public
export const FACILITIES = [
  { id: 'hut', cat: 'house', name: '오두막', capacity: 2 },
  { id: 'choga', cat: 'house', name: '초가집', capacity: 3 },
  { id: 'bright', cat: 'house', name: '벽돌집', capacity: 2 },
  { id: 'twostory', cat: 'house', name: '2층 목조주택', capacity: 4 },
  { id: 'giwa', cat: 'house', name: '기와집', capacity: 3 },
  { id: 'paddy', cat: 'farm', name: '논', food: 6, build: paddy },
  { id: 'field', cat: 'farm', name: '밭', food: 4, build: () => field() },
  { id: 'orchard', cat: 'farm', name: '과수원', food: 3, build: orchard },
  { id: 'greenhouse', cat: 'farm', name: '비닐하우스', food: 6, build: greenhouse, pts: 650 },
  { id: 'barn', cat: 'livestock', name: '축사', food: 4, build: barn },
  { id: 'coop', cat: 'livestock', name: '닭장', food: 2, build: coop },
  { id: 'lumber', cat: 'forest', name: '벌목장', build: lumber },
  { id: 'nursery', cat: 'forest', name: '묘목장', build: nursery },
  { id: 'pier', cat: 'fish', name: '선착장', food: 3, build: pier },
  { id: 'fishhouse', cat: 'fish', name: '어업 창고', food: 2, build: fishhouse },
  { id: 'granary', cat: 'storage', name: '곡식 창고', build: granary },
  { id: 'mill', cat: 'storage', name: '정미소', build: mill, pts: 700 },
  { id: 'well', cat: 'water', name: '우물', radius: 10, build: well },
  { id: 'watertank', cat: 'water', name: '물탱크', radius: 14, build: watertank, pts: 600 },
  { id: 'hall', cat: 'public', name: '마을회관', build: hall, pts: 800 },
  { id: 'pavilion', cat: 'public', name: '정자', build: pavilion },
  { id: 'board', cat: 'public', name: '게시판', build: board },
  { id: 'plaza', cat: 'public', name: '공터', build: plaza },
].map(f => {
  if (f.cat === 'house') { const h = HOUSE_BLUEPRINTS.find(b => b.id === f.id); return { ...h, ...f, blocks: h.blocks }; }
  return make(f);
});

export const FACILITY_CATS = [
  { id: 'house', name: '주택' }, { id: 'custom', name: '내가 지은 집' },
  { id: 'farm', name: '농업' }, { id: 'livestock', name: '축산' }, { id: 'forest', name: '임업' }, { id: 'fish', name: '수산' },
  { id: 'storage', name: '저장·가공' }, { id: 'water', name: '물' }, { id: 'public', name: '공공' },
];

export function blueprintSize(blocks) { return size(blocks); }
