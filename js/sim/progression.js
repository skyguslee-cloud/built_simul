// 실적 누적, 재료·단계 개방, 다음 과제 제안
import { MATERIALS, PAINT_PTS } from '../data/materials.js';
import { HOUSE_CRITERIA } from './evaluate.js';
import { TOWN_CRITERIA } from './town.js';

export const STAGES = [
  { id: 'house', name: '1단계 · 주택', desc: '집 한 채를 짓고 인테리어합니다. 1차 산업 시대의 살림집.', pts: 0, size: { x: 16, y: 12, z: 16 } },
  { id: 'town', name: '2단계 · 작은 동네', desc: '완성된 집과 농장·우물·길을 배치해 1차 산업 동네를 꾸립니다.', pts: 350, size: { x: 64, y: 20, z: 64 } },
  { id: 'village', name: '3단계 · 마을 (2차 산업)', desc: '방앗간·공방·작은 공장, 전기와 포장도로. 다음 버전에서 열립니다.', pts: 1500, future: true },
  { id: 'city', name: '4단계 · 도시 (3차 산업)', desc: '상가·학교·병원, 상하수도와 대중교통. 다음 버전에서 열립니다.', pts: 3000, future: true },
];

export const FIRST_USE_PTS = 3;

export function newProfile() {
  return { points: 0, earned: {}, used: {}, customBps: [], introSeen: false, created: Date.now() };
}

export function isStageOpen(profile, stageId, free) {
  const s = STAGES.find(s => s.id === stageId);
  if (!s || s.future) return false;
  return free || profile.points >= s.pts;
}

export function isMaterialOpen(profile, m, free) {
  const d = MATERIALS[m];
  return free || !d || profile.points >= (d.pts || 0);
}
export function isPaintOpen(profile, free) { return free || profile.points >= PAINT_PTS; }

// 평가 결과로 새로 충족한 항목에 실적 지급. 반환: [{name, pts}]
export function award(profile, evalResult, criteria, matsUsed) {
  const gained = [];
  for (const c of criteria) {
    if (evalResult.met[c.key] && !profile.earned[c.key]) {
      profile.earned[c.key] = Date.now();
      profile.points += c.pts;
      gained.push({ name: c.name, pts: c.pts });
    }
  }
  for (const m of matsUsed) {
    if (!profile.used[m] && MATERIALS[m]) {
      profile.used[m] = Date.now();
      profile.points += FIRST_USE_PTS;
      gained.push({ name: `새 재료 사용: ${MATERIALS[m].name}`, pts: FIRST_USE_PTS, quiet: true });
    }
  }
  return gained;
}

export function awardOnce(profile, key, name, pts) {
  if (profile.earned[key]) return null;
  profile.earned[key] = Date.now();
  profile.points += pts;
  return { name, pts };
}

// 다음에 해 볼 것: 아직 충족 안 된 항목 중 앞쪽 3개 (이미 받은 실적 여부와 무관하게 현재 상태 기준)
export function nextTasks(evalResult, stage) {
  const crit = stage === 'town' ? TOWN_CRITERIA : HOUSE_CRITERIA;
  return crit.filter(c => !evalResult.met[c.key]).slice(0, 3).map(c => ({ ...c, note: evalResult.notes[c.key] }));
}

export function nextUnlocks(profile) {
  const out = [];
  for (const d of Object.values(MATERIALS)) if ((d.pts || 0) > profile.points) out.push({ name: d.name, pts: d.pts });
  if (profile.points < PAINT_PTS) out.push({ name: '칠하기', pts: PAINT_PTS });
  for (const s of STAGES) if (s.pts > profile.points && !s.future) out.push({ name: s.name, pts: s.pts });
  return out.sort((a, b) => a.pts - b.pts).slice(0, 3);
}

export function totalCriteriaPts(stage) {
  return (stage === 'town' ? TOWN_CRITERIA : HOUSE_CRITERIA).reduce((s, c) => s + c.pts, 0);
}
