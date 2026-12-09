// 재료·가구·조경·길 정의
// kind: block | door | window | ladder | stairs | rail | furniture | plant | water | road
// pts: 필요 실적(누적). 0이면 처음부터 사용 가능.

export const SHAPES = {
  cube: '정블록', slab: '반블록', stair: '계단형', pillar: '기둥',
  slope: '경사', ridge: '용마루', flat: '얇은 판',
};

const STRUCT = ['cube', 'slab', 'stair', 'pillar'];
const ROOF = ['slope', 'ridge', 'slab', 'cube'];
const FLOOR = ['flat', 'slab', 'cube'];

export const CATEGORIES = [
  { id: 'ground', name: '기초·땅' },
  { id: 'wood', name: '목재' },
  { id: 'stone', name: '석재' },
  { id: 'wall', name: '흙·벽' },
  { id: 'roof', name: '지붕' },
  { id: 'floor', name: '바닥 마감' },
  { id: 'opening', name: '문·창' },
  { id: 'move', name: '계단·이동' },
  { id: 'bedroom', name: '침실' },
  { id: 'kitchen', name: '주방' },
  { id: 'living', name: '식사·거실' },
  { id: 'storage', name: '수납' },
  { id: 'bath', name: '욕실' },
  { id: 'lighting', name: '조명' },
  { id: 'decor', name: '장식' },
  { id: 'landscape', name: '조경' },
  { id: 'road', name: '길·물길', town: true },
];

const list = [
  // 기초·땅
  { id: 'dirt', name: '흙', cat: 'ground', color: '#8a6a48', cost: 1, pts: 0, pattern: 'noise', shapes: STRUCT },
  { id: 'packed', name: '다진 흙', cat: 'ground', color: '#9b7b55', cost: 2, pts: 0, pattern: 'speckle', shapes: STRUCT },
  { id: 'gravel', name: '자갈', cat: 'ground', color: '#9a9590', cost: 2, pts: 0, pattern: 'speckle', shapes: STRUCT },
  { id: 'fieldstone', name: '막돌', cat: 'ground', color: '#8c8c86', cost: 4, pts: 0, pattern: 'stones', shapes: STRUCT },
  // 목재
  { id: 'plank', name: '판자', cat: 'wood', color: '#b88a55', cost: 3, pts: 0, pattern: 'planks', shapes: STRUCT, paint: true },
  { id: 'log', name: '통나무', cat: 'wood', color: '#8b5e34', cost: 4, pts: 0, pattern: 'logs', shapes: STRUCT },
  { id: 'beam', name: '각목', cat: 'wood', color: '#a0703f', cost: 4, pts: 0, pattern: 'grain', shapes: ['pillar', 'cube', 'slab'] },
  { id: 'plank_dark', name: '짙은 판자', cat: 'wood', color: '#6e4a2c', cost: 3, pts: 40, pattern: 'planks', shapes: STRUCT, paint: true },
  { id: 'plank_light', name: '밝은 판자', cat: 'wood', color: '#d9b98a', cost: 3, pts: 40, pattern: 'planks', shapes: STRUCT, paint: true },
  // 석재
  { id: 'cutstone', name: '다듬은 돌', cat: 'stone', color: '#a9a8a2', cost: 5, pts: 0, pattern: 'blocks', shapes: STRUCT, paint: true },
  { id: 'wallstone', name: '돌담용 돌', cat: 'stone', color: '#7f7d76', cost: 4, pts: 30, pattern: 'stones', shapes: STRUCT },
  // 흙·벽
  { id: 'mudwall', name: '흙벽', cat: 'wall', color: '#c9a77a', cost: 2, pts: 0, pattern: 'noise', shapes: STRUCT },
  { id: 'brick', name: '벽돌', cat: 'wall', color: '#a5523a', cost: 6, pts: 50, pattern: 'bricks', shapes: STRUCT },
  { id: 'plaster', name: '회벽 마감', cat: 'wall', color: '#ece6da', cost: 4, pts: 120, pattern: 'smooth', shapes: STRUCT, paint: true },
  // 지붕
  { id: 'thatch', name: '초가', cat: 'roof', color: '#c8a85a', cost: 2, pts: 0, pattern: 'thatch', shapes: ROOF, roof: true },
  { id: 'shingle', name: '너와', cat: 'roof', color: '#7a6a58', cost: 4, pts: 70, pattern: 'shingles', shapes: ROOF, roof: true },
  { id: 'giwa', name: '기와', cat: 'roof', color: '#4a5058', cost: 7, pts: 150, pattern: 'tiles', shapes: ROOF, roof: true },
  { id: 'tin', name: '함석', cat: 'roof', color: '#8a98a8', cost: 5, pts: 250, pattern: 'stripes', shapes: ROOF, roof: true, paint: true },
  // 바닥 마감
  { id: 'maru', name: '마루', cat: 'floor', color: '#c79a62', cost: 4, pts: 0, pattern: 'planks', shapes: FLOOR, paint: true },
  { id: 'ondol', name: '온돌 바닥', cat: 'floor', color: '#d8b27a', cost: 6, pts: 140, pattern: 'paper', shapes: FLOOR },
  { id: 'tile', name: '타일', cat: 'floor', color: '#d8d8d0', cost: 6, pts: 200, pattern: 'tilegrid', shapes: FLOOR, paint: true },
  { id: 'carpet', name: '카펫', cat: 'floor', color: '#8a4a4a', cost: 5, pts: 220, pattern: 'noise', shapes: ['flat'], paint: true },
  // 문·창
  { id: 'door', name: '나무 문', cat: 'opening', kind: 'door', color: '#7b5233', cost: 3, pts: 0 },
  { id: 'sliding', name: '미닫이문', cat: 'opening', kind: 'door', color: '#d9c9a3', cost: 4, pts: 110, inner: true },
  { id: 'shutter', name: '나무 덧창', cat: 'opening', kind: 'window', color: '#7b5233', cost: 2, pts: 0, light: 0.3, open: true },
  { id: 'paperwin', name: '창호지 창', cat: 'opening', kind: 'window', color: '#efe6cf', cost: 3, pts: 60, light: 0.6, open: true },
  { id: 'glass', name: '유리창', cat: 'opening', kind: 'window', color: '#a9d4e8', cost: 8, pts: 100, light: 1, open: true },
  { id: 'bigglass', name: '큰 유리창(통창)', cat: 'opening', kind: 'window', color: '#a9d4e8', cost: 14, pts: 260, light: 2.5, open: false },
  // 계단·이동
  { id: 'ladder', name: '사다리', cat: 'move', kind: 'ladder', color: '#9a6b3e', cost: 2, pts: 0 },
  { id: 'stairs', name: '나무 계단', cat: 'move', kind: 'stairs', color: '#a8774a', cost: 3, pts: 80, pattern: 'planks' },
  { id: 'rail', name: '난간', cat: 'move', kind: 'rail', color: '#8b5e34', cost: 2, pts: 80 },
  // 침실
  { id: 'bedroll', name: '이불(요)', cat: 'bedroom', kind: 'furniture', func: 'sleep', cost: 2, pts: 0, walk: true },
  { id: 'bed', name: '침대', cat: 'bedroom', kind: 'furniture', func: 'sleep', cost: 6, pts: 0 },
  { id: 'wardrobe', name: '옷장', cat: 'bedroom', kind: 'furniture', func: 'store', cost: 6, pts: 60 },
  { id: 'nightstand', name: '협탁', cat: 'bedroom', kind: 'furniture', func: 'decor', cost: 3, pts: 100 },
  // 주방
  { id: 'hearth', name: '화덕', cat: 'kitchen', kind: 'furniture', func: 'cook', cost: 5, pts: 0 },
  { id: 'counter', name: '조리대', cat: 'kitchen', kind: 'furniture', func: 'cook', cost: 6, pts: 90 },
  { id: 'cupboard', name: '찬장', cat: 'kitchen', kind: 'furniture', func: 'store', cost: 5, pts: 90 },
  { id: 'waterjar', name: '물항아리', cat: 'kitchen', kind: 'furniture', func: 'water', cost: 2, pts: 0 },
  // 식사·거실
  { id: 'table', name: '식탁', cat: 'living', kind: 'furniture', func: 'dine', cost: 4, pts: 0 },
  { id: 'chair', name: '의자', cat: 'living', kind: 'furniture', func: 'seat', cost: 2, pts: 0 },
  { id: 'lowtable', name: '좌식 상', cat: 'living', kind: 'furniture', func: 'dine', cost: 3, pts: 0 },
  { id: 'cushion', name: '방석', cat: 'living', kind: 'furniture', func: 'seat', cost: 1, pts: 30, walk: true },
  { id: 'sofa', name: '소파', cat: 'living', kind: 'furniture', func: 'seat', cost: 8, pts: 230 },
  // 수납
  { id: 'shelf', name: '선반', cat: 'storage', kind: 'furniture', func: 'store', cost: 3, pts: 0 },
  { id: 'chest', name: '궤짝', cat: 'storage', kind: 'furniture', func: 'store', cost: 3, pts: 0 },
  { id: 'bookcase', name: '책장', cat: 'storage', kind: 'furniture', func: 'store', cost: 5, pts: 130 },
  // 욕실
  { id: 'washbasin', name: '세면대', cat: 'bath', kind: 'furniture', func: 'wash', cost: 6, pts: 180 },
  { id: 'bathtub', name: '욕조', cat: 'bath', kind: 'furniture', func: 'wash', cost: 9, pts: 180 },
  { id: 'toilet', name: '변기', cat: 'bath', kind: 'furniture', func: 'wash', cost: 7, pts: 180 },
  // 조명
  { id: 'oillamp', name: '등잔', cat: 'lighting', kind: 'furniture', func: 'light', cost: 1, pts: 0, glow: true },
  { id: 'candle', name: '촛대', cat: 'lighting', kind: 'furniture', func: 'light', cost: 2, pts: 30, glow: true },
  { id: 'walllamp', name: '벽등', cat: 'lighting', kind: 'furniture', func: 'light', cost: 4, pts: 150, glow: true },
  { id: 'ceilinglamp', name: '천장등', cat: 'lighting', kind: 'furniture', func: 'light', cost: 5, pts: 280, glow: true },
  // 장식
  { id: 'pot', name: '화분', cat: 'decor', kind: 'furniture', func: 'decor', cost: 2, pts: 50 },
  { id: 'rug', name: '러그', cat: 'decor', kind: 'furniture', func: 'decor', cost: 3, pts: 80, walk: true },
  { id: 'frame', name: '액자', cat: 'decor', kind: 'furniture', func: 'decor', cost: 3, pts: 120 },
  { id: 'curtain', name: '커튼', cat: 'decor', kind: 'furniture', func: 'decor', cost: 3, pts: 160 },
  { id: 'clock', name: '시계', cat: 'decor', kind: 'furniture', func: 'decor', cost: 4, pts: 200 },
  // 조경
  { id: 'grass', name: '잔디', cat: 'landscape', color: '#6f9e4c', cost: 1, pts: 0, pattern: 'grass', shapes: ['flat', 'slab', 'cube'] },
  { id: 'sand', name: '모래', cat: 'landscape', color: '#dcc690', cost: 1, pts: 0, pattern: 'speckle', shapes: ['flat', 'slab', 'cube'] },
  { id: 'water', name: '물(연못)', cat: 'landscape', kind: 'water', color: '#4f8fb8', cost: 1, pts: 0, shapes: ['slab', 'cube'] },
  { id: 'tree', name: '활엽수', cat: 'landscape', kind: 'plant', cost: 2, pts: 0 },
  { id: 'pine', name: '소나무', cat: 'landscape', kind: 'plant', cost: 2, pts: 0 },
  { id: 'bush', name: '덤불', cat: 'landscape', kind: 'plant', cost: 1, pts: 0 },
  { id: 'flowerbed', name: '꽃밭', cat: 'landscape', kind: 'plant', cost: 2, pts: 40, walk: true },
  { id: 'garden', name: '텃밭 이랑', cat: 'landscape', kind: 'plant', cost: 2, pts: 80, walk: true, food: 0.5 },
  { id: 'jangdok', name: '장독대', cat: 'landscape', kind: 'furniture', func: 'store', cost: 3, pts: 120 },
  { id: 'hedge', name: '생울타리', cat: 'landscape', color: '#4c7a3a', cost: 2, pts: 80, pattern: 'leaves', shapes: ['cube', 'slab'] },
  { id: 'stepstone', name: '돌 징검다리', cat: 'landscape', kind: 'plant', cost: 2, pts: 120, walk: true },
  { id: 'fence', name: '나무 울타리', cat: 'landscape', kind: 'rail', color: '#9a6b3e', cost: 2, pts: 160 },
  // 길·물길 (동네)
  { id: 'road_dirt', name: '흙길', cat: 'road', kind: 'road', color: '#a5835a', cost: 1, pts: 0, pattern: 'speckle' },
  { id: 'road_gravel', name: '자갈길', cat: 'road', kind: 'road', color: '#b3ada3', cost: 2, pts: 0, pattern: 'speckle' },
  { id: 'road_stone', name: '돌길', cat: 'road', kind: 'road', color: '#8f8e88', cost: 3, pts: 0, pattern: 'blocks' },
  { id: 'bridge', name: '나무다리', cat: 'road', kind: 'road', color: '#8b5e34', cost: 4, pts: 0, pattern: 'planks', bridge: true },
  { id: 'canal', name: '수로', cat: 'road', kind: 'water', color: '#4f8fb8', cost: 2, pts: 0, shapes: ['slab'], canal: true },
];

export const MATERIALS = {};
for (const m of list) {
  m.kind = m.kind || 'block';
  if (!m.shapes) m.shapes = null;
  MATERIALS[m.id] = m;
}
export const MATERIAL_LIST = list;

// 칠하기 팔레트 (12색)
export const PAINT = [
  '#f4f1ea', '#e8d7b0', '#d9a066', '#b5643c', '#8c3b2e', '#5e6b45',
  '#7fa06a', '#5c8aa8', '#3d5a80', '#6b5b95', '#4a4a4a', '#c9c3b8',
];
export const PAINT_PTS = 100;

export function isBarrier(item) {
  if (!item) return false;
  const d = MATERIALS[item.m];
  if (!d) return false;
  if (d.kind === 'door' || d.kind === 'window') return true;
  if (d.kind === 'block') return item.s !== 'pillar' && item.s !== 'flat';
  if (d.kind === 'stairs') return true;
  return false;
}

export function isSupport(item) {
  if (!item) return false;
  const d = MATERIALS[item.m];
  if (!d) return false;
  if (d.kind === 'block') return item.s !== 'pillar' && item.s !== 'flat';
  return d.kind === 'stairs' || d.kind === 'road';
}

export function defaultShape(m) {
  const d = MATERIALS[m];
  if (!d) return 'cube';
  if (d.kind === 'stairs') return 'stair';
  if (d.kind === 'road') return 'flat';
  if (d.shapes) return d.id === 'beam' ? 'pillar' : (d.cat === 'floor' || d.id === 'grass' ? d.shapes[0] : d.shapes[0]);
  return 'item';
}
