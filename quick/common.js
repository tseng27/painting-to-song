// 一張畫・一首歌 精簡版 共用程式：儲存、詞彙按鈕、欄位、圖片、複製、QR、學習歷程時間紀錄
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
export const KEYS = { me: 'p2s-quick-me', appr: 'p2s-quick-appr', create: 'p2s-quick-create', img: 'p2s-quick-img-' };

export function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }
export function write(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); return true; } catch { return false; } }

export function toast(t) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 1800);
}
export const hhmm = (iso) => (iso ? new Date(iso).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '');

// ───────── 頁面狀態：S（本頁資料）＋ ME（班級座號姓名，兩頁共用） ─────────
// S._t[欄位] = { f: 第一次完成時間, l: 最後修改時間, n: 修改次數 } → 學習歷程時間軸
export function createStore(key, onChange) {
  const st = { S: read(key), ME: read(KEYS.me), key };
  st.S._t = st.S._t || {};
  let timer; const open = new Set();
  st.save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const ok = write(key, st.S) && write(KEYS.me, st.ME);
      const el = $('#saveState'); if (el) el.textContent = ok ? '已自動儲存 ' + new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '⚠ 無法儲存（空間不足或無痕模式）';
    }, 300);
  };
  st.mark = (k, filled = true) => {
    if (!filled) return; const now = new Date().toISOString(); const t = st.S._t[k] || { f: now, n: 0 };
    if (!open.has(k)) { t.n = (t.n || 0) + 1; open.add(k); setTimeout(() => open.delete(k), 60000); } // 一分鐘內連續打字算一次修改
    t.l = now; st.S._t[k] = t;
  };
  st.set = (k, v, isMe = false) => { if (isMe) st.ME[k] = v; else { st.S[k] = v; st.mark(k, String(v).trim().length >= 6 || Array.isArray(v)); } st.save(); onChange(); };
  return st;
}

export function bindFields(st, onChange) {
  $$('[data-k],[data-me]').forEach((el) => {
    const isMe = el.hasAttribute('data-me'), k = isMe ? el.dataset.me : el.dataset.k, src = isMe ? st.ME : st.S;
    el.value = src[k] ?? (el.type === 'color' ? el.defaultValue : '');
    if (!el._b) { el._b = true; el.addEventListener('input', () => st.set(k, el.value, isMe)); }
  });
  const cls = $('[data-me=cls]');
  if (cls && cls.options.length < 2) { for (let i = 1; i <= 11; i++) cls.add(new Option(`高一${i}班`, `高一${i}班`)); cls.value = st.ME.cls || ''; }
}

// 詞彙按鈕：VOCAB[k] 為字串或 [值, 說明/英文]；data-single 單選；LIMIT 限制數量
export function setupChips(st, VOCAB, LIMIT, onChange, onPick) {
  const render = () => $$('[data-chips]').forEach((box) => {
    const k = box.dataset.chips, single = box.hasAttribute('data-single'), showSub = box.hasAttribute('data-sub');
    box.innerHTML = VOCAB[k].map((it) => {
      const [v, sub] = Array.isArray(it) ? it : [it, ''];
      const on = single ? st.S[k] === v : arr(st.S[k]).includes(v);
      return `<button type="button" aria-pressed="${on}" data-v="${esc(v)}">${esc(single && sub ? sub : v)}${showSub && sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
    }).join('');
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chips] button'); if (!b) return;
    const box = b.parentElement, k = box.dataset.chips, v = b.dataset.v;
    if (box.hasAttribute('data-single')) st.S[k] = v;
    else { let a = arr(st.S[k]); if (a.includes(v)) a = a.filter((x) => x !== v); else { a.push(v); if (LIMIT[k] && a.length > LIMIT[k]) a.shift(); } st.S[k] = a; }
    st.mark(k); st.save(); render(); onPick && onPick(k, v); onChange();
  });
  render();
  return render;
}

// ───────── 圖片（縮小成 JPEG 存在本機） ─────────
export async function fileToDataUrl(file, max = 1200) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
export const getImg = (name) => localStorage.getItem(KEYS.img + name) || '';
export function putImg(name, data) {
  try { if (data) localStorage.setItem(KEYS.img + name, data); else localStorage.removeItem(KEYS.img + name); return true; }
  catch { toast('圖片太大，無法存在這台裝置（這次仍可使用）'); return false; }
}
export const loadImage = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
export function bindImage(input, name, max, after) {
  input.addEventListener('change', async () => {
    const f = input.files[0]; if (!f) return;
    try { const d = await fileToDataUrl(f, max); putImg(name, d); await after(d); toast('圖片已放上'); }
    catch { toast('這張圖片讀不出來，請改用 JPG 或 PNG（iPhone 可先截圖再上傳）'); }
    input.value = '';
  });
}

// ───────── 複製、二次確認、清除 ─────────
export function setupCopy() {
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const t = $('#' + b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(t); }
    catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
    toast('已複製，可以貼上了');
  });
}
export function askTwice(btn, msg) {
  if (btn.dataset.armed) { clearTimeout(btn._t); btn.textContent = btn.dataset.orig; delete btn.dataset.armed; return true; }
  btn.dataset.orig = btn.textContent; btn.dataset.armed = '1'; btn.textContent = msg;
  btn._t = setTimeout(() => { btn.textContent = btn.dataset.orig; delete btn.dataset.armed; }, 4000);
  return false;
}
export function clearAll() {
  Object.keys(localStorage).filter((k) => k.startsWith('p2s-quick-')).forEach((k) => localStorage.removeItem(k));
}

// ───────── QR（主網站的 vendor/qrcode.mjs；載入失敗就不顯示） ─────────
let qrLib = null;
export async function loadQr() {
  for (const p of ['../vendor/qrcode.mjs', './qrcode.mjs']) { try { qrLib = (await import(p)).default; return true; } catch {} }
  return false;
}
export function qrSvg(text) {
  if (!qrLib || !/^https?:\/\//.test(text || '')) return '';
  const q = qrLib(0, 'M'); q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make();
  const n = q.getModuleCount(), t = n + 8; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges" aria-label="歌曲 QR Code"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// 歷程時間軸 HTML：items = [[欄位, 名稱], ...]
export function timeline(S, items) {
  const t = S._t || {};
  const rows = items.filter(([k]) => t[k]).sort((a, b) => t[a[0]].f.localeCompare(t[b[0]].f))
    .map(([k, name]) => `<span>${hhmm(t[k].f)} ${esc(name)}${t[k].n > 1 ? `（修改 ${t[k].n - 1} 次）` : ''}</span>`);
  return rows.length ? `<div class="tl"><b>學習歷程</b>${rows.join('')}</div>` : '';
}
