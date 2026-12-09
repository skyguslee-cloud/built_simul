// 파일 저장: claude.ai 아티팩트 안에서는 downloads 기능, 그 밖에서는 일반 다운로드
let dl;
function downloadsNS() {
  if (dl === undefined) {
    dl = (window.claude && typeof window.claude.use === 'function')
      ? window.claude.use('downloads').catch(() => null)
      : Promise.resolve(null);
  }
  return dl;
}
// 아티팩트에서 미리 불러 두기 (클릭 처리 안에서 바로 쓰도록)
if (window.claude && typeof window.claude.use === 'function') downloadsNS();

export async function saveFile(filename, data) {
  const ns = await downloadsNS();
  if (ns) {
    try {
      await ns.save({ filename, data });
      return true;
    } catch (e) {
      if (e && e.code === 'declined') return false;
      throw new Error(e && e.message ? e.message : '파일을 저장하지 못했습니다.');
    }
  }
  const blob = data instanceof Blob ? data : new Blob([data]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return true;
}
