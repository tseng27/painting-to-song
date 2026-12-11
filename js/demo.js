// 完整示範學習資料。示範畫作由程式即時繪製，為虛構示範，不是真實藝術家或館藏作品。
import { blankState } from './store.js';

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function paintArtwork() {
  const W = 1600, H = 1200; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const r = rnd(7);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, '#e7a85e'); sky.addColorStop(0.6, '#f0d6a8'); sky.addColorStop(1, '#e9e2cf');
  g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.5);
  g.fillStyle = '#f8ecd0'; g.beginPath(); g.arc(W * 0.72, H * 0.2, 70, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,248,230,${0.15 + r() * 0.2})`; g.lineWidth = 6 + r() * 10; g.beginPath(); const y = 60 + r() * 380; const x = r() * W; g.moveTo(x, y); g.lineTo(x + 120 + r() * 200, y + (r() - 0.5) * 12); g.stroke(); }
  const sea = g.createLinearGradient(0, H * 0.5, 0, H * 0.64); sea.addColorStop(0, '#5e8fa3'); sea.addColorStop(1, '#2b5d6e');
  g.fillStyle = sea; g.fillRect(0, H * 0.5, W, H * 0.14);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(230,240,238,${0.25 + r() * 0.3})`; g.lineWidth = 3; g.beginPath(); const y = H * 0.51 + r() * H * 0.12; const x = r() * W; g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 6, x + 40 + r() * 30, y); g.stroke(); }
  g.fillStyle = '#6f8f3a'; g.fillRect(0, H * 0.64, W, H * 0.36);
  for (let row = 0; row < 14; row++) {
    const y = H * 0.66 + row * row * 2.4 + row * 14; const len = 14 + row * 3;
    for (let x = -20; x < W + 20; x += 22 + row * 2) { g.strokeStyle = row % 2 ? '#9bb75a' : '#c9cf6e'; g.lineWidth = 3 + row * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y - 4); g.stroke(); }
  }
  // 房屋
  g.fillStyle = '#efe4cf'; g.fillRect(1080, 720, 220, 120); g.fillStyle = '#b8432f'; g.beginPath(); g.moveTo(1060, 724); g.lineTo(1190, 650); g.lineTo(1320, 724); g.closePath(); g.fill();
  g.fillStyle = '#5a4434'; g.fillRect(1170, 770, 40, 70);
  // 三棵相似的樹（反覆）
  [[260, 780, 1], [420, 760, 0.9], [570, 790, 0.8]].forEach(([x, y, s]) => { g.fillStyle = '#4b3a2a'; g.fillRect(x - 8 * s, y - 20, 16 * s, 120 * s); g.fillStyle = '#2f5e34'; g.beginPath(); g.ellipse(x, y - 60 * s, 70 * s, 90 * s, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(160,190,90,.5)'; g.beginPath(); g.ellipse(x + 20 * s, y - 80 * s, 30 * s, 40 * s, 0, 0, Math.PI * 2); g.fill(); });
  // 小路（斜線引導）
  g.strokeStyle = '#d9c08a'; g.lineWidth = 26; g.beginPath(); g.moveTo(780, H); g.quadraticCurveTo(900, 900, 1150, 845); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.55)'; g.font = '28px "Noto Sans TC", sans-serif'; g.fillText('示範用虛構畫作（非真實館藏）', 24, H - 24);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
}
function paintDrawing() {
  // 模擬「學生手繪照片」：略為傾斜、紙張外有桌面
  const W = 1400, H = 1300; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const r = rnd(11);
  g.fillStyle = '#8b7a66'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2 + 20, H / 2 + 10); g.rotate(-0.045);
  const S = 1080; g.fillStyle = '#f6f1e6'; g.fillRect(-S / 2, -S / 2, S, S);
  const sky = g.createLinearGradient(0, -S / 2, 0, 0); sky.addColorStop(0, '#f2b067'); sky.addColorStop(1, '#f6dcb0'); g.fillStyle = sky; g.fillRect(-S / 2 + 30, -S / 2 + 30, S - 60, S / 2 - 30);
  g.fillStyle = '#e46b3f'; g.beginPath(); g.arc(150, -260, 110, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? '#2b5d6e' : '#4f86a0'; g.lineWidth = 16; g.beginPath(); const y = -10 + i * 34; g.moveTo(-S / 2 + 30, y); for (let x = -S / 2 + 30; x < S / 2 - 30; x += 60) g.quadraticCurveTo(x + 15, y - 22 + r() * 6, x + 30, y), g.quadraticCurveTo(x + 45, y + 22, x + 60, y); g.stroke(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#7fa34a' : '#a9c15f'; const x = -S / 2 + 40 + i * 112; g.beginPath(); g.moveTo(x, S / 2 - 30); g.lineTo(x + 56, 240 + r() * 30); g.lineTo(x + 112, S / 2 - 30); g.closePath(); g.fill(); }
  g.strokeStyle = '#1d1d1b'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(-300 + k * 26, -180); g.lineTo(-260 + k * 26, -40); } g.stroke();
  g.restore();
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.92));
}

export function demoState() {
  const s = blankState();
  s.demo = true;
  s.modes = { describe: 'B', analyze: 'B', interpret: 'B', judge: 'B' };
  s.basic = {
    className: '101', seat: '00', name: '示範學生',
    artist: '示範畫家（虛構）', title: '海岸稻浪', year: '示範資料', medium: '網站繪製的示範圖', size: '—', collection: '無（虛構示範作品）',
    imageSource: '老師提供', sourceUrl: '',
    reasons: ['色彩吸引我', '讓我想到家鄉', '讓我感到平靜'], reasonText: '畫面裡的稻田和海，讓我想到暑假回阿嬤家時看到的景色。',
  };
  s.describe = {
    focus: ['色彩', '構成'],
    mine: '',
    color: {
      tone: { temp: ['冷暖並置'], value: ['明亮'], chroma: ['柔和'], relation: ['對比色搭配'] },
      swatches: [{ name: '橘', hex: '#e7a85e', ratio: '約30%' }, { name: '藍', hex: '#2b5d6e', ratio: '約20%' }, { name: '綠', hex: '#6f8f3a', ratio: '主要色' }, { name: '紅', hex: '#b8432f', ratio: '點綴色' }],
      three: { hue: ['色相種類少'], val: ['整體明亮'], chr: ['整體柔和'] },
      visual: ['明亮', '和諧', '清新'], feel: ['溫暖', '寧靜', '懷舊'],
      why: '上方的橘黃天空和下方的綠色稻田一暖一冷，中間的藍色海面把它們接起來，讓我覺得安心。',
      evidence: '天空佔畫面上半部，稻田佔下方三分之一，紅色屋頂在右下。',
    },
    el: {
      shape: { groups: { objects: ['植物', '建築', '田野'], features: ['具象', '簡化', '圓潤'], lines: ['水平', '曲線'] }, feel: ['穩定'], evidence: '三棵樹的樹冠都是圓潤的橢圓形。' },
      comp: { groups: { layout: ['前景', '中景', '背景', '水平構圖', '遠近層次'], effect: ['開闊', '平穩'] }, feel: ['開闊'], focus: '右下角紅色屋頂的房子，因為它是畫面裡唯一的紅色。', evidence: '' },
      light: { groups: { source: ['自然光', '光源不明顯'], features: ['明亮', '柔和'] }, feel: ['溫暖'] },
      material: { groups: { medium: ['不確定'], texture: ['具有筆觸'] }, basis: '依圖片推測（不確定）', feel: [] },
      form: { groups: { type: ['平面', '繪畫'], style: ['具象', '簡約'] }, feel: ['親切'] },
    },
  };
  s.analyze = {
    selected: ['repetition', 'contrast'],
    d: {
      repetition: { where: ['前景', '畫面左側'], whereText: '左下方的三棵樹', what: ['樹木', '筆觸'], whatText: '三棵樹以相似的方式排列，稻田也用一排排短筆觸', effect: ['節奏感', '平穩'], feel: ['寧靜'] },
      contrast: { where: ['畫面右側'], whereText: '右下角的房子', what: ['色彩'], whatText: '紅色屋頂和大片綠色稻田', effect: ['鮮明', '集中'], feel: ['溫暖'] },
    },
  };
  s.interpret = {
    q1: '可能想記錄海邊農村平靜的傍晚。', q2: '天空是傍晚的橘色，田裡沒有人，房子安靜地站在路的盡頭。',
    themes: ['家鄉', '土地', '回憶'], emotions: ['寧靜', '懷舊', '溫暖'], q4: '暑假傍晚和阿嬤騎車經過稻田，聽得到遠方的海。',
    sounds: ['海浪', '風聲', '蟲鳴'], soundText: '風吹過稻穗沙沙的聲音', sentence: '風把稻浪吹向海，也把我吹回阿嬤家。',
  };
  s.judge = {
    stance: '我很喜歡這件作品', best: '天空到稻田的色彩變化', attract: ['色彩', '反覆'], vocab: ['色彩和諧', '富有節奏', '個人共鳴'],
    why: '藝術家用一排排相似的短筆觸畫稻田，讓畫面有規律的節奏，看久了很放鬆。',
    learn: '用少量顏色就能營造整體氣氛。', keep: '橘色天空和藍綠色的對比，以及反覆的筆觸。',
  };
  s.stepAI = { describe: { look: true, feat: true, feel: true, reply: '（示範）這幅作品以冷暖並置、明亮柔和的色調為主，上方是橘色的天空，下方是綠色的稻田……', confirmed: '', ok: false } };
  s.review = { mode: 'check', reply: '（示範：貼上 AI 的建議）你正確使用了「冷暖並置」「反覆」「對比」等詞彙。建議回到畫面，再觀察天空的筆觸方向……', revised: '我補充了天空的筆觸是橫向的，和稻田的方向一致，讓畫面更統一。', newWords: '「統一」：不同區域的筆觸方向一致，讓我看出整幅畫是一個整體。' };
  s.song = {
    material: [{ k: '畫面景物', v: '稻田' }, { k: '畫面景物', v: '海' }, { k: '主要色彩', v: '橘色天空' }, { k: '情緒感受', v: '寧靜' }, { k: '聲音意象', v: '風吹稻穗' }, { k: '生活經驗', v: '暑假傍晚和阿嬤騎車經過稻田' }, { k: '我的一句話', v: '風把稻浪吹向海，也把我吹回阿嬤家。' }],
    intent: '想念阿嬤家的夏天，和那份什麼都不用擔心的安靜。', lang: '華語',
    music: { genre: ['民謠', '抒情'], mood: ['溫暖', '懷舊'], tempo: ['中速', '舒緩'], inst: ['木吉他', '鋼琴'], vocal: ['柔和女聲'], timbre: ['溫暖', '開闊'] },
    trans: { t1: { use: true, mine: '' }, t4: { use: true, mine: '用木吉他反覆的分解和弦代表一排排稻浪' }, t8: { use: true, mine: '' } },
    transOwn: '紅色屋頂是畫面焦點，我想在副歌加入一個比較高的音當作「家」的記號。',
    lyrics: '[Verse]\n橘色的天 慢慢落在田邊\n一排一排的稻 跟著風在點頭\n[Chorus]\n風把稻浪吹向海\n也把我 吹回阿嬤家\n紅色屋頂 在路的盡頭\n等我回家\n（示範歌詞：由示範資料撰寫，非 AI 生成）',
    style: 'Folk ballad, warm, nostalgic, moderate tempo, gentle acoustic guitar, piano, soft female vocals, spacious',
    title: '稻浪的歌', concept: '把畫裡反覆的稻田筆觸變成反覆的吉他和弦，用溫暖的女聲唱出對阿嬤家的想念。', versionWhy: '第二個版本的副歌比較開闊，像站在田邊看到海。',
    imagine: '',
  };
  s.drawing = {
    prep: { keep: '橘色天空、反覆的稻田', scene: '傍晚的海浪和太陽', tone: '暖橘色加藍綠色', feel: '溫暖、懷念', tools: '反覆的波浪線、對比的紅色太陽' },
    adjust: { rot: 0, fine: 2.5, zoom: 1.32, dx: -1.5, dy: -0.8 },
    concept: '我把原畫的稻田簡化成三角形，海浪變成反覆的曲線，太陽改成紅橘色，代表歌裡「回家」的溫暖。',
  };
  s.cover = { layout: 'museum', font: 'serif', size: 100, color: '#1d1d1b', bg: '#efe8da', pos: 'bottom', align: '', margin: 8, border: true, why: '藝術典藏風格讓手繪作品像被展示在美術館。', echo: '米色底和明體字呼應歌曲的懷舊感，也不搶走畫的顏色。' };
  s.reflect = {
    vocab: { r1: ['藝術鑑賞四步驟', '反覆', '對比'], r2: ['把反覆轉成節奏', '保留原畫的色調'], r3: ['色調選擇'], r4: ['觀察與詞彙選擇由我完成', '手繪作品由我完成', 'AI 協助產生歌詞初稿', '音樂由 Suno 生成'], r5: ['我偏好柔和色調'] },
    r1: '以前只會說「好看」，現在會說「冷暖並置」和「反覆」。', r3: '保留橘色天空，因為那是我最有感覺的地方。',
    ai: [{ tool: 'ChatGPT', help: '依我的素材產生歌詞初稿與 Style', mine: '改寫副歌最後兩句，加入阿嬤家' }, { tool: 'Suno', help: '生成歌曲', mine: '從兩個版本中選擇第二版' }],
  };
  s.share = { songUrl: '', resultUrl: '', publicName: '海風', showClass: false };
  s.updatedAt = new Date().toISOString();
  return s;
}
export async function demoImages() { return { artwork: await paintArtwork(), drawingOriginal: await paintDrawing() }; }
export async function buildDemo() { return { state: demoState(), images: await demoImages() }; }
