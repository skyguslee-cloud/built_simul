// 주택 평가 엔진: 실제 건축 기준을 단순화
import { MATERIALS, isBarrier, isSupport } from '../data/materials.js';
import { World } from '../engine/world.js';

const H4 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const N6 = [...H4, [0, 1, 0], [0, -1, 0]];

// 평가 항목: key, 이름, 분류, 실적
export const HOUSE_CRITERIA = [
  { key: 'h_found', name: '바닥·기초 (9칸 이상)', group: '구조', pts: 10 },
  { key: 'h_enclosed', name: '벽으로 둘러싸인 실내', group: '구조', pts: 30 },
  { key: 'h_roof', name: '지붕 재료로 덮인 지붕', group: '구조', pts: 20 },
  { key: 'h_nofloat', name: '공중에 뜬 블록 없음', group: '구조', pts: 15 },
  { key: 'h_door', name: '바깥으로 통하는 출입문', group: '거주성', pts: 20 },
  { key: 'h_house', name: '주택 성립 (실내+출입문+잠자리)', group: '거주성', pts: 50 },
  { key: 'h_area10', name: '바닥 면적 10㎡ 이상', group: '거주성', pts: 20 },
  { key: 'h_area20', name: '바닥 면적 20㎡ 이상', group: '거주성', pts: 30 },
  { key: 'h_area40', name: '바닥 면적 40㎡ 이상', group: '거주성', pts: 40 },
  { key: 'h_height', name: '천장 높이 2m 이상', group: '거주성', pts: 20 },
  { key: 'h_rooms2', name: '공간 2개 이상 (방 나누기)', group: '거주성', pts: 30 },
  { key: 'h_floors2', name: '2층 구조', group: '거주성', pts: 50 },
  { key: 'h_light', name: '채광: 창 면적 ≥ 바닥 면적의 1/10', group: '채광·환기', pts: 30 },
  { key: 'h_vent', name: '환기: 모든 공간에 여닫는 창이나 문', group: '채광·환기', pts: 15 },
  { key: 'h_sleep', name: '잠자리 (이불·침대)', group: '기능', pts: 15 },
  { key: 'h_cook', name: '주방 (화덕·조리대)', group: '기능', pts: 20 },
  { key: 'h_store', name: '수납 (선반·궤짝·옷장 등)', group: '기능', pts: 15 },
  { key: 'h_dine', name: '식사 공간 (식탁·좌식 상)', group: '기능', pts: 15 },
  { key: 'h_wash', name: '욕실 설비', group: '기능', pts: 25 },
  { key: 'h_lamp', name: '실내 조명', group: '기능', pts: 10 },
  { key: 'h_decor', name: '장식 3개 이상', group: '기능', pts: 20 },
  { key: 'h_flow', name: '동선: 문에서 모든 공간·가구에 닿음', group: '동선', pts: 25 },
];

export function evaluateHouse(world) {
  const { x: X, y: Y, z: Z } = world.size;
  const get = (x, y, z) => world.get(x, y, z);
  const def = (it) => it && MATERIALS[it.m];
  const items = [...world.cells.entries()].map(([k, it]) => { const [x, y, z] = World.parse(k); return { x, y, z, it, d: MATERIALS[it.m] }; });
  const r = { metrics: {}, met: {}, notes: {} };

  // 공사비
  let cost = 0;
  const mats = new Set();
  for (const b of items) { cost += b.d ? b.d.cost : 0; mats.add(b.it.m); }
  r.metrics.cost = cost;
  r.metrics.blocks = items.length;
  r.metrics.materials = mats.size;

  // 바깥 공기 채우기 (경계 한 칸 바깥 포함)
  const outside = new Set();
  const K = (x, y, z) => x + ',' + y + ',' + z;
  const inBox = (x, y, z) => x >= -1 && x <= X && y >= 0 && y <= Y && z >= -1 && z <= Z;
  const barrierAt = (x, y, z) => world.inBounds(x, y, z) && isBarrier(get(x, y, z));
  const stack = [[-1, 0, -1]];
  outside.add(K(-1, 0, -1));
  while (stack.length) {
    const [x, y, z] = stack.pop();
    for (const [dx, dy, dz] of N6) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      if (!inBox(nx, ny, nz)) continue;
      const k = K(nx, ny, nz);
      if (outside.has(k) || barrierAt(nx, ny, nz)) continue;
      outside.add(k);
      stack.push([nx, ny, nz]);
    }
  }
  // 실내 = 격자 안, 막힘 아님, 바깥 아님 (빈 공기가 하나라도 있는 구역만)
  const interior = new Set();
  for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) {
    const k = K(x, y, z);
    if (!outside.has(k) && !barrierAt(x, y, z)) interior.add(k);
  }
  // 공간(방) 나누기
  const roomOf = new Map();
  const rooms = [];
  for (const k of interior) {
    if (roomOf.has(k)) continue;
    const id = rooms.length;
    const cells = [];
    const st = [k];
    roomOf.set(k, id);
    while (st.length) {
      const c = st.pop();
      cells.push(c);
      const [x, y, z] = c.split(',').map(Number);
      for (const [dx, dy, dz] of N6) {
        const nk = K(x + dx, y + dy, z + dz);
        if (interior.has(nk) && !roomOf.has(nk)) { roomOf.set(nk, id); st.push(nk); }
      }
    }
    rooms.push({ cells, standing: [] });
  }
  // 서 있을 수 있는 칸: 실내 + 아래가 받침(또는 땅)
  const standing = new Set();
  for (const k of interior) {
    const [x, y, z] = k.split(',').map(Number);
    // 받침이 바닥판이어야 함 (벽 꼭대기는 제외): 땅, 1층 바닥, 아래가 빈 위층 바닥, 계단
    let below = y === 0;
    if (!below) {
      const b = get(x, y - 1, z);
      const bd = def(b);
      below = isSupport(b) && (y - 1 === 0 || bd.kind === 'stairs' || !isBarrier(get(x, y - 2, z)));
    }
    if (below) standing.add(k);
  }
  // 공간(방): 같은 높이에서 수평으로 이어진 바닥 칸 묶음 (문·벽으로 나뉨)
  const standRoom = new Map();
  const srooms = [];
  for (const k of standing) {
    if (standRoom.has(k)) continue;
    const id = srooms.length;
    const st = [k];
    const cells = [];
    standRoom.set(k, id);
    while (st.length) {
      const c = st.pop();
      cells.push(c);
      const [x, y, z] = c.split(',').map(Number);
      for (const [dx, , dz] of H4) {
        const nk = K(x + dx, y, z + dz);
        if (standing.has(nk) && !standRoom.has(nk)) { standRoom.set(nk, id); st.push(nk); }
      }
    }
    srooms.push({ standing: cells });
  }
  // 실내 칸 → 그 아래 바닥 칸의 공간
  const roomAt = (x, y, z) => {
    for (let yy = y; yy >= 0; yy--) {
      const k = K(x, yy, z);
      if (standing.has(k)) return standRoom.get(k);
      if (!interior.has(k)) return -1;
    }
    return -1;
  };
  void rooms;
  const liveRooms = srooms.filter(rm => rm.standing.length >= 2);
  const area = standing.size;
  r.metrics.area = area;
  r.metrics.rooms = liveRooms.length;

  // 천장 높이
  let tall = 0;
  for (const k of standing) {
    const [x, y, z] = k.split(',').map(Number);
    if (interior.has(K(x, y + 1, z))) tall++;
  }
  r.metrics.heightRatio = area ? tall / area : 0;

  // 층
  const levels = new Map();
  for (const k of standing) { const y = +k.split(',')[1]; levels.set(y, (levels.get(y) || 0) + 1); }
  const lv = [...levels.entries()].filter(([, n]) => n >= 4).map(([y]) => y).sort((a, b) => a - b);
  r.metrics.floors = lv.length ? 1 + lv.filter((y, i) => i > 0 && y - lv[i - 1] >= 2).length : 0;

  // 문·창
  const touches = (b, set) => H4.some(([dx, , dz]) => set.has(K(b.x + dx, b.y, b.z + dz)));
  let doors = 0, light = 0, ventRooms = new Set();
  const entryCells = [];
  for (const b of items) {
    if (!b.d) continue;
    if (b.d.kind === 'door' || b.d.kind === 'window') {
      const inn = H4.map(([dx, , dz]) => K(b.x + dx, b.y, b.z + dz)).filter(k => interior.has(k));
      const out = touches(b, outside);
      if (inn.length && out) {
        if (b.d.kind === 'door') { doors++; entryCells.push(...inn); }
        else light += b.d.light || 0;
        if (b.d.kind === 'door' || b.d.open) inn.forEach(k => { const [ix, iy, iz] = k.split(',').map(Number); ventRooms.add(roomAt(ix, iy, iz)); });
      }
    }
  }
  r.metrics.doors = doors;
  r.metrics.lightArea = Math.round(light * 10) / 10;
  r.metrics.lightRatio = area ? light / area : 0;

  // 가구 기능
  const funcs = {};
  let decor = 0;
  const furniture = [];
  for (const b of items) {
    if (!b.d || !b.d.func) continue;
    if (!interior.has(K(b.x, b.y, b.z))) continue;
    funcs[b.d.func] = (funcs[b.d.func] || 0) + 1;
    if (b.d.func === 'decor') decor++;
    furniture.push(b);
  }
  r.metrics.funcs = funcs;
  r.metrics.bedrooms = (funcs.sleep || 0);

  // 동선
  const blocking = (k) => { const it = world.cells.get(k); const d = def(it); return d && d.kind === 'furniture' && !d.walk; };
  const kindAt = (x, y, z) => { const d = def(get(x, y, z)); return d ? d.kind : null; };
  const walkable = (x, y, z) => {
    const k = K(x, y, z);
    if (kindAt(x, y, z) === 'door') return true; // 실내 문은 지나갈 수 있음
    if (!interior.has(k) || blocking(k)) return false;
    return standing.has(k) || kindAt(x, y, z) === 'ladder';
  };
  const reach = new Set();
  const q = [];
  for (const k of entryCells) { const [x, y, z] = k.split(',').map(Number); if (walkable(x, y, z) && !reach.has(k)) { reach.add(k); q.push([x, y, z]); } }
  while (q.length) {
    const [x, y, z] = q.shift();
    const push = (a, b, c) => { const k = K(a, b, c); if (!reach.has(k) && walkable(a, b, c)) { reach.add(k); q.push([a, b, c]); } };
    for (const [dx, , dz] of H4) {
      push(x + dx, y, z + dz);
      if (kindAt(x + dx, y, z + dz) === 'stairs') push(x + dx, y + 1, z + dz);
      if (kindAt(x, y - 1, z) === 'stairs') push(x + dx, y - 1, z + dz);
    }
    if (kindAt(x, y, z) === 'ladder') push(x, y + 1, z);
    if (kindAt(x, y - 1, z) === 'ladder') push(x, y - 1, z);
  }
  let walkTotal = 0;
  for (const k of standing) { const [x, y, z] = k.split(',').map(Number); if (walkable(x, y, z)) walkTotal++; }
  const walkReached = [...reach].filter(k => standing.has(k)).length;
  const furnUnreached = furniture.filter(b => {
    if (MATERIALS[b.it.m].walk) return !reach.has(K(b.x, b.y, b.z));
    return !H4.some(([dx, , dz]) => reach.has(K(b.x + dx, b.y, b.z + dz)));
  }).length;
  r.metrics.unreached = walkTotal - walkReached;
  r.metrics.furnUnreached = furnUnreached;

  // 뜬 블록
  const grounded = new Set();
  const gq = [];
  for (const b of items) if (b.y === 0) { const k = K(b.x, 0, b.z); grounded.add(k); gq.push([b.x, 0, b.z]); }
  while (gq.length) {
    const [x, y, z] = gq.pop();
    for (const [dx, dy, dz] of N6) {
      const k = K(x + dx, y + dy, z + dz);
      if (!grounded.has(k) && world.cells.has(k)) { grounded.add(k); gq.push([x + dx, y + dy, z + dz]); }
    }
  }
  r.metrics.floating = items.length - grounded.size;

  // 지붕: 실내 칸 위 기둥의 가장 높은 블록이 지붕 재료인지
  const cols = new Set();
  for (const k of standing) { const [x, , z] = k.split(',').map(Number); cols.add(x + ',' + z); }
  let roofed = 0;
  for (const c of cols) {
    const [x, z] = c.split(',').map(Number);
    for (let y = Y - 1; y >= 0; y--) { const it = get(x, y, z); if (it) { if (def(it) && def(it).roof) roofed++; break; } }
  }
  r.metrics.roofRatio = cols.size ? roofed / cols.size : 0;
  const foundation = items.filter(b => b.y === 0 && b.d && (b.d.kind === 'block') && b.it.s !== 'pillar').length;

  const has = (f) => (funcs[f] || 0) > 0;
  const M = r.met;
  M.h_found = foundation >= 9;
  M.h_enclosed = area >= 2;
  M.h_roof = area >= 2 && r.metrics.roofRatio >= 0.6;
  M.h_nofloat = items.length >= 20 && r.metrics.floating === 0;
  M.h_door = doors > 0 && area >= 2;
  M.h_house = M.h_enclosed && M.h_door && has('sleep');
  M.h_area10 = area >= 10;
  M.h_area20 = area >= 20;
  M.h_area40 = area >= 40;
  M.h_height = area >= 2 && r.metrics.heightRatio >= 0.9;
  M.h_rooms2 = liveRooms.length >= 2;
  M.h_floors2 = r.metrics.floors >= 2;
  M.h_light = area >= 2 && light >= area * 0.1 - 1e-9;
  M.h_vent = liveRooms.length > 0 && liveRooms.every(rm => ventRooms.has(srooms.indexOf(rm)));
  M.h_sleep = has('sleep');
  M.h_cook = has('cook');
  M.h_store = has('store');
  M.h_dine = has('dine');
  M.h_wash = has('wash');
  M.h_lamp = has('light');
  M.h_decor = decor >= 3;
  M.h_flow = doors > 0 && walkTotal > 0 && r.metrics.unreached === 0 && furnUnreached === 0;

  // 구체적 제안
  const N = r.notes;
  N.h_found = `바닥에 블록을 ${Math.max(0, 9 - foundation)}칸 더 깔아 기초를 만드세요.`;
  N.h_enclosed = '바닥 둘레에 벽을 2칸 높이로 빈틈없이 세우세요. 벽돌·판자 등 정블록이 벽이 됩니다.';
  N.h_roof = area < 2 ? '먼저 벽으로 둘러싼 실내를 만드세요.' : `지붕 재료(초가·너와·기와)로 덮인 비율이 ${Math.round(r.metrics.roofRatio * 100)}%입니다. 60% 이상 덮으세요.`;
  N.h_nofloat = items.length < 20 ? '블록 20개 이상 지으면 구조 검사를 합니다.' : `땅이나 다른 블록에 닿지 않은 블록이 ${r.metrics.floating}개 있습니다.`;
  N.h_door = '벽 한 칸을 나무 문으로 바꾸세요. 문은 바깥과 실내 사이에 있어야 합니다.';
  N.h_house = '실내, 출입문, 잠자리(이불·침대)가 모두 있으면 주택이 됩니다.';
  N.h_area10 = `현재 바닥 면적 ${area}㎡ (1칸 = 1㎡).`;
  N.h_area20 = `현재 ${area}㎡ → 20㎡까지 ${Math.max(0, 20 - area)}㎡ 더 필요합니다.`;
  N.h_area40 = `현재 ${area}㎡ → 40㎡까지 ${Math.max(0, 40 - area)}㎡ 더 필요합니다.`;
  N.h_height = '벽을 바닥 위로 2칸 이상 올리고 그 위에 지붕을 얹으세요.';
  N.h_rooms2 = '실내에 벽을 세우고 미닫이문이나 나무 문으로 공간을 나누세요.';
  N.h_floors2 = '천장 위에 바닥을 깔고 계단이나 사다리로 연결해 2층을 만드세요.';
  const needLight = Math.max(0, area * 0.1 - light);
  N.h_light = area < 2 ? '실내를 먼저 만드세요.' : `창 면적이 ${r.metrics.lightArea}, 필요 ${Math.round(area * 0.1 * 10) / 10}. 유리창 ${Math.ceil(needLight)}칸(또는 창호지 창 ${Math.ceil(needLight / 0.6)}칸)을 더 내면 기준을 충족합니다.`;
  N.h_vent = '창이나 문이 없는 공간이 있습니다. 여닫을 수 있는 창(덧창·창호지·유리창)을 다세요.';
  N.h_sleep = '이불(요)이나 침대를 실내에 놓으세요.';
  N.h_cook = '화덕이나 조리대를 실내에 놓으세요.';
  N.h_store = '선반·궤짝·옷장·찬장 중 하나를 놓으세요.';
  N.h_dine = '식탁이나 좌식 상을 놓으세요.';
  N.h_wash = '세면대·욕조·변기를 놓아 욕실을 만드세요.';
  N.h_lamp = '등잔이나 촛대 같은 조명을 놓으세요.';
  N.h_decor = `장식(화분·러그·액자 등)이 ${decor}개입니다. 3개 이상 놓으세요.`;
  N.h_flow = doors === 0 ? '출입문이 있어야 동선을 검사합니다.' : `문에서 닿지 않는 바닥 ${r.metrics.unreached}칸, 손이 닿지 않는 가구 ${furnUnreached}개. 가구 배치를 바꾸거나 문·계단을 추가하세요.`;

  r.capacity = Math.max(funcs.sleep ? funcs.sleep * 2 : 0, M.h_house ? 2 : 0);
  return r;
}
