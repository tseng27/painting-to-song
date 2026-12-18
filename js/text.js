// 依學生的選擇與文字即時整理段落、組成 AI 提示詞與 Padlet 繳交內容。
// 原則：只使用學生選過或寫過的內容，不自動加入學生沒有觀察到的東西。
import { ELEMENTS, PRINCIPLES, LESSON, MUSIC, TRANSLATIONS, INTERPRET, JUDGE, REFLECT, DRAWING_PREP } from './lesson-data.js';

export const join = (a, last = '與') => { a = (a || []).filter(Boolean); if (a.length <= 1) return a[0] || ''; return a.slice(0, -1).join('、') + last + a[a.length - 1]; };
const t = (v) => (typeof v === 'string' ? v.trim() : '');
const end = (s) => (s && !/[。！？.!?]$/.test(s) ? s + '。' : s);

// ───── 描述 ─────
export function colorText(st) {
  const c = st.describe.color;
  const tone = Object.values(c.tone || {}).flat();
  const sw = (c.swatches || []).map((x) => x.name + (x.ratio ? `（${x.ratio}）` : ''));
  const three = Object.values(c.three || {}).flat();
  const parts = [];
  if (tone.length) parts.push(tone.length === 1 && /色調$/.test(tone[0]) ? `這幅作品以${tone[0]}為主` : `這幅作品以${join(tone.slice(0, 5).map((x) => x.replace(/色調$/, '')), '、')}的色調為主`);
  if (sw.length) parts.push(`主要由${join(sw)}構成`);
  if (three.length) parts.push(`其色相、明度與彩度呈現${join(three)}的特色`);
  if (c.visual?.length) parts.push(`呈現${join(c.visual)}的視覺效果`);
  let s = parts.join('，');
  if (c.feel?.length) s += (s ? '，' : '') + `讓我感受到${join(c.feel)}`;
  s = end(s);
  if (t(c.why)) s += `我覺得${end(t(c.why).replace(/^我覺得/, ''))}`;
  if (t(c.evidence)) s += `（觀察證據：${t(c.evidence)}）`;
  if (sw.length) s += '色彩比例為目測估計。';
  return s;
}
export function elementText(st, el) {
  if (el.id === 'color') return colorText(st);
  const d = st.describe.el[el.id] || {};
  const g = d.groups || {};
  const pieces = el.groups.map((gr) => (g[gr.id]?.length ? `${gr.label}：${join(g[gr.id], '、')}` : '')).filter(Boolean);
  let s = '';
  if (el.id === 'shape') {
    const obj = g.objects || [], fea = g.features || [], ln = g.lines || [];
    if (obj.length || fea.length) s = `畫面中的${join(obj) || '主要形體'}${fea.length ? `具有${join(fea)}的造形特色` : ''}`;
    if (ln.length) s += `${s ? '，' : ''}線條呈現${join(ln)}的特徵`;
  } else if (el.id === 'comp') {
    if (g.layout?.length) s = `畫面以${join(g.layout)}的方式安排`;
    if (g.effect?.length) s += `${s ? '，' : ''}形成${join(g.effect)}的視覺效果`;
    if (t(d.focus)) s += `${s ? '。' : ''}最先吸引我的是${t(d.focus)}`;
  } else if (el.id === 'light') {
    if (g.source?.length) s = `畫面中的光線為${join(g.source, '、')}`;
    if (g.features?.length) s += `${s ? '，' : ''}呈現${join(g.features)}的光影特徵`;
  } else if (el.id === 'material') {
    if (g.medium?.length) s = `這件作品的媒材為${join(g.medium, '、')}${d.basis && !g.medium.includes('不確定') ? `（${d.basis}）` : ''}`;
    if (g.texture?.length) s += `${s ? '，' : ''}畫面呈現${join(g.texture)}的質感`;
  } else if (el.id === 'form') {
    if (g.type?.length) s = `這是一件${join(g.type, '、')}作品`;
    if (g.style?.length) s += `${s ? '，' : ''}以${join(g.style)}的方式表現`;
  } else s = pieces.join('；');
  if (d.feel?.length) s += `${s ? '，' : ''}讓我感受到${join(d.feel)}`;
  s = end(s);
  if (t(d.evidence)) s += `（觀察證據：${t(d.evidence)}）`;
  return s;
}
export function describeText(st) {
  return ELEMENTS.map((el) => { const x = elementText(st, el); return x ? `【${el.name}】${x}` : ''; }).filter(Boolean).join('\n');
}
export function elementFilled(st, el) { return !!elementText(st, el); }

// ───── 分析 ─────
export function principleText(st, p) {
  const d = st.analyze.d[p.id] || {};
  const where = [...(d.where || [])], what = [...(d.what || [])];
  let s = `我觀察到畫面具有「${p.name}」的形式原則`;
  const evid = [join(where, '、'), t(d.whereText)].filter(Boolean).join('，');
  const by = [join(what, '、'), t(d.whatText)].filter(Boolean).join('，');
  if (evid || by) s += `，因為${evid ? `在${evid}` : ''}${by ? `${evid ? '，' : ''}${by}` : ''}構成了這項原則`;
  if (d.effect?.length || t(d.effectText)) s += `，形成${[join(d.effect || []), t(d.effectText)].filter(Boolean).join('，')}的效果`;
  if (d.feel?.length || t(d.feelText)) s += `，讓我感受到${[join(d.feel || []), t(d.feelText)].filter(Boolean).join('，')}`;
  return end(s);
}
export function principleHasEvidence(st, pid) {
  const d = st.analyze.d[pid] || {};
  return !!((d.where?.length || t(d.whereText)) && (d.what?.length || t(d.whatText)));
}
export function analyzeText(st) {
  return st.analyze.selected.map((id) => PRINCIPLES.find((p) => p.id === id)).filter(Boolean).map((p) => principleText(st, p)).join('\n');
}

// ───── 詮釋 ─────
export function interpretText(st) {
  const i = st.interpret; const out = [];
  if (t(i.q1)) out.push(`我推測藝術家可能想表達：${end(t(i.q1))}`);
  if (t(i.q2)) out.push(`讓我這樣想的畫面細節是：${end(t(i.q2))}`);
  if (i.themes.length) out.push(`我從作品中讀到${join(i.themes)}的主題。`);
  if (i.emotions.length) out.push(`作品帶給我${join(i.emotions)}的情緒。`);
  if (t(i.q4)) out.push(`它讓我想起：${end(t(i.q4))}`);
  if (i.sounds.length || t(i.soundText)) out.push(`如果走進這幅畫，我可能會聽見${[join(i.sounds), t(i.soundText)].filter(Boolean).join('，')}。`);
  if (t(i.sentence)) out.push(`我想用一句話表達：「${t(i.sentence)}」`);
  return out.join('');
}
// ───── 判斷 ─────
export function judgeText(st) {
  const j = st.judge; const out = [];
  if (j.stance) out.push(`整體來說，${j.stance}。`);
  if (t(j.best)) out.push(`我最欣賞這幅作品的${t(j.best).replace(/^我最欣賞/, '')}`.replace(/。?$/, '。'));
  if (j.attract.length) out.push(`最吸引我的是${join(j.attract)}。`);
  if (j.vocab.length) out.push(`我認為它具有${join(j.vocab)}的特色。`);
  if (t(j.why)) out.push(`理由是：${end(t(j.why))}`);
  if (t(j.learn)) out.push(`值得我學習的地方：${end(t(j.learn))}`);
  if (t(j.keep)) out.push(`我希望在自己的創作中保留${end(t(j.keep))}`);
  return out.join('');
}

export function finalOrAuto(st, key, auto) {
  const own = t(st.stepAI?.[key]?.confirmed) || t(st[key]?.final) || '';
  return own || [t(st[key]?.mine), auto].filter(Boolean).join('\n');
}

// ───── 作品基本資料 ─────
export function artLine(st) {
  const b = st.basic;
  return [b.artist && `藝術家：${b.artist}`, b.title && `作品：《${b.title}》`, b.year && `年代：${b.year}`, b.medium && `媒材：${b.medium}`, b.size && `尺寸：${b.size}`, b.collection && `典藏：${b.collection}`].filter(Boolean).join('｜');
}

// ───── 每一步驟的「AI 協助整理」提示詞（模式 C） ─────
const STEP_NAME = { describe: '描述 Description', analyze: '分析 Analysis', interpret: '詮釋 Interpretation', judge: '判斷 Judgment' };
export function stepOrganizePrompt(st, key) {
  const src = { describe: describeText(st), analyze: analyzeText(st), interpret: interpretText(st), judge: judgeText(st) }[key];
  const mine = t(st[key]?.mine);
  return `你是一位高中美術老師，正在協助一位高一學生整理藝術鑑賞「${STEP_NAME[key]}」步驟的文字。

作品資料（學生提供，可能不完整）：${artLine(st) || '（學生未填寫）'}

以下是學生自己觀察後選擇的詞彙與寫下的內容：
${src || '（尚未選擇）'}
${mine ? `\n學生自己寫的文字：\n${mine}\n` : ''}
請你：
1. 只使用學生已選擇或寫下的內容，把它們整理成 2～4 句通順的繁體中文段落。
2. 不要加入學生沒有觀察到的畫面內容，也不要捏造藝術家或作品資料。
3. 保留學生的感受用詞，專業詞彙請沿用學生選的詞。
4. 在段落後，用一句話提醒學生：哪一個地方可以再補充畫面證據。
5. 請用高一學生容易理解的語氣。`;
}

// ───── AI 檢視我的藝術鑑賞（第十二節） ─────
export function reviewPrompt(st, mode) {
  const body = `作品資料（由學生提供，請勿自行補充或改寫）：
${artLine(st) || '（學生未填寫）'}
圖片來源：${st.basic.imageSource || '（未填寫）'}

【描述】
${finalOrAuto(st, 'describe', describeText(st)) || '（未完成）'}

【分析】
${finalOrAuto(st, 'analyze', analyzeText(st)) || '（未完成）'}

【詮釋】
${finalOrAuto(st, 'interpret', interpretText(st)) || '（未完成）'}

【判斷】
${finalOrAuto(st, 'judge', judgeText(st)) || '（未完成）'}`;
  const common = `
規則：
・不要捏造藝術家生平、作品年代、媒材或典藏資料；不確定時請直接說「需要查證」。
・不要直接替我重寫整份答案。
・請使用繁體中文，語氣像一位友善的高中美術老師。
・本課程參考課本：${LESSON.refs.elements.page} 美的形式元素（色彩、造形、構成、光影、材質／媒材、創作形式）、${LESSON.refs.principles.page} 美的形式原則、${LESSON.refs.steps.page} 鑑賞活動（描述、分析、詮釋、判斷）、${LESSON.refs.meaning.page} 探尋藝術作品的內涵。`;
  if (mode === 'organize') return `你是一位高中美術老師。我是高一學生，文字表達比較困難。我已經實際觀看作品，並自己選擇了觀察到的特徵與感受，內容如下。

${body}

請協助我：
1. 依照「描述、分析、詮釋、判斷」四個步驟，用我已選擇的詞彙與想法，整理成通順的句子（每個步驟 2～3 句）。
2. 只能使用我提供的內容，不可以加入我沒有觀察到的畫面細節。
3. 在每個步驟後，用一個問題提醒我還可以觀察什麼。
4. 提供 2～3 個新的藝術詞彙，並用一句話簡單解釋。
${common}`;
  return `你是一位高中美術老師。以下是我（高一學生）完成的藝術鑑賞四步驟。

${body}

請協助我檢視：
1. 描述、分析、詮釋、判斷是否清楚？各給一句具體回饋。
2. 指出我使用正確的藝術專業詞彙（請列出）。
3. 提供可以改善或補充的地方（最多 3 點，請說明要回到畫面哪裡再觀察）。
4. 提供 2～3 個新的藝術詞彙及簡單解釋。
5. 如果我把個人感受寫成了藝術家確定的意圖，請提醒我。
${common}`;
}

// ───── 歌曲素材與提示詞 ─────
export function songMaterialSeed(st) {
  const items = [];
  const sh = st.describe.el.shape?.groups || {};
  (sh.objects || []).forEach((x) => items.push(['畫面景物', x]));
  (st.describe.color.swatches || []).forEach((x) => items.push(['主要色彩', x.name]));
  (st.describe.color.visual || []).forEach((x) => items.push(['視覺特徵', x]));
  st.interpret.themes.forEach((x) => items.push(['作品主題', x]));
  st.interpret.emotions.forEach((x) => items.push(['情緒感受', x]));
  st.interpret.sounds.forEach((x) => items.push(['聲音意象', x]));
  if (t(st.interpret.q4)) items.push(['生活經驗', t(st.interpret.q4)]);
  if (t(st.interpret.sentence)) items.push(['我的一句話', t(st.interpret.sentence)]);
  return items.map(([k, v]) => ({ k, v }));
}
export function musicSelected(st) {
  const out = {};
  for (const cat of MUSIC) out[cat.id] = (st.song.music[cat.id] || []);
  return out;
}
export function enOf(cat, zh) { const c = MUSIC.find((m) => m.id === cat); const it = c?.items.find((i) => i[0] === zh); return it ? it[1] : zh; }
export function styleDraft(st) {
  const m = musicSelected(st);
  const en = (id) => m[id].map((z) => enOf(id, z));
  return [...en('genre'), ...en('mood'), ...en('tempo'), ...en('inst'), ...en('vocal'), ...en('timbre')].filter(Boolean).join(', ');
}
export function songPrompt(st) {
  const mat = (st.song.material || []).map((x) => `・${x.k}：${x.v}`).join('\n') || '（尚未整理）';
  const m = musicSelected(st);
  const music = MUSIC.map((c) => (m[c.id].length ? `・${c.label}：${m[c.id].map((z) => `${z}（${enOf(c.id, z)}）`).join('、')}` : '')).filter(Boolean).join('\n') || '（尚未選擇）';
  const tr = TRANSLATIONS.filter((x) => st.song.trans[x.id]?.use).map((x) => `・${x.visual} → ${t(st.song.trans[x.id]?.mine) || x.music}`).concat(t(st.song.transOwn) ? [`・我的轉譯：${t(st.song.transOwn)}`] : []).join('\n');
  return `你是一位作詞人與音樂製作人。我是高一學生，正在把一幅臺灣藝術作品轉化成一首歌。請以我的鑑賞內容為基礎，協助我創作，但保留我的感受與生活經驗。

作品：${artLine(st) || '（未填寫）'}

我希望這首歌表達：${t(st.song.intent) || '（未填寫）'}

歌詞創作素材（來自我的藝術鑑賞）：
${mat}

我選擇的音樂風格：
${music}
${tr ? `\n我的視覺→音樂轉譯想法：\n${tr}\n` : ''}${t(st.song.lang) ? `\n歌詞語言：${t(st.song.lang)}\n` : ''}
請提供：
1. 三個歌曲名稱建議。
2. 完整歌詞（含主歌、副歌結構標示，例如 [Verse] [Chorus]），長度適合 2～3 分鐘的歌曲。
3. 一段可供 Suno 使用的英文 Style Prompt（120 字元以內，只寫音樂風格、情緒、樂器、人聲、速度，不要包含真實歌手或樂團名稱）。
4. 用 3～5 句說明你的音樂風格選擇理由，並對應到畫面的色彩、線條或形式原則。
5. 歌詞要保留我提供的感受、意象與生活經驗，不要捏造藝術家的生平故事。
請使用繁體中文回覆（Style Prompt 用英文）。`;
}

// ───── CD 封面 AI 設計提示詞 ─────
export function coverPrompt(st) {
  const m = musicSelected(st);
  return `你是一位專業平面設計師，請為我的歌曲 CD 封面提出設計建議。

重要限制（請務必遵守）：
・封面主圖是我親手畫的 12×12 公分正方形畫作，我會另外上傳照片給你參考。
・你不可以修改、重新繪製、替換我的手繪作品，也不可以改變它的筆觸、造形、色彩或構圖。
・你的角色是平面設計師，只負責文字、字體、色彩搭配與版面配置，不是替我重新畫畫。

歌曲名稱：${t(st.song.title) || '（未定）'}
創作者署名：${t(st.share.publicName) || t(st.basic.name) || '（未定）'}
音樂風格：${styleDraft(st) || '（未選）'}
歌曲情緒：${join(m.mood) || '（未選）'}
歌詞重點：
${(t(st.song.lyrics) || '（尚未完成）').slice(0, 400)}

我的畫作想法：
${DRAWING_PREP.map((q) => (t(st.drawing.prep[q.id]) ? `・${q.label}${t(st.drawing.prep[q.id])}` : '')).filter(Boolean).join('\n') || '（未填寫）'}

請提供五種不同的封面設計方案，每一種包含：
1. 設計風格名稱與一句話概念。
2. 建議字體類型（中英文各一，請用一般常見字體類型描述，例如明體、黑體）。
3. 文字編排（歌名、署名的位置與大小關係）。
4. 文字顏色（附色碼），以及如何在畫面上保持清楚可讀。
5. 文字擺放（我的手繪作品會滿版當封面，不留邊、不加底色；請建議歌名放在畫面哪一塊比較不擋到主體）。
6. 這個設計如何呼應我的歌曲與手繪作品。
請使用繁體中文回覆。`;
}

// ───── Padlet 繳交內容 ─────
export function padletText(st) {
  const b = st.basic, s = st.song, r = st.reflect;
  const lines = [];
  lines.push(`《從畫到歌，再從歌到畫》${b.className ? ` ${b.className}` : ''}${b.seat ? ` ${b.seat}號` : ''} ${b.name || ''}`.trim());
  lines.push('');
  lines.push('■ 藝術作品資料');
  lines.push(artLine(st) || '（未填寫）');
  if (b.imageSource) lines.push(`圖片來源：${b.imageSource}`);
  lines.push('');
  lines.push('■ 藝術鑑賞摘要');
  lines.push(`描述：${finalOrAuto(st, 'describe', describeText(st)).replace(/\n/g, ' ') || '（未完成）'}`);
  lines.push(`分析：${finalOrAuto(st, 'analyze', analyzeText(st)).replace(/\n/g, ' ') || '（未完成）'}`);
  lines.push(`詮釋：${finalOrAuto(st, 'interpret', interpretText(st)).replace(/\n/g, ' ') || '（未完成）'}`);
  lines.push(`判斷：${finalOrAuto(st, 'judge', judgeText(st)).replace(/\n/g, ' ') || '（未完成）'}`);
  lines.push('');
  lines.push('■ 我的歌');
  lines.push(`歌曲名稱：${s.title || '（未填寫）'}`);
  lines.push(`Style：${s.style || '（未填寫）'}`);
  lines.push(`歌曲網址：${st.share.songUrl || '（未填寫）'}`);
  lines.push(`歌詞：\n${s.lyrics || '（未填寫）'}`);
  lines.push('');
  lines.push('■ 手繪作品創作理念');
  lines.push(st.drawing.concept || '（未填寫）');
  lines.push('');
  lines.push('■ CD 封面設計省思');
  lines.push([st.cover.why, st.cover.echo].filter(Boolean).join('\n') || '（未填寫）');
  lines.push('');
  lines.push('■ AI 使用說明');
  const ai = (r.ai || []).filter((x) => x.tool || x.help || x.mine);
  lines.push(ai.length ? ai.map((x) => `・${x.tool || '工具'}：協助${x.help || '—'}；我修改或確認：${x.mine || '—'}`).join('\n') : '（未填寫）');
  lines.push('');
  lines.push('■ 學習省思');
  REFLECT.questions.forEach((q, i) => { const v = reflectAnswer(st, q.id); if (v) lines.push(`${i + 1}. ${q.label}\n${v}`); });
  return lines.join('\n');
}
export function reflectAnswer(st, id) {
  const v = [join(st.reflect.vocab[id] || [], '、'), t(st.reflect[id])].filter(Boolean);
  return v.join('；');
}
