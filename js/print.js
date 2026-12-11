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
  return `<figure class="pa ${cls}">${label ? `<p class="palabel">${label}</p>` : ''}${src ? `<img src="${src}" alt="">` : '<div class="pa-empty">尚未上傳</div>'}<figcaption>${cap}</figcaption></figure>`;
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
    <div class="qrs">${qrFig(st.share.songUrl, '聆聽我的歌曲')}${qrFig(st.share.resultUrl, '閱讀我的學習成果')}</div>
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
    <div class="qrs v">${qrFig(st.share.songUrl, '聆聽我的歌曲')}${qrFig(st.share.resultUrl, '閱讀我的學習成果')}</div>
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
