// 國立屏北高級中學「課程學習成果檔案」A4 兩頁 PDF
// 版面依老師提供的學校格式（一、基本資料／二、成果概述／三、學習內容／四、心得與省思／五、佐證資料）。
// 用 canvas 繪製後交給本機 jsPDF 輸出，不經任何外部服務。
import { loadLibs } from './pdf.js';

const PW = 794, PH = 1123, SCALE = 2.4, M = 46;
const HAND = '"LXGW WenKai TC", "Noto Sans TC", sans-serif';
const SERIF = '"Noto Serif TC", "Noto Serif CJK TC", serif';
const SANS = '"Noto Sans TC", "Noto Sans CJK TC", sans-serif';
const NO_START = '，。、；：！？）」』》〉,.;:!?)]';
export const PF_TITLE = '國立屏北高級中學　課程學習成果檔案';
export const PF_LIMITS = { overview: 180, learning: 320, reflection: 240 };

function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function wrapLines(ctx, text, width) {
  const out = [];
  for (const para of String(text).split(/\n/)) {
    let line = '';
    for (const ch of [...para]) {
      const test = line + ch;
      if (ctx.measureText(test).width > width && line && !NO_START.includes(ch)) { out.push(line); line = ch; } else line = test;
    }
    out.push(line);
  }
  return out;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function sectionBox(ctx, title, x, y, w, h) {
  ctx.save();
  ctx.font = `700 15px ${SERIF}`;
  const tw = ctx.measureText(title).width + 28;
  ctx.fillStyle = '#1b1b1b'; rr(ctx, x + 8, y - 26, tw, 28, 6); ctx.fill();
  ctx.fillRect(x + 8, y - 8, tw, 8);
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(title, x + 22, y - 12);
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.restore();
}
function hint(ctx, text, x, y) { ctx.save(); ctx.fillStyle = '#7d868c'; ctx.font = `11.5px ${SANS}`; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, x, y); ctx.restore(); }
function ruledText(ctx, text, b, color, o) {
  o = Object.assign({ max: 18, min: 10.5, ratio: 1.75 }, o);
  let size = o.max, lines = [];
  if (text) {
    for (; size >= o.min; size -= 0.5) { ctx.font = `${size}px ${HAND}`; lines = wrapLines(ctx, text, b.w - 8); if (lines.length * size * o.ratio <= b.h) break; }
    size = Math.max(size, o.min); ctx.font = `${size}px ${HAND}`; lines = wrapLines(ctx, text, b.w - 8);
  }
  const lh = size * o.ratio;
  ctx.save(); ctx.strokeStyle = '#c9ced1'; ctx.lineWidth = 0.9; ctx.setLineDash([3, 3]);
  for (let yy = b.y + lh; yy <= b.y + b.h + 0.5; yy += lh) { ctx.beginPath(); ctx.moveTo(b.x, yy); ctx.lineTo(b.x + b.w, yy); ctx.stroke(); }
  ctx.restore();
  if (!text) return { overflow: false };
  ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  let shown = 0;
  lines.forEach((ln, i) => { const base = b.y + lh * (i + 1) - size * 0.28; if (base <= b.y + b.h + 2) { ctx.fillText(ln, b.x + 4, base); shown++; } });
  return { overflow: shown < lines.length };
}
function fitLine(ctx, text, x, y, w, h, color, o) {
  if (!text) return;
  o = Object.assign({ max: 18, min: 10, align: 'left' }, o);
  let size = o.max, lines;
  for (; size >= o.min; size -= 0.5) { ctx.font = `${size}px ${HAND}`; lines = wrapLines(ctx, text, w); if (lines.length * size * 1.2 <= h) break; }
  size = Math.max(size, o.min); ctx.font = `${size}px ${HAND}`; lines = wrapLines(ctx, text, w);
  const lh = size * 1.2, total = lines.length * lh, y0 = y + (h - total) / 2;
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = o.align;
  lines.forEach((ln, i) => ctx.fillText(ln, o.align === 'center' ? x + w / 2 : x, y0 + lh * i + lh / 2));
  ctx.textAlign = 'left';
}
function drawContain(ctx, img, b) {
  const s = Math.min(b.w / img.naturalWidth, b.h / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
}
function footer(ctx, n) {
  ctx.save(); ctx.fillStyle = '#8a9399'; ctx.font = `11px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${PF_TITLE}　${n} / 2`, PW / 2, PH - 22); ctx.restore();
}
function newPage() {
  const c = document.createElement('canvas'); c.width = Math.round(PW * SCALE); c.height = Math.round(PH * SCALE);
  const ctx = c.getContext('2d'); ctx.scale(SCALE, SCALE); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, PW, PH);
  return [c, ctx];
}

/**
 * d: { subject, unit, grade, courseTime, teacher, student, cls, seat, overview, learning, reflection, photos:[{src, cap}×4] }
 * color: 字跡顏色
 * 回傳 { pages:[canvas, canvas], overflow:[欄位…] }
 */
export async function renderPortfolio(d, color = '#1d3f9b') {
  const allText = Object.values(d).filter((v) => typeof v === 'string').join('') + (d.photos || []).map((p) => p.cap || '').join('');
  try {
    await Promise.all([
      document.fonts.load('20px "LXGW WenKai TC"', (allText || '字') + '0123456789'),
      document.fonts.load('700 20px "Noto Serif TC"', '國立屏北高級中學課程學習成果檔案一二三四五、基本資料概述內容心得與省思佐證'),
      document.fonts.load('12px "Noto Sans TC"', '科目名稱開課年級單元／主題課程時間指導教師學生姓名班級座號可思考：這個學了什麼？用哪些方法完成照片說明一二三年級0123456789/LEARNINGPORTFOLIO·'),
    ]);
  } catch (e) { /* 字型載入失敗時用系統字型 */ }
  const photos = (d.photos || []).slice(0, 4);
  while (photos.length < 4) photos.push({});
  const imgs = await Promise.all(photos.map((p) => (p.src ? loadImg(p.src).catch(() => null) : null)));
  const W = PW - M * 2, overflow = [];

  // ===== 第 1 頁 =====
  const [c1, x1] = newPage();
  x1.fillStyle = '#147e7c'; x1.fillRect(M, 40, 46, 4);
  x1.fillStyle = '#6a7a80'; x1.font = `700 10.5px ${SANS}`; x1.textBaseline = 'alphabetic';
  x1.fillText('LEARNING PORTFOLIO · PINBEI SENIOR HIGH SCHOOL', M, 62);
  x1.fillStyle = '#1b1b1b'; x1.font = `900 30px ${SERIF}`; x1.fillText(PF_TITLE, M, 104);
  x1.strokeStyle = '#1b1b1b'; x1.lineWidth = 2; x1.beginPath(); x1.moveTo(M, 120); x1.lineTo(PW - M, 120); x1.stroke();

  const tY = 162, rowH = 40, rows = 4;
  sectionBox(x1, '一、基本資料', M, tY, W, rowH * rows);
  x1.save(); x1.strokeStyle = '#1b1b1b'; x1.lineWidth = 1;
  for (let r = 1; r < rows; r++) { x1.beginPath(); x1.moveTo(M, tY + rowH * r); x1.lineTo(M + W, tY + rowH * r); x1.stroke(); }
  const L = 96, half = W / 2;
  const vline = (xx, r0, r1) => { x1.beginPath(); x1.moveTo(xx, tY + rowH * r0); x1.lineTo(xx, tY + rowH * r1); x1.stroke(); };
  vline(M + L, 0, 4); vline(M + half, 0, 1); vline(M + half + L, 0, 1); vline(M + half, 2, 4); vline(M + half + L, 2, 4);
  x1.restore();
  const label = (tx, xx, r) => { x1.save(); x1.fillStyle = '#1b1b1b'; x1.font = `700 13.5px ${SANS}`; x1.textBaseline = 'middle'; x1.fillText(tx, xx + 12, tY + rowH * r + rowH / 2); x1.restore(); };
  label('科目名稱', M, 0); label('開課年級', M + half, 0);
  label('單元／主題', M, 1);
  label('課程時間', M, 2); label('指導教師', M + half, 2);
  label('學生姓名', M, 3); label('班級座號', M + half, 3);
  const valW = half - L - 20;
  fitLine(x1, d.subject, M + L + 10, tY, valW, rowH, color);
  fitLine(x1, d.unit, M + L + 10, tY + rowH, W - L - 20, rowH, color);
  fitLine(x1, d.courseTime, M + L + 10, tY + rowH * 2, valW, rowH, color);
  fitLine(x1, d.teacher, M + half + L + 10, tY + rowH * 2, valW, rowH, color);
  fitLine(x1, d.student, M + L + 10, tY + rowH * 3, valW, rowH, color);
  fitLine(x1, [d.cls, d.seat ? d.seat + ' 號' : ''].filter(Boolean).join('　'), M + half + L + 10, tY + rowH * 3, valW, rowH, color);
  const gy = tY + rowH / 2; let gxx = M + half + L + 16;
  x1.save(); x1.font = `13.5px ${SANS}`; x1.fillStyle = '#333'; x1.textBaseline = 'middle';
  for (const g of ['一年級', '二年級', '三年級']) {
    const w = x1.measureText(g).width;
    x1.fillText(g, gxx, gy);
    if (d.grade === g) { x1.strokeStyle = color; x1.lineWidth = 2; x1.beginPath(); x1.ellipse(gxx + w / 2, gy, w / 2 + 7, 12, -0.05, 0.2, Math.PI * 2 + 0.1); x1.stroke(); }
    gxx += w + 26;
  }
  x1.restore();

  const oY = 368, oH = 228;
  sectionBox(x1, '二、成果概述', M, oY, W, oH);
  hint(x1, '（可思考：這個單元學了什麼？透過哪些活動或方法完成作品？最後完成什麼成果？）', M + 14, oY + 22);
  if (ruledText(x1, d.overview, { x: M + 14, y: oY + 30, w: W - 28, h: oH - 42 }, color).overflow) overflow.push('二、成果概述');

  const lY = 636, lH = PH - 50 - lY;
  sectionBox(x1, '三、學習內容', M, lY, W, lH);
  hint(x1, '（可思考：老師帶你觀察或練習什麼？用了哪些工具、方法或 AI？怎麼修改作品？）', M + 14, lY + 22);
  if (ruledText(x1, d.learning, { x: M + 14, y: lY + 30, w: W - 28, h: lH - 42 }, color).overflow) overflow.push('三、學習內容');
  footer(x1, 1);

  // ===== 第 2 頁 =====
  const [c2, x2] = newPage();
  x2.fillStyle = '#6a7a80'; x2.font = `700 10.5px ${SANS}`; x2.textBaseline = 'alphabetic';
  x2.fillText('課程學習成果檔案（續）', M, 52);
  const who = [d.cls, d.seat ? d.seat + '號' : '', d.student].filter(Boolean).join(' ');
  if (who) { x2.save(); x2.textAlign = 'right'; x2.fillStyle = color; x2.font = `15px ${HAND}`; x2.fillText(who, PW - M, 52); x2.restore(); }
  x2.strokeStyle = '#1b1b1b'; x2.lineWidth = 1.2; x2.beginPath(); x2.moveTo(M, 62); x2.lineTo(PW - M, 62); x2.stroke();

  const rY = 102, rH = 330;
  sectionBox(x2, '四、心得與省思', M, rY, W, rH);
  hint(x2, '（可思考：遇到什麼困難或意外發現？怎麼解決、學會了什麼？再做一次會怎麼改進？）', M + 14, rY + 22);
  if (ruledText(x2, d.reflection, { x: M + 14, y: rY + 30, w: W - 28, h: rH - 42 }, color).overflow) overflow.push('四、心得與省思');

  const eY = 472, eH = PH - 50 - eY;
  sectionBox(x2, '五、佐證資料', M, eY, W, eH);
  hint(x2, '（作品、草圖、上課過程或截圖照片，並在下方寫一句說明）', M + 14, eY + 22);
  const gap = 14, cw = (W - 28 - gap) / 2, top = eY + 34, ch = (eH - 34 - 14 - gap) / 2, capH = 40;
  photos.forEach((p, i) => {
    const cx = M + 14 + (i % 2) * (cw + gap), cy = top + Math.floor(i / 2) * (ch + gap), ph = ch - capH;
    x2.save(); x2.strokeStyle = '#b9c0c4'; x2.lineWidth = 1; rr(x2, cx, cy, cw, ph, 6); x2.stroke(); x2.restore();
    if (imgs[i]) drawContain(x2, imgs[i], { x: cx + 4, y: cy + 4, w: cw - 8, h: ph - 8 });
    else { x2.save(); x2.fillStyle = '#b3babd'; x2.font = `12px ${SANS}`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(`照片 ${i + 1}`, cx + cw / 2, cy + ph / 2); x2.restore(); }
    x2.save(); x2.fillStyle = '#444'; x2.font = `700 12px ${SANS}`; x2.textBaseline = 'middle'; x2.fillText(`${i + 1}.`, cx + 2, cy + ph + capH / 2 + 2); x2.restore();
    x2.save(); x2.strokeStyle = '#9aa2a6'; x2.lineWidth = 0.9; x2.beginPath(); x2.moveTo(cx + 18, cy + ph + capH - 6); x2.lineTo(cx + cw, cy + ph + capH - 6); x2.stroke(); x2.restore();
    fitLine(x2, p.cap, cx + 20, cy + ph + 4, cw - 22, capH - 10, color, { max: 15, min: 9 });
  });
  footer(x2, 2);
  return { pages: [c1, c2], overflow };
}

export async function portfolioPDF(d, color) {
  const { jsPDF } = await loadLibs();
  const { pages, overflow } = await renderPortfolio(d, color);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pages.forEach((c, i) => { if (i) pdf.addPage('a4', 'portrait'); pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297); });
  pdf.setProperties({ title: '國立屏北高級中學 課程學習成果檔案', subject: [d.subject, d.unit].filter(Boolean).join(' ') });
  return { blob: pdf.output('blob'), pages: pages.length, overflow, canvases: pages };
}
