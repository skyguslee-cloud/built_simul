// 내장 가이드: 키워드 → 설계도 추천·짓는 방법 안내 (인터넷 없이 동작)
import { MATERIALS } from './materials.js';

export const GUIDES = [
  { bp: 'hut', keys: ['오두막', '작은', '처음', '초보', '쉬운', '간단', '통나무', '캠프', '집'] },
  { bp: 'choga', keys: ['초가', '전통', '시골', '옛날', '흙집', '방두', '부엌', '두칸'] },
  { bp: 'bright', keys: ['창', '창문', '밝은', '햇빛', '채광', '벽돌', '유리'] },
  { bp: 'twostory', keys: ['2층', '이층', '두층', '계단', '큰집', '넓은', '복층', '목조'] },
  { bp: 'giwa', keys: ['기와', '한옥', '온돌', '미닫이', '창호', '전통'] },
  { bp: 'shed', keys: ['창고', '헛간', '수납', '보관'] },
];

export const TIPS = [
  { keys: ['벽', '세우', '둘러'], title: '벽 세우기', text: '바닥 둘레를 따라 정블록을 2칸 높이로 빈틈없이 쌓으면 벽이 됩니다. 모서리를 빠뜨리지 마세요. 각목(기둥)은 벽으로 치지 않습니다.' },
  { keys: ['지붕', '박공', '경사', '용마루'], title: '지붕 얹기', text: '지붕 재료를 고르고 모양을 "경사"로 바꾸세요. 벽 바로 위 가장자리부터 한 층씩 안쪽으로 올라가며 놓고, R키(또는 회전 버튼)로 높은 쪽이 가운데를 향하게 돌립니다. 가운데 줄은 "용마루" 모양으로 마무리합니다. 양 끝 삼각형 부분(박공)은 벽 재료로 막습니다.' },
  { keys: ['문', '출입', '현관'], title: '문 달기', text: '벽 한 칸(바닥 바로 위)을 지우고 나무 문을 놓습니다. 문은 실내와 바깥 사이에 있어야 출입문으로 인정됩니다. 실내 칸막이에는 미닫이문이 어울립니다.' },
  { keys: ['창', '창문', '채광', '환기', '밝'], title: '채광과 환기', text: '창 면적이 바닥 면적의 1/10 이상이면 채광 기준을 충족합니다. 유리창은 1칸에 1, 창호지 창 0.6, 덧창 0.3으로 계산합니다. 모든 공간에 여닫는 창이나 문이 하나씩은 있어야 환기가 됩니다.' },
  { keys: ['2층', '이층', '계단', '사다리', '다락'], title: '2층 만들기', text: '1층 벽 위(높이 3)에 바닥을 한 층 깔고, 한쪽에 구멍을 내어 계단(실적 80)이나 사다리를 놓습니다. 계단은 한 칸씩 올라가며 대각선으로 이어지게 놓아야 동선 검사를 통과합니다.' },
  { keys: ['방', '나누', '칸막이', '공간'], title: '공간 나누기', text: '실내에 벽을 세워 방을 나누고, 그 벽에 미닫이문이나 나무 문을 답니다. 문으로 구분된 실내 공간은 각각 하나의 방으로 계산됩니다.' },
  { keys: ['인테리어', '가구', '꾸미', '장식'], title: '인테리어', text: '침실(이불·침대), 주방(화덕·조리대), 수납(선반·궤짝), 식사(식탁·좌식 상), 조명, 장식 3개를 갖추면 기능 항목을 모두 충족합니다. 가구 앞에는 사람이 설 수 있는 빈칸을 남겨 두세요.' },
  { keys: ['욕실', '화장실', '세면', '욕조'], title: '욕실', text: '세면대·욕조·변기는 실적 180부터 쓸 수 있습니다. 작은 방 하나를 미닫이문으로 나누어 욕실로 쓰면 좋습니다.' },
  { keys: ['색', '칠', '페인트'], title: '칠하기', text: '실적 100부터 칠하기 도구가 열립니다. 판자·회벽·마루·타일·다듬은 돌·함석에 12가지 색을 입힐 수 있습니다.' },
  { keys: ['동네', '마을', '배치'], title: '작은 동네', text: '실적이 350을 넘으면 작은 동네 단계가 열립니다. 직접 지은 집을 "동네용 설계도로 저장"하면 동네에 통째로 배치할 수 있습니다.' },
  { keys: ['농장', '논', '밭', '식량', '농사'], title: '식량 자급', text: '동네에서는 주민 1명당 식량 1이 필요합니다. 논은 6, 밭·축사는 4, 과수원·선착장은 3, 닭장·어업 창고는 2를 만듭니다.', town: true },
  { keys: ['우물', '물', '물탱크'], title: '물 공급', text: '주택은 우물 반경 10칸(물탱크는 14칸) 안에 있어야 물을 쓸 수 있습니다. 주택 여러 채의 가운데쯤에 우물을 놓으세요.', town: true },
  { keys: ['길', '도로', '연결'], title: '길 잇기', text: '길·물길 메뉴의 흙길로 건물 바로 옆 칸을 이어 주세요. 모든 건물이 하나로 이어진 길에 닿아야 도로 연결 기준을 충족합니다.', town: true },
];

function norm(s) { return (s || '').toLowerCase().replace(/\s+/g, ''); }

export function searchGuides(text, blueprints) {
  const q = norm(text);
  if (!q) return { blueprints: [], tips: [] };
  const bps = [];
  for (const g of GUIDES) {
    const bp = blueprints.find(b => b.id === g.bp);
    if (!bp) continue;
    let score = 0;
    for (const k of g.keys) if (q.includes(norm(k))) score += k.length;
    if (q.includes(norm(bp.name))) score += 10;
    if (score > 0) bps.push({ bp, score });
  }
  bps.sort((a, b) => b.score - a.score);
  const tips = [];
  for (const t of TIPS) {
    let score = 0;
    for (const k of t.keys) if (q.includes(norm(k))) score += k.length;
    if (score > 0) tips.push({ ...t, score });
  }
  tips.sort((a, b) => b.score - a.score);
  return { blueprints: bps.map(b => b.bp), tips: tips.slice(0, 3) };
}

// 설계도 → 시공 단계 (기초 → 층별 벽·문·창 → 지붕 → 가구)
export function guideSteps(blocks) {
  const cat = (m) => MATERIALS[m];
  const furn = [], roof = [], base = [], levels = new Map();
  for (const b of blocks) {
    const d = cat(b[3]);
    if (!d) continue;
    if (d.kind === 'furniture' || d.kind === 'plant') furn.push(b);
    else if (d.roof) roof.push(b);
    else if (b[1] === 0) base.push(b);
    else { if (!levels.has(b[1])) levels.set(b[1], []); levels.get(b[1]).push(b); }
  }
  const steps = [];
  const summary = (list) => {
    const c = {};
    for (const b of list) c[b[3]] = (c[b[3]] || 0) + 1;
    return Object.entries(c).map(([m, n]) => `${MATERIALS[m].name} ${n}개`).join(', ');
  };
  if (base.length) steps.push({ title: '기초·바닥 깔기', text: `땅 위 첫 층에 ${summary(base)}을(를) 표시된 자리에 놓으세요.`, blocks: base });
  for (const y of [...levels.keys()].sort((a, b) => a - b)) {
    const l = levels.get(y);
    const hasOpen = l.some(b => ['door', 'window'].includes(cat(b[3]).kind));
    const hasStairs = l.some(b => ['stairs', 'ladder'].includes(cat(b[3]).kind));
    let title = `높이 ${y} · 벽 쌓기`;
    if (l.every(b => cat(b[3]).kind === 'block') && l.length > 12 && !hasOpen) title = `높이 ${y} · 바닥(위층) 또는 벽`;
    if (hasOpen) title = `높이 ${y} · 벽과 문·창`;
    if (hasStairs) title += '·계단';
    steps.push({ title, text: `${summary(l)}. 문과 창은 벽 방향에 맞춰 자동으로 돌아갑니다.`, blocks: l });
  }
  if (roof.length) steps.push({ title: '지붕 얹기', text: `${summary(roof)}. 표시된 칸에 놓으면 경사 모양과 방향이 자동으로 맞춰집니다.`, blocks: roof });
  if (furn.length) steps.push({ title: '인테리어', text: `${summary(furn)}을(를) 실내에 배치하세요.`, blocks: furn });
  return steps;
}
