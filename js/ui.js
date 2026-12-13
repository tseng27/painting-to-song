// 介面共用元件：欄位綁定、詞彙標籤、對話框、提示、複製與下載

export const S = { state: null, onChange: () => {} };

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function getPath(path, root = S.state) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), root);
}
export function setPath(path, val, root = S.state) {
  const ks = path.split('.');
  let o = root;
  ks.slice(0, -1).forEach((k) => { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
  o[ks[ks.length - 1]] = val;
}
export const arr = (path) => { const v = getPath(path); return Array.isArray(v) ? v : []; };
export const txt = (path) => { const v = getPath(path); return typeof v === 'string' ? v.trim() : ''; };

// ───── 文字欄位 ─────
export function field(path, label, o = {}) {
  const v = getPath(path) ?? '';
  const id = 'f-' + path.replace(/\./g, '-');
  const hint = o.hint ? `<p class="hint">${o.hint}</p>` : '';
  const ph = o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : '';
  let input;
  if (o.type === 'textarea') input = `<textarea id="${id}" data-bind="${path}" rows="${o.rows || 3}"${ph}>${esc(v)}</textarea>`;
  else if (o.type === 'select') input = `<select id="${id}" data-bind="${path}"><option value="">請選擇</option>${o.options.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  else input = `<input id="${id}" type="${o.type || 'text'}" data-bind="${path}" value="${esc(v)}"${ph}${o.type === 'url' ? ' inputmode="url" autocomplete="off"' : ''}>`;
  return `<div class="field${o.cls ? ' ' + o.cls : ''}"><label for="${id}">${label}${o.req ? ' <span class="req">核心</span>' : ''}</label>${hint}${input}</div>`;
}

// ───── 詞彙標籤組（多選／單選＋其他自行填寫） ─────
const groups = new Map();
let gseq = 0;
export function resetGroups() { groups.clear(); gseq = 0; }
export function chips(path, options, o = {}) {
  const gid = 'g' + (++gseq);
  groups.set(gid, { path, options, o });
  return renderGroup(gid);
}
export function renderGroup(gid) {
  const { path, options, o } = groups.get(gid);
  const cur = o.single ? (getPath(path) || '') : arr(path);
  const sel = (x) => (o.single ? cur === x : cur.includes(x));
  const opts = options.map((x) => (Array.isArray(x) ? { v: x[0], sub: x[1] } : { v: x }));
  const known = new Set(opts.map((x) => x.v));
  const customs = (o.single ? (cur && !known.has(cur) ? [cur] : []) : cur.filter((x) => !known.has(x))).map((v) => ({ v, custom: true }));
  const btn = (x) => `<button type="button" class="chip${x.custom ? ' custom' : ''}" data-gid="${gid}" data-v="${esc(x.v)}" aria-pressed="${sel(x.v)}">${esc(x.v)}${x.sub && x.sub !== x.v ? `<small>${esc(x.sub)}</small>` : ''}</button>`;
  const other = o.other === false ? '' : `<span class="chip-add"><input type="text" aria-label="其他／自行填寫" placeholder="其他／自行填寫" data-add="${gid}" enterkeyhint="done"><button type="button" class="chip-plus" data-addbtn="${gid}" aria-label="加入">＋</button></span>`;
  return `<div class="chips${o.cls ? ' ' + o.cls : ''}" data-group="${gid}"${o.rerender ? ' data-rerender="1"' : ''} role="group"${o.label ? ` aria-label="${esc(o.label)}"` : ''}>${opts.map(btn).join('')}${customs.map(btn).join('')}${other}</div>`;
}
export function toggleChip(gid, v) {
  const g = groups.get(gid); if (!g) return;
  if (g.o.single) setPath(g.path, getPath(g.path) === v ? '' : v);
  else { const a = arr(g.path).slice(); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); setPath(g.path, a); }
  return g;
}
export function addChip(gid, v) {
  const g = groups.get(gid); v = (v || '').trim(); if (!g || !v) return;
  if (g.o.single) setPath(g.path, v); else { const a = arr(g.path).slice(); if (!a.includes(v)) a.push(v); setPath(g.path, a); }
  return g;
}
export function groupEl(gid) { return document.querySelector(`[data-group="${gid}"]`); }
export function hasGroup(gid) { return groups.has(gid); }
export function groupOpt(gid) { return groups.get(gid)?.o || {}; }

// ───── 提示訊息 ─────
export function toast(msg, kind = '') {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.textContent = msg; t.className = 'show ' + kind;
  clearTimeout(t._h); t._h = setTimeout(() => { t.className = ''; }, kind === 'warn' ? Math.max(2600, msg.length * 110) : 2600);
}

// ───── 對話框（不使用瀏覽器 alert/confirm） ─────
export function modal({ title, body, actions = [{ label: '關閉', value: null }], wide = false }) {
  return new Promise((res) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><h2 id="mdl-t">${title}</h2><div class="modal-body">${body}</div><div class="modal-actions">${actions.map((a, i) => `<button type="button" class="btn ${a.cls || (i === actions.length - 1 ? 'primary' : '')}" data-i="${i}">${a.label}</button>`).join('')}</div></div>`;
    const prev = document.activeElement;
    const close = (v) => { wrap.remove(); prev?.focus?.(); res(v); };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      const bv = e.target.closest('[data-v]');
      if (b) { const a = actions[+b.dataset.i]; close(a.get ? a.get(wrap) : a.value); }
      else if (bv) close(bv.dataset.v);
      else if (e.target === wrap) close(null);
    });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(null); });
    document.body.appendChild(wrap);
    (wrap.querySelector('input,textarea') || wrap.querySelector('.modal-actions .btn:last-child')).focus();
  });
}

// ───── 複製 ─────
export async function copyText(text, what = '內容') {
  try { await navigator.clipboard.writeText(text); toast(`已複製${what}`, 'ok'); return true; }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    if (ok) { toast(`已複製${what}`, 'ok'); return true; }
    await modal({ title: '請手動複製', body: `<p>瀏覽器不允許自動複製，請長按或全選下方文字後複製。</p><textarea class="copybox" rows="10" readonly>${esc(text)}</textarea>` });
    return false;
  }
}

// ───── 下載 ─────
export const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (inFrame) toast('若沒有開始下載，代表目前的預覽環境封鎖下載；請改用正式網站。', 'warn');
}

export function fileSafe(s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) || '作品'; }

export function details(summary, inner, open = false, cls = '') {
  return `<details class="fold ${cls}"${open ? ' open' : ''}><summary>${summary}</summary><div class="fold-body">${inner}</div></details>`;
}
