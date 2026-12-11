// 各學習模組的畫面
import { S, esc, field, chips, details, arr, txt, getPath } from './ui.js';
import { LESSON, MODULES, REASONS, ELEMENTS, PRINCIPLES, PRINCIPLE_VOCAB, INTERPRET, JUDGE, MUSIC, TRANSLATIONS, DRAWING_PREP, REFLECT, COVER_LAYOUTS, COVER_FONTS, AI_TOOLS } from './lesson-data.js';
import { principleText, principleHasEvidence, styleDraft } from './text.js';
import { principleSVG } from './svg-principles.js';
import { MAIN, PRISM, mainGeometry, prismGeometry } from './stand.js';
import { PF_SOURCES } from './print.js';
import { PF_LIMITS } from './portfolio.js';

const st = () => S.state;
const mode = (k) => st().modes[k] || 'B';
export const refBadges = (keys = []) => keys.map((k) => LESSON.refs[k]).filter(Boolean).map((r) => `<span class="ref">課本 ${esc(r.page)}｜${esc(r.label)}</span>`).join('');
const tag = (k) => `<span class="tag tag-${k}">${{ core: '核心必做', vocab: '參考詞彙', ext: '延伸探索', ai: 'AI 協助' }[k]}</span>`;

export function head(id) {
  const m = MODULES.find((x) => x.id === id);
  return `<header class="mhead"><button type="button" class="btn small guidebtn" data-act="showGuide" data-m="${id}">看這一步的做法與範本</button><p class="mno">${m.no}<span>${m.time}</span></p><h1>${m.name}${m.en ? ` <em>${m.en}</em>` : ''}</h1><p class="mq">${m.q}</p>${m.refs?.length ? `<p class="refline">${refBadges(m.refs)}</p>` : ''}</header>`;
}

export function modeBar(key) {
  const m = mode(key);
  const opts = [['A', '自主填寫', '先自己觀察、自己寫，完成後再用 AI 檢視。'], ['B', '詞彙引導', '用詞彙、選單與句型一步步建立內容。'], ['C', 'AI 輔助表達', '先選出你看到的與感受到的，再請 AI 協助整理句子。']];
  return `<div class="modebar" role="radiogroup" aria-label="選擇支援方式">${opts.map(([v, n, d]) => `<button type="button" role="radio" aria-checked="${m === v}" data-act="mode" data-k="${key}" data-v="${v}"><b>${v}｜${n}</b><span>${d}</span></button>`).join('')}</div>
  <p class="hint mode-note">三種方式都可以，隨時切換，已填的內容不會消失。${m === 'C' ? '<b>使用 AI 輔助時，仍要自己看作品、自己選擇特徵與感受，並確認 AI 整理的內容符合你的想法。</b>' : ''}</p>`;
}

// 學生自己的文字（原始回答）
function ownText(key, label) {
  const G = {
    describe: ['先寫看到什麼，再寫顏色與形狀，最後寫第一印象。句型：畫面中有＿＿＿，主要顏色是＿＿＿，給我＿＿＿的感覺。', '例：畫面中有一大片池塘、荷葉、荷花和一隻白鷺鷥。主要顏色是金黃色和綠色，給我安靜、溫暖的感覺。'],
    analyze: ['選一個形式原則，說出在畫面哪裡看到。句型：藝術家用＿＿＿（形式原則），在畫面＿＿＿看到＿＿＿，所以＿＿＿。', '例：藝術家用「漸變」，荷花從含苞、盛開到凋零依序出現，讓畫面有時間流動的感覺。'],
    interpret: ['用「可能」「我覺得」寫你的推測。句型：我覺得這幅畫可能在表達＿＿＿，因為畫面中＿＿＿。', '例：我覺得這幅畫可能在表達生命的循環，因為同一個池塘裡同時有含苞、盛開和凋零的荷花。'],
    judge: ['先表態，再給具體理由。句型：我（喜歡／不喜歡）這件作品，因為＿＿＿；值得我學習的是＿＿＿。', '例：我喜歡這件作品，因為一致的金色調讓畫面很安靜；值得我學習的是用不同階段的荷花表現時間。'],
  }[key] || ['', '用自己的話寫下觀察與想法。'];
  const f = field(`${key}.mine`, label || '我自己的文字（原始回答）', { type: 'textarea', rows: mode(key) === 'A' ? 6 : 3, hint: G[0], placeholder: G[1] });
  return mode(key) === 'A' ? `<div class="card own">${tag('core')}${f}</div>` : details('也可以自己寫一段（選填）', f, !!txt(`${key}.mine`));
}
// 即時整理＋我的確認版本
function preview(key, live) {
  return `<div class="card preview"><h3>即時整理的文字 <small>依照你的選擇與文字組成，不會加入你沒選的內容</small></h3><div class="live" data-live="${live}" aria-live="polite"></div>
  ${details('我的確認版本（選填：修改成自己的語氣）', `<button type="button" class="btn small" data-act="fillFinal" data-k="${key}" data-live="${live}">把上方文字帶入下方</button>${field(`${key}.final`, '我的確認版本', { type: 'textarea', rows: 4 })}`, !!txt(`${key}.final`))}</div>`;
}
// 模式 C：AI 協助整理這一步
function aiOrganize(key) {
  const p = `stepAI.${key}`;
  const c = getPath(p) || {};
  const checks = [['look', '我已實際觀看作品'], ['feat', '我已自己選擇觀察到的特徵'], ['feel', '我已自己選擇感受']];
  const inner = `<p class="hint">AI 只能整理你已選擇的內容。先完成三項確認，才能複製提示詞。</p>
  <div class="checks">${checks.map(([k, l]) => `<label class="ck"><input type="checkbox" data-bind="${p}.${k}"${c[k] ? ' checked' : ''}> ${l}</label>`).join('')}</div>
  <div class="row"><button type="button" class="btn primary" data-act="copyStepPrompt" data-k="${key}">複製「協助整理」提示詞</button>${aiLinks()}</div>
  ${field(`${p}.reply`, '貼上 AI 的整理內容（另外保存，不會覆蓋你的原始答案）', { type: 'textarea', rows: 4 })}
  ${field(`${p}.confirmed`, '我確認／修改後的版本', { type: 'textarea', rows: 4, hint: '讀完 AI 的整理後，改成真正符合你想法的句子。' })}
  <label class="ck"><input type="checkbox" data-bind="${p}.ok"${c.ok ? ' checked' : ''}> 我確認上面的內容符合我自己的觀察與想法</label>`;
  return mode(key) === 'C' ? `<div class="card ai">${tag('ai')}<h3>AI 協助整理這一步</h3>${inner}</div>` : details(`${tag('ai')} AI 協助整理這一步（選填）`, inner);
}
export function aiLinks() {
  return `<a class="btn ghost" href="https://chatgpt.com/" target="_blank" rel="noopener">開啟 ChatGPT ↗</a><a class="btn ghost" href="https://gemini.google.com/" target="_blank" rel="noopener">開啟 Gemini ↗</a>`;
}
const vocabWrap = (key, html, label = '參考詞彙') => (mode(key) === 'A' ? details(`${tag('vocab')} ${label}（可展開）`, html) : html);

// ═════ 首頁 ═════
export function home(progress) {
  const started = !!S.state.updatedAt;
  return `<section class="hero">
    <div class="hero-text">
      <p class="kicker">${esc(LESSON.school)}｜${esc(LESSON.course)}｜${esc(LESSON.textbook)}　${esc(LESSON.unit)}</p>
      <h1>${esc(LESSON.title)}</h1>
      <p class="sub">${esc(LESSON.subtitle)}<br><span lang="en">${esc(LESSON.english)}</span></p>
      <p class="lead">藝術是表達自己的一種方式。從一件臺灣藝術家的作品出發，學會觀看、描述、分析、詮釋與判斷；再把感受寫成一首歌，從歌畫出自己的畫，完成 CD 封面與實體展示。</p>
      <div class="row"><a class="btn primary big" href="#${started ? (S.lastRoute || 'm1') : 'm1'}">${started ? '繼續上次的進度' : '開始學習'}</a><a class="btn accent big" href="#guide">先看操作流程與範本</a></div>
      <p class="hint">想看完整的示範成果？可以<button type="button" class="linkbtn" data-act="loadDemo">載入示範資料</button>（會取代這台裝置上目前的內容）。</p>
    </div>
    <figure class="hero-art" aria-hidden="true">${heroSVG()}</figure>
  </section>
  <section class="band path">
    <h2>學習路徑</h2>
    <ol class="journey">${MODULES.map((m) => `<li class="st-${progress[m.id]}"><a href="#${m.id}"><span class="no">${m.no}</span><b>${m.name}</b><small>${m.q}</small><i>${{ done: '已完成', doing: '進行中', todo: '未開始' }[progress[m.id]]}</i></a></li>`).join('')}</ol>
    <p class="hint">可以跳過還沒完成的項目，先往下一步；任何時候都能回到前面修改。</p>
  </section>
  <section class="band two">
    <div><h2>兩節課怎麼走</h2>
      <table class="plan"><tbody>
      <tr><th colspan="2">第一節（50 分鐘）</th></tr>
      <tr><td>5′</td><td>選擇原畫與基本資料</td></tr><tr><td>15′</td><td>藝術鑑賞四步驟</td></tr><tr><td>10′</td><td>AI 檢視與歌曲轉譯</td></tr><tr><td>15′</td><td>Suno 歌曲生成與選擇</td></tr><tr><td>5′</td><td>歌曲成果整理</td></tr>
      <tr><th colspan="2">第二節（50 分鐘）</th></tr>
      <tr><td>5′</td><td>聆聽歌曲與創作構思</td></tr><tr><td>25′</td><td>正方形手繪創作（約 12×12 cm）</td></tr><tr><td>10′</td><td>CD 封面設計</td></tr><tr><td>10′</td><td>成果整理與 PDF 輸出</td></tr>
      </tbody></table>
      <p class="hint">實體展架的列印與組裝由老師另行安排。</p>
      <h2 style="margin-top:24px">教材來源</h2>
      <table class="plan srcs"><tbody>${LESSON.sources.map((x) => `<tr><td>${esc(x.page)}</td><td>${esc(x.unit)}<br><small class="muted">${esc(x.role)}</small></td></tr>`).join('')}</tbody></table>
      <p class="hint">${esc(LESSON.textbook)}。頁碼依課本目錄及各節起始頁整理。</p>
    </div>
    <div><h2>你的資料在哪裡？</h2>
      <ul class="plain">
        <li>所有回答與圖片只存在<b>這台裝置的這個瀏覽器</b>裡（IndexedDB），會自動儲存。</li>
        <li>老師<b>看不到</b>你的即時資料；請用「成果輸出」下載 PDF，再上傳到 Padlet 或 Google Classroom 繳交。</li>
        <li>換裝置或清除瀏覽器資料前，請先<b>下載 JSON 備份</b>。</li>
        <li>網站不會自動把你的資料傳給任何 AI。使用 AI 時，是你自己複製提示詞貼到外部工具；請不要貼上姓名、照片等個人資料。</li>
        <li>外部 AI 與 Suno 請依學校規範、平台年齡限制及家長同意使用；不能使用的同學可完成歌曲概念、歌詞與風格設計作為替代。</li>
      </ul>
    </div>
  </section>`;
}
function heroSVG() {
  // 一張畫 → 一張唱片：抽象的海與天，以及聲波
  return `<svg viewBox="0 0 400 320" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b872"/><stop offset=".55" stop-color="#d9d1bd"/><stop offset="1" stop-color="#2b5d6e"/></linearGradient></defs>
  <rect x="20" y="30" width="200" height="200" fill="url(#hs)"/><rect x="20" y="170" width="200" height="60" fill="#244e5c"/>
  ${[0, 1, 2, 3, 4].map((i) => `<path d="M20 ${184 + i * 10} q25 -8 50 0 t50 0 t50 0 t50 0" fill="none" stroke="#d9e4e2" stroke-opacity=".55" stroke-width="2"/>`).join('')}
  <circle cx="160" cy="92" r="22" fill="#f5e3c0"/>
  <rect x="20" y="30" width="200" height="200" fill="none" stroke="#1d1d1b" stroke-width="2"/>
  <circle cx="300" cy="150" r="88" fill="#1d1d1b"/>${[30, 44, 58, 72].map((r) => `<circle cx="300" cy="150" r="${r}" fill="none" stroke="#fff" stroke-opacity=".09"/>`).join('')}<circle cx="300" cy="150" r="24" fill="#c46a3b"/><circle cx="300" cy="150" r="3" fill="#f3efe6"/>
  <rect x="232" y="82" width="136" height="136" fill="#f3efe6" opacity="0"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<rect x="${236 + i * 11}" y="${268 - [10, 22, 34, 18, 40, 28, 14, 30, 20, 36, 16, 8][i]}" width="6" height="${[10, 22, 34, 18, 40, 28, 14, 30, 20, 36, 16, 8][i] * 2}" rx="3" fill="#2b5d6e" opacity=".85"/>`).join('')}
  </svg>`;
}

// ═════ 01 我選的藝術作品 ═════
const CLASSES = Array.from({ length: 11 }, (_, i) => `高一${i + 1}班`);
function classOptions() { const v = (S.state.basic.className || '').trim(); return v && !CLASSES.includes(v) ? [v, ...CLASSES] : CLASSES; }
export function m1(hasArt) {
  return `${head('m1')}
  <div class="card" id="student">${tag('core')}<h2>學生基本資料</h2>
    <div class="grid3">${field('basic.className', '班級', { type: 'select', options: classOptions() })}${field('basic.seat', '座號', { type: 'text', placeholder: '例如：12' })}${field('basic.name', '姓名')}</div>
    ${field('share.publicName', '公開展示用藝名／署名（選填，不是姓名）', { placeholder: '例如：海風', hint: '只用在 CD 封面與實體展架，保護個資；不會印在「學生姓名」。真實姓名請填在上面的「姓名」。' })}
    <p class="hint">班級、座號、姓名會印在 A4 學習成果的頁首，方便老師收件；資料只存在這台裝置。</p>
  </div>
  <div class="card">${tag('core')}<h2>上傳作品圖片</h2>
    <p class="hint">可上傳網路上找到的清晰作品圖片，或自己拍攝的課本作品。圖片會壓縮後只存在這台裝置；之後每一步都會持續顯示，不需重複上傳。</p>
    <div class="upload" data-drop="artwork">
      ${hasArt ? `<img class="upimg" data-img="artwork" alt="我選的藝術作品">` : '<div class="upempty">尚未上傳作品圖片</div>'}
      <div class="row"><label class="btn primary file">${hasArt ? '替換圖片' : '選擇圖片'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-upload="artwork" hidden></label>${hasArt ? '<button type="button" class="btn ghost danger" data-act="delImage" data-k="artwork">刪除圖片</button>' : ''}</div>
      <p class="hint">支援 JPG、PNG、WebP、GIF，15 MB 以內。</p>
    </div>
  </div>
  <div class="card">${tag('core')}<h2>作品資料</h2>
    <p class="hint">請依典藏單位、課本或可信網站填寫；不確定的欄位可以先空著或寫「待查證」。</p>
    <div class="grid2">
      ${field('basic.artist', '藝術家姓名', { req: true })}${field('basic.title', '作品名稱', { req: true })}
      ${field('basic.year', '創作年代')}${field('basic.medium', '創作媒材', { placeholder: '例如：油彩、畫布' })}
      ${field('basic.size', '作品尺寸', { placeholder: '例如：91×116.5 cm' })}${field('basic.collection', '典藏單位')}
      ${field('basic.imageSource', '圖片來源', { type: 'select', options: ['課本翻拍', '美術館／典藏單位網站', '其他網路圖片', '老師提供', '其他'] })}
      ${field('basic.sourceUrl', '原始圖片或資料來源網址', { type: 'url', placeholder: 'https://' })}
    </div>
    <p class="hint">作品圖片僅供課堂學習使用，不代表可以任意公開重製。</p>
  </div>
  <div class="card">${tag('core')}<h2>選擇這幅作品的原因</h2>
    ${chips('basic.reasons', REASONS, { label: '選擇原因' })}
    ${field('basic.reasonText', '用自己的話補充（選填）', { type: 'textarea', rows: 2, hint: '句型：我第一眼注意到＿＿＿，它讓我覺得＿＿＿。', placeholder: '例：整片金色的池水很安靜，荷花從含苞到凋零都在同一個畫面裡，讓我覺得很有生命力。' })}
  </div>`;
}

// ═════ 02 描述 ═════
export function m2() {
  const s = st(); const focus = arr('describe.focus');
  const pick = chips('describe.focus', ELEMENTS.map((e) => e.name), { other: false, rerender: true, label: '深入描述的元素' });
  const cards = ELEMENTS.map((el) => {
    const open = focus.includes(el.name);
    const body = el.id === 'color' ? colorBlock(el) : elementBlock(el);
    return `<details class="el card${open ? ' focus' : ''}" ${open ? 'open' : ''} id="el-${el.id}"><summary><span class="eln">${el.name}<small>${el.en}</small></span><span class="elq">${el.q}</span>${open ? '<span class="tag tag-core">深入描述</span>' : ''}</summary><div class="fold-body"><p class="concept">${el.concept}</p>${body}</div></details>`;
  }).join('');
  void s;
  return `${head('m2')}${modeBar('describe')}
  <div class="card">${tag('core')}<h2>先挑 2～3 項最有感受的元素深入描述</h2><p class="hint">六項元素都要看過，但只要選最有感受的兩到三項深入寫。描述以「看得到的事實」為主，感受先記下來，到「詮釋」再整合。</p>${pick}</div>
  ${ownText('describe')}
  <div class="els">${cards}</div>
  ${preview('describe', 'describe')}
  ${aiOrganize('describe')}`;
}
function elementBlock(el) {
  const p = `describe.el.${el.id}`;
  const groups = el.groups.map((g) => `<div class="grp"><h4>${g.label}</h4>${chips(`${p}.groups.${g.id}`, g.options, { label: g.label })}</div>`).join('');
  const feel = `<div class="grp feel"><h4>可選擇的感受詞彙 <small>（先記錄，詮釋時整合）</small></h4>${chips(`${p}.feel`, el.feel, { label: '感受' })}</div>`;
  const extra = el.extraQ ? field(`${p}.${el.extraQ.id}`, el.extraQ.label, { type: 'textarea', rows: 2, placeholder: el.extraQ.placeholder }) : '';
  const basis = el.sourceCheck ? `<div class="grp"><h4>媒材資料依據</h4>${chips(`${p}.basis`, ['依典藏資料', '依課本資料', '依圖片推測（不確定）'], { single: true, other: false })}</div>` : '';
  return `${el.note ? `<p class="note">${el.note}</p>` : ''}${vocabWrap('describe', groups + basis)}${feel}${extra}
  ${field(`${p}.evidence`, '觀察證據：在畫面哪裡看到？', { type: 'textarea', rows: 2, placeholder: '例如：畫面下半部的稻田，用許多短橫筆觸排列。' })}
  <p class="scaffold"><b>句型參考</b>${el.scaffold}</p>
  <div class="live mini" data-live="el-${el.id}"></div>`;
}
function colorBlock(el) {
  const p = 'describe.color';
  const sw = arr(`${p}.swatches`);
  const s1 = el.toneGroups.map((g) => `<div class="grp"><h4>${g.label}</h4>${chips(`${p}.tone.${g.id}`, g.options, { label: g.label })}</div>`).join('');
  const s3 = el.three.map((g) => `<div class="grp"><h4>${g.label}｜${g.q}</h4><p class="hint">${g.hint}</p>${chips(`${p}.three.${g.id}`, g.options, { label: g.label })}</div>`).join('');
  return `<ol class="csteps">
  <li><h4>STEP 1　整體色調</h4><p class="q">這幅作品整體呈現什麼樣的色調？（可跨分類複選）</p>${s1}</li>
  <li><h4>STEP 2　主要色彩組成</h4><p class="q">哪些主要色彩構成了這樣的整體色調？</p>
    <div class="palette" role="group" aria-label="色票">${el.swatches.map(([n, h]) => `<button type="button" class="sw" data-act="addSwatch" data-n="${n}" data-h="${h}" style="--c:${h}"><i></i>${n}</button>`).join('')}
    <label class="sw custom"><input type="color" data-act-input="pickColor" value="#7a9e9f" aria-label="自訂色彩"><span>自訂</span></label></div>
    <div class="eyedrop" data-eyedrop><p class="hint">也可以在下方原畫上點一下取色（只取色票，判斷仍由你決定）。</p><canvas id="eyecanvas" aria-label="點擊原畫取色"></canvas></div>
    <ul class="swlist">${sw.map((x, i) => `<li><i style="--c:${esc(x.hex)}"></i><input type="text" value="${esc(x.name)}" data-bind="${p}.swatches.${i}.name" aria-label="色彩名稱"><select data-bind="${p}.swatches.${i}.ratio" aria-label="目測比例"><option value="">目測比例</option>${el.ratios.map((r) => `<option${r === x.ratio ? ' selected' : ''}>${r}</option>`).join('')}</select><button type="button" class="x" data-act="delSwatch" data-i="${i}" aria-label="移除">×</button></li>`).join('') || '<li class="muted">尚未加入色票</li>'}</ul>
    <p class="hint">色彩比例是目測估計，不需要精密計算。</p></li>
  <li><h4>STEP 3　色彩三要素</h4>${vocabWrap('describe', s3)}</li>
  <li><h4>STEP 4　色彩美感與個人感受</h4>
    <div class="grp"><h4>視覺效果</h4>${chips(`${p}.visual`, el.visual)}</div>
    <div class="grp feel"><h4>情感</h4>${chips(`${p}.feel`, el.feel)}</div>
    ${field(`${p}.why`, '哪些色彩組合讓你產生這樣的感受？', { type: 'textarea', rows: 2, hint: '句型：＿＿色和＿＿色放在一起，讓我覺得＿＿＿。', placeholder: '例：大面積的金色池水，讓綠色的荷葉和淡色的荷花看起來很柔和，不刺眼。' })}
    ${field(`${p}.evidence`, '觀察證據：在畫面哪裡看到？', { type: 'textarea', rows: 2, placeholder: '例：畫面下半部整片金色的池水，以及左上角的粉白荷花。' })}
  </li></ol>
  <p class="scaffold"><b>句型參考</b>${el.scaffold}</p>
  <div class="live mini" data-live="el-color"></div>`;
}

// ═════ 03 分析 ═════
export function m3() {
  const sel = arr('analyze.selected');
  const cards = PRINCIPLES.map((p, i) => {
    const on = sel.includes(p.id);
    const d = `analyze.d.${p.id}`;
    const form = on ? `<div class="pform">
      <div class="grp"><h4>A. 我在哪個畫面位置看到這項原則？</h4>${chips(`${d}.where`, PRINCIPLE_VOCAB.where)}${field(`${d}.whereText`, '補充位置', { placeholder: '例如：右下角的三棵樹' })}</div>
      <div class="grp"><h4>B. 哪些色彩、造形、線條或物件構成這項原則？</h4>${chips(`${d}.what`, PRINCIPLE_VOCAB.what)}${field(`${d}.whatText`, '具體說明', { placeholder: '例如：多棵樹木以相似的方式排列' })}</div>
      <div class="grp"><h4>C. 它產生了什麼視覺效果？</h4>${chips(`${d}.effect`, PRINCIPLE_VOCAB.effect)}</div>
      <div class="grp feel"><h4>D. 它帶給我什麼感受？</h4>${chips(`${d}.feel`, PRINCIPLE_VOCAB.feel)}</div>
      <div class="live mini" data-live="pr-${p.id}"></div>
      <p class="evid" data-live="ev-${p.id}"></p></div>` : '';
    return `<article class="pcard card${on ? ' on' : ''}" id="pr-${p.id}"><div class="ptop"><figure>${principleSVG(p.id)}</figure><div><p class="pno">${i + 1}</p><h3>${p.name}<small>${p.en}</small></h3><p>${p.def}</p><p class="q">${p.q}</p></div></div>
    <button type="button" class="btn ${on ? 'primary' : 'ghost'} toggle" data-act="togglePrinciple" data-id="${p.id}" aria-pressed="${on}">${on ? '✓ 我在畫中看到了' : '我在畫中看到這項原則'}</button>${form}</article>`;
  }).join('');
  return `${head('m3')}${modeBar('analyze')}
  <div class="card">${tag('core')}<p><b>基本要求：</b>至少選擇一項有具體畫面證據的形式原則。<b>建議：</b>選兩到三項深入分析。不需要勾選全部十項。</p><p class="hint">範例：我觀察到畫面具有「反覆」的形式原則，因為畫面中多棵樹木以相似的方式排列，形成有規律的節奏感，讓我感受到平穩與寧靜。</p><p class="status" data-live="anaStatus"></p></div>
  ${ownText('analyze')}
  <div class="pgrid">${cards}</div>
  ${preview('analyze', 'analyze')}
  ${aiOrganize('analyze')}`;
}

// ═════ 04 詮釋 ═════
export function m4() {
  const q = INTERPRET.questions;
  return `${head('m4')}${modeBar('interpret')}
  <div class="card notice"><p><b>分清楚兩件事：</b>「根據畫面形成的個人解讀」是你的推測，請用「可能」「我覺得」；「藝術家的創作背景」必須有資料來源。不要把自己的感受或 AI 的推測寫成藝術家確定的意圖。</p></div>
  ${ownText('interpret')}
  <div class="card">${tag('core')}<h2>我的個人解讀</h2>
    ${field('interpret.q1', '1. ' + q[0].label, { type: 'textarea', rows: 2, placeholder: q[0].placeholder })}
    ${field('interpret.q2', '2. ' + q[1].label, { type: 'textarea', rows: 2, placeholder: q[1].placeholder })}
    <div class="grp"><h4>作品主題</h4>${vocabWrap('interpret', chips('interpret.themes', INTERPRET.themes))}</div>
    <div class="grp feel"><h4>3. 作品帶給你什麼情緒？</h4>${vocabWrap('interpret', chips('interpret.emotions', INTERPRET.emotions))}</div>
    ${field('interpret.q4', '4. ' + q[2].label, { type: 'textarea', rows: 2, placeholder: q[2].placeholder })}
    <div class="grp"><h4>5. 如果你走進這幅畫，你可能會聽見什麼聲音？</h4>${chips('interpret.sounds', INTERPRET.sounds)}${field('interpret.soundText', '描述這個聲音（選填）', { placeholder: '例如：遠方海浪一層層打上岸' })}</div>
    ${field('interpret.sentence', '6. 如果用一句話表達你對這幅作品的感受，你會怎麼說？', { req: true, placeholder: '這句話之後會帶入你的歌曲創作。' })}
  </div>
  ${details(`${tag('ext')} 藝術家的創作背景（需有資料來源）`, `${field('interpret.background', '我查到的創作背景', { type: 'textarea', rows: 3, hint: '只寫查得到出處的資料，並在下一欄寫來源。句型：藝術家在＿＿＿（時間／地點）＿＿＿，這件作品＿＿＿。', placeholder: '例：林玉山到嘉義牛稠山的大蓮池寫生後完成此作；1930 年獲臺展特選。' })}${field('interpret.bgSource', '資料來源（書名、課本頁碼或網址）')}<p class="hint">沒有可靠來源時，這一欄可以空著。</p>`, !!txt('interpret.background'))}
  ${preview('interpret', 'interpret')}
  ${aiOrganize('interpret')}
  <p class="hint">這一步的主題、情緒、聲音、生活經驗與你的一句話，會自動帶入「06 我的歌」。</p>`;
}

// ═════ 05 判斷＋AI 檢視 ═════
export function m5() {
  const r = st().review;
  const attractOpts = [...ELEMENTS.map((e) => e.name), ...PRINCIPLES.map((p) => p.name)];
  return `${head('m5')}${modeBar('judge')}
  <div class="card notice"><p>判斷不等於一定要喜歡這件作品。你可以提出不同看法，但需要具體理由。</p></div>
  ${ownText('judge')}
  <div class="card">${tag('core')}<h2>我的評價</h2>
    <div class="grp"><h4>我的整體看法</h4>${chips('judge.stance', JUDGE.stance, { single: true })}</div>
    ${field('judge.best', '1. 我最欣賞這幅作品的哪個部分？', { type: 'textarea', rows: 2, hint: '指出畫面上一個具體的地方。', placeholder: '例：荷花從含苞到凋零同時出現在畫面中。' })}
    <div class="grp"><h4>2. 哪些視覺元素或形式原則最吸引我？</h4>${vocabWrap('judge', chips('judge.attract', attractOpts))}</div>
    <div class="grp"><h4>美感判斷詞彙</h4>${vocabWrap('judge', chips('judge.vocab', JUDGE.vocab))}</div>
    ${field('judge.why', '3. 我為什麼喜歡或不喜歡這件作品？（至少一個具體理由）', { type: 'textarea', rows: 3, req: true, hint: '句型：我（喜歡／不喜歡）這件作品，因為藝術家用＿＿＿（色彩、構圖、線條…），讓畫面＿＿＿。', placeholder: '例：藝術家用一致的金色調統一整個畫面，又用白鷺鷥的白色製造焦點，讓畫面安靜但不單調。' })}
    ${field('judge.learn', '4. 這幅作品有哪些值得我學習的地方？', { type: 'textarea', rows: 2, placeholder: '例：用同一種主題的不同階段來表現時間。' })}
    ${field('judge.keep', '5. 如果我要重新創作，我希望保留哪些特色？', { type: 'textarea', rows: 2, placeholder: '例：溫暖的金色調，以及含苞、盛開、凋零的變化。' })}
    <p class="scaffold"><b>句型參考</b>${JUDGE.scaffold}</p>
  </div>
  ${preview('judge', 'judge')}
  ${aiOrganize('judge')}
  <section class="card review" id="review">${tag('ai')}<h2>AI 協助檢視我的藝術鑑賞</h2>
    <p>網站把你的作品資料、詞彙選擇與四步驟文字組成提示詞。請自己複製，貼到學校核可的 AI 工具。<b>不要貼上姓名、班級或照片。</b></p>
    <div class="modebar small" role="radiogroup" aria-label="提示詞模式">
      <button type="button" role="radio" aria-checked="${r.mode !== 'organize'}" data-act="reviewMode" data-v="check"><b>A｜檢視我的回答</b><span>指出用對的詞彙、可補充之處與新詞彙。</span></button>
      <button type="button" role="radio" aria-checked="${r.mode === 'organize'}" data-act="reviewMode" data-v="organize"><b>B｜協助整理我的詞彙與想法</b><span>依你已選的內容組織句子，不加入新觀察。</span></button>
    </div>
    <details class="fold"><summary>查看提示詞內容</summary><div class="fold-body"><pre class="prompt" data-live="reviewPrompt"></pre></div></details>
    <div class="row"><button type="button" class="btn primary" data-act="copyReview">一鍵複製提示詞</button>${aiLinks()}</div>
    <div class="evidence3">
      <div><h4>① 我的原始回答</h4><p class="hint">保留在 02～05 各步驟，不會被覆蓋。</p></div>
      ${field('review.reply', '② AI 的建議（貼上）', { type: 'textarea', rows: 5 })}
      ${field('review.revised', '③ 我確認、修正或重新表達後的版本', { type: 'textarea', rows: 5, hint: '不要整段照抄 AI。保留你同意的建議，用自己的話改寫，不同意的地方可以不採用。' })}
    </div>
    ${field('review.newWords', '我這次學會了哪一至兩個新的藝術詞彙？它們如何幫助我理解作品？', { type: 'textarea', rows: 3, hint: '句型：「＿＿」的意思是＿＿＿；它讓我發現＿＿＿。', placeholder: '例：「漸變」：同一種元素一步步改變。它讓我發現藝術家把時間放進了一張畫裡。' })}
  </section>`;
}

// ═════ 06 我的歌 ═════
export function m6() {
  const s = st().song;
  const mat = (s.material || []).map((x, i) => `<li><select data-bind="song.material.${i}.k" aria-label="類別">${['畫面景物', '主要色彩', '視覺特徵', '作品主題', '情緒感受', '聲音意象', '生活經驗', '核心概念', '我的一句話', '其他'].map((k) => `<option${k === x.k ? ' selected' : ''}>${k}</option>`).join('')}</select><input type="text" value="${esc(x.v)}" data-bind="song.material.${i}.v" aria-label="內容"><button type="button" class="x" data-act="delMat" data-i="${i}" aria-label="刪除">×</button></li>`).join('');
  const music = MUSIC.map((c) => `<div class="grp"><h4>${c.label}</h4>${chips(`song.music.${c.id}`, c.items, { cls: 'bi', label: c.label })}</div>`).join('');
  const trans = TRANSLATIONS.map((x) => { const v = s.trans[x.id] || {}; return `<tr><td><label class="ck"><input type="checkbox" data-bind="song.trans.${x.id}.use"${v.use ? ' checked' : ''}> ${x.visual}</label></td><td>${x.music}</td><td><textarea rows="2" data-bind="song.trans.${x.id}.mine" placeholder="例：${esc(x.eg || '')}" aria-label="我的轉譯：${x.visual}">${esc(v.mine || '')}</textarea></td></tr>`; }).join('');
  return `${head('m6')}
  <div class="card">${tag('core')}<h2>A. 歌詞創作素材</h2><p class="hint">從你的藝術鑑賞自動帶入。可以新增、刪除、修改。</p>
    <div class="row"><button type="button" class="btn" data-act="seedMat">從鑑賞內容帶入素材</button><button type="button" class="btn ghost" data-act="addMat">＋新增一列</button></div>
    <ul class="matlist">${mat || '<li class="muted">尚未帶入素材</li>'}</ul>
    ${field('song.intent', '我希望這首歌表達什麼？（最重要的個人選擇）', { type: 'textarea', rows: 2, req: true, hint: '句型：我想讓聽的人感受到＿＿＿，就像＿＿＿。', placeholder: '例：金色晨光照在蓮池上的溫暖，就像記憶裡從未走遠的家鄉與童年。' })}
    ${field('song.lang', '歌詞語言', { type: 'select', options: ['華語', '臺灣台語', '客語', '原住民族語', '英語', '華語夾雜英語', '其他'] })}
  </div>
  <div class="card">${tag('vocab')}<h2>B. 音樂風格詞彙庫</h2><p class="hint">中英對照，英文可直接用在 Suno Style。每一類都可以自訂。</p>${music}</div>
  <div class="card">${tag('ext')}<h2>C. 視覺語言 → 音樂語言</h2>
    <p>這一關要把<b>畫面「看到」的特色</b>，變成<b>歌曲「聽到」的聲音</b>。照著三步做：</p>
    <ol class="steps3"><li><b>勾選</b>：原畫有哪些特色？有的就打勾（選 2～3 個就好）。</li><li><b>參考</b>：中間欄是一般常見的聲音聯想，只是提示，不是標準答案。</li><li><b>寫一句</b>：在「我的轉譯」用這個句型寫：<span class="formula">畫面裡的＿＿＿ → 歌曲裡用＿＿＿</span>（樂器、節奏、速度、音量都可以）。</li></ol>
    <div class="scroll"><table class="trans"><thead><tr><th>① 原畫有這個特色嗎？</th><th>② 可以變成這種聲音（參考）</th><th>③ 我的轉譯：畫面的＿ → 歌曲用＿</th></tr></thead><tbody>${trans}</tbody></table></div>
    ${details('看範例：林玉山〈蓮池〉怎麼轉譯', `<table class="checks-t"><tbody><tr><td>☑ 柔和色彩</td><td>金黃色調 → 溫暖的原聲鋼琴和弦</td></tr><tr><td>☑ 漸變</td><td>荷花一朵朵綻放 → 大提琴旋律慢慢升高</td></tr><tr><td>☑ 調和與統一</td><td>整幅畫都是金色調 → 全曲維持溫柔的 Bossa Nova 風格</td></tr></tbody></table><p><b>為什麼這樣轉譯：</b>我在畫中看到金色的晨光灑在池面，它給我溫暖、懷念的感覺，所以我想用輕輕搖擺的 Bossa Nova 節奏，像微風吹過池面。</p>`)}
    ${field('song.transOwn', '④ 為什麼這樣轉譯？（選填）', { type: 'textarea', rows: 3, hint: '句型：我在畫中看到＿＿＿，它給我＿＿＿的感覺，所以我想用＿＿＿（樂器／節奏／速度）來表現。也可以寫表格裡沒有的轉譯方式。', placeholder: '例：我在畫中看到金色的晨光灑在池面，它給我溫暖的感覺，所以我想用輕柔的鋼琴和慢速節奏來表現。' })}
  </div>
  <div class="card">${tag('ai')}<h2>D. 歌曲創作提示詞</h2>
    <p>複製提示詞到 ChatGPT 或 Gemini，取得三個歌名、完整歌詞與英文 Style Prompt。<b>你必須自己確認歌詞並選擇或修改。</b></p>
    <details class="fold"><summary>查看提示詞內容</summary><div class="fold-body"><pre class="prompt" data-live="songPrompt"></pre></div></details>
    <div class="row"><button type="button" class="btn primary" data-act="copySong">一鍵複製歌詞提示詞</button>${aiLinks()}</div>
    ${field('song.lyrics', '歌詞（貼上後請自己修改確認）', { type: 'textarea', rows: 8 })}
    <div class="field"><label for="f-song-style">Style Prompt（英文）</label><div class="row"><button type="button" class="btn small" data-act="styleDraft">依我的選擇產生草稿</button><button type="button" class="btn small" data-act="copyStyle">一鍵複製 Style</button><a class="btn small ghost" href="https://suno.com/" target="_blank" rel="noopener">開啟 Suno ↗</a></div><textarea id="f-song-style" data-bind="song.style" rows="2" placeholder="${esc(styleDraft(st()) || 'Folk, Warm, Gentle rhythm, Acoustic guitar, Soft female vocals')}">${esc(s.style || '')}</textarea></div>
    ${details('不能使用 Suno 或外部 AI 的替代方式', '<p>請完成：歌曲名稱、自己寫的歌詞（可以只寫主歌和副歌）、音樂風格設計（上方 B 的選擇與 Style 文字），以及一段「我想像這首歌聽起來」的說明。也可以使用老師提供的合規示範音樂完成後續活動。這些內容和生成歌曲具有相同的學習價值。</p>' + field('song.imagine', '我想像這首歌聽起來……', { type: 'textarea', rows: 3 }))}
  </div>
  <div class="card">${tag('core')}<h2>E. 我的歌曲成果</h2>
    <div class="grid2">${field('song.title', '歌曲名稱', { req: true })}${field('share.songUrl', '歌曲分享網址', { type: 'url', placeholder: 'https://suno.com/s/…' })}</div>
    <div class="qrbox" data-live="songQR"></div>
    <p class="note">請確認歌曲的分享權限：用另一台裝置或無痕視窗打開連結，確認其他人能正常播放。</p>
    ${field('song.concept', '歌曲創作理念', { type: 'textarea', rows: 3, hint: '寫 2～3 句：①用了什麼樂器、節奏或風格 ②想表現原畫的哪個畫面或感受 ③想傳達什麼。句型：我用＿＿＿（樂器／節奏／風格），表現畫中＿＿＿的畫面，想傳達＿＿＿。', placeholder: '例：以溫暖的原聲鋼琴和大提琴，配上輕柔的 Bossa Nova 節奏，唱出金色晨光灑在蓮池上的畫面，以及對故鄉與童年的溫暖記憶。' })}
    ${field('song.versionWhy', '我選擇這個歌曲版本的原因', { type: 'textarea', rows: 2, hint: 'Suno 通常會給兩個版本。比較後寫：哪一段（前奏、副歌、間奏、歌聲…）最符合你的畫面？句型：我選第＿版，因為它的＿＿＿最能表現＿＿＿。', placeholder: '例：我選第二版，因為它的大提琴間奏最能表現晨光慢慢灑落的感覺。' })}
  </div>`;
}

// ═════ 07 我的畫與 CD 封面 ═════
export function m7(has) {
  const c = st().cover;
  return `${head('m7')}
  <div class="card">${tag('core')}<h2>A. 我的畫（約 12×12 cm 正方形畫紙）</h2>
    <p>靈感來自三個地方：臺灣藝術家的原畫、你的歌曲、你的感受與生活經驗。<b>不需要臨摹原畫</b>，可以自由運用色彩、線條、造形、符號、抽象或具象表現。</p>
    <div class="grid2">${DRAWING_PREP.map((q) => field(`drawing.prep.${q.id}`, q.label, { type: 'textarea', rows: 2, hint: q.frame ? '句型：' + q.frame : '', placeholder: q.eg ? '例：' + q.eg : '' })).join('')}</div>
  </div>
  <div class="card">${tag('core')}<h2>上傳手繪作品照片</h2>
    <p class="hint">完成手繪後拍照上傳。網站會<b>保留原始照片</b>；你可以自己裁切、旋轉、校正位置。網站不會自動美化、重繪或改變畫作。</p>
    <div class="row"><label class="btn primary file">${has.drawingOriginal ? '替換照片' : '選擇照片'}<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="drawingOriginal" hidden></label>${has.drawingOriginal ? '<button type="button" class="btn ghost danger" data-act="delImage" data-k="drawingOriginal">刪除照片</button>' : ''}</div>
    ${has.drawingOriginal ? `<div class="adjust">
      <div class="adj-stage"><canvas id="adjcanvas" width="720" height="720" aria-label="校正預覽"></canvas><p class="hint">方框內為輸出的正方形範圍。</p></div>
      <div class="adj-ctl">
        <div class="row"><button type="button" class="btn small" data-act="rot" data-v="-90">↺ 左轉 90°</button><button type="button" class="btn small" data-act="rot" data-v="90">↻ 右轉 90°</button></div>
        ${range('drawing.adjust.fine', '微調角度', -15, 15, 0.5, '°')}
        ${range('drawing.adjust.zoom', '縮放（裁切範圍）', 1, 3, 0.01, '×')}
        ${range('drawing.adjust.dx', '左右位置', -50, 50, 0.5, '%')}
        ${range('drawing.adjust.dy', '上下位置', -50, 50, 0.5, '%')}
        <div class="row"><button type="button" class="btn ghost small" data-act="adjReset">重設</button><button type="button" class="btn primary" data-act="adjApply">套用校正</button></div>
        <p class="hint">${has.drawingAdjusted ? '✓ 已套用校正，CD 封面使用校正後的圖片。' : '尚未套用校正，CD 封面暫用原始照片（完整顯示，不裁切）。'}</p>
        <div class="thumbs"><figure><img data-img="drawingOriginal" alt="原始照片"><figcaption>原始照片（保留）</figcaption></figure>${has.drawingAdjusted ? '<figure><img data-img="drawingAdjusted" alt="校正後"><figcaption>校正後</figcaption></figure>' : ''}</div>
      </div></div>` : '<div class="upempty">尚未上傳手繪作品</div>'}
    ${field('drawing.concept', '畫作創作理念', { type: 'textarea', rows: 3, hint: '寫 2～3 句：①用了什麼媒材與技法 ②畫了什麼、保留原畫哪些特色 ③怎麼呼應你的歌。句型：我用＿＿＿畫出＿＿＿，保留原畫的＿＿＿，呼應歌詞／旋律中的＿＿＿。', placeholder: '例：我沒有臨摹原畫的構圖，而是用寫意水墨的濃淡變化畫出層層交疊的荷葉，再用金黃色表現歌詞「金色的晨光灑落心田」。' })}
  </div>
  <div class="card">${tag('ai')}<h2>B. AI 輔助 CD 封面設計（選用）</h2>
    <p>提示詞要求 AI 以平面設計師的角色提出五種封面方案。<b>AI 不可以修改、重畫或替換你的手繪作品。</b>上傳手繪照片給 AI 參考前，請確認照片中沒有你的臉或個人資料。</p>
    <details class="fold"><summary>查看提示詞內容</summary><div class="fold-body"><pre class="prompt" data-live="coverPrompt"></pre></div></details>
    <div class="row"><button type="button" class="btn primary" data-act="copyCover">一鍵複製封面設計提示詞</button>${aiLinks()}</div>
    ${field('cover.aiNotes', '我參考的 AI 建議（選填）', { type: 'textarea', rows: 2, placeholder: '例：AI 建議標題放下方、用明體字；我採用明體，但把標題改到左下角。' })}
  </div>
  <div class="card">${tag('core')}<h2>C. CD 封面編輯器</h2>
    <div class="cover-ed">
      <div class="cover-stage"><canvas id="covercanvas" width="900" height="900" aria-label="CD 封面即時預覽"></canvas><p class="hint">1:1 即時預覽。下載尺寸 2000×2000 px，適合 12 cm 列印。手繪作品為固定圖層，完整顯示、不裁切、不變形。</p>
        <div class="row"><button type="button" class="btn primary" data-act="dlCover">下載高解析 PNG</button></div>
        <div class="card inset"><h3>已在其他工具完成封面設計？（選填）</h3>
          <p class="hint">可上傳自己設計好的正方形 CD 封面圖。上傳後，A4 成果與展架都會改用這張封面；刪除後恢復使用上方編輯器。</p>
          ${has.coverCustom ? '<img class="upimg" data-img="coverCustom" alt="上傳的 CD 封面" style="max-width:220px">' : ''}
          <div class="row"><label class="btn file">${has.coverCustom ? '替換封面圖' : '上傳封面圖'}<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="coverCustom" hidden></label>${has.coverCustom ? '<button type="button" class="btn ghost danger" data-act="delImage" data-k="coverCustom">刪除</button>' : ''}</div>
        </div></div>
      <div class="cover-ctl">
        <div class="layouts" role="radiogroup" aria-label="版面樣式">${COVER_LAYOUTS.map((l, i) => `<button type="button" role="radio" aria-checked="${c.layout === l.id}" data-act="layout" data-v="${l.id}"><b>${i + 1}. ${l.name}</b><span>${l.desc}</span></button>`).join('')}</div>
        ${field('song.title', '歌曲名稱')}
        ${field('share.publicName', '創作者藝名或署名（不是姓名）', { hint: '公開展示建議使用藝名；真實姓名請填在 01 或 08 的「姓名」。' })}
        <div class="grid2">
          <div class="field"><label for="f-cover-font">字體樣式</label><select id="f-cover-font" data-bind="cover.font">${COVER_FONTS.map((f) => `<option value="${f.id}"${f.id === c.font ? ' selected' : ''}>${f.name}</option>`).join('')}</select></div>
          ${range('cover.size', '字體大小', 60, 160, 1, '%')}
          <div class="field"><label for="f-cover-color">文字顏色</label><input id="f-cover-color" type="color" data-bind="cover.color" value="${esc(c.color)}"></div>
          <div class="field"><label for="f-cover-bg">背景顏色</label><input id="f-cover-bg" type="color" data-bind="cover.bg" value="${esc(c.bg)}"></div>
          <div class="field"><label for="f-cover-pos">文字位置</label><select id="f-cover-pos" data-bind="cover.pos"><option value="bottom"${c.pos !== 'top' ? ' selected' : ''}>下方</option><option value="top"${c.pos === 'top' ? ' selected' : ''}>上方</option></select></div>
          <div class="field"><label for="f-cover-align">文字對齊</label><select id="f-cover-align" data-bind="cover.align"><option value="">依樣式預設</option><option value="left"${c.align === 'left' ? ' selected' : ''}>靠左</option><option value="center"${c.align === 'center' ? ' selected' : ''}>置中</option><option value="right"${c.align === 'right' ? ' selected' : ''}>靠右</option></select></div>
          ${range('cover.margin', '留白', 0, 20, 0.5, '%')}
          <label class="ck"><input type="checkbox" data-bind="cover.border"${c.border ? ' checked' : ''}> 畫作邊框</label>
        </div>
      </div>
    </div>
  </div>
  <div class="card">${tag('core')}<h2>D. 設計省思</h2>
    ${field('cover.why', '我為什麼選擇這個封面設計？', { type: 'textarea', rows: 2, hint: '句型：我選擇＿＿＿（版面／字體／顏色），因為＿＿＿。', placeholder: '例：藝術典藏風格讓手繪作品像在美術館展出，也呼應原畫是美術館的典藏。' })}
    ${field('cover.echo', '它如何呼應我的歌曲、手繪作品及個人美感品味？', { type: 'textarea', rows: 3, hint: '分別想：和歌曲的關係？和畫的關係？透露了你喜歡什麼樣的美感？', placeholder: '例：米色底和明體字安靜、不搶色，和歌曲緩慢寧靜的感覺一致；我發現自己喜歡柔和、留白的畫面。' })}
  </div>`;
}
function range(path, label, min, max, step, unit) {
  const v = getPath(path) ?? min; const id = 'f-' + path.replace(/\./g, '-');
  return `<div class="field range"><label for="${id}">${label} <output data-out="${path}">${(+v).toFixed(step < 1 ? 1 : 0)}${unit}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-bind="${path}" data-num="1" data-unit="${unit}"></div>`;
}

// ═════ 08 學習省思與成果輸出 ═════
export function m8(has = {}) {
  const s = st(); const ai = s.reflect.ai.length ? s.reflect.ai : [{}];
  return `${head('m8')}
  <div class="card">${tag('core')}<h2>學習省思</h2><p class="hint">簡短具體就好，可以先選詞彙再補一句話。</p>
    ${REFLECT.questions.map((q, i) => `<div class="grp"><h4>${i + 1}. ${q.label}</h4>${chips(`reflect.vocab.${q.id}`, q.vocab)}${field(`reflect.${q.id}`, '補充說明', { type: 'textarea', rows: 2, hint: q.frame ? '句型：' + q.frame : '', placeholder: q.eg ? '例：' + q.eg : '' })}</div>`).join('')}
  </div>
  <div class="card">${tag('core')}<h2>AI 使用紀錄</h2>
    <div class="scroll"><table class="ailog edit"><thead><tr><th>使用工具</th><th>AI 協助內容</th><th>我實際修改或確認的內容</th><th></th></tr></thead><tbody>
    ${ai.map((x, i) => `<tr><td><input list="aitools" data-bind="reflect.ai.${i}.tool" value="${esc(x.tool || '')}" aria-label="工具" placeholder="例：ChatGPT"></td><td><textarea rows="2" data-bind="reflect.ai.${i}.help" aria-label="AI 協助內容" placeholder="例：依我的素材產生歌詞初稿">${esc(x.help || '')}</textarea></td><td><textarea rows="2" data-bind="reflect.ai.${i}.mine" aria-label="我的修改" placeholder="例：改寫副歌，加入自己的一句話">${esc(x.mine || '')}</textarea></td><td><button type="button" class="x" data-act="delAI" data-i="${i}" aria-label="刪除這列">×</button></td></tr>`).join('')}
    </tbody></table></div><datalist id="aitools">${AI_TOOLS.map((x) => `<option value="${x}">`).join('')}</datalist>
    <button type="button" class="btn ghost small" data-act="addAI">＋新增一列</button>
  </div>
  <div class="card" id="share">${tag('core')}<h2>歌曲 QR Code</h2>
    <h3>聆聽我的歌曲</h3>${field('share.songUrl', '歌曲分享網址', { type: 'url', placeholder: 'https://suno.com/song/…' })}<div class="qrbox" data-live="songQR"></div>
    ${details('歌曲分享網址要怎麼取得？', `<ol><li>在 Suno 打開你選定的那一首歌。</li><li>按「分享（Share）」→「複製連結（Copy link）」。</li><li>貼到上方，網站會自動產生 QR Code，請按「開啟連結測試」確認別人也打得開。</li></ol><p class="note">網址必須是公開可開啟的 https 連結；網站不會替你產生網址，也不會產生假的 QR Code。</p>`, true)}
    <div class="card inset"><h3>公開展示的署名</h3>
      ${field('share.publicName', '藝名或經核可的署名（不是姓名）', { placeholder: '例如：海風', hint: '展架上只顯示這個署名，不會出現班級、座號與姓名。真實姓名請填在下方成果檔案的「姓名」或 01。' })}
      <label class="ck"><input type="checkbox" data-bind="share.hidePersonal"${s.share.hidePersonal ? ' checked' : ''}> 要公開分享（例如上傳後做成 QR Code）的 A4 成果：隱藏班級、座號、姓名，只顯示署名</label>
      <p class="note">繳交給老師的 A4 成果請保持<b>不勾選</b>，頁首會印出班級、座號、姓名。個資保護：公開展示時不要公開班級、座號及完整姓名。</p>
    </div>
  </div>
  <section class="card portfolio" id="portfolio">${tag('core')}<h2>課程學習成果檔案（完整版）</h2>
    <p class="hint">學校統一格式：A4 兩頁，一、基本資料／二、成果概述／三、學習內容／四、心得與省思／五、佐證資料。</p>
    <div class="card inset" id="pfwho"><h3>一、基本資料：學生</h3>
      <div class="grid3">${field('basic.className', '班級', { type: 'select', options: classOptions() })}${field('basic.seat', '座號', { type: 'text', placeholder: '例如：12' })}${field('basic.name', '姓名')}</div>
      <p class="hint">這三格和「01 選作品」最上方是同一份資料，在這裡或在 01 改都會同步。</p>
      <div data-live="pfNameNote">${pfNameNote(s)}</div>
    </div>
    <div class="grid2">${field('pf.courseTime', '課程時間', { placeholder: LESSON.portfolio.term })}${field('pf.teacher', '指導教師', { placeholder: LESSON.portfolio.teacher || '老師姓名' })}</div>
    <div class="row"><button type="button" class="btn ghost" data-act="pfDraft">用我前面寫的內容帶入草稿</button><span class="hint">只整理你在 01～08 自己寫過的內容，不會替你編故事；帶入後請改成自己的話。</span></div>
    ${field('pf.overview', `二、成果概述（建議 ${PF_LIMITS.overview} 字內）`, { type: 'textarea', rows: 4, hint: '用一小段話，介紹這堂課學了什麼，以及完成了什麼作品。' })}
    ${field('pf.learning', `三、學習內容（建議 ${PF_LIMITS.learning} 字內）`, { type: 'textarea', rows: 7, hint: '用自己的順序，記錄從開始到完成的學習過程。可以用 1. 2. 3. 條列。' })}
    ${field('pf.reflection', `四、心得與省思（建議 ${PF_LIMITS.reflection} 字內）`, { type: 'textarea', rows: 5, hint: '這裡最重要的是你的真實想法，而不只是「我覺得很有趣」。' })}
    <h3>五、佐證資料（4 張照片）</h3>
    <div class="pfphotos">${[1, 2, 3, 4].map((i) => `<div class="pfph"><b>照片 ${i}</b>${field(`pf.p${i}`, '圖片來源', { type: 'select', options: PF_SOURCES })}${field(`pf.c${i}`, '照片說明', { placeholder: '空白時自動帶入預設說明' })}</div>`).join('')}</div>
    <div class="row"><label class="btn file">${has.evidence ? '替換自選照片' : '上傳自選照片（上課過程、展架等）'}<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="evidence" hidden></label>${has.evidence ? '<button type="button" class="btn ghost danger" data-act="delImage" data-k="evidence">刪除自選照片</button>' : ''}</div>
    <div class="grid2">${field('pf.ink', 'PDF 字跡顏色', { type: 'select', options: ['藍色', '黑色'] })}</div>
  </section>
  <section class="card outputs" id="outputs">${tag('core')}<h2>成果輸出中心</h2>
    <p class="hint">PDF 會直接下載；展架請按「列印」，紙張選 B4、縮放 100%（實際大小）。在上方貼上歌曲網址後，展示版與展架都會自動產生歌曲 QR Code。</p>
    <div class="outgrid">
      ${out('A', 'CD 封面 PNG', '2000×2000 px 高解析圖片', 'dlCover')}
      ${out('B', 'A4 平面展示版 PDF', '單頁：CD 封面、手繪作品、歌曲 QR Code、畫作參考資料、創作理念（同 B4 展架內容）', 'pdfDisplay', 'previewDisplay')}
      ${out('C', '課程學習成果檔案 PDF', 'A4 兩頁：學校統一格式（完整版）', 'pdfPortfolio', 'previewPortfolio')}
      ${out('D3', 'B4 直立三角柱展架', 'B4 影印紙（257×364 mm），不用剪：摺三次、黏一次', 'printPrismB4', 'previewPrismB4')}
      ${out('G', '學習資料備份 JSON', '含圖片；可在其他裝置匯入', 'exportJSON')}
      ${out('H', 'Padlet 繳交內容', '一鍵複製文字，貼到 Padlet', 'copyPadlet', 'previewPadlet')}
    </div>
  </section>
  <section class="card stand">${tag('core')}<h2>實體展示｜B4 直立三角柱展架</h2>
    <p class="small"><b>一般 B4 影印紙就能做，不用剪刀</b>：印出來、摺三次、黏一次，立起來就是三角柱。</p>
    <ol class="small">
      <li>按上方 D3「列印」，紙張大小選 <b>B4</b>、縮放選「實際大小 100%」。</li>
      <li>把紙橫放，沿三條藍色直線向背面摺，印刷面朝外，用指甲壓實。</li>
      <li>最右邊的黏貼舌片塗膠水或貼雙面膠，黏在正面左緣的內側。</li>
      <li>立起來：作品那一面朝向觀眾。</li></ol>
    <table class="checks-t"><tbody>
      <tr><td>尺寸</td><td>直立正三角柱：高 257 mm、每面寬約 115 mm</td></tr>
      <tr><td>第 1 面（正面）</td><td>我的 CD 封面（放到最大）、歌名、作者姓名、歌曲 QR Code</td></tr>
      <tr><td>第 2 面</td><td>畫作參考資料：原作圖片、藝術家、作品、年代、媒材、尺寸、典藏單位，以及原作網頁 QR Code</td></tr>
      <tr><td>第 3 面</td><td>我的創作理念（歌曲與畫作）、組裝方式與校正尺</td></tr>
      <tr><td>實體測試</td><td>未測：請老師先試印一張確認</td></tr>
    </tbody></table>
  </section>
  <section class="card finish" id="finish">
    <p class="kicker">最後一步</p><h2>完成！下載我的學習成果</h2>
    <div class="finwho" data-live="pdfWho">${pdfWho(s)}</div>
    <div class="finbtns">
      <button type="button" class="finbtn" data-act="pdfPortfolio"><b>下載課程學習成果檔案 PDF</b><small>完整版｜A4 兩頁學校格式</small></button>
      <button type="button" class="finbtn alt" data-act="pdfDisplay"><b>下載 A4 平面展示版 PDF</b><small>單頁｜同 B4 展架內容</small></button>
    </div>
    <p class="hint">下載後請依老師指定的方式繳交（例如上傳到 Google Classroom 或 Padlet）。網站不會自動幫你繳交。下載前可按上方「預覽」先檢查內容。</p>
  </section>`;
}
// 姓名空白、但有填署名時，提醒兩者不同（不會自動把署名當姓名印出）
export function pfNameNote(s) {
  if (!String(s.basic.name || '').trim() && String(s.share.publicName || '').trim()) return `<p class="note">你填了藝名／署名「${esc(s.share.publicName)}」，但「姓名」還是空白。藝名／署名只用在公開展示（CD 封面、展架），不會印在課程學習成果檔案的「學生姓名」，請在上面的「姓名」填真實姓名。</p>`;
  return '';
}
export function pdfWho(s) {
  const b = s.basic;
  if (s.share.hidePersonal) return `<p>PDF 頁首會顯示：<b>署名 ${esc(s.share.publicName || '（未填寫）')}</b>（已選擇隱藏班級、座號、姓名）</p>`;
  const miss = [['班級', b.className], ['座號', b.seat], ['姓名', b.name]].filter(([, v]) => !String(v || '').trim()).map(([k]) => k);
  return `<p>PDF 頁首會顯示：<b>班級 ${esc(b.className || '＿＿')}　座號 ${esc(b.seat || '＿＿')}　姓名 ${esc(b.name || '＿＿')}</b></p>${miss.length ? `<p class="warn">還沒填：${miss.join('、')}。請到上方「課程學習成果檔案」的「一、基本資料：學生」，或 <a href="#m1">01 選作品</a> 最上方「學生基本資料」填寫。</p>` : ''}`;
}
function out(code, name, desc, act, prev) {
  return `<div class="out"><span class="code">${code}</span><div><b>${name}</b><small>${desc}</small></div><div class="row">${prev ? `<button type="button" class="btn small ghost" data-act="${prev}">預覽</button>` : ''}<button type="button" class="btn small primary" data-act="${act}">${act.startsWith('copy') ? '複製' : act.startsWith('print') ? '列印／PDF' : act.startsWith('pdf') ? '下載 PDF' : '下載'}</button></div></div>`;
}
function assemblySVG() {
  // 一體式展架組裝步驟圖（示意）
  const step = (x, n, label, body) => `<g transform="translate(${x} 0)"><text x="0" y="12" font-size="11" font-weight="700">${n}</text><text x="14" y="12" font-size="10">${label}</text>${body}</g>`;
  const paper = '<rect x="10" y="22" width="60" height="85" fill="#fff" stroke="#999"/>';
  return `<svg viewBox="0 0 360 130" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans TC, sans-serif" role="img" aria-label="組裝步驟示意">
  ${step(0, '1', '裁切', `${paper}<rect x="23" y="29" width="34" height="34" fill="#cfe0e6" stroke="#d0021b" stroke-dasharray="0"/><line x1="10" y1="77" x2="70" y2="77" stroke="#1f4e79" stroke-dasharray="4 1.5 1 1.5"/><rect x="28" y="96" width="24" height="1.4" fill="#d0021b"/>`)}
  ${step(90, '2', '背腳向後翻', `<rect x="23" y="45" width="34" height="34" fill="#cfe0e6" stroke="#333"/><rect x="10" y="79" width="60" height="13" fill="#fff" stroke="#333"/><path d="M10 79 L2 40 L18 40 L23 70" fill="#efe9dc" stroke="#8a8170"/><path d="M70 79 L78 40 L62 40 L57 70" fill="#efe9dc" stroke="#8a8170"/>`)}
  ${step(180, '3', '底板向後平放', `<line x1="5" y1="100" x2="85" y2="100" stroke="#bbb"/><line x1="18" y1="100" x2="22" y2="88" stroke="#555" stroke-width="2"/><line x1="22" y1="88" x2="30" y2="40" stroke="#1f4e79" stroke-width="3"/><line x1="18" y1="101" x2="80" y2="101" stroke="#555" stroke-width="2"/><line x1="24" y1="80" x2="58" y2="100" stroke="#8a8170" stroke-width="1.5"/>`)}
  ${step(270, '4', '舌片插入插槽', `<line x1="5" y1="100" x2="85" y2="100" stroke="#bbb"/><line x1="18" y1="100" x2="22" y2="88" stroke="#555" stroke-width="2"/><line x1="22" y1="88" x2="30" y2="40" stroke="#1f4e79" stroke-width="3"/><line x1="18" y1="101" x2="80" y2="101" stroke="#555" stroke-width="2"/><line x1="24" y1="80" x2="58" y2="100" stroke="#8a8170" stroke-width="1.5"/><path d="M58 100 L66 104" stroke="#1f7a3a" stroke-width="1.5"/><circle cx="58" cy="100" r="5" fill="none" stroke="#d0021b"/>`)}
  </svg>`;
}

export function artPanel(hasArt) {
  const b = st().basic;
  const info = `<p class="ap-cap"><b>${esc(b.artist || '藝術家')}</b>《${esc(b.title || '作品名稱')}》${b.year ? `<br>${esc(b.year)}` : ''}${b.medium ? `｜${esc(b.medium)}` : ''}</p>`;
  const img = hasArt ? `<img data-img="artwork" alt="我選的藝術作品" class="ap-img" data-act="zoomArt">` : `<a class="upempty" href="#m1">先到 01 上傳作品圖片</a>`;
  const link = /^https?:\/\//.test(b.sourceUrl || '') ? `<a class="btn small ghost aplink" href="${esc(b.sourceUrl)}" target="_blank" rel="noopener">看原作／資料來源 ↗</a>` : '';
  return `<details class="artpanel" open><summary>原畫預覽</summary>${img}${info}${link}</details>`;
}
