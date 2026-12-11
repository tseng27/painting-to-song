// A4 學習成果排版與列印（瀏覽器列印 → 另存 PDF）
import { esc, inFrame, toast } from './ui.js';
import * as QR from './qr.js';
import { LESSON, ELEMENTS, PRINCIPLES, REFLECT, MUSIC, TRANSLATIONS } from './lesson-data.js';
import { describeText, analyzeText, interpretText, judgeText, finalOrAuto, artLine, reflectAnswer, join, styleDraft, elementFilled } from './text.js';

const t = (v) => (typeof v === 'string' ? v.trim() : '');
const nl = (s) => esc(s).replace(/\n/g, '<br>');
const clip = (s, n) => { s = t(s); return s.length > n ? s.slice(0, n) + '…（完整內容見完整學習歷程版）' : s; };

function who(st) {
  const b = st.basic, sh = st.share;
  if (sh.hidePersonal) return `<div class="who pub"><span><i>署名</i><b>${esc(t(sh.publicName) || '（未填寫署名）')}</b></span></div>`;
  const cell = (k, v, w) => `<span><i>${k}</i><b class="${t(v) ? '' : 'blank'}" style="min-width:${w}mm">${esc(t(v))}</b></span>`;
  return `<div class="who">${cell('班級', b.className, 16)}${cell('座號', b.seat, 9)}${cell('姓名', b.name, 20)}</div>`;
}
function qrFig(url, label) {
  if (url && QR.isUrl(url)) return `<figure class="pq">${QR.svg(url)}<figcaption>${esc(label)}</figcaption></figure>`;
  return `<figure class="pq empty"><div>尚未提供網址<br>不產生 QR Code</div><figcaption>${esc(label)}</figcaption></figure>`;
}
function artFig(src, cap, cls = '', label = '') {
  return `<figure class="pa ${cls}">${label ? `<p class="palabel">${label}</p>` : ''}${src ? `<div class="pbox"><img src="${src}" alt=""></div>` : '<div class="pa-empty">尚未上傳</div>'}<figcaption>${cap}</figcaption></figure>`;
}
function chosenElements(st) { return ELEMENTS.filter((e) => elementFilled(st, e)).map((e) => e.name); }
function chosenPrinciples(st) { return st.analyze.selected.map((id) => PRINCIPLES.find((p) => p.id === id)?.name).filter(Boolean); }

// 完整版 PDF 第 2 頁起的頁眉
export function runHeadHTML(st) {
  const b = st.basic, sh = st.share;
  const w = sh.hidePersonal ? `署名 ${esc(t(sh.publicName) || '—')}` : `班級 ${esc(t(b.className) || '＿＿')}　座號 ${esc(t(b.seat) || '＿＿')}　姓名 ${esc(t(b.name) || '＿＿')}`;
  return `<div class="runhead"><span>${esc(LESSON.title)}｜完整學習歷程</span><span>${w}</span></div>`;
}

export function summaryHTML(st, img) {
  const b = st.basic;
  const steps = [
    ['描述', finalOrAuto(st, 'describe', describeText(st))],
    ['分析', finalOrAuto(st, 'analyze', analyzeText(st))],
    ['詮釋', finalOrAuto(st, 'interpret', interpretText(st))],
    ['判斷', finalOrAuto(st, 'judge', judgeText(st))],
  ];
  const ref = [REFLECT.questions[0], REFLECT.questions[2]].map((q) => reflectAnswer(st, q.id)).filter(Boolean).join('；');
  return `<section class="sheet summary">
  <header class="ph"><div><p class="kicker">${esc(LESSON.school)}｜${esc(LESSON.course)}｜${esc(LESSON.unit)}</p><h1>${esc(LESSON.title)}</h1><p class="en">${esc(LESSON.english)}</p></div>${who(st)}</header>
  <div class="dip">
    ${artFig(img.artwork, `<b>${esc(b.artist || '藝術家')}《${esc(b.title || '作品名稱')}》</b>${b.year ? '，' + esc(b.year) : ''}${b.medium ? '<br>' + esc(b.medium) : ''}${b.collection ? '｜' + esc(b.collection) : ''}`, 'card a', '01 原畫起點')}
    <div class="arrow" aria-hidden="true">→ 歌 →</div>
    ${artFig(img.cover, `<b>《${esc(st.song.title || '歌曲名稱')}》</b><br>手繪作品與 CD 封面`, 'sq card b', '02 我的歌與 CD 封面｜跨媒材再創')}
  </div>
  <div class="steps4">${steps.map(([k, v], i) => `<div class="s${i + 1}"><h3>${k}</h3><p>${nl(clip(v.replace(/\n/g, ' '), 135)) || '<span class="muted">尚未完成</span>'}</p></div>`).join('')}</div>
  <div class="tags"><span><b>形式元素</b>${esc(join(chosenElements(st), '、')) || '—'}</span><span><b>形式原則</b>${esc(join(chosenPrinciples(st), '、')) || '—'}</span></div>
  <div class="songrow">
    <div class="concept">
      <h3>歌曲《${esc(st.song.title || '未命名')}》</h3>
      <p class="style">${esc(st.song.style || styleDraft(st) || '')}</p>
      <h4>歌曲創作理念</h4><p>${nl(clip(st.song.concept, 110)) || '<span class="muted">尚未填寫</span>'}</p>
      <h4>畫作創作理念</h4><p>${nl(clip(st.drawing.concept, 110)) || '<span class="muted">尚未填寫</span>'}</p>
      <h4>學習省思</h4><p>${nl(clip(ref, 120)) || '<span class="muted">尚未填寫</span>'}</p>
    </div>
    <div class="qrs">${qrFig(st.share.songUrl, '聆聽我的歌曲')}</div>
  </div>
  <footer class="pf">教材：${esc(LESSON.textbook)} 第一單元 P.8–25、第二單元 P.46–49、第四單元 P.82–105、第七單元 P.210–211｜作品圖片僅供課堂學習使用｜輸出日期 ${new Date().toLocaleDateString('zh-TW')}</footer>
</section>`;
}

function evid(st, key, label, auto) {
  const own = t(st[key]?.mine), ai = st.stepAI?.[key] || {};
  return `<div class="ev"><h3>${label}</h3>
    <div class="ev-row"><span>我的選擇與原始回答</span><p>${nl([own, auto].filter(Boolean).join('\n')) || '—'}</p></div>
    ${t(ai.reply) ? `<div class="ev-row ai"><span>AI 整理內容</span><p>${nl(ai.reply)}</p></div>` : ''}
    ${t(ai.confirmed) ? `<div class="ev-row mine"><span>我確認／修改後</span><p>${nl(ai.confirmed)}</p></div>` : ''}
  </div>`;
}

export function fullHTML(st, img) {
  const b = st.basic, s = st.song, r = st.review;
  const music = MUSIC.map((c) => ((s.music[c.id] || []).length ? `<li><b>${c.label}</b>${esc(s.music[c.id].join('、'))}</li>` : '')).join('');
  const trans = TRANSLATIONS.filter((x) => s.trans?.[x.id]?.use).map((x) => `<li>${esc(x.visual)} → ${esc(t(s.trans[x.id].mine) || x.music)}</li>`).join('');
  return `<section class="flow full">
  <header class="ph"><div><p class="kicker">${esc(LESSON.school)}｜${esc(LESSON.course)}｜${esc(LESSON.unit)}</p><h1>${esc(LESSON.title)}</h1><p class="en">完整學習歷程版｜${esc(LESSON.english)}</p></div>${who(st)}</header>
  <h2 class="part">一、作品選擇與藝術鑑賞四步驟</h2>
  <div class="intro">
    ${artFig(img.artwork, esc(artLine(st) || '作品資料未填寫'))}
    <div><h3>選擇這幅作品的原因</h3><p>${esc(join(b.reasons || [], '、'))}${t(b.reasonText) ? '<br>' + nl(b.reasonText) : ''}</p>
    <h3>圖片來源</h3><p class="small">${esc(b.imageSource || '—')}${b.sourceUrl ? '<br>' + esc(b.sourceUrl) : ''}</p></div>
  </div>
  <h3 class="st">描述 Description</h3><p>${nl(finalOrAuto(st, 'describe', describeText(st))) || '—'}</p>
  <h3 class="st">分析 Analysis</h3><p>${nl(finalOrAuto(st, 'analyze', analyzeText(st))) || '—'}</p>
  <h3 class="st">詮釋 Interpretation</h3><p>${nl(finalOrAuto(st, 'interpret', interpretText(st))) || '—'}</p>
  ${t(st.interpret.background) ? `<p class="small"><b>有資料來源的創作背景：</b>${nl(st.interpret.background)}${t(st.interpret.bgSource) ? `（來源：${esc(st.interpret.bgSource)}）` : ''}</p>` : ''}
  <h3 class="st">判斷 Judgment</h3><p>${nl(finalOrAuto(st, 'judge', judgeText(st))) || '—'}</p>

  <h2 class="part pb">二、AI 協助紀錄與轉譯歷程</h2>
  <p class="small">以下分開保存：我的原始回答與詞彙選擇／AI 提供的建議／我確認或修改後的版本。</p>
  ${evid(st, 'describe', '描述', describeText(st))}
  ${evid(st, 'analyze', '分析', analyzeText(st))}
  ${evid(st, 'interpret', '詮釋', interpretText(st))}
  ${evid(st, 'judge', '判斷', judgeText(st))}
  ${t(r.reply) || t(r.revised) ? `<div class="ev"><h3>AI 檢視我的藝術鑑賞（${r.mode === 'organize' ? '協助整理' : '檢視回答'}）</h3>${t(r.reply) ? `<div class="ev-row ai"><span>AI 建議</span><p>${nl(r.reply)}</p></div>` : ''}${t(r.revised) ? `<div class="ev-row mine"><span>我修正後</span><p>${nl(r.revised)}</p></div>` : ''}${t(r.newWords) ? `<div class="ev-row"><span>我學會的新詞彙</span><p>${nl(r.newWords)}</p></div>` : ''}</div>` : ''}
  <div class="ev"><h3>視覺語言 → 音樂語言</h3><ul class="cols">${trans || '<li>—</li>'}</ul>${t(s.transOwn) ? `<p>${nl(s.transOwn)}</p>` : ''}<ul class="cols">${music}</ul></div>

  <h2 class="part pb">三、我的歌、我的畫與 CD 封面</h2>
  <div class="songfull">
    <div><h3>《${esc(s.title || '未命名')}》</h3><p class="style">Style：${esc(s.style || '—')}</p><p class="lyrics">${nl(s.lyrics) || '—'}</p></div>
    <div class="qrs v">${qrFig(st.share.songUrl, '聆聽我的歌曲')}</div>
  </div>
  <p><b>歌曲創作理念：</b>${nl(s.concept) || '—'}</p>
  <p><b>選擇這個版本的原因：</b>${nl(s.versionWhy) || '—'}</p>
  <div class="trip">
    ${artFig(img.drawingOriginal, '手繪原始照片（未修改）')}
    ${artFig(img.drawing, '校正後（僅裁切、旋轉）', 'sq')}
    ${artFig(img.cover, 'CD 封面', 'sq')}
  </div>
  <p><b>畫作創作理念：</b>${nl(st.drawing.concept) || '—'}</p>
  <p><b>封面設計省思：</b>${nl([st.cover.why, st.cover.echo].filter(Boolean).join('\n')) || '—'}</p>
  <h3 class="st">學習省思</h3>
  <ol class="refl">${REFLECT.questions.map((q) => `<li><b>${esc(q.label)}</b><br>${esc(reflectAnswer(st, q.id) || '—')}</li>`).join('')}</ol>
  <h3 class="st">AI 使用紀錄</h3>
  <table class="ailog"><thead><tr><th>使用工具</th><th>AI 協助內容</th><th>我實際修改或確認的內容</th></tr></thead><tbody>${(st.reflect.ai || []).filter((x) => x.tool || x.help || x.mine).map((x) => `<tr><td>${esc(x.tool)}</td><td>${nl(x.help)}</td><td>${nl(x.mine)}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</tbody></table>
  <footer class="pf">教材：${esc(LESSON.textbook)} 第一單元 P.8–25、第二單元 P.46–49、第四單元 P.82–105、第七單元 P.210–211｜作品圖片僅供課堂學習使用｜輸出日期 ${new Date().toLocaleDateString('zh-TW')}</footer>
</section>`;
}

const PAGE_CSS = {
  summary: '@page{size:A4 portrait;margin:0}',
  stand: '@page{size:A4 portrait;margin:0}',
  standB4: '@page{size:257mm 364mm;margin:0}',
  full: '@page{size:A4 portrait;margin:14mm 14mm 16mm}',
};
export async function printHTML(kind, html) {
  let root = document.getElementById('print-root');
  if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
  root.innerHTML = html; root.dataset.kind = kind;
  let ps = document.getElementById('page-style');
  if (!ps) { ps = document.createElement('style'); ps.id = 'page-style'; document.head.appendChild(ps); }
  ps.textContent = PAGE_CSS[kind];
  await Promise.all([...root.querySelectorAll('img,image')].map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
  try { await document.fonts?.ready; } catch {}
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  if (inFrame) toast('若沒有出現列印視窗，代表預覽環境封鎖列印；請在正式網站操作。', 'warn');
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 60);
}

// ───────── A4 平面展示版（內容同 B4 直立三角柱展架，攤平成一頁） ─────────
export function displayHTML(st, img) {
  const b = st.basic, s = st.song, sh = st.share;
  const author = sh.hidePersonal ? t(sh.publicName) : (t(b.name) || t(sh.publicName));
  const rows = [['藝術家', b.artist], ['作品', b.title], ['年代', b.year], ['媒材', b.medium], ['尺寸', b.size], ['典藏', b.collection], ['圖片來源', b.imageSource]].filter(([, v]) => t(v));
  const src = t(b.sourceUrl) && QR.isUrl(b.sourceUrl) ? `<figure class="pq sm">${QR.svg(b.sourceUrl)}<figcaption>原作網頁</figcaption></figure>` : '';
  return `<section class="sheet display">
  <header class="dh"><p class="kicker">${esc(LESSON.school)}｜${esc(LESSON.course)}｜${esc(LESSON.title)}</p>
    <h1>《${esc(s.title || '歌曲名稱')}》</h1><p class="by">作者　<b>${esc(author || '＿＿＿＿')}</b></p></header>
  <div class="dhero">
    ${artFig(img.cover, 'CD 封面設計', 'sq big', '我的 CD 封面')}
    ${artFig(img.drawingOriginal || img.drawing, '手繪作品（原始照片）', 'big', '我的手繪作品')}
  </div>
  <div class="dsong">
    <div><h3>聆聽我的歌曲</h3><p class="style">${esc(s.style || '')}</p><p class="small">用手機相機掃描右側 QR Code，就能聽到這首歌。</p></div>
    ${qrFig(sh.songUrl, '掃描聆聽')}
  </div>
  <div class="dref">
    ${artFig(img.artwork, '', 'dimg', '畫作參考資料')}
    <div><table class="dt"><tbody>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('') || '<tr><td>尚未填寫作品資料</td></tr>'}</tbody></table></div>
    ${src}
  </div>
  <div class="dconcept"><h3>我的創作理念</h3>
    <p><b>歌曲</b>${nl(t(s.concept)) || '<span class="muted">尚未填寫</span>'}</p>
    <p><b>畫作</b>${nl(t(st.drawing.concept)) || '<span class="muted">尚未填寫</span>'}</p></div>
  <footer class="pf">原作圖片僅供課堂學習使用｜輸出日期 ${new Date().toLocaleDateString('zh-TW')}</footer>
</section>`;
}

// ───────── 課程學習成果檔案（學校格式）：佐證照片來源與草稿 ─────────
export const PF_SOURCES = ['鑑賞的原作', '手繪原始照片', '校正後手繪', 'CD 封面', '自選照片'];
export function pfDefaultCaption(st, src) {
  const b = st.basic, s = st.song;
  return {
    '鑑賞的原作': `鑑賞的原作：${[b.artist, b.title && `〈${b.title}〉`].filter(Boolean).join('')}`,
    '手繪原始照片': '聽完自己的歌後完成的手繪作品（原始照片）',
    '校正後手繪': '手繪作品（只做裁切、旋轉校正）',
    'CD 封面': `為歌曲《${s.title || ''}》設計的 CD 封面`,
    '自選照片': '',
  }[src] || '';
}
const cut = (s, n) => { s = t(s).replace(/\s*\n\s*/g, ' '); return s.length > n ? s.slice(0, n) + '…' : s; };
// 用學生自己在各步驟寫下的內容整理成草稿（不新增學生沒做過的事），學生再自行修改
export function portfolioDraft(st) {
  const b = st.basic, s = st.song, d = st.drawing;
  const art = [b.artist, b.title && `〈${b.title}〉`].filter(Boolean).join('');
  const overview = `在美術課「${LESSON.title}」單元，我用描述、分析、詮釋、判斷四個步驟鑑賞${art || '一幅臺灣美術作品'}，再把畫面的視覺語言轉譯成歌曲${s.title ? `《${s.title}》` : ''}，最後聽著自己的歌完成手繪作品，並設計成 CD 封面。${t(s.concept) ? cut(s.concept, 70) : ''}`;
  const trans = TRANSLATIONS.filter((x) => s.trans?.[x.id]?.use).map((x) => `${x.visual}→${t(s.trans[x.id].mine) || x.music}`).slice(0, 3).join('、');
  const steps = [
    `選擇作品：${art || '（作品）'}${(b.reasons || []).length ? `，因為${join(b.reasons, '、')}` : ''}。`,
    `藝術鑑賞：${cut(finalOrAuto(st, 'interpret', interpretText(st)), 60) || '完成描述、分析、詮釋、判斷四個步驟'}`,
    `從畫到歌：${trans ? `把${trans}` : '把畫面的色彩與構圖轉譯成音樂'}${s.title ? `，用 AI 完成歌曲《${s.title}》` : ''}。`,
    `從歌到畫：${cut(d.concept, 60) || '聽歌後完成手繪作品'}`,
    `CD 封面：${cut([st.cover.why, st.cover.echo].filter(Boolean).join(''), 50) || '把手繪作品設計成 CD 封面'}`,
  ];
  const learning = steps.map((x, i) => `${i + 1}. ${x}`).join('\n');
  const reflection = REFLECT.questions.map((q) => reflectAnswer(st, q.id)).filter(Boolean).join('。').replace(/。。/g, '。');
  return { overview, learning, reflection: reflection ? reflection + (/[。！？]$/.test(reflection) ? '' : '。') : '' };
}
