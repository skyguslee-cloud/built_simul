// 백업 파일 내보내기·가져오기 (다른 PC·휴대폰으로 옮길 때)
import { db } from './db.js';
import { saveFile } from './download.js';

export const BACKUP_VERSION = 1;

export async function exportBackup() {
  const keys = await db.keys();
  const data = {};
  for (const k of keys) data[k] = await db.get(k);
  const payload = { app: 'built_simul', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
  const d = new Date();
  const name = `built_simul_backup_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  const ok = await saveFile(name, JSON.stringify(payload));
  return ok ? name : null;
}

export function readBackupFile(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const o = JSON.parse(fr.result);
        if (o.app !== 'built_simul' || typeof o.data !== 'object' || !o.data) throw new Error('built_simul 백업 파일이 아닙니다.');
        if (o.version > BACKUP_VERSION) throw new Error('더 새로운 버전에서 만든 백업입니다. 앱을 업데이트하세요.');
        if (!o.data.profile) throw new Error('백업 파일에 프로필 정보가 없습니다.');
        res(o);
      } catch (e) { rej(e); }
    };
    fr.onerror = () => rej(fr.error);
    fr.readAsText(file);
  });
}

export async function restoreBackup(o) {
  await db.clear();
  for (const [k, v] of Object.entries(o.data)) await db.set(k, v);
}
