// 資料保存：學習內容與圖片存在本機瀏覽器的 IndexedDB；設定與進度存在 localStorage。
// 不會傳送到任何伺服器。

const DB_NAME = 'p2s-studio';
const DB_VER = 1;
const STATE_KEY = 'current';
export const SCHEMA = 1;

let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no-idb'));
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('state')) d.createObjectStore('state');
      if (!d.objectStoreNames.contains('images')) d.createObjectStore('images');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    const r = fn(s);
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}

export function blankState() {
  return {
    schema: SCHEMA, createdAt: new Date().toISOString(), updatedAt: null, demo: false,
    modes: {},
    basic: { reasons: [] },
    images: {},
    describe: { focus: [], color: { tone: {}, swatches: [], three: {}, visual: [], feel: [] }, el: {} },
    analyze: { selected: [], d: {} },
    interpret: { themes: [], emotions: [], sounds: [] },
    judge: { vocab: [], attract: [] },
    stepAI: {},
    review: { mode: 'check' },
    song: { material: [], music: {}, trans: {} },
    drawing: { prep: {}, adjust: { rot: 0, fine: 0, zoom: 1, dx: 0, dy: 0 } },
    cover: { layout: 'museum', font: 'serif', size: 100, color: '#1d1d1b', bg: '#f4f1ea', pos: 'bottom', margin: 10, border: true },
    reflect: { vocab: {}, ai: [] },
    pf: { courseTime: '', teacher: '', overview: '', learning: '', reflection: '', ink: '藍色', p1: '鑑賞的原作', p2: '手繪原始照片', p3: 'CD 封面', p4: '', c1: '', c2: '', c3: '', c4: '' },
    share: { songUrl: '', resultUrl: '', publicName: '', hidePersonal: false },
  };
}

// 深層合併：舊版資料缺少的新欄位會自動補上
export function normalize(s) {
  const b = blankState();
  const merge = (base, val) => {
    if (val === undefined) return base;
    if (Array.isArray(base)) return Array.isArray(val) ? val : base;
    if (base && typeof base === 'object' && val && typeof val === 'object' && !Array.isArray(val)) {
      const o = { ...val };
      for (const k of Object.keys(base)) o[k] = merge(base[k], val[k]);
      return o;
    }
    return val;
  };
  return merge(b, s || {});
}

export async function loadState() {
  try {
    const s = await tx('state', 'readonly', (st) => st.get(STATE_KEY));
    return s ? normalize(s) : null;
  } catch (e) {
    // IndexedDB 不可用時，退回 localStorage（不含圖片）
    try { const raw = localStorage.getItem('p2s-state-fallback'); return raw ? normalize(JSON.parse(raw)) : null; } catch { return null; }
  }
}

export async function saveState(s) {
  s.updatedAt = new Date().toISOString();
  try {
    await tx('state', 'readwrite', (st) => st.put(JSON.parse(JSON.stringify(s)), STATE_KEY));
    setPref('lastSaved', s.updatedAt);
    return true;
  } catch (e) {
    try { localStorage.setItem('p2s-state-fallback', JSON.stringify(s)); return true; } catch { return false; }
  }
}

// 圖片：以 Blob 存放，key 例如 artwork / drawingOriginal / drawingAdjusted / cover
export async function putImage(key, blob) { await tx('images', 'readwrite', (st) => st.put(blob, key)); }
export async function getImage(key) { try { return await tx('images', 'readonly', (st) => st.get(key)); } catch { return null; } }
export async function delImage(key) { await tx('images', 'readwrite', (st) => st.delete(key)); }
export async function clearAll() {
  await tx('state', 'readwrite', (st) => st.clear());
  await tx('images', 'readwrite', (st) => st.clear());
  try { Object.keys(localStorage).filter((k) => k.startsWith('p2s')).forEach((k) => localStorage.removeItem(k)); } catch {}
}

// localStorage：只放輕量設定
export function getPref(k, d) { try { const v = localStorage.getItem('p2s-pref-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }
export function setPref(k, v) { try { localStorage.setItem('p2s-pref-' + k, JSON.stringify(v)); } catch {} }

// ───── 圖片處理 ─────
export function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('圖片無法讀取')); i.src = src; });
}
export async function blobToImg(blob) {
  const url = URL.createObjectURL(blob);
  try { const i = await loadImg(url); return i; } finally { setTimeout(() => URL.revokeObjectURL(url), 30000); }
}
// 壓縮：最長邊 maxSide，輸出 JPEG（保留原比例，不裁切）
export async function compress(blob, maxSide = 1800, quality = 0.88) {
  const img = await blobToImg(blob);
  const r = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * r), h = Math.round(img.naturalHeight * r);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', quality));
}
export function blobToDataURL(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
}
export async function dataURLToBlob(u) { const r = await fetch(u); return r.blob(); }

// ───── JSON 備份 ─────
export const IMAGE_KEYS = ['artwork', 'drawingOriginal', 'drawingAdjusted', 'coverCustom', 'evidence'];
export async function exportBackup(state) {
  const images = {};
  for (const k of IMAGE_KEYS) { const b = await getImage(k); if (b) images[k] = await blobToDataURL(b); }
  return { app: 'from-painting-to-music', schema: SCHEMA, exportedAt: new Date().toISOString(), state, images };
}
export async function importBackup(obj) {
  if (!obj || obj.app !== 'from-painting-to-music' || !obj.state) throw new Error('這不是本網站的備份檔。');
  const s = normalize(obj.state);
  await tx('images', 'readwrite', (st) => st.clear());
  for (const [k, u] of Object.entries(obj.images || {})) { if (IMAGE_KEYS.includes(k) && typeof u === 'string' && u.startsWith('data:image/')) await putImage(k, await dataURLToBlob(u)); }
  await saveState(s);
  return s;
}
