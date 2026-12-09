// 동네 평가: 인구, 식량 자급률, 물 접근성, 도로 연결성, 토지 이용
import { MATERIALS } from '../data/materials.js';
import { World } from '../engine/world.js';

export const TOWN_CRITERIA = [
  { key: 't_house1', name: '첫 주택 배치', group: '인구', pts: 20 },
  { key: 't_house3', name: '주택 3채 이상', group: '인구', pts: 30 },
  { key: 't_house6', name: '주택 6채 이상', group: '인구', pts: 40 },
  { key: 't_food', name: '식량 자급률 100% 이상', group: '산업', pts: 50 },
  { key: 't_ind3', name: '1차 산업 3종 이상 (농업·축산·임업·수산)', group: '산업', pts: 40 },
  { key: 't_store', name: '수확물 저장 시설 (곡식 창고·정미소)', group: '산업', pts: 20 },
  { key: 't_water', name: '모든 주택이 우물·물탱크 반경 안', group: '기반 시설', pts: 40 },
  { key: 't_road', name: '모든 건물이 하나의 길로 연결', group: '기반 시설', pts: 40 },
  { key: 't_public', name: '공공 공간 (마을회관·정자·공터)', group: '공공', pts: 30 },
];

export function evaluateTown(world, facilityDef) {
  const r = { metrics: {}, met: {}, notes: {} };
  const bld = [];
  for (const [g, v] of world.groups) {
    const f = facilityDef(v.type);
    if (!f) continue;
    bld.push({ g, ...v, f, cells: [] });
  }
  const byG = new Map(bld.map(b => [b.g, b]));
  const roads = new Set();
  let cost = 0;
  for (const [k, it] of world.cells) {
    const d = MATERIALS[it.m];
    cost += d ? d.cost : 0;
    const [x, y, z] = World.parse(k);
    if (it.g && byG.has(it.g)) { if (y === 0) byG.get(it.g).cells.push([x, z]); }
    else if (d && d.kind === 'road' && y === 0) roads.add(x + ',' + z);
  }
  r.metrics.cost = cost;
  // 발자국 + 중심
  for (const b of bld) {
    if (!b.cells.length) b.cells.push([b.x, b.z]);
    const xs = b.cells.map(c => c[0]), zs = b.cells.map(c => c[1]);
    b.cx = (Math.min(...xs) + Math.max(...xs)) / 2; b.cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  }
  const houses = bld.filter(b => b.f.cat === 'house' || b.f.cat === 'custom');
  const pop = houses.reduce((s, b) => s + (b.f.capacity || 0), 0);
  const food = bld.reduce((s, b) => s + (b.f.food || 0), 0);
  // 낱개 텃밭도 조금씩 식량
  let garden = 0;
  for (const [, it] of world.cells) if (!it.g && it.m === 'garden') garden += 0.5;
  const foodTotal = food + garden;
  r.metrics.population = pop;
  r.metrics.houses = houses.length;
  r.metrics.food = Math.round(foodTotal * 10) / 10;
  r.metrics.foodRatio = pop ? foodTotal / pop : 0;
  // 물
  const wells = bld.filter(b => b.f.cat === 'water');
  const covered = houses.filter(h => wells.some(w => Math.hypot(w.cx - h.cx, w.cz - h.cz) <= (w.f.radius || 10)));
  r.metrics.waterCoverage = houses.length ? covered.length / houses.length : 0;
  // 길
  const adj = (b) => {
    const s = new Set();
    for (const [x, z] of b.cells) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (x + dx) + ',' + (z + dz);
      if (roads.has(k)) s.add(k);
    }
    return s;
  };
  const comp = new Map();
  let nc = 0;
  for (const k of roads) {
    if (comp.has(k)) continue;
    const st = [k]; comp.set(k, nc);
    while (st.length) {
      const [x, z] = st.pop().split(',').map(Number);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = (x + dx) + ',' + (z + dz);
        if (roads.has(nk) && !comp.has(nk)) { comp.set(nk, nc); st.push(nk); }
      }
    }
    nc++;
  }
  const linked = bld.map(b => new Set([...adj(b)].map(k => comp.get(k))));
  const onRoad = linked.filter(s => s.size > 0).length;
  const counts = new Map();
  for (const s of linked) for (const c of s) counts.set(c, (counts.get(c) || 0) + 1);
  const main = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const onMain = main ? linked.filter(s => s.has(main[0])).length : 0;
  r.metrics.roadAccess = bld.length ? onRoad / bld.length : 0;
  r.metrics.roadCells = roads.size;
  // 토지 이용
  let used = 0;
  for (const b of bld) used += b.cells.length;
  r.metrics.landUse = used / (world.size.x * world.size.z);
  r.metrics.buildings = bld.length;
  const inds = new Set(bld.map(b => b.f.cat).filter(c => ['farm', 'livestock', 'forest', 'fish'].includes(c)));
  r.metrics.industries = inds.size;

  const M = r.met;
  M.t_house1 = houses.length >= 1;
  M.t_house3 = houses.length >= 3;
  M.t_house6 = houses.length >= 6;
  M.t_food = pop > 0 && r.metrics.foodRatio >= 1;
  M.t_ind3 = inds.size >= 3;
  M.t_store = bld.some(b => b.f.cat === 'storage') && foodTotal > 0;
  M.t_water = houses.length > 0 && covered.length === houses.length;
  M.t_road = bld.length >= 2 && onMain === bld.length;
  M.t_public = bld.some(b => b.f.cat === 'public');

  const N = r.notes;
  N.t_house1 = '건물 메뉴의 "주택"이나 "내가 지은 집"에서 집을 골라 땅에 놓으세요.';
  N.t_house3 = `주택 ${houses.length}채 → 3채까지 ${Math.max(0, 3 - houses.length)}채 더.`;
  N.t_house6 = `주택 ${houses.length}채 → 6채까지 ${Math.max(0, 6 - houses.length)}채 더.`;
  const need = Math.max(0, pop - foodTotal);
  N.t_food = pop === 0 ? '주택을 먼저 놓으세요.' : `인구 ${pop}명, 식량 ${r.metrics.food}. 식량이 ${Math.round(need * 10) / 10} 부족합니다. 논(6)·밭(4)·축사(4) 등을 추가하세요.`;
  N.t_ind3 = `현재 ${inds.size}종. 농업·축산·임업·수산 시설을 고루 놓으세요.`;
  N.t_store = '곡식 창고나 정미소를 놓아 수확물을 저장하세요.';
  N.t_water = houses.length === 0 ? '주택을 먼저 놓으세요.' : `물을 쓸 수 없는 주택 ${houses.length - covered.length}채. 우물(반경 10칸)을 가까이 놓으세요.`;
  N.t_road = bld.length < 2 ? '건물을 2개 이상 놓으세요.' : `길에 닿지 않았거나 다른 길에 떨어진 건물 ${bld.length - onMain}개. 길·물길 메뉴의 흙길로 건물 앞을 이어 주세요.`;
  N.t_public = '공공 메뉴에서 정자나 공터를 놓으세요.';
  return r;
}
