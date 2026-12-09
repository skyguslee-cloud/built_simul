// 오프라인 사용을 위한 서비스 워커: 한 번 열면 인터넷 없이도 동작
const CACHE = 'built_simul-v1';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icon.svg',
  'js/main.js', 'js/data/materials.js', 'js/data/blueprints.js', 'js/data/guides.js',
  'js/engine/view.js', 'js/engine/world.js', 'js/engine/models.js', 'js/engine/textures.js',
  'js/sim/evaluate.js', 'js/sim/town.js', 'js/sim/progression.js',
  'js/storage/db.js', 'js/storage/backup.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 앱 파일: 네트워크 우선(업데이트 반영), 실패 시 캐시. Three.js CDN: 캐시 우선.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
