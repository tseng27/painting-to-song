// CD 封面編輯器：手繪作品滿版當封面（不留邊、不加底色），只疊上歌名與署名文字。
// 畫作不變形、不加濾鏡；非正方形照片置中填滿，學生可先用「校正」自選範圍。
import { COVER_FONTS } from './lesson-data.js';

export const COVER_PX = 2000; // 下載尺寸：2000×2000 px（≥1800 px，12 cm 約 423 dpi）

function fontCss(id) { return (COVER_FONTS.find((f) => f.id === id) || COVER_FONTS[0]).css; }
export async function ensureFonts(fontId) {
  if (!document.fonts?.load) return;
  const fam = fontCss(fontId);
  try { await Promise.race([Promise.all([document.fonts.load(`700 60px ${fam}`, '從畫到歌'), document.fonts.load(`400 40px ${fam}`, '從畫到歌')]), new Promise((r) => setTimeout(r, 2500))]); } catch {}
}

function wrap(g, text, maxW) {
  const out = []; let line = '';
  for (const ch of String(text)) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  return out.slice(0, 4);
}
function textBlock(g, { title, name, x, y, w, align, color, fam, tSize, nSize, anchor = 'top', gap = 0.35 }) {
  g.save(); g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = align;
  const ax = align === 'left' ? x : align === 'right' ? x + w : x + w / 2;
  g.font = `700 ${tSize}px ${fam}`;
  const tl = title ? wrap(g, title, w) : [];
  const lh = tSize * 1.18, nh = nSize * 1.4;
  const total = tl.length * lh + (name ? tSize * gap + nh : 0);
  let cy = anchor === 'bottom' ? y - total : y;
  tl.forEach((l) => { cy += lh; g.fillText(l, ax, cy - tSize * 0.18); });
  if (name) { g.font = `400 ${nSize}px ${fam}`; g.globalAlpha = 0.82; cy += tSize * gap + nh; g.fillText(name, ax, cy - nSize * 0.3); }
  g.restore();
  return total;
}

// 繪製封面：手繪作品滿版（不留邊、不加底色），文字直接疊在畫作上。
// opt: { font, size(%), color, pos('top'|'middle'|'bottom'|'none'), align, shadow('soft'|'none'), title, name }
export function drawCover(canvas, img, opt) {
  const N = canvas.width; const g = canvas.getContext('2d');
  const fam = fontCss(opt.font); const k = (opt.size || 100) / 100;
  const color = opt.color || '#ffffff';
  const align = opt.align || 'center';
  const title = (opt.title || '').trim(), name = (opt.name || '').trim();
  const pos = ['top', 'middle', 'bottom', 'none'].includes(opt.pos) ? opt.pos : 'bottom';
  g.save(); g.clearRect(0, 0, N, N);
  fill(g, img, N);
  if (pos !== 'none' && (title || name)) {
    const P = N * 0.06, w = N - 2 * P, tSize = N * 0.07 * k, nSize = N * 0.034 * k;
    g.save();
    if (opt.shadow !== 'none') { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = N * 0.012; g.shadowOffsetY = N * 0.003; }
    if (pos === 'top') textBlock(g, { title, name, x: P, y: P, w, align, color, fam, tSize, nSize });
    else if (pos === 'bottom') textBlock(g, { title, name, x: P, y: N - P, w, align, color, fam, tSize, nSize, anchor: 'bottom' });
    else { // middle：先在畫布外量高度，再置中
      const h = textBlock(g, { title, name, x: P, y: -N * 10, w, align, color, fam, tSize, nSize });
      textBlock(g, { title, name, x: P, y: (N - h) / 2, w, align, color, fam, tSize, nSize });
    }
    g.restore();
  }
  g.restore();
}
// 畫作填滿整個正方形（等比放大置中，非正方形照片會裁掉多出的部分；可用上方「校正」自選範圍）。
function fill(g, img, N) {
  if (!img) {
    g.save(); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.setLineDash([N / 40, N / 40]); g.lineWidth = Math.max(2, N / 300); g.strokeRect(g.lineWidth, g.lineWidth, N - 2 * g.lineWidth, N - 2 * g.lineWidth);
    g.setLineDash([]); g.fillStyle = 'rgba(0,0,0,.45)'; g.font = `${N / 22}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('手繪作品上傳後滿版顯示於此', N / 2, N / 2); g.restore();
    return;
  }
  const r = Math.max(N / img.width, N / img.height);
  const dw = img.width * r, dh = img.height * r;
  g.drawImage(img, (N - dw) / 2, (N - dh) / 2, dw, dh);
}

export async function coverBlob(img, opt, px = COVER_PX) {
  await ensureFonts(opt.font);
  const c = document.createElement('canvas'); c.width = px; c.height = px;
  drawCover(c, img, opt);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
export async function coverDataUrl(img, opt, px = 1400) {
  await ensureFonts(opt.font);
  const c = document.createElement('canvas'); c.width = px; c.height = px;
  drawCover(c, img, opt);
  return c.toDataURL('image/jpeg', 0.92);
}
