import * as store from './store.js';
import { S, esc, setPath, getPath, toggleChip, addChip, renderGroup, groupEl, groupOpt, resetGroups, toast, modal, copyText, download, fileSafe, txt, inFrame } from './ui.js';
import { MODULES, ELEMENTS, PRINCIPLES, TRANSLATIONS } from './lesson-data.js';
import * as V from './views.js';
import * as T from './text.js';
import * as QR from './qr.js';
import { drawCover, coverBlob, coverDataUrl, ensureFonts } from './cover.js';
import { fullHTML, printHTML, runHeadHTML, displayHTML, portfolioDraft, pfDefaultCaption } from './print.js';
import { renderPortfolio, portfolioPDF } from './portfolio.js';
import { LESSON } from './lesson-data.js';
import { summaryPDF, fullPDF } from './pdf.js';
import { mainSVG, prismSVG } from './stand.js';
import { buildDemo, demoImages } from './demo.js';
import * as G from './guide.js';

const imgs = {};     // key → object URL
const imgEls = {};   // key → HTMLImageElement（給 canvas 用）
let route = '';
let saveTimer = null;

// ───────── 圖片 ─────────
async function refreshImage(key) {
  if (imgs[key]) URL.revokeObjectURL(imgs[key]);
  delete imgs[key]; delete imgEls[key];
  const b = await store.getImage(key);
  if (b) { imgs[key] = URL.createObjectURL(b); try { imgEls[key] = await store.loadImg(imgs[key]); } catch {} }
}
async function refreshImages() { for (const k of store.IMAGE_KEYS) await refreshImage(k); }
function paintImages() { document.querySelectorAll('[data-img]').forEach((el) => { const u = imgs[el.dataset.img]; if (u) el.src = u; }); }
const has = () => ({ artwork: !!imgs.artwork, drawingOriginal: !!imgs.drawingOriginal, drawingAdjusted: !!imgs.drawingAdjusted, coverCustom: !!imgs.coverCustom });
const drawingImg = () => imgEls.drawingAdjusted || imgEls.drawingOriginal || null;

// ───────── 儲存 ─────────
function changed(immediate = false) {
  S.state.demo = S.state.demo && true;
  setSaveStatus('儲存中…');
  clearTimeout(saveTimer);
  const go = async () => { const ok = await store.saveState(S.state); updateProfBtn(); setSaveStatus(ok ? `已自動儲存 ${new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}` : '⚠ 無法儲存，請下載 JSON 備份'); updateProgress(); };
  if (immediate) go(); else saveTimer = setTimeout(go, 350);
}
function updateProfBtn() {
  const b = document.getElementById('profbtn'); if (!b) return;
  const lab = store.profileLabel(S.state);
  b.textContent = '目前學生：' + (lab || '未填姓名');
}
// ───────── 切換學生（一台平板多位學生） ─────────
async function askPin(label) {
  const v = await modal({ title: `輸入 ${esc(label || '這位學生')} 的密碼`, body: '<p>這份資料設了 4 位數密碼。</p><input type="password" inputmode="numeric" maxlength="4" id="pinin" aria-label="密碼" autocomplete="off">', actions: [{ label: '取消', value: null, cls: 'ghost' }, { label: '開啟', get: (w) => w.querySelector('#pinin').value.trim() }] });
  return v;
}
async function openProfile(id) {
  const info = store.profileInfo(id);
  if (info.pin) {
    const pin = await askPin(info.label);
    if (pin === null) return false;
    if ((await store.hashPin(pin)) !== info.pin) { toast('密碼不對，請再試一次', 'warn'); return false; }
  }
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; await store.saveState(S.state); }
  store.switchProfile(id); location.hash = '#home'; location.reload(); return true;
}
async function switchStudent() {
  const cur = store.currentProfile();
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; await store.saveState(S.state); }
  const list = store.listProfiles().filter((p) => p.id === cur || p.label || p.updatedAt);
  const row = (p) => `<li class="prof-row${p.id === cur ? ' cur' : ''}"><div><b>${esc(p.label || '（尚未填班級座號姓名）')}</b>${p.pin ? ' <span class="lock">🔒</span>' : ''}<small>${p.updatedAt ? '最後儲存 ' + new Date(p.updatedAt).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '尚未開始'}</small></div>${p.id === cur ? '<span class="tagcur">使用中</span>' : `<button type="button" class="btn small primary" data-v="open:${p.id}">開啟</button>`}<button type="button" class="btn small ghost danger" data-v="del:${p.id}" aria-label="刪除">刪除</button></li>`;
  const v = await modal({ title: '切換學生', wide: true, body: `<p class="hint">這台裝置上的學生資料。每位學生的回答與圖片分開保存，互不覆蓋。點自己那一列的「開啟」；第一次使用請按「新增學生」。</p><ul class="prof-list">${list.map(row).join('')}</ul><p class="note">資料只存在這台裝置的這個瀏覽器。學期結束或換裝置前，請先在 08 按 G 下載 JSON 備份。</p>`, actions: [{ label: '關閉', value: null, cls: 'ghost' }, { label: '＋ 新增學生', value: 'new' }] });
  if (!v) return;
  if (v === 'new') {
    const pin = await modal({ title: '新增學生', body: '<p>會開啟一份全新的空白資料，前一位同學的資料仍會保留。</p><label for="newpin">設定 4 位數密碼（選填，設了之後別人打不開你的資料）</label><input type="password" inputmode="numeric" maxlength="4" id="newpin" autocomplete="off" placeholder="不設密碼可留空">', actions: [{ label: '取消', value: null, cls: 'ghost' }, { label: '開始', get: (w) => w.querySelector('#newpin').value.trim() }] });
    if (pin === null) return;
    if (pin && !/^\d{4}$/.test(pin)) return toast('密碼請輸入 4 位數字', 'warn');
    const id = store.newProfile(pin ? await store.hashPin(pin) : '');
    store.switchProfile(id); location.hash = '#m1'; location.reload(); return;
  }
  const [op, id] = v.split(':');
  if (op === 'open') return openProfile(id);
  if (op === 'del') {
    const info = store.profileInfo(id);
    if (info.pin) { const pin = await askPin(info.label); if (pin === null) return; if ((await store.hashPin(pin)) !== info.pin) return toast('密碼不對，資料未刪除', 'warn'); }
    const c = await modal({ title: `刪除「${esc(info.label || '未填姓名')}」的資料？`, body: '<p>會刪除這位學生在這台裝置上的<b>所有回答與圖片</b>，無法復原。請先確認已下載 JSON 備份與 PDF。</p><p>請輸入「刪除」兩個字確認。</p><input type="text" id="confirmdel" aria-label="輸入刪除">', actions: [{ label: '取消', value: null, cls: 'ghost' }, { label: '永久刪除', cls: 'danger', get: (w) => w.querySelector('#confirmdel').value.trim() }] });
    if (c !== '刪除') { if (c !== null) toast('沒有輸入「刪除」，資料未刪除', 'warn'); return; }
    await store.deleteProfile(id);
    if (id === cur) { const next = store.listProfiles().find((p) => p.id !== id && (p.label || p.updatedAt)); store.switchProfile(next ? next.id : 'default'); location.hash = '#home'; location.reload(); return; }
    toast('已刪除', 'ok'); return switchStudent();
  }
}
function setSaveStatus(t) { const el = document.getElementById('savestatus'); if (el) el.textContent = t; }

// ───────── 進度 ─────────
function progress() {
  const s = S.state; const p = {};
  const any = (o) => JSON.stringify(o).replace(/"(mode|layout|font|size|color|bg|pos|margin|border|rot|fine|zoom|dx|dy)":[^,}]*/g, '').match(/"[^"]+":"[^"]+"|\[\s*"/);
  p.m1 = imgs.artwork && (txt('basic.artist') || txt('basic.title')) ? 'done' : (imgs.artwork || any(s.basic) ? 'doing' : 'todo');
  const els = ELEMENTS.filter((e) => T.elementFilled(s, e)).length;
  p.m2 = els >= 2 || txt('describe.mine').length >= 40 ? 'done' : els || txt('describe.mine') ? 'doing' : 'todo';
  p.m3 = s.analyze.selected.some((id) => T.principleHasEvidence(s, id)) || txt('analyze.mine').length >= 40 ? 'done' : s.analyze.selected.length || txt('analyze.mine') ? 'doing' : 'todo';
  p.m4 = txt('interpret.sentence') && (s.interpret.themes.length || s.interpret.emotions.length || txt('interpret.q1')) ? 'done' : T.interpretText(s) || txt('interpret.mine') ? 'doing' : 'todo';
  p.m5 = txt('judge.why') ? 'done' : T.judgeText(s) || txt('judge.mine') ? 'doing' : 'todo';
  p.m6 = txt('song.title') && (txt('song.lyrics') || txt('song.style') || txt('song.imagine')) ? 'done' : (s.song.material.length || txt('song.intent') || txt('song.title')) ? 'doing' : 'todo';
  p.m7 = imgs.drawingOriginal && txt('song.title') ? 'done' : imgs.drawingOriginal || Object.values(s.drawing.prep).some((x) => (x || '').trim()) ? 'doing' : 'todo';
  const refl = ['r1', 'r2', 'r3', 'r4', 'r5'].filter((k) => T.reflectAnswer(s, k)).length;
  p.m8 = refl >= 3 ? 'done' : refl ? 'doing' : 'todo';
  return p;
}
function updateProgress() {
  const p = progress();
  const done = Object.values(p).filter((x) => x === 'done').length;
  document.querySelectorAll('.stepper a[data-m]').forEach((a) => { a.dataset.st = p[a.dataset.m]; a.title = `${a.textContent.trim()}：${{ done: '已完成', doing: '進行中', todo: '未開始' }[p[a.dataset.m]]}`; });
  const bar = document.getElementById('pbar'); if (bar) { bar.style.width = `${(done / 8) * 100}%`; bar.parentElement.setAttribute('aria-valuenow', done); }
  const pt = document.getElementById('ptext'); if (pt) pt.textContent = `已完成 ${done}／8`;
  return p;
}

// ───────── 即時更新區 ─────────
const LIVE = {
  describe: () => T.describeText(S.state),
  analyze: () => T.analyzeText(S.state),
  interpret: () => T.interpretText(S.state),
  judge: () => T.judgeText(S.state),
  reviewPrompt: () => T.reviewPrompt(S.state, S.state.review.mode),
  songPrompt: () => T.songPrompt(S.state),
  coverPrompt: () => T.coverPrompt(S.state),
  anaStatus: () => { const n = S.state.analyze.selected.filter((id) => T.principleHasEvidence(S.state, id)).length; const m = S.state.analyze.selected.length; return m ? `已選 ${m} 項，其中 ${n} 項有具體畫面證據（位置＋構成元素）。${n ? '' : '請至少為一項補上位置與構成元素。'}` : '尚未選擇形式原則。'; },
  songQR: { html: () => qrPanel(S.state.share.songUrl, 'song') },
  pdfWho: { html: () => V.pdfWho(S.state) },
  pfNameNote: { html: () => V.pfNameNote(S.state) },
};
ELEMENTS.forEach((e) => { LIVE['el-' + e.id] = () => T.elementText(S.state, e) || ''; });
PRINCIPLES.forEach((p) => { LIVE['pr-' + p.id] = () => T.principleText(S.state, p); LIVE['ev-' + p.id] = () => (T.principleHasEvidence(S.state, p.id) ? '✓ 已有具體畫面證據' : '請補上「位置」與「構成元素」作為畫面證據'); });

function qrPanel(url, kind) {
  url = (url || '').trim();
  if (!url) return '<p class="muted">貼上網址後，這裡會產生可掃描的 QR Code。</p>';
  if (QR.isLocalUrl(url)) return '<p class="warn">這是只存在你自己裝置上的網址（blob:/file:/localhost），別人掃描無法開啟。請改用雲端分享連結。</p>';
  if (!QR.isUrl(url)) return '<p class="warn">網址格式不正確，請貼上以 https:// 開頭的完整網址。</p>';
  return `<div class="qr">${QR.svg(url, { size: 168 })}<div><p class="small url">${esc(url)}</p><div class="row"><a class="btn small ghost" href="${esc(url)}" target="_blank" rel="noopener">開啟連結測試 ↗</a><button type="button" class="btn small" data-act="dlQR1">下載 QR Code</button></div><p class="hint">${kind === 'song' ? '請確認歌曲分享權限，其他人能正常播放。' : '請確認雲端檔案的分享權限，並避免公開不必要的個資。'}</p></div></div>`;
}
function updateLive() {
  document.querySelectorAll('[data-live]').forEach((el) => {
    const f = LIVE[el.dataset.live]; if (!f) return;
    if (typeof f === 'object') { const h = f.html(); if (el._h !== h) { el.innerHTML = h; el._h = h; } return; }
    const v = f(); if (el.tagName === 'PRE') el.textContent = v; else el.innerHTML = v ? esc(v).replace(/\n/g, '<br>') : '<span class="muted">選擇詞彙或填寫後，這裡會即時整理成文字。</span>';
  });
  if (route === 'm7') renderCoverPreview();
}

// ───────── 版面 ─────────
function shell() {
  document.getElementById('stepper').innerHTML = `<a href="#home" class="home" data-r="home">首頁</a><a href="#guide" class="guide" data-r="guide">流程與範本</a>${MODULES.map((m) => `<a href="#${m.id}" data-m="${m.id}" data-r="${m.id}"><span>${m.no}</span>${m.short}</a>`).join('')}`;
}
async function render() {
  const r = (location.hash || '').replace('#', '') || 'home';
  const known = r === 'home' || r === 'guide' || MODULES.some((m) => m.id === r);
  route = known ? r : 'home';
  if (route !== 'home' && route !== 'guide') { S.lastRoute = route; store.setPref('route', route); }
  resetGroups();
  const view = document.getElementById('view');
  const p = progress();
  const h = has();
  const views = { guide: G.guidePage, home: () => V.home(p), m1: () => V.m1(h.artwork), m2: V.m2, m3: V.m3, m4: V.m4, m5: V.m5, m6: V.m6, m7: () => V.m7(h), m8: () => V.m8(h) };
  view.innerHTML = views[route]();
  const showArt = ['m2', 'm3', 'm4', 'm5', 'm6', 'm7'].includes(route);
  document.body.classList.toggle('with-art', showArt);
  document.getElementById('artslot').innerHTML = showArt ? V.artPanel(h.artwork) : '';
  if (showArt && window.matchMedia('(max-width: 999px)').matches) document.querySelector('.artpanel')?.removeAttribute('open');
  document.querySelectorAll('.stepper a').forEach((a) => a.setAttribute('aria-current', a.dataset.r === route ? 'step' : 'false'));
  const cur = document.querySelector('.stepper a[aria-current=step]'); const sp = document.getElementById('stepper');
  if (cur && sp) sp.scrollLeft = cur.offsetLeft - sp.clientWidth / 2 + cur.clientWidth / 2;
  const i = MODULES.findIndex((m) => m.id === route);
  document.getElementById('pager').innerHTML = route === 'guide' ? '<a class="btn ghost" href="#home">← 首頁</a><a class="btn primary" href="#m1">開始 01 選作品 →</a>' : route === 'home' ? '' : `${i > 0 ? `<a class="btn ghost" href="#${MODULES[i - 1].id}">← ${MODULES[i - 1].no} ${MODULES[i - 1].short}</a>` : '<a class="btn ghost" href="#home">← 首頁</a>'}<span class="hint">沒完成也可以先往下走</span>${i < MODULES.length - 1 ? `<a class="btn primary" href="#${MODULES[i + 1].id}">${MODULES[i + 1].no} ${MODULES[i + 1].short} →</a>` : ''}`;
  paintImages(); updateLive(); updateProgress();
  if (route === 'guide') paintGuideImages();
  if (route === 'm2') setupEyedrop();
  if (route === 'm7') { setupAdjust(); ensureFonts(S.state.cover.font).then(renderCoverPreview); }
}
// 重新繪製時保留展開／收合狀態與捲動位置
async function rerender() {
  const y = window.scrollY;
  const open = [...document.querySelectorAll('#view details')].map((d) => (d.id || d.querySelector('summary')?.textContent || '') + '|' + d.open);
  const r = route;
  await render();
  if (r === route) {
    const map = new Map(open.map((x) => { const i = x.lastIndexOf('|'); return [x.slice(0, i), x.slice(i + 1) === 'true']; }));
    document.querySelectorAll('#view details').forEach((d) => { const k = d.id || d.querySelector('summary')?.textContent || ''; if (map.has(k)) d.open = map.get(k); });
  }
  window.scrollTo(0, y);
}

// ───────── 事件 ─────────
function onInput(e) {
  const el = e.target;
  if (el.dataset.actInput === 'pickColor' && e.type === 'change') { addSwatch('自訂色', el.value); return; }
  const path = el.dataset.bind; if (!path) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.dataset.num) { v = parseFloat(v); const o = document.querySelector(`[data-out="${path}"]`); if (o) o.textContent = `${v.toFixed(+el.step < 1 ? 1 : 0)}${el.dataset.unit || ''}`; }
  setPath(path, v);
  changed();
  updateLive();
  if (path.startsWith('drawing.adjust')) drawAdjust();
  if (path === 'cover.font') ensureFonts(v).then(renderCoverPreview);
}
async function onClick(e) {
  const chip = e.target.closest('[data-gid]');
  if (chip) {
    const gid = chip.dataset.gid; toggleChip(gid, chip.dataset.v);
    if (groupOpt(gid).rerender) rerender(); else { const g = groupEl(gid); if (g) g.outerHTML = renderGroup(gid); }
    changed(); updateLive(); return;
  }
  const add = e.target.closest('[data-addbtn]');
  if (add) { const gid = add.dataset.addbtn; const inp = document.querySelector(`[data-add="${gid}"]`); addCustom(gid, inp); return; }
  const a = e.target.closest('[data-act]');
  if (a && ACT[a.dataset.act]) { e.preventDefault(); await ACT[a.dataset.act](a); }
}
function addCustom(gid, inp) {
  if (!inp || !inp.value.trim()) { inp?.focus(); return; }
  addChip(gid, inp.value); const g = groupEl(gid); if (g) g.outerHTML = renderGroup(gid);
  changed(); updateLive(); document.querySelector(`[data-add="${gid}"]`)?.focus();
}
function onKey(e) { if (e.key === 'Enter' && e.target.dataset.add) { e.preventDefault(); addCustom(e.target.dataset.add, e.target); } }

async function onUpload(e) {
  const inp = e.target; if (!inp.dataset.upload) return;
  const f = inp.files?.[0]; if (!f) return;
  const key = inp.dataset.upload;
  // iPhone 可能給 HEIC／HEIF，或沒有標示檔案類型：一律先試著讀，讀得到就轉成 JPEG 保存
  const isImg = /^image\//.test(f.type) || !f.type || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name || '');
  if (!isImg) { toast('請選擇照片或圖片檔', 'warn'); inp.value = ''; return; }
  if (f.size > 30 * 1024 * 1024) { toast('圖片超過 30 MB，請先縮小或重新拍攝', 'warn'); inp.value = ''; return; }
  toast('處理圖片中…');
  try {
    if (key === 'artwork') await store.putImage('artwork', await store.compress(f, 1800, 0.88));
    else if (key === 'coverCustom') await store.putImage('coverCustom', await store.compress(f, 2000, 0.92));
    else if (key === 'evidence') { await store.putImage('evidence', await store.compress(f, 1600, 0.86)); if (![1, 2, 3, 4].some((i) => S.state.pf[`p${i}`] === '自選照片')) S.state.pf.p4 = '自選照片'; }
    else {
      // 手繪原始照片：8 MB 以內原檔保存；過大才等比縮小（不改變內容）
      // JPEG／PNG 原檔 8 MB 內原樣保存（複製成一般 Blob，iOS Safari 才存得進 IndexedDB）；HEIC 等其他格式轉成 JPEG
      const keep = f.size <= 8 * 1024 * 1024 && /^image\/(jpeg|png|webp)$/.test(f.type) ? new Blob([await f.arrayBuffer()], { type: f.type }) : await store.compress(f, 3200, 0.95);
      await store.putImage('drawingOriginal', keep);
      await store.delImage('drawingAdjusted');
      S.state.drawing.adjust = { rot: 0, fine: 0, zoom: 1, dx: 0, dy: 0 };
      S.state.drawing.uploadedAt = new Date().toISOString();
    }
    await refreshImages(); changed(true); rerender(); toast('圖片已儲存在這台裝置', 'ok');
  } catch (err) {
    console.warn(err);
    if (err.message === 'UNREADABLE') toast('這個瀏覽器讀不懂這張照片的格式（常見於 iPhone 的 HEIC）。請先把照片「截圖」再上傳，或到 iPhone「設定 → 相機 → 格式」改成「最相容」後重拍。', 'warn');
    else if (/quota|QuotaExceeded/i.test(err.name + err.message)) toast('裝置儲存空間不足，照片存不進去。請先清出空間，或刪除不需要的圖片。', 'warn');
    else toast('照片存不進這台裝置（' + (err.name || '') + '）。若在 LINE 或「無痕瀏覽」中開啟，請改用 Safari 一般視窗開啟網站。', 'warn');
  } finally { inp.value = ''; }
}

// ───────── 動作 ─────────
const ACT = {
  mode: (a) => { S.state.modes[a.dataset.k] = a.dataset.v; changed(); rerender(); },
  reviewMode: (a) => { S.state.review.mode = a.dataset.v; changed(); rerender(); },
  fillFinal: (a) => {
    const k = a.dataset.k; const cur = txt(`${k}.final`); const auto = LIVE[a.dataset.live]();
    const val = [txt(`${k}.mine`), auto].filter(Boolean).join('\n');
    if (!val) return toast('目前還沒有可帶入的內容', 'warn');
    if (cur && !a.dataset.sure) { a.dataset.sure = '1'; a.textContent = '再按一次覆蓋「我的確認版本」'; return; }
    setPath(`${k}.final`, val); changed(); rerender();
  },
  copyStepPrompt: (a) => {
    const k = a.dataset.k; const c = S.state.stepAI[k] || {};
    if (!(c.look && c.feat && c.feel)) return toast('請先完成三項確認：觀看作品、選擇特徵、選擇感受', 'warn');
    copyText(T.stepOrganizePrompt(S.state, k), '提示詞');
  },
  copyReview: () => copyText(T.reviewPrompt(S.state, S.state.review.mode), '提示詞'),
  copySong: () => copyText(T.songPrompt(S.state), '歌詞提示詞'),
  copyCover: () => copyText(T.coverPrompt(S.state), '封面設計提示詞'),
  copyStyle: () => { const s = txt('song.style') || T.styleDraft(S.state); if (!s) return toast('請先填寫或產生 Style', 'warn'); copyText(s, 'Style'); },
  styleDraft: () => { const d = T.styleDraft(S.state); if (!d) return toast('請先在 B 選擇音樂風格詞彙', 'warn'); setPath('song.style', d); changed(); rerender(); },
  copyPadlet: () => copyText(T.padletText(S.state), 'Padlet 繳交內容'),
  previewPadlet: () => modal({ title: 'Padlet 繳交內容', body: `<p class="hint">網站不會自動發布到 Padlet。請複製後自行貼上。</p><textarea class="copybox" rows="16" readonly>${esc(T.padletText(S.state))}</textarea>`, wide: true, actions: [{ label: '關閉', value: null, cls: 'ghost' }, { label: '複製', value: 'c' }] }).then((v) => v === 'c' && copyText(T.padletText(S.state), 'Padlet 繳交內容')),
  togglePrinciple: (a) => { const s = S.state.analyze.selected; const i = s.indexOf(a.dataset.id); if (i >= 0) s.splice(i, 1); else s.push(a.dataset.id); changed(); rerender(); },
  addSwatch: (a) => addSwatch(a.dataset.n, a.dataset.h),
  delSwatch: (a) => { S.state.describe.color.swatches.splice(+a.dataset.i, 1); changed(); rerender(); },
  seedMat: () => {
    const seed = T.songMaterialSeed(S.state); const cur = S.state.song.material;
    const have = new Set(cur.map((x) => x.k + '|' + x.v)); let n = 0;
    seed.forEach((x) => { if (!have.has(x.k + '|' + x.v)) { cur.push(x); n++; } });
    changed(); rerender(); toast(n ? `已帶入 ${n} 項素材` : '沒有新的素材可帶入（請先完成鑑賞步驟）', n ? 'ok' : 'warn');
  },
  addMat: () => { S.state.song.material.push({ k: '其他', v: '' }); changed(); rerender(); },
  delMat: (a) => { S.state.song.material.splice(+a.dataset.i, 1); changed(); rerender(); },
  addAI: () => { if (!S.state.reflect.ai.length) S.state.reflect.ai.push({}); S.state.reflect.ai.push({}); changed(); rerender(); },
  delAI: (a) => { S.state.reflect.ai.splice(+a.dataset.i, 1); changed(); rerender(); },
  delImage: async (a) => {
    const k = a.dataset.k;
    const ok = await modal({ title: '刪除圖片？', body: `<p>${k === 'artwork' ? '作品圖片' : k === 'coverCustom' ? '上傳的 CD 封面設計圖' : '手繪原始照片與校正後圖片'}會從這台裝置刪除，無法復原。</p>`, actions: [{ label: '取消', value: false, cls: 'ghost' }, { label: '刪除', value: true, cls: 'danger' }] });
    if (!ok) return;
    await store.delImage(k); if (k === 'drawingOriginal') await store.delImage('drawingAdjusted');
    await refreshImages(); changed(true); rerender(); toast('已刪除');
  },
  zoomArt: () => modal({ title: `${esc(S.state.basic.artist || '')}《${esc(S.state.basic.title || '作品')}》`, body: `<img src="${imgs.artwork}" alt="" style="width:100%;height:auto">`, wide: true }),
  // 手繪校正
  rot: (a) => { const d = S.state.drawing.adjust; d.rot = ((d.rot || 0) + +a.dataset.v + 360) % 360; changed(); drawAdjust(); },
  adjReset: () => { S.state.drawing.adjust = { rot: 0, fine: 0, zoom: 1, dx: 0, dy: 0 }; changed(); rerender(); },
  adjApply: async () => {
    const c = document.createElement('canvas'); c.width = c.height = 2000; paintAdjust(c, false);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95));
    await store.putImage('drawingAdjusted', b); await refreshImages(); changed(true); rerender(); toast('已套用校正（原始照片仍保留）', 'ok');
  },
  // 封面
  layout: (a) => { S.state.cover.layout = a.dataset.v; changed(); document.querySelectorAll('[data-act="layout"]').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === a.dataset.v)); renderCoverPreview(); },
  dlCover: async () => {
    if (imgs.coverCustom) { const bl = await (await fetch(imgs.coverCustom)).blob(); return download(bl, `CD封面_${fileSafe(S.state.song.title)}_上傳版.${bl.type.includes('png') ? 'png' : 'jpg'}`); }
    if (!drawingImg()) toast('還沒有上傳手繪作品，下載的封面會是空白版面', 'warn');
    const b = await coverBlob(drawingImg(), coverOpt());
    download(b, `CD封面_${fileSafe(S.state.song.title)}_2000px.png`);
  },
  dlQR1: async () => dlQR(S.state.share.songUrl, '歌曲QR'),
  // 輸出
  previewDisplay: async () => previewSheet('display'),
  previewPortfolio: async () => previewPortfolio(),
  previewStand: async () => previewSheet('stand'),
  previewPrism: async () => previewSheet('prism'),
  previewPrismB4: async () => previewSheet('prismB4'),
  pdfDisplay: async (a) => makePDF('display', a),
  pdfPortfolio: async (a) => makePortfolio(a),
  printDisplay: async () => printHTML('summary', displayHTML(S.state, await printImgs())),
  pfDraft: async () => {
    const pf = S.state.pf, d = portfolioDraft(S.state);
    const filled = ['overview', 'learning', 'reflection'].filter((k) => (pf[k] || '').trim());
    if (filled.length) {
      const ok = await modal({ title: '要覆蓋已寫的內容嗎？', body: '<p>成果概述、學習內容、心得與省思已經有內容。帶入草稿會<b>取代</b>這些文字。</p>', actions: [{ label: '取消', value: false, cls: 'ghost' }, { label: '只補空白的欄位', value: 'blank', cls: 'ghost' }, { label: '全部取代', value: true }] });
      if (!ok) return;
      for (const k of Object.keys(d)) if (ok === true || !(pf[k] || '').trim()) pf[k] = d[k];
    } else Object.assign(pf, d);
    changed(); rerender(); toast('已帶入草稿，請改成自己的話', 'ok');
  },
  printFull: async () => printHTML('full', fullHTML(S.state, await printImgs())),
  printStand: async () => printHTML('stand', `<div class="diesheet">${mainSVG(await standData())}</div>`),
  printPrism: async () => printHTML('stand', `<div class="diesheet">${prismSVG(await standData())}</div>`),
  printPrismB4: async () => printHTML('standB4', `<div class="diesheet b4">${prismSVG(await standData(), 'B4')}</div>`),
  exportJSON: async () => {
    const obj = await store.exportBackup(S.state);
    download(new Blob([JSON.stringify(obj)], { type: 'application/json' }), `從畫到歌_備份_${fileSafe(S.state.basic.name || S.state.share.publicName)}_${new Date().toISOString().slice(0, 10)}.json`);
    store.setPref('lastBackup', new Date().toISOString());
  },
  importJSON: () => document.getElementById('importfile').click(),
  loadDemo: async () => {
    const ok = await modal({ title: '載入完整範本（林玉山〈蓮池〉）？', body: '<p>示範資料會<b>取代</b>目前這台裝置上的學習內容。若已有自己的內容，請先下載 JSON 備份。</p><p class="hint">範本以林玉山〈蓮池〉（1930，國立臺灣美術館典藏）為例。作品仍受著作權保護，網站不收錄圖片，以資料卡代替；示範學生的手繪與封面為網站繪製的再創作。範本僅供參考，請用自己的觀察作答。</p>', actions: [{ label: '取消', value: false, cls: 'ghost' }, { label: '載入示範', value: true }] });
    if (!ok) return;
    const { state, images } = await buildDemo();
    await store.clearAll();
    for (const [k, b] of Object.entries(images)) await store.putImage(k, b);
    S.state = store.normalize(state); await store.saveState(S.state); await refreshImages();
    // 示範：依示範的校正設定產生校正後圖片（與學生按「套用校正」相同流程）
    const c = document.createElement('canvas'); c.width = c.height = 2000; paintAdjust(c, false);
    await store.putImage('drawingAdjusted', await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95))); await refreshImages();
    changed(true); location.hash = '#m1'; rerender(); toast('已載入示範資料', 'ok');
  },
  clearAll: async () => {
    const step1 = await modal({ title: '清除目前學生的資料？', body: '<p>這會刪除<b>目前這位學生</b>在這台裝置上的所有回答與圖片，無法復原（其他學生的資料不受影響）。建議先下載 JSON 備份。</p>', actions: [{ label: '取消', value: false, cls: 'ghost' }, { label: '先下載備份', value: 'backup', cls: 'ghost' }, { label: '繼續', value: true, cls: 'danger' }] });
    if (step1 === 'backup') return ACT.exportJSON();
    if (step1 !== true) return;
    const step2 = await modal({ title: '最後確認', body: '<p>請輸入「清除」兩個字，確認要刪除全部資料。</p><input type="text" id="confirmclear" aria-label="輸入清除">', actions: [{ label: '取消', value: null, cls: 'ghost' }, { label: '永久刪除', cls: 'danger', get: (w) => w.querySelector('#confirmclear').value.trim() }] });
    if (step2 !== '清除') { if (step2 !== null) toast('沒有輸入「清除」，資料未刪除', 'warn'); return; }
    await store.clearAll(); S.state = store.blankState(); await refreshImages(); location.hash = '#home'; rerender(); toast('已清除全部資料');
  },
  switchStudent: () => switchStudent(),
  showGuide: async (a) => { setTimeout(paintGuideImages, 0); const v = await modal({ title: '這一步的做法與範本', body: G.sectionHTML(a.dataset.m, { link: false }), wide: true, actions: [{ label: '看全部流程', value: 'all', cls: 'ghost' }, { label: '知道了，開始做', value: null }] }); if (v === 'all') location.hash = '#guide'; },
  gscroll: (a) => document.getElementById(a.dataset.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  printGuide: async () => { await paintGuideImages(); const html = G.guidePrintHTML().replace(/data-guideimg="(\w+)"/g, (m, k) => `src="${guideImgs[k]}" ${m}`); await printHTML('full', html); },
  menu: () => { const m = document.getElementById('menu'); const open = m.hidden; m.hidden = !open; document.getElementById('menubtn').setAttribute('aria-expanded', open); },
};

function addSwatch(name, hex) {
  const sw = S.state.describe.color.swatches;
  if (sw.some((x) => x.hex.toLowerCase() === hex.toLowerCase() && x.name === name)) return toast('這個色票已經加入了');
  sw.push({ name, hex, ratio: '' }); changed(); rerender();
}
async function dlQR(url, name) {
  if (!url || !QR.isUrl(url) || QR.isLocalUrl(url)) return toast('請先貼上可公開開啟的 https 網址', 'warn');
  download(await QR.pngBlob(url, 1024), `${name}_${fileSafe(S.state.song.title || S.state.share.publicName)}.png`);
}
const coverOpt = () => ({ ...S.state.cover, title: S.state.song.title || '', name: S.state.share.publicName || S.state.basic.name || '' });
async function coverSrc(px) {
  if (imgs.coverCustom) return toDataUrl(imgs.coverCustom);
  return drawingImg() ? coverDataUrl(drawingImg(), coverOpt(), px) : null;
}
async function printImgs() {
  return { artwork: imgs.artwork, drawing: imgs.drawingAdjusted || imgs.drawingOriginal, drawingOriginal: imgs.drawingOriginal, cover: await coverSrc(1400) };
}
let pdfBusy = false;
function pdfName(kind) {
  const b = S.state.basic, sh = S.state.share;
  const who = sh.hidePersonal && kind !== 'portfolio' ? (sh.publicName || '') : [b.className, b.seat && `${b.seat}號`, b.name].filter(Boolean).join('');
  return `從畫到歌_${{ display: 'A4平面展示版', portfolio: '課程學習成果檔案', full: '完整學習歷程' }[kind] || kind}_${fileSafe(who || '未署名')}.pdf`;
}
async function makePDF(kind, btn) {
  if (pdfBusy) return toast('PDF 製作中，請稍候');
  const b = S.state.basic;
  if (!S.state.share.hidePersonal && !(b.className && b.seat && b.name)) toast('提醒：還沒填完班級、座號、姓名（在「01 選作品」最上方），PDF 上會留空白', 'warn');
  pdfBusy = true;
  const label = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = '製作中…'; }
  try {
    const html = kind === 'display' ? displayHTML(S.state, await printImgs()) : fullHTML(S.state, await printImgs());
    const r = kind === 'display' ? await summaryPDF(html) : await fullPDF(html, runHeadHTML(S.state));
    window.__p2s.lastPDF = { kind, pages: r.pages, size: r.blob.size, name: pdfName(kind) };
    download(r.blob, pdfName(kind));
    toast(`已產生 PDF（${r.pages} 頁）`, 'ok');
  } catch (e) {
    console.warn(e); toast('PDF 製作失敗，請改用「預覽」→「列印／另存 PDF」', 'warn');
  } finally { pdfBusy = false; if (btn) { btn.disabled = false; btn.textContent = label; } }
}
async function toDataUrl(url) {
  const b = await (await fetch(url)).blob();
  return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
}
async function standData() {
  const s = S.state;
  const dk = imgs.drawingAdjusted || imgs.drawingOriginal;
  return { drawing: dk ? await toDataUrl(dk) : null, artwork: imgs.artwork ? await toDataUrl(imgs.artwork) : null, cover: await coverSrc(1500), front: imgs.coverCustom ? await toDataUrl(imgs.coverCustom) : null, title: s.song.title, name: s.share.publicName || '', artRef: s.basic.artist || s.basic.title ? `原作靈感：${s.basic.artist || ''}《${s.basic.title || ''}》` : '', concept: (s.song.concept || '').trim(), drawingConcept: (s.drawing.concept || '').trim(), author: s.share.hidePersonal ? (s.share.publicName || '') : (s.basic.name || s.share.publicName || ''), art: { artist: s.basic.artist, title: s.basic.title, year: s.basic.year, medium: s.basic.medium, size: s.basic.size, collection: s.basic.collection, imageSource: s.basic.imageSource, sourceUrl: s.basic.sourceUrl }, songUrl: s.share.songUrl, resultUrl: s.share.resultUrl };
}
// 課程學習成果檔案（學校格式）
async function portfolioData() {
  const st = S.state, b = st.basic, pf = st.pf, P = LESSON.portfolio;
  const pic = { '鑑賞的原作': imgs.artwork, '手繪原始照片': imgs.drawingOriginal, '校正後手繪': imgs.drawingAdjusted || imgs.drawingOriginal, 'CD 封面': null, '自選照片': imgs.evidence };
  const photos = [];
  for (const i of [1, 2, 3, 4]) {
    const k = pf[`p${i}`];
    const src = k === 'CD 封面' ? await coverSrc(1200) : pic[k] ? await toDataUrl(pic[k]) : null;
    photos.push({ src, cap: src ? ((pf[`c${i}`] || '').trim() || pfDefaultCaption(st, k)) : (pf[`c${i}`] || '').trim() });
  }
  const cls = (b.className || '').trim();
  return {
    subject: P.subject, unit: `${LESSON.title}（${LESSON.unit}）`, grade: P.grade,
    courseTime: (pf.courseTime || '').trim() || P.term, teacher: (pf.teacher || '').trim() || P.teacher,
    student: (b.name || '').trim(), cls: cls.replace(/^高一(\d+)班$/, (m, n) => `1${String(n).padStart(2, '0')}班`), seat: (b.seat || '').trim(),
    ...pfTexts(st), photos,
  };
}
// 學生沒在 08 自己寫時，PDF 先用學生前面寫過的內容自動整理（只整理學生自己的答案）
function pfTexts(st) {
  const pf = st.pf, has = !!(st.basic.title || st.basic.artist || st.song.title);
  const d = has ? portfolioDraft(st) : { overview: '', learning: '', reflection: portfolioDraft(st).reflection };
  const out = { auto: [] };
  for (const [k, n] of [['overview', '二、成果概述'], ['learning', '三、學習內容'], ['reflection', '四、心得與省思']]) {
    const own = (pf[k] || '').trim();
    out[k] = own || d[k] || '';
    if (!own && d[k]) out.auto.push(n);
  }
  return out;
}
const pfInk = () => (S.state.pf.ink === '黑色' ? '#222222' : '#1d3f9b');
function pfMissing(d) {
  const m = [];
  const who = [['學生姓名', d.student], ['班級', d.cls], ['座號', d.seat]].filter(([, v]) => !v).map(([k]) => k);
  if (who.length) m.push(`${who.join('、')}（填在「一、基本資料：學生」，也可在 01 填）`);
  if (!d.overview) m.push('二、成果概述'); if (!d.learning) m.push('三、學習內容'); if (!d.reflection) m.push('四、心得與省思');
  if (!d.photos.some((p) => p.src)) m.push('五、佐證資料（至少 1 張照片）');
  return m;
}
async function makePortfolio(btn) {
  if (pdfBusy) return toast('PDF 製作中，請稍候');
  pdfBusy = true;
  const label = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = '製作中…'; }
  try {
    const d = await portfolioData();
    const miss = pfMissing(d); if (miss.length) toast('提醒：還沒填 ' + miss.join('、'), 'warn');
    const r = await portfolioPDF(d, pfInk());
    const name = pdfName('portfolio');
    window.__p2s.lastPDF = { kind: 'portfolio', pages: r.pages, size: r.blob.size, name, overflow: r.overflow };
    download(r.blob, name);
    toast(`已產生課程學習成果檔案（${r.pages} 頁）${r.overflow.length ? '；' + r.overflow.join('、') + ' 字數太多，有部分文字放不下，請精簡' : ''}`, r.overflow.length ? 'warn' : 'ok');
  } catch (e) { console.warn(e); toast('PDF 製作失敗：' + e.message, 'warn'); }
  finally { pdfBusy = false; if (btn) { btn.disabled = false; btn.textContent = label; } }
}
async function previewPortfolio() {
  const d = await portfolioData();
  const { pages, overflow } = await renderPortfolio(d, pfInk());
  const miss = pfMissing(d);
  const warn = [d.auto.length ? `<p class="note">${d.auto.join('、')} 你還沒在 08「課程學習成果檔案」自己寫，已先用你前面寫過的內容自動整理。建議回到 08 修改成自己的話。</p>` : '', miss.length ? `<p class="warn">還沒填：${miss.join('、')}</p>` : '', overflow.length ? `<p class="warn">${overflow.join('、')} 字數太多，有部分文字放不下，請精簡。</p>` : ''].join('');
  const v = await modal({ title: '課程學習成果檔案預覽（A4 兩頁）', body: `${warn}<div class="sheetprev portfolio">${pages.map((c, i) => `<img src="${c.toDataURL('image/jpeg', 0.82)}" alt="第 ${i + 1} 頁">`).join('')}</div>`, wide: true, actions: [{ label: '返回修改', value: null, cls: 'ghost' }, { label: '下載 PDF', value: 'pdf' }] });
  if (v === 'pdf') makePortfolio();
}
async function previewSheet(kind) {
  let html;
  if (kind === 'display') html = displayHTML(S.state, await printImgs());
  else if (kind === 'full') html = fullHTML(S.state, await printImgs());
  else if (kind === 'prismB4') html = `<div class="diesheet b4">${prismSVG(await standData(), 'B4')}</div>`;
  else html = `<div class="diesheet">${(kind === 'prism' ? prismSVG : mainSVG)(await standData())}</div>`;
  const act = { display: 'printDisplay', full: 'printFull', stand: 'printStand', prism: 'printPrism', prismB4: 'printPrismB4' }[kind];
  const v = await modal({ title: { display: 'A4 平面展示版預覽', full: 'A4 完整學習歷程預覽', stand: '一體式背腳展架刀模預覽（需卡紙）', prism: 'A4 直立三角柱展架預覽（影印紙即可）', prismB4: 'B4 直立三角柱展架預覽（影印紙即可）' }[kind], body: `<div class="sheetprev ${kind}">${html}</div>${kind === 'stand' || kind === 'prism' || kind === 'prismB4' ? '<p class="note">列印時請選「實際大小／100%」，不要選「符合頁面」。印出後先用校正尺確認 50 mm。尚未經實體測試。</p>' : ''}`, wide: true, actions: [{ label: '關閉', value: null, cls: 'ghost' }, ...(kind === 'display' || kind === 'full' ? [{ label: '列印', value: 'p', cls: 'ghost' }, { label: '下載 PDF', value: 'pdf' }] : [{ label: '列印／另存 PDF', value: 'p' }])] });
  if (v === 'p') ACT[act]();
  if (v === 'pdf') makePDF(kind);
}

// ───────── 操作流程與範本 ─────────
let guideImgs = null;
async function paintGuideImages() {
  if (!guideImgs) { const im = await demoImages(); guideImgs = Object.fromEntries(Object.entries(im).map(([k, b]) => [k, URL.createObjectURL(b)])); }
  document.querySelectorAll('[data-guideimg]').forEach((el) => { el.src = guideImgs[el.dataset.guideimg]; });
}
// ───────── 取色器 ─────────
function setupEyedrop() {
  const c = document.getElementById('eyecanvas'); const box = document.querySelector('[data-eyedrop]');
  if (!c) return;
  const img = imgEls.artwork; if (!img) { box.hidden = true; return; }
  const w = Math.min(640, img.naturalWidth); const h = Math.round(w * img.naturalHeight / img.naturalWidth);
  c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  c.addEventListener('click', (e) => {
    const r = c.getBoundingClientRect(); const x = Math.round((e.clientX - r.left) * w / r.width), y = Math.round((e.clientY - r.top) * h / r.height);
    const d = g.getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data; let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
    const hex = '#' + [R, G, B].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
    addSwatch('取色', hex); toast('已加入取色色票，請替它命名並判斷比例');
  });
}

// ───────── 手繪校正 ─────────
function paintAdjust(c, guide = true) {
  const img = imgEls.drawingOriginal; if (!img) return;
  const g = c.getContext('2d'); const N = c.width; const a = S.state.drawing.adjust;
  g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
  const ang = ((a.rot || 0) + (a.fine || 0)) * Math.PI / 180;
  const rotW = Math.abs(img.naturalWidth * Math.cos(ang)) + Math.abs(img.naturalHeight * Math.sin(ang));
  const rotH = Math.abs(img.naturalWidth * Math.sin(ang)) + Math.abs(img.naturalHeight * Math.cos(ang));
  const base = guide ? 0.8 : 1; // 預覽時外圍保留 10% 看到裁切範圍外的部分
  const fit = Math.min(rotW, rotH); // 以短邊塞滿正方形
  const sc = (N * base / fit) * (a.zoom || 1);
  g.translate(N / 2 + (a.dx || 0) / 100 * N * base, N / 2 + (a.dy || 0) / 100 * N * base); g.rotate(ang); g.scale(sc, sc);
  g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  g.restore();
  if (guide) {
    const m = N * 0.1; g.save(); g.fillStyle = 'rgba(20,20,20,.45)';
    g.fillRect(0, 0, N, m); g.fillRect(0, N - m, N, m); g.fillRect(0, m, m, N - 2 * m); g.fillRect(N - m, m, m, N - 2 * m);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(m, m, N - 2 * m, N - 2 * m);
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(m + (N - 2 * m) * i / 3, m); g.lineTo(m + (N - 2 * m) * i / 3, N - m); g.moveTo(m, m + (N - 2 * m) * i / 3); g.lineTo(N - m, m + (N - 2 * m) * i / 3); g.stroke(); }
    g.restore();
  }
}
function drawAdjust() { const c = document.getElementById('adjcanvas'); if (c) paintAdjust(c, true); }
function setupAdjust() {
  drawAdjust();
  const c = document.getElementById('adjcanvas'); if (!c) return;
  let drag = null;
  c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, dx: S.state.drawing.adjust.dx || 0, dy: S.state.drawing.adjust.dy || 0 }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => {
    if (!drag) return; const r = c.getBoundingClientRect(); const a = S.state.drawing.adjust;
    a.dx = Math.max(-50, Math.min(50, drag.dx + (e.clientX - drag.x) / r.width / 0.8 * 100));
    a.dy = Math.max(-50, Math.min(50, drag.dy + (e.clientY - drag.y) / r.height / 0.8 * 100));
    drawAdjust();
  });
  const end = () => { if (drag) { drag = null; changed(); rerender(); } };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}

function renderCoverPreview() { const c = document.getElementById('covercanvas'); if (c) drawCover(c, drawingImg(), coverOpt()); }

// ───────── 啟動 ─────────
async function init() {
  shell();
  // 有密碼的學生資料：每次開啟網站先輸入密碼
  const me = store.profileInfo(store.currentProfile());
  let unlocked = false; try { unlocked = sessionStorage.getItem('p2s-unlocked') === me.id; } catch {}
  if (me.pin && !unlocked) {
    for (;;) {
      const v = await modal({ title: `這是「${esc(me.label || '一位同學')}」的資料`, body: '<p>請輸入密碼；不是你的話，請按「切換學生」。</p><input type="password" inputmode="numeric" maxlength="4" id="pinin" aria-label="密碼" autocomplete="off">', actions: [{ label: '切換學生', value: 'switch', cls: 'ghost' }, { label: '開啟', get: (w) => w.querySelector('#pinin').value.trim() }] });
      if (v && v !== 'switch' && (await store.hashPin(v)) === me.pin) { try { sessionStorage.setItem('p2s-unlocked', me.id); } catch {} break; }
      if (v === 'switch' || v === null) { await switchStudent(); continue; }
      toast('密碼不對，請再試一次', 'warn');
    }
  }
  const loaded = await store.loadState();
  S.state = loaded || store.blankState();
  S.lastRoute = store.getPref('route', 'm1');
  await refreshImages();
  document.addEventListener('input', onInput);
  document.addEventListener('change', (e) => { if (e.target.dataset.upload) onUpload(e); else if (e.target.dataset.actInput || e.target.tagName === 'SELECT' || e.target.type === 'checkbox' || e.target.type === 'color') onInput(e); });
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.getElementById('importfile').addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    const ok = await modal({ title: '匯入備份？', body: `<p>「${esc(f.name)}」會<b>取代</b>目前這台裝置上的學習內容。</p>`, actions: [{ label: '取消', value: false, cls: 'ghost' }, { label: '匯入', value: true }] });
    if (!ok) return;
    try { S.state = await store.importBackup(JSON.parse(await f.text())); await refreshImages(); rerender(); toast('已匯入備份', 'ok'); }
    catch (err) { toast('匯入失敗：' + err.message, 'warn'); }
  });
  document.getElementById('menu').addEventListener('click', (e) => { if (e.target.closest('[data-act]')) ACT.menu(); });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  window.addEventListener('beforeunload', () => { if (saveTimer) { clearTimeout(saveTimer); store.saveState(S.state); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) { clearTimeout(saveTimer); saveTimer = null; store.saveState(S.state); } });
  setSaveStatus(S.state.updatedAt ? `上次儲存 ${new Date(S.state.updatedAt).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '尚未開始');
  updateProfBtn();
  if (inFrame) document.body.classList.add('in-frame');
  await render();
  document.documentElement.dataset.ready = '1';
}
init().catch((e) => { console.error(e); document.getElementById('view').innerHTML = `<div class="card notice"><h2>網站無法啟動</h2><p>${esc(e.message)}</p><p>請確認瀏覽器允許儲存網站資料，或改用 Chrome／Edge 最新版。</p></div>`; });
window.__p2s = { S, ACT, store, T, refreshImages, render: () => render() }; // 供測試使用
