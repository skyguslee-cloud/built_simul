// built_simul: 앱 진입점 (메뉴, 편집기, 모드, 평가, 저장)
import { MATERIALS, MATERIAL_LIST, CATEGORIES, SHAPES, PAINT, PAINT_PTS, isBarrier } from './data/materials.js';
import { HOUSE_BLUEPRINTS, FACILITIES, FACILITY_CATS, blueprintSize } from './data/blueprints.js';
import { searchGuides, guideSteps, TIPS } from './data/guides.js';
import { View } from './engine/view.js';
import { World, rotateBlocks } from './engine/world.js';
import { swatchURL } from './engine/textures.js';
import { itemSwatch } from './engine/models.js';
import { evaluateHouse, HOUSE_CRITERIA } from './sim/evaluate.js';
import { evaluateTown, TOWN_CRITERIA } from './sim/town.js';
import { STAGES, newProfile, isStageOpen, isMaterialOpen, isPaintOpen, award, awardOnce, nextTasks, nextUnlocks } from './sim/progression.js';
import { db } from './storage/db.js';
import { exportBackup, readBackupFile, restoreBackup } from './storage/backup.js';
import { saveFile } from './storage/download.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MODE_NAME = { build: '직접 만들기', guide: '가이드', free: '자유롭게 해 보기' };

const S = {
  profile: null,
  projects: [],
  project: null,
  world: null,
  view: null,
  evalRes: null,
  tool: 'place',
  sel: { m: 'plank', s: 'cube', r: 0, building: null },
  paint: 0,
  cat: 'wood',
  guide: null, // { bp, steps, ox, oz, step }
};

// ── 알림 ──
function toast(html, warn = false, ms = 3200) {
  const el = document.createElement('div');
  el.className = 'toast' + (warn ? ' warn' : '');
  el.innerHTML = html;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
}

function dialog(html, onMount) {
  const d = $('#dialog');
  d.querySelector('.dlg').innerHTML = html;
  d.classList.remove('hidden');
  const close = () => d.classList.add('hidden');
  d.onclick = (e) => { if (e.target === d) close(); };
  d.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  if (onMount) onMount(d.querySelector('.dlg'), close);
  return close;
}

// ── 저장 ──
async function saveProfile() { await db.set('profile', S.profile); }
async function saveProjectsIndex() { await db.set('projects', S.projects); }

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveProject, 800);
}
async function saveProject() {
  clearTimeout(saveTimer);
  const p = S.project;
  if (!p || !S.world) return;
  p.updated = Date.now();
  const full = { ...p, world: S.world.toJSON() };
  await db.set('p:' + p.id, full);
  const i = S.projects.findIndex(x => x.id === p.id);
  const meta = { id: p.id, name: p.name, mode: p.mode, stage: p.stage, created: p.created, updated: p.updated, score: p.score || 0 };
  if (i >= 0) S.projects[i] = meta; else S.projects.unshift(meta);
  await saveProjectsIndex();
}

// ── 메뉴 ──
function renderMenu() {
  const P = S.profile;
  $('#menu-points').textContent = P.points;
  const nu = nextUnlocks(P)[0];
  $('#menu-next').textContent = nu ? `다음 개방: ${nu.name} (실적 ${nu.pts})` : '현재 버전의 모든 재료가 열렸습니다';
  $('#stage-list').innerHTML = STAGES.map(s => {
    const open = isStageOpen(P, s.id, false);
    const pct = Math.min(100, s.pts ? (P.points / s.pts) * 100 : 100);
    const st = s.future ? `다음 버전 예정 · 개방 조건: 실적 ${s.pts}` : open ? '열림' : `실적 ${P.points} / ${s.pts} · ${s.pts - P.points} 남음`;
    return `<div class="stage ${open ? '' : 'locked'}"><h3>${s.name}</h3><p>${s.desc}</p><div class="bar"><i style="width:${open ? 100 : pct}%"></i></div><div class="st">${st}</div></div>`;
  }).join('');
  const list = [...S.projects].sort((a, b) => b.updated - a.updated);
  $('#project-list').innerHTML = list.length ? list.map(p => `
    <div class="proj">
      <div class="meta"><b>${esc(p.name)}</b><span>${MODE_NAME[p.mode]} · ${STAGES.find(s => s.id === p.stage)?.name || ''} · 평가 ${p.score || 0}% · ${new Date(p.updated).toLocaleString('ko-KR')}</span></div>
      <button class="btn small primary" data-open="${p.id}">열기</button>
      <button class="btn small" data-rename="${p.id}">이름</button>
      <button class="btn small danger" data-del="${p.id}">삭제</button>
    </div>`).join('') : '<div class="empty">아직 프로젝트가 없습니다. 위에서 방식을 골라 시작하세요.</div>';
  $('#project-list').querySelectorAll('[data-open]').forEach(b => b.onclick = () => openProject(b.dataset.open));
  $('#project-list').querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const p = S.projects.find(x => x.id === b.dataset.del);
    dialog(`<h3>프로젝트 삭제</h3><p>"${esc(p.name)}"을(를) 이 기기에서 지웁니다. 백업해 두지 않았다면 되돌릴 수 없습니다.</p>
      <div class="actions"><button class="btn" data-close>취소</button><button class="btn danger" id="dok">삭제</button></div>`, (el, close) => {
      el.querySelector('#dok').onclick = async () => {
        await db.del('p:' + p.id);
        S.projects = S.projects.filter(x => x.id !== p.id);
        await saveProjectsIndex();
        close(); renderMenu();
      };
    });
  });
  $('#project-list').querySelectorAll('[data-rename]').forEach(b => b.onclick = () => {
    const p = S.projects.find(x => x.id === b.dataset.rename);
    dialog(`<h3>이름 바꾸기</h3><input type="text" id="nm" value="${esc(p.name)}" maxlength="40">
      <div class="actions"><button class="btn" data-close>취소</button><button class="btn primary" id="dok">저장</button></div>`, (el, close) => {
      el.querySelector('#dok').onclick = async () => {
        const name = el.querySelector('#nm').value.trim() || p.name;
        p.name = name;
        const full = await db.get('p:' + p.id);
        if (full) { full.name = name; await db.set('p:' + p.id, full); }
        await saveProjectsIndex();
        close(); renderMenu();
      };
    });
  });
}

function newProjectDialog(mode) {
  const P = S.profile;
  const free = mode === 'free';
  let stage = 'house';
  const opts = STAGES.map(s => {
    const open = isStageOpen(P, s.id, free);
    const why = s.future ? '다음 버전 예정' : open ? s.desc : `실적 ${s.pts} 필요 (현재 ${P.points}). 주택 평가 항목을 채우면 열립니다.`;
    return `<button class="opt ${s.id === 'house' ? 'on' : ''}" data-stage="${s.id}" ${open ? '' : 'disabled'}><b>${s.name}</b><small>${why}</small></button>`;
  }).join('');
  const n = S.projects.filter(p => p.mode === mode).length + 1;
  dialog(`<h3>${MODE_NAME[mode]} · 새 프로젝트</h3>
    <label>단계</label><div class="opts">${opts}</div>
    <label>이름</label><input type="text" id="nm" value="${MODE_NAME[mode]} ${n}" maxlength="40">
    <div class="actions"><button class="btn" data-close>취소</button><button class="btn primary" id="dok">시작</button></div>`, (el, close) => {
    el.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => {
      if (b.disabled) return;
      stage = b.dataset.stage;
      el.querySelectorAll('[data-stage]').forEach(x => x.classList.toggle('on', x === b));
    });
    el.querySelector('#dok').onclick = async () => {
      const st = STAGES.find(s => s.id === stage);
      const p = { id: 'p' + Date.now().toString(36), name: el.querySelector('#nm').value.trim() || MODE_NAME[mode], mode, stage, created: Date.now(), updated: Date.now(), history: [], guide: null, score: 0 };
      const w = new World({ ...st.size });
      await db.set('p:' + p.id, { ...p, world: w.toJSON() });
      S.projects.unshift({ id: p.id, name: p.name, mode, stage, created: p.created, updated: p.updated, score: 0 });
      await saveProjectsIndex();
      close();
      openProject(p.id);
    };
  });
}

// ── 편집기 ──
const isFree = () => S.project && S.project.mode === 'free';

async function openProject(id) {
  const full = await db.get('p:' + id);
  if (!full) { toast('프로젝트를 찾을 수 없습니다.', true); return; }
  const { world, ...meta } = full;
  S.project = meta;
  S.project.history = S.project.history || [];
  S.world = World.fromJSON(world);
  $('#menu').classList.add('hidden');
  $('#editor').classList.remove('hidden');
  if (!S.view) S.view = new View($('#c'));
  S.view.resize();
  S.view.setWorld(S.world);
  $('#layer').max = S.world.size.y;
  $('#layer').value = S.world.size.y;
  S.view.setMaxY(Infinity);
  $('#layer-val').textContent = '전체';
  $('#proj-name').textContent = S.project.name;
  $('#proj-badge').textContent = `${MODE_NAME[S.project.mode]} · ${S.project.stage === 'town' ? '작은 동네' : '주택'}`;
  $('#btn-savebp').classList.toggle('hidden', S.project.stage !== 'house');
  S.tool = 'place';
  S.cat = S.project.stage === 'town' ? 'b:house' : 'wood';
  S.sel = S.project.stage === 'town' ? { m: null, s: 'cube', r: 0, building: 'hut' } : { m: 'plank', s: 'cube', r: 0, building: null };
  S.guide = null;
  if (S.project.guide && S.project.stage === 'house') startGuide(S.project.guide.bp, true);
  renderTools();
  renderPalette();
  $('#report').classList.toggle('hidden', window.innerWidth < 700);
  $('#guide').classList.toggle('hidden', S.project.mode !== 'guide');
  if (S.project.mode === 'guide') { $('#report').classList.add('hidden'); }
  syncPanelButtons();
  renderGuide();
  runEval(true);
  updateTopPoints();
  if (!S.profile.introSeen) showIntro();
}

function showIntro() {
  dialog(`<h3>처음 오셨네요</h3>
    <p><b>조작</b></p>
    <ul>
      <li>PC: 왼쪽 클릭으로 놓기, 오른쪽 클릭이나 Shift+클릭으로 지우기, 드래그로 시점 돌리기, 휠로 확대·축소, R키로 회전</li>
      <li>휴대폰: 탭으로 놓기, 위쪽 도구에서 지우기로 바꾸기, 한 손가락으로 돌리기, 두 손가락으로 확대·이동</li>
    </ul>
    <p><b>어떻게 진행되나요</b></p>
    <ul>
      <li>오른쪽 <b>평가</b> 패널이 구조·거주성·채광·기능·동선을 실시간으로 검사하고, 무엇을 고치면 좋은지 알려 줍니다.</li>
      <li>평가 항목을 처음 충족할 때마다 <b>실적</b>이 쌓이고, 실적에 따라 새 재료와 다음 단계(작은 동네)가 열립니다.</li>
      <li>지우고 다시 지어도 실적은 줄지 않습니다. 마음껏 고쳐 보세요.</li>
    </ul>
    <p>막막하다면 위쪽 <b>가이드</b>에서 "오두막"을 검색해 첫 집을 지어 보세요.</p>
    <div class="actions"><button class="btn primary" id="dok">시작하기</button></div>`, (el, close) => {
    el.querySelector('#dok').onclick = () => { S.profile.introSeen = true; saveProfile(); close(); };
  });
}

async function closeProject() {
  await saveProject();
  if (S.project) {
    const i = S.projects.findIndex(x => x.id === S.project.id);
    if (i >= 0) S.projects[i].score = S.project.score;
    await saveProjectsIndex();
  }
  S.project = null;
  S.world = null;
  S.guide = null;
  $('#editor').classList.add('hidden');
  $('#menu').classList.remove('hidden');
  renderMenu();
}

function updateTopPoints() { $('#top-points').textContent = S.profile.points; }

// ── 도구·팔레트 ──
function guideAllows(m) {
  return S.guide && S.guide.steps.some(st => st.blocks.some(b => b[3] === m));
}
function materialUsable(m) { return isMaterialOpen(S.profile, m, isFree()) || guideAllows(m); }

function renderTools() {
  document.querySelectorAll('[data-tool]').forEach(b => {
    b.classList.toggle('on', b.dataset.tool === S.tool);
    if (b.dataset.tool === 'paint') b.classList.toggle('locked', !isPaintOpen(S.profile, isFree()));
  });
  const d = S.sel.m && MATERIALS[S.sel.m];
  const sel = $('#shape-sel');
  if (d && d.shapes && d.kind !== 'road') {
    sel.classList.remove('hidden');
    sel.innerHTML = d.shapes.map(s => `<option value="${s}" ${s === S.sel.s ? 'selected' : ''}>${SHAPES[s]}</option>`).join('');
  } else sel.classList.add('hidden');
  const pr = $('#paint-row');
  pr.classList.toggle('hidden', S.tool !== 'paint');
  pr.innerHTML = PAINT.map((c, i) => `<button style="background:${c}" class="${i === S.paint ? 'on' : ''}" data-paint="${i}" title="색 ${i + 1}"></button>`).join('');
  pr.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => { S.paint = +b.dataset.paint; renderTools(); });
  renderSelInfo();
}

function renderSelInfo() {
  let t = '';
  if (S.tool === 'erase') t = '지우기: 블록을 누르면 지웁니다' + (S.project?.stage === 'town' ? ' (건물은 통째로)' : '');
  else if (S.tool === 'paint') t = '칠하기: 판자·회벽·마루·타일·돌·함석에 색을 입힙니다';
  else if (S.tool === 'pick') t = '고르기: 놓인 블록을 누르면 같은 재료·모양이 선택됩니다';
  else if (S.sel.building) { const f = facilityDef(S.sel.building); t = f ? `배치: ${f.name} · 회전 ${S.sel.r * 90}°` : ''; }
  else if (S.sel.m) { const d = MATERIALS[S.sel.m]; t = `${d.name}${d.shapes ? ' · ' + SHAPES[S.sel.s] : ''} · 회전 ${S.sel.r * 90}° · 비용 ${d.cost}`; }
  $('#sel-info').textContent = t;
}

function facilityDef(type) {
  const f = FACILITIES.find(f => f.id === type);
  if (f) return f;
  const c = S.profile.customBps.find(b => b.id === type);
  if (c) return { ...c, cat: 'custom' };
  return null;
}

function renderPalette() {
  const town = S.project.stage === 'town';
  const tabs = [];
  if (town) for (const c of FACILITY_CATS) tabs.push({ id: 'b:' + c.id, name: c.name });
  for (const c of CATEGORIES) if (!c.town || town) tabs.push({ id: c.id, name: c.name });
  $('#cat-tabs').innerHTML = tabs.map(t => `<button class="cat ${t.id === S.cat ? 'on' : ''}" data-cat="${t.id}">${t.name}</button>`).join('');
  $('#cat-tabs').querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; renderPalette(); });

  let html = '';
  if (S.cat.startsWith('b:')) {
    const cat = S.cat.slice(2);
    const list = cat === 'custom' ? S.profile.customBps.map(b => ({ ...b, cat: 'custom' })) : FACILITIES.filter(f => f.cat === cat);
    if (!list.length) html = `<div class="empty" style="padding:8px">${cat === 'custom' ? '주택 프로젝트에서 "🏠＋" 버튼으로 집을 동네용 설계도로 저장하면 여기에 나타납니다.' : '항목이 없습니다.'}</div>`;
    for (const f of list) {
      const locked = !isFree() && (f.pts || 0) > S.profile.points;
      const info = f.capacity ? `${f.capacity}명` : f.food ? `식량 ${f.food}` : f.radius ? `반경 ${f.radius}` : `${f.w}×${f.d}`;
      html += `<button class="it ${S.sel.building === f.id ? 'on' : ''} ${locked ? 'locked' : ''}" data-b="${f.id}" title="${esc(f.name)}">
        ${locked ? '<span class="lk">🔒</span>' : ''}<span class="sw" style="background:${facColor(f)}"></span><span class="nm">${esc(f.name)}</span><span class="cs">${locked ? '실적 ' + f.pts : info}</span></button>`;
    }
  } else {
    for (const d of MATERIAL_LIST.filter(d => d.cat === S.cat)) {
      const locked = !materialUsable(d.id);
      const bg = d.color && !['furniture', 'plant', 'door', 'window', 'ladder', 'rail'].includes(d.kind)
        ? `background-image:url(${swatchURL(d.pattern, d.color)})` : `background:${itemSwatch(d.id === 'fence' ? 'fence' : d.id)}`;
      html += `<button class="it ${S.sel.m === d.id && !S.sel.building ? 'on' : ''} ${locked ? 'locked' : ''}" data-m="${d.id}" title="${esc(d.name)}">
        ${locked ? '<span class="lk">🔒</span>' : ''}<span class="sw" style="${bg}"></span><span class="nm">${esc(d.name)}</span><span class="cs">${locked ? '실적 ' + d.pts : '비용 ' + d.cost}</span></button>`;
    }
  }
  $('#items').innerHTML = html;
  $('#items').querySelectorAll('[data-m]').forEach(b => b.onclick = () => selectMaterial(b.dataset.m));
  $('#items').querySelectorAll('[data-b]').forEach(b => b.onclick = () => selectBuilding(b.dataset.b));
}

function facColor(f) {
  const colors = { house: '#b88a55', custom: '#a5523a', farm: '#7fa06a', livestock: '#8b5e34', forest: '#2f5e3a', fish: '#4f8fb8', storage: '#c8a85a', water: '#5c8aa8', public: '#6b5b95' };
  return colors[f.cat] || '#999';
}

function lockMessage(name, pts) {
  const left = pts - S.profile.points;
  const tasks = S.evalRes ? nextTasks(S.evalRes, S.project.stage).slice(0, 1) : [];
  return `🔒 <b>${esc(name)}</b>: 실적 ${pts}에 열립니다 (${left} 남음).` + (tasks.length ? `<br>빠른 방법: ${esc(tasks[0].name)} (+${tasks[0].pts})` : '') + '<br>"자유롭게 해 보기"에서는 지금 바로 써 볼 수 있습니다.';
}

function selectMaterial(m) {
  const d = MATERIALS[m];
  if (!materialUsable(m)) { toast(lockMessage(d.name, d.pts), true, 5000); return; }
  S.sel.building = null;
  S.sel.m = m;
  if (d.shapes && !d.shapes.includes(S.sel.s)) S.sel.s = d.id === 'beam' ? 'pillar' : d.shapes[0];
  if (S.tool !== 'place') S.tool = 'place';
  renderTools(); renderPalette();
}
function selectBuilding(id) {
  const f = facilityDef(id);
  if (!isFree() && (f.pts || 0) > S.profile.points) { toast(lockMessage(f.name, f.pts), true, 5000); return; }
  S.sel.building = id;
  S.sel.m = null;
  S.tool = 'place';
  renderTools(); renderPalette();
}

// ── 놓기·지우기 ──
function autoRotate(x, y, z, d) {
  if (!['door', 'window', 'rail'].includes(d.kind)) return S.sel.r;
  const w = S.world;
  const bx = isBarrier(w.get(x - 1, y, z)) || isBarrier(w.get(x + 1, y, z));
  const bz = isBarrier(w.get(x, y, z - 1)) || isBarrier(w.get(x, y, z + 1));
  if (bz && !bx) return 1;
  if (bx && !bz) return 0;
  return S.sel.r % 2;
}

function guideTarget(x, y, z) {
  if (!S.guide) return null;
  const st = S.guide.steps[S.guide.step];
  if (!st) return null;
  return st.blocks.find(b => b[0] + S.guide.ox === x && b[1] === y && b[2] + S.guide.oz === z) || null;
}

function placeAt(cell) {
  const [x, y, z] = cell;
  const w = S.world;
  if (S.sel.building) return placeBuilding(x, z);
  if (!S.sel.m) return;
  if (!w.inBounds(x, y, z)) { toast('작업 영역 밖입니다.', true); return; }
  if (w.get(x, y, z)) return;
  const d = MATERIALS[S.sel.m];
  if (!materialUsable(d.id)) { toast(lockMessage(d.name, d.pts), true, 5000); return; }
  let s = d.kind === 'block' || d.kind === 'water' ? S.sel.s : d.kind === 'stairs' ? 'stair' : d.kind === 'road' ? 'flat' : 'item';
  let r = autoRotate(x, y, z, d);
  const gt = guideTarget(x, y, z);
  if (gt && gt[3] === d.id) { s = gt[4]; r = gt[5]; }
  w.apply([[World.key(x, y, z), { m: d.id, s, r, c: null, g: null }]]);
  changed();
}

function placeBuilding(x, z) {
  const f = facilityDef(S.sel.building);
  if (!f) return;
  const rot = rotateBlocks(f.blocks, f.w, f.d, S.sel.r);
  const w = S.world;
  const changes = [];
  const g = w.newGroupId();
  for (const [bx, by, bz, m, s, r] of rot.blocks) {
    const X = x + bx, Z = z + bz;
    if (!w.inBounds(X, by, Z)) { toast('지도 밖으로 나갑니다. 위치를 옮기세요.', true); return; }
    const ex = w.get(X, by, Z);
    if (ex) {
      const ed = MATERIALS[ex.m];
      if (!(ed && ed.kind === 'road' && !ex.g)) { toast('다른 건물·블록과 겹칩니다.', true); return; }
    }
    changes.push([World.key(X, by, Z), { m, s, r, c: null, g }]);
  }
  w.apply(changes, [[g, { type: f.id, x, z, r: S.sel.r }]]);
  changed();
}

function eraseAt(cell) {
  const [x, y, z] = cell;
  const w = S.world;
  const it = w.get(x, y, z);
  if (!it) return;
  if (it.g) {
    const changes = [];
    for (const [k, v] of w.cells) if (v.g === it.g) changes.push([k, null]);
    w.apply(changes, [[it.g, null]]);
  } else w.apply([[World.key(x, y, z), null]]);
  changed();
}

function paintAt(cell) {
  if (!isPaintOpen(S.profile, isFree())) { toast(lockMessage('칠하기', PAINT_PTS), true, 5000); return; }
  const [x, y, z] = cell;
  const it = S.world.get(x, y, z);
  if (!it) return;
  const d = MATERIALS[it.m];
  if (!d.paint) { toast(`${d.name}에는 칠할 수 없습니다. 판자·회벽·마루·타일·다듬은 돌·함석에 칠할 수 있습니다.`, true); return; }
  S.world.apply([[World.key(x, y, z), { ...it, c: S.paint }]]);
  changed();
}

function pickAt(cell) {
  const it = S.world.get(...cell);
  if (!it) return;
  if (it.g && S.project.stage === 'town') {
    const g = S.world.groups.get(it.g);
    if (g) { S.sel.building = g.type; S.sel.m = null; S.sel.r = g.r; S.tool = 'place'; renderTools(); renderPalette(); return; }
  }
  const d = MATERIALS[it.m];
  if (!materialUsable(it.m)) { toast(lockMessage(d.name, d.pts), true); return; }
  S.sel = { m: it.m, s: d.shapes ? it.s : S.sel.s, r: it.r || 0, building: null };
  S.cat = d.cat;
  S.tool = 'place';
  renderTools(); renderPalette();
}

function changed() {
  S.view.dirty = true;
  scheduleEval();
  scheduleSave();
  refreshGhost();
}

// ── 평가 ──
let evalTimer = null;
function scheduleEval() { clearTimeout(evalTimer); evalTimer = setTimeout(() => runEval(false), 180); }

function runEval(initial) {
  if (!S.world) return;
  const town = S.project.stage === 'town';
  const res = town ? evaluateTown(S.world, facilityDef) : evaluateHouse(S.world);
  S.evalRes = res;
  const crit = town ? TOWN_CRITERIA : HOUSE_CRITERIA;
  const met = crit.filter(c => res.met[c.key]).length;
  const pct = Math.round((met / crit.length) * 100);
  S.project.score = pct;
  const h = S.project.history;
  if (!h.length || h[h.length - 1].v !== pct) { h.push({ t: Date.now(), v: pct }); if (h.length > 200) h.shift(); if (!initial) scheduleSave(); }

  // 가이드 진행
  if (S.guide) updateGuideProgress(initial);

  if (!isFree() && !initial) {
    const before = S.profile.points;
    const used = new Set();
    for (const it of S.world.cells.values()) used.add(it.m);
    const gained = award(S.profile, res, crit, used);
    if (gained.length) {
      const main = gained.filter(g => !g.quiet);
      for (const g of main) toast(`✓ ${esc(g.name)} · 실적 <b>+${g.pts}</b>`);
      const quiet = gained.filter(g => g.quiet);
      if (quiet.length) toast(`새 재료 ${quiet.length}종 사용 · 실적 <b>+${quiet.reduce((s, g) => s + g.pts, 0)}</b>`, false, 2200);
      announceUnlocks(before, S.profile.points);
      saveProfile();
      updateTopPoints();
    }
  }
  renderReport();
}

function announceUnlocks(before, after) {
  const opened = [];
  for (const d of MATERIAL_LIST) if (d.pts > before && d.pts <= after) opened.push(d.name);
  if (PAINT_PTS > before && PAINT_PTS <= after) opened.push('칠하기');
  for (const f of FACILITIES) if (f.pts && f.pts > before && f.pts <= after) opened.push(f.name);
  if (opened.length) { toast(`새로 열림: <b>${opened.map(esc).join(', ')}</b>`, false, 5000); renderPalette(); renderTools(); }
  for (const s of STAGES) if (!s.future && s.pts > before && s.pts <= after)
    toast(`<b>${s.name}</b> 단계가 열렸습니다. 메뉴에서 새 프로젝트로 시작할 수 있습니다.`, false, 7000);
}

function sparkline(h) {
  if (h.length < 2) return '<div class="empty">변경할 때마다 평가 점수가 기록됩니다.</div>';
  const pts = h.slice(-40);
  const W = 300, H = 44;
  const xs = (i) => (i / (pts.length - 1)) * (W - 4) + 2;
  const ys = (v) => H - 2 - (v / 100) * (H - 4);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(p.v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#2e7d5b" stroke-width="2"/><line x1="0" x2="${W}" y1="${ys(100)}" y2="${ys(100)}" stroke="#d8dfd9" stroke-dasharray="3 3"/></svg>`;
}

function renderReport() {
  const el = $('#report');
  const res = S.evalRes;
  if (!res) return;
  const town = S.project.stage === 'town';
  const crit = town ? TOWN_CRITERIA : HOUSE_CRITERIA;
  const m = res.metrics;
  const metrics = town ? [
    ['인구', `${m.population}명`], ['식량 자급률', m.population ? Math.round(m.foodRatio * 100) + '%' : '-'],
    ['물 접근성', m.houses ? Math.round(m.waterCoverage * 100) + '%' : '-'], ['길에 닿은 건물', m.buildings ? Math.round(m.roadAccess * 100) + '%' : '-'],
    ['건물 수', m.buildings], ['토지 이용', (m.landUse * 100).toFixed(1) + '%'], ['1차 산업', `${m.industries}종`], ['공사비', m.cost],
  ] : [
    ['바닥 면적', `${m.area}㎡`], ['공간 수', m.rooms], ['층수', m.floors || 0], ['창 면적 비율', m.area ? (m.lightRatio * 100).toFixed(0) + '%' : '-'],
    ['블록 수', m.blocks], ['재료 종류', m.materials], ['공사비', m.cost], ['㎡당 공사비', m.area ? Math.round(m.cost / m.area) : '-'],
  ];
  const tasks = nextTasks(res, S.project.stage);
  const groups = [...new Set(crit.map(c => c.group))];
  const unl = nextUnlocks(S.profile);
  el.innerHTML = `
    <h3>평가 리포트 <button class="close" data-x="report">×</button></h3>
    ${isFree() ? '<div class="free-note">자유롭게 해 보기: 평가는 참고용이며 실적은 쌓이지 않습니다.</div>' : ''}
    <div class="score-big"><b>${S.project.score}%</b><span>${crit.filter(c => res.met[c.key]).length} / ${crit.length} 항목 충족</span></div>
    <div class="metrics">${metrics.map(([a, b]) => `<div class="metric"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <h4>다음에 해 볼 것</h4>
    ${tasks.length ? tasks.map(t => `<div class="task"><b>${esc(t.name)} ${isFree() || S.profile.earned[t.key] ? '' : `<span class="pt">+${t.pts}</span>`}</b>${esc(t.note || '')}</div>`).join('') : '<div class="task"><b>모든 항목을 충족했습니다.</b>' + (town ? '동네를 더 넓히거나 다른 배치를 시험해 보세요.' : '이 집을 "🏠＋"로 동네용 설계도로 저장해 두세요.') + '</div>'}
    ${groups.map(g => `<h4>${g}</h4>` + crit.filter(c => c.group === g).map(c => {
      const ok = res.met[c.key];
      const got = S.profile.earned[c.key];
      return `<div class="crit ${ok ? 'ok' : 'no'}"><span class="mk">${ok ? '✓' : '·'}</span><span class="nm">${esc(c.name)}${ok ? '' : `<span class="nt">${esc(res.notes[c.key] || '')}</span>`}</span><span class="pt ${got ? 'got' : ''}">${got ? '받음' : '+' + c.pts}</span></div>`;
    }).join('')).join('')}
    <h4>평가 점수 변화</h4>
    ${sparkline(S.project.history)}
    ${!isFree() && unl.length ? `<h4>다음에 열리는 것</h4>${unl.map(u => `<div class="unlock"><span>${esc(u.name)}</span><span>실적 ${u.pts} (${u.pts - S.profile.points} 남음)</span></div>`).join('')}` : ''}
  `;
  el.querySelector('[data-x]').onclick = () => { el.classList.add('hidden'); syncPanelButtons(); };
}

function syncPanelButtons() {
  $('#btn-report').classList.toggle('on', !$('#report').classList.contains('hidden'));
  $('#btn-guide').classList.toggle('on', !$('#guide').classList.contains('hidden'));
}

// ── 가이드 ──
function startGuide(bpId, silent) {
  const bp = HOUSE_BLUEPRINTS.find(b => b.id === bpId);
  if (!bp) return;
  const W = S.world.size;
  S.guide = { bp, steps: guideSteps(bp.blocks), ox: Math.floor((W.x - bp.w) / 2), oz: Math.floor((W.z - bp.d) / 2), step: 0 };
  S.project.guide = { bp: bpId };
  updateGuideProgress(true);
  if (!silent) {
    toast(`"${bp.name}" 설계도를 따라 지어 봅니다. 파란 반투명 칸에 표시된 재료를 놓으세요.`, false, 5000);
    const first = S.guide.steps[S.guide.step];
    if (first) { const m = first.blocks.find(b => !matched(b))?.[3]; if (m) selectMaterial(m); }
    scheduleSave();
  }
  renderPalette();
  renderGuide();
}
function stopGuide() {
  S.guide = null;
  S.project.guide = null;
  S.view.setGhost(null);
  scheduleSave();
  renderPalette();
  renderGuide();
}
function matched(b) {
  const it = S.world.get(b[0] + S.guide.ox, b[1], b[2] + S.guide.oz);
  return it && it.m === b[3];
}
function updateGuideProgress(initial) {
  const G = S.guide;
  if (!G) return;
  const prev = G.step;
  G.step = G.steps.findIndex(st => !st.blocks.every(matched));
  const done = G.step === -1;
  if (done) {
    G.step = G.steps.length;
    if (!initial && !isFree()) {
      const g = awardOnce(S.profile, 'g_' + G.bp.id, `가이드 완주: ${G.bp.name}`, 40);
      if (g) { toast(`✓ ${esc(g.name)} · 실적 <b>+${g.pts}</b>`); saveProfile(); updateTopPoints(); }
    }
    if (!initial && prev !== G.step) toast(`"${G.bp.name}"을(를) 완성했습니다. 평가 리포트에서 결과를 확인해 보세요.`, false, 5000);
  } else if (!initial && G.step > prev) {
    toast(`단계 ${prev + 1} 완료 → <b>${esc(G.steps[G.step].title)}</b>`);
  }
  refreshGhost();
  renderGuide();
}
function refreshGhost() {
  if (!S.view) return;
  if (S.guide && S.guide.step < S.guide.steps.length) {
    const st = S.guide.steps[S.guide.step];
    S.view.setGhost(st.blocks.filter(b => !matched(b)).map(b => ({ x: b[0] + S.guide.ox, y: b[1], z: b[2] + S.guide.oz, item: { m: b[3], s: b[4], r: b[5] } })));
  } else if (!hoverGhost) S.view.setGhost(null);
}

function renderGuide() {
  const el = $('#guide');
  if (!S.project) return;
  const town = S.project.stage === 'town';
  const G = S.guide;
  let stepHtml = '';
  if (G) {
    const total = G.steps.length;
    if (G.step >= total) {
      stepHtml = `<div class="step-box"><span class="stp">완성</span><b>${esc(G.bp.name)}</b><p>모든 단계를 마쳤습니다. 이제 자유롭게 고치거나 가구를 더 놓아 보세요.</p><button class="btn small" id="g-stop">설계도 닫기</button></div>`;
    } else {
      const st = G.steps[G.step];
      const left = st.blocks.filter(b => !matched(b));
      const mats = [...new Set(left.map(b => b[3]))];
      const pct = Math.round(((st.blocks.length - left.length) / st.blocks.length) * 100);
      stepHtml = `<div class="step-box">
        <span class="stp">단계 ${G.step + 1} / ${total} · ${esc(G.bp.name)}</span>
        <b>${esc(st.title)}</b><p>${esc(st.text)}</p>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p style="margin-top:6px">남은 칸 ${left.length}개 · 재료 고르기:</p>
        <div class="chips">${mats.map(m => `<button class="chip" data-gm="${m}">${esc(MATERIALS[m].name)}</button>`).join('')}</div>
        <div class="row" style="margin-top:8px"><button class="btn small" id="g-layer">이 높이까지만 보기</button><button class="btn small" id="g-stop">설계도 닫기</button></div>
      </div>`;
    }
    stepHtml += `<ul class="steps-list">${G.steps.map((s, i) => `<li class="${i < G.step ? 'done' : i === G.step ? 'cur' : ''}">${i < G.step ? '✓' : i + 1 + '.'} ${esc(s.title)}</li>`).join('')}</ul>`;
  }
  const examples = town ? ['농장', '우물', '길 잇기', '식량'] : ['오두막', '2층집', '창 많은 집', '한옥', '지붕 얹기', '욕실'];
  el.innerHTML = `
    <h3>가이드 <button class="close" data-x="guide">×</button></h3>
    <div class="guide-search"><input type="text" id="g-q" placeholder="무엇을 만들고 싶나요? 예: 2층집" value="${esc(S.lastQuery || '')}"><button class="btn primary small" id="g-go">찾기</button></div>
    <div class="chips">${examples.map(e => `<button class="chip" data-ex="${e}">${e}</button>`).join('')}</div>
    <div id="g-results"></div>
    ${stepHtml}
  `;
  el.querySelector('[data-x]').onclick = () => { el.classList.add('hidden'); syncPanelButtons(); };
  const go = () => { S.lastQuery = el.querySelector('#g-q').value; renderGuideResults(); };
  el.querySelector('#g-go').onclick = go;
  el.querySelector('#g-q').onkeydown = (e) => { if (e.key === 'Enter') go(); e.stopPropagation(); };
  el.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { el.querySelector('#g-q').value = b.dataset.ex; go(); });
  el.querySelectorAll('[data-gm]').forEach(b => b.onclick = () => selectMaterial(b.dataset.gm));
  const stop = el.querySelector('#g-stop'); if (stop) stop.onclick = stopGuide;
  const lay = el.querySelector('#g-layer');
  if (lay) lay.onclick = () => {
    const st = G.steps[G.step];
    const maxY = Math.max(...st.blocks.map(b => b[1]));
    setLayer(maxY);
  };
  if (S.lastQuery) renderGuideResults();
}

function renderGuideResults() {
  const box = $('#g-results');
  if (!box) return;
  const town = S.project.stage === 'town';
  const { blueprints, tips } = searchGuides(S.lastQuery, HOUSE_BLUEPRINTS);
  let html = '';
  if (!town) for (const bp of blueprints.slice(0, 3)) {
    html += `<div class="bp-card"><b>${esc(bp.name)}</b> <span class="pt">${bp.level} · ${bp.w}×${bp.d} · 블록 ${bp.blocks.length}개</span><p>${esc(bp.desc)}</p><button class="btn small primary" data-bp="${bp.id}">이 설계도로 짓기</button></div>`;
  }
  for (const t of tips.filter(t => town || !t.town)) html += `<div class="tip"><b>${esc(t.title)}</b><br>${esc(t.text)}</div>`;
  if (town) {
    const q = (S.lastQuery || '').replace(/\s/g, '');
    const facs = FACILITIES.filter(f => q && (q.includes(f.name) || f.name.includes(q)));
    for (const f of facs.slice(0, 3)) html += `<div class="bp-card"><b>${esc(f.name)}</b><p>${f.capacity ? '주민 ' + f.capacity + '명' : f.food ? '식량 ' + f.food : f.radius ? '물 공급 반경 ' + f.radius : '시설'} · ${f.w}×${f.d}</p><button class="btn small primary" data-fac="${f.id}">선택해서 배치</button></div>`;
  }
  if (!html) {
    const all = town ? TIPS.filter(t => t.town).map(t => t.title) : HOUSE_BLUEPRINTS.map(b => b.name);
    html = `<div class="tip">딱 맞는 안내를 찾지 못했습니다. 이런 말로 찾아보세요:<div class="chips">${all.map(n => `<button class="chip" data-ex2="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`;
  }
  box.innerHTML = html;
  box.querySelectorAll('[data-bp]').forEach(b => b.onclick = () => tryStartGuide(b.dataset.bp));
  box.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { selectBuilding(b.dataset.fac); S.cat = 'b:' + facilityDef(b.dataset.fac).cat; renderPalette(); });
  box.querySelectorAll('[data-ex2]').forEach(b => b.onclick = () => { $('#g-q').value = b.dataset.ex2; S.lastQuery = b.dataset.ex2; renderGuideResults(); });
}

function tryStartGuide(bpId) {
  const bp = HOUSE_BLUEPRINTS.find(b => b.id === bpId);
  const W = S.world.size;
  const ox = Math.floor((W.x - bp.w) / 2), oz = Math.floor((W.z - bp.d) / 2);
  const conflict = bp.blocks.some(b => { const it = S.world.get(b[0] + ox, b[1], b[2] + oz); return it && it.m !== b[3]; });
  if (conflict) {
    dialog(`<h3>설계도 자리에 이미 블록이 있습니다</h3><p>설계도는 작업 영역 가운데에 표시됩니다. 지금 있는 블록과 겹치는 칸은 직접 지우고 다시 놓아야 합니다. 그래도 시작할까요?</p>
      <div class="actions"><button class="btn" data-close>취소</button><button class="btn primary" id="dok">시작</button></div>`, (el, close) => {
      el.querySelector('#dok').onclick = () => { close(); startGuide(bpId); };
    });
  } else startGuide(bpId);
}

// ── 높이 보기 ──
function setLayer(v) {
  const max = S.world.size.y;
  $('#layer').value = v;
  if (v >= max) { S.view.setMaxY(Infinity); $('#layer-val').textContent = '전체'; }
  else { S.view.setMaxY(v); $('#layer-val').textContent = `${v}까지`; }
  refreshGhost();
}

// ── 입력 ──
let down = null;
let hoverGhost = false;
function setupInput() {
  const cv = $('#c');
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button, shift: e.shiftKey, id: e.pointerId, multi: false };
  });
  cv.addEventListener('pointermove', e => {
    if (down && e.pointerId !== down.id) down.multi = true;
    if (e.pointerType === 'mouse' && !down) hover(e);
  });
  cv.addEventListener('pointerup', e => {
    if (!down || e.pointerId !== down.id) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    const d = down;
    down = null;
    if (d.multi || moved > 7 || dt > 700) return;
    tap(e.clientX, e.clientY, d.b === 2 || d.shift);
  });
  cv.addEventListener('pointerleave', () => { S.view && S.view.showHighlight(null); });

  window.addEventListener('keydown', e => {
    if (!S.project || $('#dialog').classList.contains('hidden') === false) return;
    if (e.target.tagName === 'INPUT') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); }
    else if (e.key === 'r' || e.key === 'R') rotate();
    else if (e.key === 'e' || e.key === 'E') setTool(S.tool === 'erase' ? 'place' : 'erase');
  });
}

function hover(e) {
  if (!S.world) return;
  const p = S.view.pick(e.clientX, e.clientY);
  if (!p) { S.view.showHighlight(null); clearHoverGhost(); return; }
  const erase = S.tool === 'erase' || e.shiftKey;
  if (S.tool === 'place' && S.sel.building && !erase) {
    S.view.showHighlight(null);
    const f = facilityDef(S.sel.building);
    const cell = p.ground ? p.place : [p.place[0], 0, p.place[2]];
    if (f && !(S.guide)) {
      const rot = rotateBlocks(f.blocks, f.w, f.d, S.sel.r);
      hoverGhost = true;
      S.view.setGhost(rot.blocks.map(([x, y, z, m, s, r]) => ({ x: x + cell[0], y, z: z + cell[2], item: { m, s, r } })), '#2e7d5b', 0.45);
    }
    return;
  }
  clearHoverGhost();
  const target = (erase || S.tool === 'paint' || S.tool === 'pick') ? p.hit : p.place;
  S.view.showHighlight(target, erase ? 'erase' : S.tool);
}
function clearHoverGhost() { if (hoverGhost) { hoverGhost = false; refreshGhost(); } }

function tap(cx, cy, erase) {
  if (!S.world) return;
  const p = S.view.pick(cx, cy);
  if (!p) return;
  const tool = erase ? 'erase' : S.tool;
  if (tool === 'place') {
    if (S.sel.building) placeAt(p.ground ? p.place : [p.place[0], 0, p.place[2]]);
    else placeAt(p.place);
  } else if (p.hit) {
    if (tool === 'erase') eraseAt(p.hit);
    else if (tool === 'paint') paintAt(p.hit);
    else if (tool === 'pick') pickAt(p.hit);
  }
}

function setTool(t) {
  if (t === 'paint' && !isPaintOpen(S.profile, isFree())) { toast(lockMessage('칠하기', PAINT_PTS), true, 5000); return; }
  S.tool = t;
  S.view.showHighlight(null);
  clearHoverGhost();
  renderTools();
}
function rotate() { S.sel.r = (S.sel.r + 1) % 4; renderSelInfo(); }
function doUndo() { if (S.world.undo()) changed(); }
function doRedo() { if (S.world.redo()) changed(); }

function saveAsBlueprint() {
  const res = S.evalRes;
  if (!res || !res.met.h_house) {
    toast('주택이 성립해야 동네용 설계도로 저장할 수 있습니다. 실내, 출입문, 잠자리가 필요합니다.', true, 5000);
    return;
  }
  dialog(`<h3>동네용 설계도로 저장</h3><p>지금 지은 집을 통째로 저장해 작은 동네에 배치할 수 있게 합니다. 정원(주민 수)은 잠자리 수로 계산되며 현재 <b>${res.capacity}명</b>입니다.</p>
    <label>설계도 이름</label><input type="text" id="nm" value="${esc(S.project.name)}" maxlength="30">
    <div class="actions"><button class="btn" data-close>취소</button><button class="btn primary" id="dok">저장</button></div>`, (el, close) => {
    el.querySelector('#dok').onclick = async () => {
      const cells = [...S.world.cells.entries()].map(([k, it]) => { const [x, y, z] = World.parse(k); return [x, y, z, it.m, it.s, it.r || 0]; });
      const mx = Math.min(...cells.map(c => c[0])), mz = Math.min(...cells.map(c => c[2]));
      const blocks = cells.map(([x, y, z, m, s, r]) => [x - mx, y, z - mz, m, s, r]);
      const sz = blueprintSize(blocks);
      S.profile.customBps.push({ id: 'c' + Date.now().toString(36), name: el.querySelector('#nm').value.trim() || '내 집', blocks, capacity: res.capacity, ...sz });
      const g = awardOnce(S.profile, 'bp_first', '첫 설계도 저장', 20);
      await saveProfile();
      updateTopPoints();
      close();
      toast('설계도를 저장했습니다. 작은 동네 프로젝트의 "내가 지은 집" 메뉴에서 배치할 수 있습니다.' + (g ? ` 실적 <b>+${g.pts}</b>` : ''), false, 5000);
    };
  });
}

async function snapshot() {
  const url = S.view.snapshot();
  const blob = await (await fetch(url)).blob();
  try {
    const ok = await saveFile(`${S.project.name.replace(/[\\/:*?"<>|]/g, '_')}_${Date.now()}.png`, blob);
    if (ok) toast('스냅샷 이미지를 저장했습니다.');
  } catch (e) { toast('스냅샷을 저장하지 못했습니다: ' + esc(e.message), true); }
}

// ── 시작 ──
async function init() {
  S.profile = (await db.get('profile')) || newProfile();
  S.profile = { ...newProfile(), ...S.profile };
  S.projects = (await db.get('projects')) || [];
  await saveProfile();

  document.querySelectorAll('.mode-card').forEach(b => b.onclick = () => newProjectDialog(b.dataset.mode));
  $('#btn-back').onclick = closeProject;
  document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
  $('#btn-rot').onclick = rotate;
  $('#shape-sel').onchange = (e) => { S.sel.s = e.target.value; renderSelInfo(); };
  $('#layer').oninput = (e) => setLayer(+e.target.value);
  $('#btn-undo').onclick = doUndo;
  $('#btn-redo').onclick = doRedo;
  $('#btn-snap').onclick = snapshot;
  $('#btn-savebp').onclick = saveAsBlueprint;
  $('#btn-report').onclick = () => {
    $('#report').classList.toggle('hidden');
    if (window.innerWidth < 700 || !$('#report').classList.contains('hidden')) $('#guide').classList.add('hidden');
    syncPanelButtons();
  };
  $('#btn-guide').onclick = () => {
    $('#guide').classList.toggle('hidden');
    if (!$('#guide').classList.contains('hidden')) $('#report').classList.add('hidden');
    syncPanelButtons();
  };
  $('#btn-export').onclick = async () => {
    if (S.project) await saveProject();
    try {
      const name = await exportBackup();
      if (name) toast(`백업 파일 <b>${esc(name)}</b>을(를) 저장했습니다. 다른 기기에서 "백업 가져오기"로 불러오세요.`, false, 6000);
    } catch (e) { toast('백업을 저장하지 못했습니다: ' + esc(e.message), true, 6000); }
  };
  $('#file-import').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const o = await readBackupFile(f);
      const n = Object.keys(o.data).filter(k => k.startsWith('p:')).length;
      dialog(`<h3>백업 가져오기</h3><p>${new Date(o.exportedAt).toLocaleString('ko-KR')}에 만든 백업입니다 (프로젝트 ${n}개, 실적 ${o.data.profile.points}).</p>
        <p><b>이 기기의 현재 데이터는 백업 내용으로 바뀝니다.</b> 현재 데이터가 필요하면 먼저 "백업 내보내기"를 하세요.</p>
        <div class="actions"><button class="btn" data-close>취소</button><button class="btn primary" id="dok">가져오기</button></div>`, (el, close) => {
        el.querySelector('#dok').onclick = async () => {
          await restoreBackup(o);
          S.profile = { ...newProfile(), ...((await db.get('profile')) || {}) };
          S.projects = (await db.get('projects')) || [];
          close();
          renderMenu();
          toast('백업을 불러왔습니다.');
        };
      });
    } catch (err) {
      toast('백업을 읽지 못했습니다: ' + esc(err.message), true, 6000);
    }
  };
  setupInput();
  renderMenu();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

window.addEventListener('beforeunload', () => { if (S.project) saveProject(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.project) saveProject(); });

init().catch(err => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<div class="toast warn" style="position:fixed;top:10px;left:10px">시작하지 못했습니다: ${esc(err.message)}</div>`);
});
