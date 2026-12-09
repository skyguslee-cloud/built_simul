// 3D 장면: 렌더러, 카메라, 조명, 땅, 인스턴스 메시, 미리보기
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MATERIALS, PAINT } from '../data/materials.js';
import { shapeGeometry, itemGeometry, itemHasAlpha } from './models.js';
import { patternTexture } from './textures.js';
import { World } from './world.js';

const ROT = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a));

export function renderKind(item) {
  const d = MATERIALS[item.m];
  if (!d) return { geom: 'shape:cube', mat: 'missing' };
  if (d.kind === 'block' || d.kind === 'water' || d.kind === 'road' || d.kind === 'stairs') {
    const s = d.kind === 'road' ? 'flat' : d.kind === 'stairs' ? 'stair' : (item.s || 'cube');
    return { geom: 'shape:' + s, mat: 'mat:' + item.m + ':' + (item.c ?? '') };
  }
  const id = d.kind === 'rail' && d.id === 'fence' ? 'fence' : d.id;
  return { geom: 'item:' + id, mat: itemHasAlpha(id) ? 'vca' : 'vc', itemId: id };
}

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;

    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color('#cfe0ea');

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    sc.add(new THREE.HemisphereLight('#eef6ff', '#8a7a62', 1.1));
    const sun = this.sun = new THREE.DirectionalLight('#fff4e0', 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sc.add(sun, sun.target);

    this.blockGroup = new THREE.Group();
    this.ghostGroup = new THREE.Group();
    sc.add(this.blockGroup, this.ghostGroup);

    this.matCache = new Map();
    this.meshes = [];
    this.maxY = Infinity;
    this.dirty = true;

    const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
      new THREE.LineBasicMaterial({ color: '#1f7a4d', depthTest: false, transparent: true }));
    hl.renderOrder = 10;
    hl.visible = false;
    this.highlight = hl;
    sc.add(hl);

    this.raycaster = new THREE.Raycaster();
    this._resize = () => this.resize();
    window.addEventListener('resize', this._resize);
    this.resize();
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      if (this.dirty) this.rebuild();
      this.controls.update();
      r.render(sc, this.camera);
    };
    loop();
  }

  resize() {
    const el = this.canvas.parentElement;
    const w = el.clientWidth, h = el.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setWorld(world) {
    this.world = world;
    const { x, y, z } = world.size;
    // 땅
    if (this.ground) this.scene.remove(this.ground, this.outer, this.grid);
    const gm = new THREE.MeshLambertMaterial({ color: '#8fb36a', map: patternTexture('grass') });
    gm.map = gm.map.clone(); gm.map.needsUpdate = true; gm.map.repeat.set(x, z);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(x, z), gm);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.set(x / 2, 0, z / 2);
    this.ground.receiveShadow = true;
    this.ground.userData.ground = true;
    this.outer = new THREE.Mesh(new THREE.PlaneGeometry(x * 6, z * 6), new THREE.MeshLambertMaterial({ color: '#a7bf8c' }));
    this.outer.rotation.x = -Math.PI / 2;
    this.outer.position.set(x / 2, -0.02, z / 2);
    this.grid = new THREE.GridHelper(Math.max(x, z), Math.max(x, z), '#5d7a45', '#7a9a5c');
    this.grid.position.set(Math.max(x, z) / 2, 0.005, Math.max(x, z) / 2);
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.35;
    this.scene.add(this.ground, this.outer, this.grid);

    const span = Math.max(x, z);
    this.camera.position.set(x / 2 + span * 0.7, span * 0.75, z / 2 + span * 1.0);
    this.controls.target.set(x / 2, 1, z / 2);
    this.controls.maxDistance = span * 3;
    this.controls.minDistance = 2;
    const sun = this.sun;
    sun.position.set(x / 2 - span * 0.6, span * 1.2, z / 2 + span * 0.8);
    sun.target.position.set(x / 2, 0, z / 2);
    const cam = sun.shadow.camera;
    cam.left = -span; cam.right = span; cam.top = span; cam.bottom = -span; cam.near = 0.5; cam.far = span * 4;
    cam.updateProjectionMatrix();
    this.dirty = true;
  }

  material(key, item) {
    if (this.matCache.has(key)) return this.matCache.get(key);
    let m;
    if (key === 'vc') m = new THREE.MeshLambertMaterial({ vertexColors: true });
    else if (key === 'vca') m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
    else if (key === 'missing') m = new THREE.MeshLambertMaterial({ color: '#ff00ff' });
    else {
      const d = MATERIALS[item.m];
      const color = item.c != null ? PAINT[item.c] : d.color;
      if (d.kind === 'water') m = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.7 });
      else m = new THREE.MeshLambertMaterial({ color, map: patternTexture(d.pattern) });
    }
    this.matCache.set(key, m);
    return m;
  }

  rebuild() {
    this.dirty = false;
    for (const m of this.meshes) { this.blockGroup.remove(m); m.dispose(); }
    this.meshes = [];
    if (!this.world) return;
    const buckets = new Map();
    for (const [k, it] of this.world.cells) {
      const [x, y, z] = World.parse(k);
      if (y > this.maxY) continue;
      const rk = renderKind(it);
      const bk = rk.geom + '|' + rk.mat;
      if (!buckets.has(bk)) buckets.set(bk, { rk, item: it, list: [] });
      buckets.get(bk).list.push([x, y, z, it.r || 0, k]);
    }
    const mtx = new THREE.Matrix4();
    const one = new THREE.Vector3(1, 1, 1);
    const pos = new THREE.Vector3();
    for (const { rk, item, list } of buckets.values()) {
      const geom = rk.geom.startsWith('item:') ? itemGeometry(rk.itemId) : shapeGeometry(rk.geom.slice(6));
      const mesh = new THREE.InstancedMesh(geom, this.material(rk.mat, item), list.length);
      const keys = [];
      list.forEach(([x, y, z, r, k], i) => {
        mtx.compose(pos.set(x + 0.5, y, z + 0.5), ROT[r], one);
        mesh.setMatrixAt(i, mtx);
        keys.push(k);
      });
      mesh.userData.keys = keys;
      const d = MATERIALS[item.m];
      mesh.castShadow = !(d && d.kind === 'water');
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.blockGroup.add(mesh);
      this.meshes.push(mesh);
    }
  }

  setMaxY(y) { this.maxY = y; this.dirty = true; }

  // 미리보기: [{x,y,z,item}] 를 반투명으로
  setGhost(list, color = '#3a8bd8', opacity = 0.35) {
    for (const c of [...this.ghostGroup.children]) { this.ghostGroup.remove(c); if (c.dispose) c.dispose(); }
    if (!list || !list.length) return;
    const buckets = new Map();
    for (const g of list) {
      if (g.y > this.maxY) continue;
      const rk = renderKind(g.item);
      if (!buckets.has(rk.geom)) buckets.set(rk.geom, { rk, list: [] });
      buckets.get(rk.geom).list.push(g);
    }
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const mtx = new THREE.Matrix4();
    const one = new THREE.Vector3(1, 1, 1);
    const pos = new THREE.Vector3();
    for (const { rk, list: l } of buckets.values()) {
      const geom = rk.geom.startsWith('item:') ? itemGeometry(rk.itemId) : shapeGeometry(rk.geom.slice(6));
      const mesh = new THREE.InstancedMesh(geom, mat, l.length);
      l.forEach((g, i) => { mtx.compose(pos.set(g.x + 0.5, g.y, g.z + 0.5), ROT[g.item.r || 0], one); mesh.setMatrixAt(i, mtx); });
      mesh.renderOrder = 5;
      this.ghostGroup.add(mesh);
    }
  }

  showHighlight(cell, mode) {
    if (!cell) { this.highlight.visible = false; return; }
    this.highlight.visible = true;
    this.highlight.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5);
    this.highlight.material.color.set(mode === 'erase' ? '#c0392b' : mode === 'paint' ? '#8e44ad' : '#1f7a4d');
  }

  // 화면 좌표 → { hit: [x,y,z] 맞은 칸 | null, place: [x,y,z] 놓을 칸, ground: bool }
  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.meshes, this.ground], false);
    for (const h of hits) {
      if (h.object === this.ground) {
        const x = Math.floor(h.point.x), z = Math.floor(h.point.z);
        return { hit: null, place: [x, 0, z], ground: true };
      }
      if (h.instanceId == null) continue;
      const k = h.object.userData.keys[h.instanceId];
      const [x, y, z] = World.parse(k);
      const m = new THREE.Matrix4();
      h.object.getMatrixAt(h.instanceId, m);
      const n = h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(m));
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      let p;
      if (ay >= ax && ay >= az) p = [x, y + Math.sign(n.y), z];
      else if (ax >= az) p = [x + Math.sign(n.x), y, z];
      else p = [x, y, z + Math.sign(n.z)];
      return { hit: [x, y, z], place: p, ground: false };
    }
    return null;
  }

  snapshot() { this.renderer.render(this.scene, this.camera); return this.canvas.toDataURL('image/png'); }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this._resize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
