// IndexedDB 키-값 저장소 (기기 안에만 저장)
const DB = 'built_simul';
const STORE = 'kv';
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return open().then(db => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const s = t.objectStore(STORE);
    const out = fn(s);
    t.oncomplete = () => res(out && 'result' in out ? out.result : out);
    t.onerror = () => rej(t.error);
  }));
}

export const db = {
  get: (k) => tx('readonly', s => s.get(k)),
  set: (k, v) => tx('readwrite', s => { s.put(v, k); }),
  del: (k) => tx('readwrite', s => { s.delete(k); }),
  keys: () => tx('readonly', s => s.getAllKeys()),
  clear: () => tx('readwrite', s => { s.clear(); }),
};
