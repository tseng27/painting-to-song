// 資料保存：學習內容與圖片存在本機瀏覽器的 IndexedDB；設定與進度存在 localStorage。
// 不會傳送到任何伺服器。

// ───── 多位學生共用一台裝置：每位學生一個獨立的資料庫 ─────
const PROFILES_KEY = 'p2s-profiles', CURRENT_KEY = 'p2s-current';
export function currentProfile() { try { return localStorage.getItem(CURRENT_KEY) || 'default'; } catch { return 'default'; } }
const PID = currentProfile();
const P = PID === 'default' ? '' : PID + '-';
const DB_NAME = PID === 'default' ? 'p2s-studio' : 'p2s-studio-' + PID;
export function listProfiles() {
  let a = [];
  try { a = JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]'); } catch {}
  if (!a.some((x) => x.id === 'default')) a.unshift({ id: 'default', label: '', updatedAt: null });
  return a;
}
function writeProfiles(a) { try { localStorage.setItem(PROFILES_KEY, JSON.stringify(a)); } catch {} }
export function profileInfo(id = PID) { return listProfiles().find((x) => x.id === id) || { id, label: '' }; }
export function updateProfile(id, patch) { const a = listProfiles(); const i = a.findIndex((x) => x.id === id); if (i < 0) a.push({ id, ...patch }); else a[i] = { ...a[i], ...patch }; writeProfiles(a); }
export function newProfile(pinHash = '') {
  const id = 's' + Date.now().toString(36);
  updateProfile(id, { label: '', pin: pinHash, updatedAt: null, createdAt: new Date().toISOString() });
  return id;
}
export function switchProfile(id) { try { localStorage.setItem(CURRENT_KEY, id); sessionStorage.setItem('p2s-unlocked', id); } catch {} }
export async function deleteProfile(id) {
  const name = id === 'default' ? 'p2s-studio' : 'p2s-studio-' + id;
  if (id === PID && dbp) { (await dbp).close(); dbp = null; }
  await new Promise((res) => { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = () => res(); });
  const pre = id === 'default' ? 'p2s-pref-' : 'p2s-pref-' + id + '-';
  try { Object.keys(localStorage).filter((k) => k.startsWith(pre) && (id !== 'default' || !/^p2s-pref-s[0-9a-z]+-/.test(k))).forEach((k) => localStorage.removeItem(k)); } catch {}
  writeProfiles(listProfiles().filter((x) => x.id !== id || id === 'default').map((x) => (x.id === id ? { id, label: '', updatedAt: null } : x)));
}
export async function hashPin(pin) {
  const d = new TextEncoder().encode('p2s:' + pin);
  try { const h = await crypto.subtle.digest('SHA-256', d); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
  catch { let h = 0; for (const b of d) h = (h * 31 + b) | 0; return 'x' + h; }
}
export function profileLabel(st) {
  const b = st?.basic || {};
  return [b.className, b.seat && `${b.seat}號`, b.name].filter(Boolean).join(' ');
}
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
    try { const raw = localStorage.getItem('p2s-state-fallback' + (P ? '-' + PID : '')); return raw ? normalize(JSON.parse(raw)) : null; } catch { return null; }
  }
}

export async function saveState(s) {
  s.updatedAt = new Date().toISOString();
  try {
    await tx('state', 'readwrite', (st) => st.put(JSON.parse(JSON.stringify(s)), STATE_KEY));
    setPref('lastSaved', s.updatedAt);
    updateProfile(PID, { label: profileLabel(s), updatedAt: s.updatedAt });
    return true;
  } catch (e) {
    try { localStorage.setItem('p2s-state-fallback' + (P ? '-' + PID : ''), JSON.stringify(s)); return true; } catch { return false; }
  }
}

// 圖片：以 Blob 存放，key 例如 artwork / drawingOriginal / drawingAdjusted / cover
// 圖片以 ArrayBuffer＋類型保存：部分 iPhone／iPad Safari 無法把 Blob、File 直接存進 IndexedDB
export async function putImage(key, blob) {
  const rec = { type: blob.type || 'image/jpeg', data: await blob.arrayBuffer() };
  await tx('images', 'readwrite', (st) => st.put(rec, key));
}
export async function getImage(key) {
  try {
    const v = await tx('images', 'readonly', (st) => st.get(key));
    if (!v) return null;
    if (v instanceof Blob) return v; // 舊版資料
    return v.data ? new Blob([v.data], { type: v.type || 'image/jpeg' }) : null;
  } catch { return null; }
}
export async function delImage(key) { await tx('images', 'readwrite', (st) => st.delete(key)); }
export async function clearAll() {
  await tx('state', 'readwrite', (st) => st.clear());
  await tx('images', 'readwrite', (st) => st.clear());
  // 只清除目前這位學生的設定，不動其他學生
  try { const pre = 'p2s-pref-' + P; Object.keys(localStorage).filter((k) => k.startsWith(pre) && (P || !/^p2s-pref-s[0-9a-z]+-/.test(k))).forEach((k) => localStorage.removeItem(k)); localStorage.removeItem('p2s-state-fallback' + (P ? '-' + PID : '')); } catch {}
  updateProfile(PID, { label: '', updatedAt: null });
}

// localStorage：只放輕量設定
export function getPref(k, d) { try { const v = localStorage.getItem('p2s-pref-' + P + k); return v === null ? d : JSON.parse(v); } catch { return d; } }
export function setPref(k, v) { try { localStorage.setItem('p2s-pref-' + P + k, JSON.stringify(v)); } catch {} }

// ───── 圖片處理 ─────
export function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('圖片無法讀取')); i.src = src; });
}
export async function blobToImg(blob) {
  const url = URL.createObjectURL(blob);
  try { const i = await loadImg(url); return i; } finally { setTimeout(() => URL.revokeObjectURL(url), 30000); }
}
// 壓縮：最長邊 maxSide，輸出 JPEG（保留原比例，不裁切）
// iPhone 的 HEIC、超大照片：先試 <img>，不行再試 createImageBitmap；都不行就回報看不懂這種格式
async function decode(blob) {
  try { const i = await blobToImg(blob); if (i.naturalWidth) return { src: i, w: i.naturalWidth, h: i.naturalHeight }; } catch (e) { /* 改試下一種 */ }
  if (window.createImageBitmap) { try { const bm = await createImageBitmap(blob); return { src: bm, w: bm.width, h: bm.height }; } catch (e) { /* 無法解碼 */ } }
  throw new Error('UNREADABLE');
}
export async function compress(blob, maxSide = 1800, quality = 0.88) {
  const img = await decode(blob);
  // iOS Safari 的畫布上限約 1600 萬像素：再大也先縮小
  const r = Math.min(1, maxSide / Math.max(img.w, img.h), Math.sqrt(16e6 / (img.w * img.h)));
  const w = Math.max(1, Math.round(img.w * r)), h = Math.max(1, Math.round(img.h * r));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img.src, 0, 0, w, h);
  const out = await new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', quality));
  if (!out) throw new Error('UNREADABLE');
  return out;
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
