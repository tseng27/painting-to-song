// 範本：以林玉山〈蓮池〉為例的完整示範學習資料。
// 作品資料只使用已查證的公開資訊（見 DEMO_SOURCES）。〈蓮池〉仍受著作權保護，網站不收錄作品圖片；
// 示範中的「作品圖片」是一張提示卡，請學生對照課本或國立臺灣美術館的圖片。
// 示範學生的手繪作品與 CD 封面由程式即時繪製，是示範學生的再創作，不是〈蓮池〉的複製。
import { blankState } from './store.js';

export const DEMO_ORIGINAL_URL = 'https://ntmofa-collections.ntmofa.gov.tw/GalData.aspx?RNO=M8MAMBM8MAMAMKMY';
export const DEMO_SOURCES = [
  { name: '國立臺灣美術館典藏網（〈蓮池〉原作圖片與資料，典藏號 08801701）', url: DEMO_ORIGINAL_URL },
  { name: '文化部（國寶指定資料）', url: 'https://www.moc.gov.tw/en/information_196_75520.html' },
  { name: '關鍵評論網（作品圖說：1930，膠彩、絹，146.4×215.2 公分，國立臺灣美術館典藏）', url: 'https://www.thenewslens.com/article/183941' },
  { name: '公視新聞網', url: 'https://news.pts.org.tw/article/297779' },
];

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function paintArtworkCard() {
  const W = 1600, H = 1100; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#efe9da'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#b79a5a'; g.lineWidth = 6; g.strokeRect(60, 60, W - 120, H - 120);
  g.fillStyle = '#1d1d1b'; g.textAlign = 'center';
  g.font = '700 84px "Noto Serif TC", serif'; g.fillText('林玉山〈蓮池〉', W / 2, 380);
  g.font = '44px "Noto Sans TC", sans-serif'; g.fillText('1930｜膠彩、絹｜146.4 × 215.2 cm｜國立臺灣美術館典藏', W / 2, 480);
  g.fillStyle = '#6b5f49'; g.font = '40px "Noto Sans TC", sans-serif';
  g.fillText('作品仍受著作權保護，網站不收錄圖片。', W / 2, 640);
  g.fillText('原作圖片請點下方「看原作」按鈕，到國美館典藏網觀察；', W / 2, 700);
  g.fillText('學生使用時，在「01 選作品」上傳自己拍的課本照片。', W / 2, 760);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
}
function paintDrawing() {
  // 示範學生的手繪再創作照片：金色晨光、簡化的荷花與一隻白鷺鷥剪影；略為傾斜、紙張外有桌面
  const W = 1400, H = 1300; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const r = rnd(5);
  g.fillStyle = '#7f6f5c'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2 + 20, H / 2 + 10); g.rotate(-0.045);
  const S = 1080; g.fillStyle = '#f6f1e6'; g.fillRect(-S / 2, -S / 2, S, S);
  const sky = g.createLinearGradient(0, -S / 2 + 30, 0, S / 2 - 30); sky.addColorStop(0, '#f1d58f'); sky.addColorStop(0.55, '#d9b765'); sky.addColorStop(1, '#a88a4a');
  g.fillStyle = sky; g.fillRect(-S / 2 + 30, -S / 2 + 30, S - 60, S - 60);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(255,248,225,.55)'; g.lineWidth = 10; g.beginPath(); const y = 120 + i * 40; g.moveTo(-S / 2 + 40, y); for (let x = -S / 2 + 40; x < S / 2 - 40; x += 80) g.quadraticCurveTo(x + 20, y - 12, x + 40, y), g.quadraticCurveTo(x + 60, y + 12, x + 80, y); g.stroke(); }
  for (let i = 0; i < 6; i++) { const x = -380 + i * 140, y = -300 + i * 95; g.fillStyle = i % 2 ? '#5f7f4a' : '#7d9a58'; g.beginPath(); g.ellipse(x, y, 120 - i * 6, 60 - i * 3, -0.3, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#3f5a33'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 260); g.stroke(); }
  const bud = (x, y) => { g.fillStyle = '#e9a5b0'; g.beginPath(); g.ellipse(x, y, 26, 46, 0, 0, Math.PI * 2); g.fill(); };
  const bloom = (x, y, s) => { for (let k = 0; k < 7; k++) { g.save(); g.translate(x, y); g.rotate(-1.2 + k * 0.4); g.fillStyle = k % 2 ? '#f4d6da' : '#eab3bd'; g.beginPath(); g.ellipse(0, -40 * s, 22 * s, 52 * s, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.fillStyle = '#e8c24f'; g.beginPath(); g.arc(x, y - 10 * s, 14 * s, 0, Math.PI * 2); g.fill(); };
  bud(-360, -400); bloom(180, -40, 1.3); bloom(330, 120, 1.1); bloom(80, 210, 0.9);
  g.fillStyle = '#c9a27a'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-250 + k * 26 + r() * 6, 420, 18, 8, 0.4, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-150, 60, 70, 34, -0.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.beginPath(); g.moveTo(-200, 40); g.quadraticCurveTo(-240, -40, -200, -90); g.stroke();
  g.strokeStyle = '#333'; g.lineWidth = 5; g.beginPath(); g.moveTo(-200, -90); g.lineTo(-150, -96); g.moveTo(-140, 90); g.lineTo(-150, 220); g.stroke();
  g.restore();
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.92));
}

export function demoState() {
  const s = blankState();
  s.demo = true;
  s.modes = { describe: 'B', analyze: 'B', interpret: 'B', judge: 'B' };
  s.basic = {
    className: '高一1班', seat: '00', name: '示範學生',
    artist: '林玉山', title: '蓮池', year: '1930', medium: '膠彩、絹', size: '146.4 × 215.2 cm', collection: '國立臺灣美術館',
    imageSource: '美術館／典藏單位網站', sourceUrl: DEMO_ORIGINAL_URL,
    reasons: ['色彩吸引我', '讓我感到平靜', '充滿生命力'], reasonText: '整片金色的池水很安靜，但荷花從含苞到凋零都在同一個畫面裡，讓我覺得很有生命力。',
  };
  s.describe = {
    focus: ['色彩', '構成'],
    mine: '',
    color: {
      tone: { temp: ['暖色調'], value: ['中間明度'], chroma: ['柔和'], relation: ['近似色搭配'] },
      swatches: [{ name: '金黃', hex: '#c9a650', ratio: '主要色' }, { name: '綠', hex: '#5f7f4a', ratio: '次要色' }, { name: '白', hex: '#f5f3ee', ratio: '點綴色' }, { name: '粉紅', hex: '#e7b3bb', ratio: '點綴色' }],
      three: { hue: ['有明顯的主色相'], val: ['明暗變化柔和'], chr: ['整體柔和'] },
      visual: ['柔和', '沉穩', '優雅'], feel: ['寧靜', '溫暖'],
      why: '大面積的金色池水，讓綠色的荷葉和淡色的荷花看起來很柔和，不刺眼。',
      evidence: '池水大多是金黃色調，白鷺鷥是畫面中最亮的白色。',
    },
    el: {
      shape: { groups: { objects: ['植物', '動物'], features: ['具象', '有機形'], lines: ['曲線', '細膩', '斜線'] }, feel: ['柔美'], evidence: '荷葉邊緣和荷花花瓣都是柔軟的曲線，畫得很細。' },
      comp: { groups: { layout: ['斜線構圖', '視覺焦點', '疏密'], effect: ['流動', '具有秩序'] }, feel: ['平靜'], focus: '白鷺鷥，因為牠是白色的，在一片金色和綠色中特別明顯。', evidence: '荷花從左上方延伸到右下方，右半部的荷花比較密集。' },
      light: { groups: { source: ['自然光'], features: ['柔和', '光線均勻'] }, feel: ['安靜'], evidence: '整個池面都籠罩在金色的光裡，看不出強烈的陰影。' },
      material: { groups: { medium: ['膠彩'], texture: ['細膩', '平整'] }, basis: '依典藏資料', feel: ['精緻'] },
      form: { groups: { type: ['平面', '繪畫'], style: ['寫實', '細膩描寫'] }, feel: ['自然'] },
    },
  };
  s.analyze = {
    selected: ['gradation', 'contrast'],
    d: {
      gradation: { where: ['整個畫面'], whereText: '從含苞、盛開到凋零的荷花', what: ['造形'], whatText: '同一種花在不同階段的樣子同時出現', effect: ['有層次', '流動感'], feel: ['感動'] },
      contrast: { where: [], whereText: '白鷺鷥所在的位置', what: ['色彩'], whatText: '白色的鷺鷥和金色、綠色的池面', effect: ['集中', '鮮明'], feel: ['寧靜'] },
    },
  };
  s.interpret = {
    q1: '可能想記錄蓮池在光線照耀下最安靜的時刻，以及生命從開始到結束的過程。',
    q2: '荷花有的含苞、有的盛開、有的凋零，池水是一片溫暖的金色。',
    themes: ['自然', '生命', '時間', '家鄉'], emotions: ['寧靜', '溫暖', '感動'],
    q4: '早上騎腳踏車經過學校附近的水池，陽光照在水面上亮亮的。',
    sounds: ['鳥鳴', '流水', '安靜'], soundText: '白鷺鷥慢慢踩過水面的聲音',
    sentence: '花開花落都被溫柔地照亮。',
    background: '林玉山在嘉義市北郊牛稠山的大蓮池觀察寫生後完成此作；1930 年獲第四回臺灣美術展覽會特選，2015 年由文化部指定為國寶。',
    bgSource: '文化部國寶指定資料（moc.gov.tw）；公視新聞網（news.pts.org.tw/article/297779）',
  };
  s.judge = {
    stance: '我很喜歡這件作品', best: '荷花從含苞到凋零同時出現在畫面中', attract: ['色彩', '漸變（漸層）', '對比'], vocab: ['色彩和諧', '表現細膩', '具有情感'],
    why: '藝術家用一致的金色調統一整個畫面，又用白鷺鷥的白色製造焦點，讓畫面安靜但不單調。',
    learn: '用同一種主題的不同階段來表現時間。', keep: '溫暖的金色調，以及含苞、盛開、凋零的變化。',
  };
  s.stepAI = { describe: { look: true, feat: true, feel: true, reply: '（範本：貼上 AI 依你的選擇整理的句子）這幅作品以暖色調為主，主要由金黃、綠、白與粉紅構成……', confirmed: '', ok: false } };
  s.review = {
    mode: 'check',
    reply: '（範本：貼上 AI 的建議）你正確使用了「暖色調」「斜線構圖」「對比」「漸變」等詞彙。建議回到畫面，再觀察荷葉的顏色是否也有深淺變化……',
    revised: '我補充：荷葉也有深淺不同的綠，和荷花的開落一起形成「漸變」。',
    newWords: '「漸變」：同一種元素一步步改變。它讓我發現藝術家把時間放進了一張畫裡。',
  };
  s.song = {
    material: [{ k: '畫面景物', v: '蓮池' }, { k: '畫面景物', v: '白鷺鷥' }, { k: '主要色彩', v: '金黃' }, { k: '作品主題', v: '生命' }, { k: '作品主題', v: '時間' }, { k: '情緒感受', v: '寧靜' }, { k: '生活經驗', v: '早上騎車經過水池，陽光照在水面上' }, { k: '我的一句話', v: '花開花落都被溫柔地照亮。' }],
    intent: '金色晨光照在蓮池上的溫暖，就像記憶裡從未走遠的家鄉與童年。', lang: '華語',
    music: { genre: ['華語流行', 'Bossa Nova'], mood: ['溫暖', '懷舊'], tempo: ['中慢板'], inst: ['原聲鋼琴', '大提琴'], vocal: ['溫柔'], timbre: ['溫暖', '柔和'] },
    trans: { t1: { use: true, mine: '金黃色調 → 溫暖的原聲鋼琴和弦' }, t5: { use: true, mine: '荷花一朵朵綻放 → 大提琴旋律慢慢升高' }, t7: { use: true, mine: '' } },
    transOwn: '畫面的金色晨光讓我想到溫暖的回憶，所以用 Bossa Nova 輕輕搖擺的節奏，像微風吹過池面。',
    lyrics: '[Intro]\n[Warm acoustic piano chords and soulful cello melody, gentle 85 BPM Bossa Nova groove]\n\n[Verse 1]\n金黃色的水波 在清晨微光中閃耀\n翠綠寬大的蓮葉 一層層溫柔交疊\n粉白嬌嫩的蓮花 隨著微風輕輕綻放\n喚醒了沉睡已久的 嘉義牛稠山池畔\n\n[Pre-Chorus]\n守候在破曉時分 捕捉大地的呼吸\n膠彩與金箔之間 藏著對故鄉的深情\n每一道光影 都是生命的奇蹟\n在畫布上 永遠生生不息\n\n[Chorus]\n金色的晨光灑落心田\n記憶裡的溫暖從未走遠\n彷彿回到童年 純真的那一天\n微風吹過 帶著希望的笑臉\n\n[Verse 2]\n晨露在葉尖滑落 折射出璀璨光芒\n每一朵盛開的芬芳 都像家鄉的呼喚\n時光輕輕搖曳 哼著熟悉的旋律\n睜開雙眼 滿池都是溫暖的風景\n\n[Outro]\n晨光灑落 心田之間\n這份溫暖 從未走遠\n（示範歌曲：教師以 Suno 生成）',
    style: 'Mandopop, Bossa Nova, warm acoustic piano, soulful cello, gentle 85 BPM, nostalgic, hopeful',
    title: '晨光金蓮', concept: '以溫暖的原聲鋼琴和大提琴，配上輕柔的 Bossa Nova 節奏，唱出金色晨光灑在蓮池上的畫面，以及對故鄉與童年的溫暖記憶。', versionWhy: '這個版本的大提琴間奏最能表現晨光慢慢灑落的感覺。',
    imagine: '',
  };
  s.drawing = {
    prep: { keep: '金色調、層層交疊的荷葉、綻放的粉白荷花', scene: '破曉時分，金色晨光灑在蓮池上', tone: '金黃色加青綠與粉白', feel: '溫暖、懷舊、充滿希望', tools: '漸變（晨光由亮到暗）、反覆（交疊的荷葉）' },
    adjust: { rot: 0, fine: 2.5, zoom: 1.32, dx: -1.5, dy: -0.8 },
    concept: '我沒有臨摹原畫的構圖，而是用寫意水墨的方式，以濃淡變化畫出層層交疊的荷葉，用淡淡的粉色畫出綻放的荷花，再用金黃色表現歌詞「金色的晨光灑落心田」。',
  };
  s.cover = { layout: 'museum', font: 'serif', size: 100, color: '#1d1d1b', bg: '#efe8da', pos: 'bottom', align: '', margin: 8, border: true, why: '藝術典藏風格讓手繪作品像在美術館展出，也呼應原畫是美術館的典藏。', echo: '米色底和明體字安靜、不搶色，和歌曲緩慢寧靜的感覺一致。' };
  s.reflect = {
    vocab: { r1: ['藝術鑑賞四步驟', '漸變', '對比', '構成'], r2: ['把色彩轉成音色', '保留原畫的色調'], r3: ['色調選擇'], r4: ['觀察與詞彙選擇由我完成', '手繪作品由我完成', 'AI 協助產生歌詞初稿', '音樂由 Suno 生成'], r5: ['我偏好柔和色調'] },
    r1: '學會用「漸變」說明荷花從含苞到凋零的變化。', r3: '保留金色調，因為那是我對這幅畫最深的印象。',
    ai: [{ tool: 'ChatGPT', help: '依我的素材產生歌詞初稿與 Style', mine: '改寫副歌，加入「記憶裡的溫暖從未走遠」' }, { tool: 'Suno', help: '生成歌曲', mine: '從兩個版本中選擇第二版' }],
  };
  s.pf = {
    courseTime: '115學年度第1學期', teacher: '曾國正', ink: '藍色',
    overview: '在美術課「從畫到歌，再從歌到畫」單元，我用描述、分析、詮釋、判斷四個步驟鑑賞林玉山〈蓮池〉，再把畫面的金色調、荷花的生命變化轉譯成歌曲《晨光金蓮》，最後聽著自己的歌，用寫意水墨畫出荷塘，並設計成 CD 封面。',
    learning: '1. 選擇作品：我選了〈蓮池〉，因為整片金色的池水很安靜，荷花從含苞到凋零都在同一個畫面裡。\n2. 藝術鑑賞：用形式元素與形式原則觀察，發現藝術家用一致的金色調統一畫面，再用白鷺鷥的白色製造焦點。\n3. 從畫到歌：把金色轉成溫暖的鋼琴、把荷花的漸變轉成慢慢升起的旋律，用 ChatGPT 整理歌詞初稿，我改寫副歌後用 Suno 生成，從兩個版本中選了第二版。\n4. 從歌到畫：聽歌後不臨摹原畫，改用寫意水墨畫荷葉與荷花，用金黃色表現「金色的晨光灑落心田」。\n5. CD 封面：選擇藝術典藏風格，讓手繪作品像在美術館展出。',
    reflection: '我學會用「漸變」說明荷花從含苞到凋零的變化。一開始我只覺得畫面很漂亮，但比較色彩和構圖之後，才知道安靜的感覺來自一致的金色調。AI 幫我很快產生歌詞，但哪一句能代表我的感受，還是要我自己決定，所以我改寫了副歌。下次我想先把聽歌時想到的畫面寫下來，再開始畫，讓歌和畫連結得更緊。',
    p1: '鑑賞的原作', p2: '手繪原始照片', p3: 'CD 封面', p4: '校正後手繪', c1: '', c2: '', c3: '', c4: '',
  };
  s.share = { songUrl: 'https://suno.com/song/0e437cb9-6422-423d-98dc-26bb0d128515', resultUrl: '', publicName: '晨光', hidePersonal: false };
  s.updatedAt = new Date().toISOString();
  return s;
}
export async function demoImages() { return { artwork: await paintArtworkCard(), drawingOriginal: await paintDrawing() }; }
export async function buildDemo() { return { state: demoState(), images: await demoImages() }; }
