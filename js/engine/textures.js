// 재료 무늬 텍스처 (캔버스로 생성, 흑백 → 재료 색과 곱해짐)
import * as THREE from 'three';

const S = 32;
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function draw(name) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const r = rng(name.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const fill = (v) => { g.fillStyle = `rgb(${v},${v},${v})`; };
  const noise = (base, amp) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      fill(Math.max(0, Math.min(255, base + (r() - 0.5) * amp))); g.fillRect(x, y, 1, 1);
    }
  };
  switch (name) {
    case 'smooth': noise(240, 10); break;
    case 'noise': noise(225, 40); break;
    case 'speckle':
      noise(225, 25);
      for (let i = 0; i < 60; i++) { fill(150 + r() * 80); g.fillRect(r() * S | 0, r() * S | 0, 2, 2); }
      break;
    case 'planks':
      noise(228, 18);
      fill(160);
      for (let y = 0; y < S; y += 8) g.fillRect(0, y, S, 1);
      for (let row = 0; row < 4; row++) { const x = (row * 13 + 5) % S; g.fillRect(x, row * 8, 1, 8); }
      break;
    case 'grain':
      noise(225, 14);
      fill(180);
      for (let x = 2; x < S; x += 5) g.fillRect(x, 0, 1, S);
      break;
    case 'logs':
      noise(220, 20);
      fill(150);
      for (let y = 0; y < S; y += 8) { g.fillRect(0, y, S, 2); }
      break;
    case 'bricks':
      fill(205); g.fillRect(0, 0, S, S);
      noise(230, 30);
      fill(170);
      for (let y = 0; y < S; y += 8) {
        g.fillRect(0, y, S, 2);
        const off = (y / 8) % 2 ? 8 : 0;
        for (let x = off; x < S; x += 16) g.fillRect(x, y, 2, 8);
      }
      break;
    case 'blocks':
      noise(228, 22);
      fill(160);
      g.fillRect(0, 0, S, 1); g.fillRect(0, 16, S, 1); g.fillRect(0, 0, 1, 16); g.fillRect(16, 16, 1, 16);
      break;
    case 'stones':
      noise(200, 20);
      for (let i = 0; i < 9; i++) {
        fill(215 + r() * 40);
        g.beginPath(); g.ellipse(r() * S, r() * S, 4 + r() * 5, 3 + r() * 4, r() * 3, 0, 7); g.fill();
      }
      break;
    case 'thatch':
      noise(215, 30);
      for (let i = 0; i < 80; i++) { fill(170 + r() * 80); g.fillRect(r() * S | 0, r() * S | 0, 1, 4 + r() * 6); }
      break;
    case 'shingles':
      noise(225, 20);
      fill(150);
      for (let y = 0; y < S; y += 6) { g.fillRect(0, y, S, 1); const off = (y / 6) % 2 ? 4 : 0; for (let x = off; x < S; x += 8) g.fillRect(x, y, 1, 6); }
      break;
    case 'tiles':
      noise(225, 15);
      for (let x = 0; x < S; x += 8) { fill(255); g.fillRect(x + 2, 0, 3, S); fill(150); g.fillRect(x + 7, 0, 1, S); }
      for (let y = 0; y < S; y += 8) { fill(170); g.fillRect(0, y, S, 1); }
      break;
    case 'stripes':
      noise(230, 10);
      for (let x = 0; x < S; x += 4) { fill(195); g.fillRect(x, 0, 1, S); }
      break;
    case 'paper':
      noise(236, 12);
      fill(200);
      g.fillRect(0, 0, S, 1); g.fillRect(0, 0, 1, S);
      break;
    case 'tilegrid':
      noise(240, 10);
      fill(175);
      for (let i = 0; i < S; i += 8) { g.fillRect(i, 0, 1, S); g.fillRect(0, i, S, 1); }
      break;
    case 'grass':
      noise(220, 30);
      for (let i = 0; i < 70; i++) { fill(185 + r() * 70); g.fillRect(r() * S | 0, r() * S | 0, 1, 2); }
      break;
    case 'leaves':
      noise(210, 50);
      break;
    default: noise(230, 20);
  }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const cache = new Map();
export function patternTexture(name) {
  const key = name || 'noise';
  if (!cache.has(key)) cache.set(key, draw(key));
  return cache.get(key);
}

// 팔레트 아이콘용 작은 미리보기 (data URL)
export function swatchURL(name, color) {
  const tex = patternTexture(name);
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.drawImage(tex.image, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, S, S);
  return cv.toDataURL();
}
