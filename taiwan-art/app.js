// 漫遊台灣藝術史 × AI 再創作：學生填寫 → 自動儲存在本機 → 產生 A4 成果單（列印／PDF）
// 純前端，沒有伺服器、沒有呼叫 AI API。資料存在 localStorage（只在這台裝置的這個瀏覽器）。
import qrcode from '../vendor/qrcode.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const KEY = 'ta102-v1', IMG = 'ta102-img-';
const IMGS = ['art', 'draw', 'cover'];

const VOCAB = {
  look: ['溫暖色調', '冷色調', '明暗對比強', '色彩鮮豔', '色彩淡雅', '對稱構圖', '三角構圖', '留白', '前景後景層次', '線條細膩', '線條粗獷', '筆觸厚重', '筆觸輕快', '寫實', '裝飾性', '光線氣氛'],
  mood: ['寧靜', '溫暖', '懷念', '希望', '孤獨', '熱鬧', '堅強', '浪漫', '神祕', '自由'],
  genre: [['抒情民謠', 'folk ballad, acoustic guitar'], ['流行', 'Mandopop, catchy'], ['搖滾', 'rock, electric guitar, drums'], ['爵士', 'jazz, piano, soft brass'], ['古典／管弦', 'orchestral, strings, cinematic'], ['電子', 'electronic, synth, chill'], ['嘻哈', 'hip hop, rap, beat'], ['台語歌謠', 'Taiwanese Hokkien song, nostalgic']],
  cover: [['水彩', 'soft watercolor illustration'], ['版畫', 'woodcut print, bold lines'], ['拼貼', 'paper collage'], ['膠彩／東方', 'Eastern gouache painting, gold leaf'], ['油畫', 'oil painting, thick brush strokes'], ['插畫', 'flat digital illustration'], ['攝影感', 'cinematic photograph'], ['極簡', 'minimalist graphic design']],
};
const LIMIT = { look: 3, mood: 2 };

const DEMO = {
  cls: '高一2班', seat: '12', name: '王小明',
  artist: '林玉山', work: '蓮池', year: '1930', media: '膠彩、絹', owner: '國立臺灣美術館', source: '國美館典藏網',
  artUrl: 'https://ntmofa-collections.ntmofa.gov.tw/GalData.aspx?RNO=M8MAMBM8MAMAMKMY',
  reason: '我選〈蓮池〉，因為清晨的蓮花很安靜，讓我想到外婆家附近的池塘。',
  look: ['裝飾性', '對稱構圖', '線條細膩'],
  judge: '畫家用金色背景和細膩的線條，讓蓮花看起來莊嚴又寧靜。',
  mood: ['寧靜', '懷念'], genre: '抒情民謠', words: '清晨、蓮葉上的露水、白鷺鷥',
  song: '晨光金蓮', songStyle: '抒情民謠、木吉他、溫柔女聲、慢板',
  songUrl: 'https://suno.com/song/0e437cb9-6422-423d-98dc-26bb0d128515',
  cover: '膠彩／東方',
  cSong: '畫裡的金色晨光，我用溫柔的木吉他和「露水」「微光」這些詞來表現。',
  cDraw: '我用蠟筆疊色畫出水面反光，最滿意的是蓮葉由深到淺的層次。',
  cCover: '我選東方膠彩風，因為金色背景最像原作那種安靜的光。',
  r1: '原來日治時期的臺灣畫家，會用膠彩畫臺灣本地的風景與植物。',
  r2: 'AI 的歌詞太空泛，我把它改成我真的在畫裡看到的白鷺鷥和露水。',
  r3: '選畫和手繪是我做的；AI 寫歌詞初稿，我刪掉跟畫無關的句子。',
  r4: '我看顏色有沒有統一、畫面有沒有重點；最滿意的是封面只用金色和綠色，很像原作。',
};

// ───────── 狀態與儲存 ─────────
let S = load();
let demo = false;
const D = () => (demo ? DEMO : S);
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; }
    $('#saveState').textContent = ok ? '已自動儲存 ' + new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : '⚠ 無法儲存（空間不足或無痕模式），請直接印出';
  }, 250);
}
const getImg = (n) => (demo ? '' : localStorage.getItem(IMG + n) || '');
function putImg(n, data) {
  try { if (data) localStorage.setItem(IMG + n, data); else localStorage.removeItem(IMG + n); return true; }
  catch { toast('這台裝置的空間不夠存這張圖，請換小一點的圖片'); return false; }
}

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2000); }

// ───────── 欄位 ─────────
function fillFields() {
  const cls = $('[data-k=cls]');
  if (cls.options.length < 2) { cls.add(new Option('請選擇', '')); for (let i = 1; i <= 11; i++) cls.add(new Option(`高一${i}班`, `高一${i}班`)); }
  $$('[data-k]').forEach((el) => { el.value = D()[el.dataset.k] ?? ''; el.readOnly = demo; if (el.tagName === 'SELECT') el.disabled = demo; });
  renderChips(); counts();
}
function bindFields() {
  $$('[data-k]').forEach((el) => el.addEventListener('input', () => { if (demo) return; S[el.dataset.k] = el.value.trim() ? el.value : ''; save(); update(); counts(); }));
}
function counts() {
  $$('[data-count]').forEach((c) => {
    const el = $(`[data-k=${c.dataset.count}]`), n = el.value.length, m = el.maxLength;
    c.textContent = `${n} / ${m} 字`; c.classList.toggle('full', n >= m);
  });
}
function renderChips() {
  $$('[data-chips]').forEach((box) => {
    const k = box.dataset.chips, single = box.hasAttribute('data-single');
    box.innerHTML = VOCAB[k].map((it) => {
      const v = Array.isArray(it) ? it[0] : it;
      const on = single ? D()[k] === v : arr(D()[k]).includes(v);
      return `<button type="button" aria-pressed="${on}" data-v="${esc(v)}">${esc(v)}</button>`;
    }).join('');
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-chips] button'); if (!b || demo) return;
  const box = b.parentElement, k = box.dataset.chips, v = b.dataset.v;
  if (box.hasAttribute('data-single')) S[k] = S[k] === v ? '' : v;
  else { let a = arr(S[k]); if (a.includes(v)) a = a.filter((x) => x !== v); else { a.push(v); if (LIMIT[k] && a.length > LIMIT[k]) a.shift(); } S[k] = a; }
  // 選了曲風而曲風欄還空著，就先幫忙填（學生可再改）
  if (k === 'genre' && S.genre && !S.songStyle) { S.songStyle = [S.genre, ...arr(S.mood)].join('、'); $('[data-k=songStyle]').value = S.songStyle; }
  save(); renderChips(); update();
});

// ───────── 圖片：縮小成 JPEG；封面裁成正方形 ─────────
async function toDataUrl(file, max, square) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
    const s = Math.min(1, max / Math.max(sw, sh));
    const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.84);
  } finally { URL.revokeObjectURL(url); }
}
function bindImages() {
  $$('[data-img]').forEach((input) => input.addEventListener('change', async () => {
    const f = input.files[0]; input.value = ''; if (!f || demo) return;
    try {
      const d = await toDataUrl(f, 1100, input.hasAttribute('data-square'));
      if (putImg(input.dataset.img, d)) { S['t_' + input.dataset.img] = Date.now(); save(); toast('圖片已放上'); }
    } catch { toast('這張圖片讀不出來，請改用 JPG 或 PNG（iPhone 可先截圖再上傳）'); }
    update();
  }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => { if (demo) return; putImg(b.dataset.del, ''); update(); toast('已移除'); }));
}
function thumbs() {
  IMGS.forEach((n) => { const t = $(`[data-thumb=${n}]`), d = getImg(n); t.hidden = !d; if (d) t.src = d; else t.removeAttribute('src'); });
}

// ───────── 提示詞 ─────────
const sub = (list, v) => { const it = list.find((x) => x[0] === v); return it ? it[1] : ''; };
const or = (v, ph) => (String(v || '').trim() ? v : ph);
function prompts() {
  const d = D(), art = `${or(d.artist, '（藝術家）')}〈${or(d.work, '作品名')}〉（${or(d.year, '年代')}，${or(d.media, '媒材')}）`;
  $('#pAppr').textContent =
`我是高中生，正在鑑賞臺灣藝術家${art}。我會上傳這件作品的圖片。
請你當我的美術老師：
1. 指出 3 個我可以仔細觀察的地方（色彩、構圖、線條或筆觸），說明你在圖上哪裡看到。
2. 問我最多 3 個問題，幫我想想這件作品給我的感覺。
3. 不要直接幫我寫答案；不確定的作品背景請說「不確定」，不要編造。`;
  $('#pLyric').textContent =
`請幫我寫一首中文歌詞初稿，靈感來自臺灣藝術家${art}。
・我看到的畫面特色：${or(arr(d.look).join('、') || d.judge, '（請在 01 選擇）')}
・歌曲心情：${or(arr(d.mood).join('、'), '（請在上方選擇）')}
・一定要出現的畫面：${or(d.words, '（請在上方填寫）')}
・曲風：${or(d.genre, '（請在上方選擇）')}
格式：主歌 [Verse]、副歌 [Chorus] 各一段，再一段 [Verse] 和 [Chorus]，總長不超過 16 行；用具體的畫面描寫，少用空泛的形容詞。`;
  $('#pStyle').textContent = [sub(VOCAB.genre, d.genre), arr(d.mood).map((m) => ({ 寧靜: 'calm', 溫暖: 'warm', 懷念: 'nostalgic', 希望: 'hopeful', 孤獨: 'lonely', 熱鬧: 'lively', 堅強: 'powerful', 浪漫: 'romantic', 神祕: 'mysterious', 自由: 'free' }[m])).join(', '), 'Mandarin Chinese vocals'].filter(Boolean).join(', ');
  $('#pCover').textContent =
`請幫我生成一張正方形 1:1 的 CD 封面圖。
・歌名：「${or(d.song, '（我的歌名）')}」，請把歌名清楚放在畫面上（繁體中文）。
・靈感來源：臺灣藝術家${art}；畫面要有：${or(d.words, '（02 填的畫面）')}。
・心情：${or(arr(d.mood).join('、'), '（02 選的心情）')}。
・風格：${or(d.cover, '（上方選一種風格）')}${d.cover ? `（${sub(VOCAB.cover, d.cover)}）` : ''}。
・不要直接複製原作，要是新的畫面；不要出現其他文字或浮水印。`;
}

// ───────── QR ─────────
function qrSvg(text) {
  if (!/^https?:\/\/\S+$/.test(String(text || '').trim())) return '';
  const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text.trim())), 'Byte'); q.make();
  const n = q.getModuleCount(), t = n + 8; let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${t}" height="${t}" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
}

// ───────── A4 成果單 ─────────
function sheetHtml() {
  const d = D(), v = (x, ph = '') => (String(x || '').trim() ? esc(x) : `<span class="ph">${ph}</span>`);
  const img = (n, ph, cls = '') => { const s = getImg(n); return `<div class="box ${cls}">${s ? `<img src="${s}" alt="">` : `<div>${demo ? '範例不放圖片<br>（你的作業請上傳）' : ph}</div>`}</div>`; };
  const qr = (u) => { const s = qrSvg(u); return `<div class="qr ${s ? 'on' : ''}">${s || 'QR Code<br>貼上'}</div>`; };
  const who = [d.cls, d.seat && `${d.seat}號`, d.name].filter(Boolean).join(' ');
  const it = (k, q, tag = '', full = false) => `<div class="it${full ? ' full' : ''}"><div class="q">${tag ? `<em>${tag}</em>` : ''}${q}</div><div class="a">${v(d[k])}</div></div>`;
  return `
  <div class="hd">國立屏北高中｜102 美術｜漫遊台灣藝術史 × AI 再創作</div>
  <div class="tt"><h1>《${v(d.song, '我的歌名')}》</h1><div class="who">班級座號 <u>${esc(who)}</u></div></div>
  <div class="imgs">
    <div><div class="lb"><span><b>05 我的 CD 封面</b><small>CD 封面設計</small></span></div>${img('cover', '在此貼上圖片<br>（正方形 CD 封面）', 'sq')}</div>
    <div><div class="lb"><span><b>04 我的手繪作品</b><small>手繪作品（原始照片）</small></span></div>${img('draw', '在此貼上圖片<br>（手繪作品照片）')}</div>
  </div>
  <div class="song"><div class="tx">
      <h2><span>03</span> 聆聽我的歌曲</h2>
      <div class="st"><i>曲風／提示詞：</i>${v(d.songStyle)}</div>
      <div class="hint"><span>用手機相機掃描右側 QR Code，就能聽到這首歌（Suno AI）。</span><b>掃描聆聽 →</b></div>
    </div>${qr(d.songUrl)}</div>
  <div class="lb"><span><b>01 我選的畫作</b><small>原作圖片（高清）與資料</small></span><b style="color:#1f4e5f">原作網頁 ↓</b></div>
  <div class="art">
    ${img('art', '原作圖片<br>在此貼上圖片')}
    <dl>
      <dt>藝術家</dt><dd>${v(d.artist)}</dd><dt>作品</dt><dd>${v(d.work)}</dd>
      <dt>年代</dt><dd>${v(d.year)}</dd><dt>媒材</dt><dd>${v(d.media)}</dd>
      <dt>典藏單位</dt><dd class="w3">${v(d.owner)}</dd>
      <dt>資料來源</dt><dd class="w3">${v(d.source)}</dd>
      <div class="ln"><b>選擇的理由：</b>${v(d.reason)}</div>
      <div class="ln"><b>我的美感判斷（色彩、構圖、線條或筆觸）：</b>${v(d.judge)}</div>
    </dl>
    <div class="qrcol">${qr(d.artUrl)}</div>
  </div>
  <div class="bot">
    <div><h3>我的創作理念</h3>
      ${it('cSong', '從畫作到歌曲：歌詞與曲風怎麼呼應畫作', '歌曲')}
      ${it('cDraw', '從歌曲到手繪：媒材與表現，最滿意的效果', '畫作')}
      ${it('cCover', '選了哪種風格、為什麼', '封面')}
    </div>
    <div><h3><span>06</span> 省思</h3>
      ${it('r1', '<b>1.</b> 透過這件作品，我對臺灣美術史有什麼新的認識？')}
      ${it('r2', '<b>2.</b> 過程中最難的是什麼？我怎麼解決？')}
      ${it('r3', '<b>3.</b> 哪些是我自己做的、AI 幫了什麼、我怎麼判斷 AI 的建議？')}
    </div>
    ${it('r4', '<b>4.</b> 美感自我判斷：我用什麼標準判斷作品「好」？最滿意的一個選擇是什麼？', '', true)}
  </div>
  <div class="ft">原作圖片僅供課堂學習使用｜列印 A4 繳交，並上傳至班級 Padlet「102 台灣藝術鑑賞 × AI 再創作」</div>`;
}
function fitSheet() {
  const wrap = $('.sheet-scale'), sh = $('#sheet');
  const s = Math.min(1, wrap.clientWidth / sh.offsetWidth);
  sh.style.transform = `scale(${s})`; wrap.style.height = sh.offsetHeight * s + 'px';
}

// ───────── 進度 ─────────
const STEPS = {
  s0: (d) => d.cls && d.seat && d.name,
  s1: (d) => d.artist && d.work && d.reason && d.judge,
  s2: (d) => arr(d.mood).length && d.genre,
  s3: (d) => d.song && d.songUrl,
  s4: () => getImg('draw'),
  s5: () => getImg('cover'),
  s6: (d) => ['cSong', 'cDraw', 'cCover', 'r1', 'r2', 'r3', 'r4'].every((k) => d[k]),
};
function progress() {
  const d = D();
  $$('nav.prog a').forEach((a) => { const f = STEPS[a.hash.slice(1)]; a.classList.toggle('done', !!(f && f(d))); });
  const items = [
    ['班級、座號、姓名', STEPS.s0(d)], ['畫作資料與理由、美感判斷', STEPS.s1(d)], ['原作圖片', getImg('art')], ['原作網頁網址（QR）', qrSvg(d.artUrl)],
    ['歌名與 Suno 網址（QR）', d.song && qrSvg(d.songUrl)], ['手繪作品照片', getImg('draw')], ['CD 封面', getImg('cover')], ['創作理念 3 題、省思 4 題', STEPS.s6(d)],
  ];
  $('#checklist').innerHTML = items.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${t}</li>`).join('');
}

function update() {
  prompts(); thumbs(); progress();
  const s = qrSvg(D().songUrl);
  $('#qrSong').innerHTML = s;
  $('#qrSongMsg').textContent = s ? '用手機掃掃看，確認聽得到你的歌。' : (D().songUrl ? '網址要以 https:// 開頭。' : '貼上網址後，這裡會出現 QR Code。用手機掃掃看能不能聽到。');
  $('#sheet').innerHTML = sheetHtml(); fitSheet();
}

// ───────── 複製、範例、清除、列印、PDF ─────────
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const t = $('#' + b.dataset.copy).textContent;
  try { await navigator.clipboard.writeText(t); }
  catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
  toast('已複製，可以貼上了');
});
function setDemo(on) {
  demo = on; document.body.classList.toggle('demo', on); $('#demoBar').hidden = !on;
  $('#demoBtn').textContent = on ? '回到我的作業' : '看範例（〈蓮池〉）';
  fillFields(); update();
}
$('#demoBtn').addEventListener('click', () => { setDemo(!demo); if (demo) scrollTo({ top: 0 }); });
$('#demoExit').addEventListener('click', () => setDemo(false));
$('#clearBtn').addEventListener('click', (e) => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = '再按一次確定清除'; b._t = setTimeout(() => { delete b.dataset.armed; b.textContent = '清除我的資料'; }, 4000); return; }
  clearTimeout(b._t); delete b.dataset.armed; b.textContent = '清除我的資料';
  localStorage.removeItem(KEY); IMGS.forEach((n) => localStorage.removeItem(IMG + n));
  S = {}; setDemo(false); $('#saveState').textContent = '已清除，可以給下一位同學使用'; toast('已清除這台裝置上的資料');
});

function buildPrintArea() { $('#printArea').innerHTML = `<div class="sheet">${sheetHtml()}</div>`; }
$('#printBtn').addEventListener('click', () => { buildPrintArea(); setTimeout(() => window.print(), 50); });
window.addEventListener('beforeprint', buildPrintArea);

function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
$('#pdfBtn').addEventListener('click', async (e) => {
  const b = e.currentTarget; b.disabled = true; const old = b.textContent; b.textContent = '產生 PDF 中…';
  const stage = document.createElement('div');
  try {
    if (!window.html2canvas) await loadScript('../vendor/html2canvas.min.js');
    if (!window.jspdf) await loadScript('../vendor/jspdf.umd.min.js');
    stage.style.cssText = 'position:absolute;left:-30000px;top:0';
    stage.innerHTML = `<div class="sheet" style="box-shadow:none">${sheetHtml()}</div>`;
    document.body.appendChild(stage);
    await Promise.all([...stage.querySelectorAll('img')].map((i) => i.decode?.().catch(() => {})));
    try { await document.fonts?.ready; } catch {}
    const canvas = await window.html2canvas(stage.firstChild, { scale: 2.5, backgroundColor: '#fff', useCORS: true, logging: false });
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297);
    const d = D(), name = ['102成果單', d.cls, d.seat && d.seat + '號', d.name, d.song].filter(Boolean).join('_').replace(/[\\/:*?"<>|\s]/g, '');
    const a = document.createElement('a'); a.href = URL.createObjectURL(pdf.output('blob')); a.download = name + '.pdf';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('PDF 已下載');
  } catch (err) { console.error(err); toast('PDF 產生失敗，請改按「列印」→ 另存為 PDF'); }
  finally { stage.remove(); b.disabled = false; b.textContent = old; }
});

window.addEventListener('resize', fitSheet);
fillFields(); bindFields(); bindImages(); update();
if (Object.keys(S).length) $('#saveState').textContent = '已載入上次的進度';
