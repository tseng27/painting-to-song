// CD 封面編輯器：手繪原圖為固定圖層，只加上文字、底色、邊框與留白。
// 畫作一律「完整顯示」（等比縮放置入），不裁切、不變形、不加濾鏡。
import { COVER_FONTS } from './lesson-data.js';

export const COVER_PX = 2000; // 下載尺寸：2000×2000 px（≥1800 px，12 cm 約 423 dpi）

function fontCss(id) { return (COVER_FONTS.find((f) => f.id === id) || COVER_FONTS[0]).css; }
export async function ensureFonts(fontId) {
  if (!document.fonts?.load) return;
  const fam = fontCss(fontId);
  try { await Promise.race([Promise.all([document.fonts.load(`700 60px ${fam}`, '從畫到歌'), document.fonts.load(`400 40px ${fam}`, '從畫到歌')]), new Promise((r) => setTimeout(r, 2500))]); } catch {}
}

function contain(g, img, x, y, w, h) {
  if (!img) {
    g.save(); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.setLineDash([w / 40, w / 40]); g.lineWidth = Math.max(2, w / 300); g.strokeRect(x, y, w, h);
    g.setLineDash([]); g.fillStyle = 'rgba(0,0,0,.45)'; g.font = `${w / 16}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('手繪作品上傳後顯示於此', x + w / 2, y + h / 2); g.restore();
    return { x, y, w, h };
  }
  const r = Math.min(w / img.width, h / img.height);
  const dw = img.width * r, dh = img.height * r, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
  g.drawImage(img, dx, dy, dw, dh);
  return { x: dx, y: dy, w: dw, h: dh };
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
function hexA(hex, a) { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

// 繪製封面；opt: { layout, font, size(%), color, bg, pos('top'|'bottom'), align, margin(%), border(bool), title, name }
export function drawCover(canvas, img, opt) {
  const N = canvas.width; const g = canvas.getContext('2d');
  const fam = fontCss(opt.font); const k = (opt.size || 100) / 100;
  const M = N * Math.max(0, Math.min(25, opt.margin ?? 10)) / 100;
  const color = opt.color || '#1d1d1b', bg = opt.bg || '#f4f1ea';
  const align = opt.align || (opt.layout === 'museum' || opt.layout === 'editorial' ? 'left' : 'center');
  const title = (opt.title || '').trim(), name = (opt.name || '').trim();
  const top = opt.pos === 'top';
  g.save(); g.clearRect(0, 0, N, N); g.fillStyle = bg; g.fillRect(0, 0, N, N);
  const frame = (r, w = N * 0.004) => { if (!opt.border) return; g.save(); g.strokeStyle = color; g.lineWidth = w; g.strokeRect(r.x - w / 2, r.y - w / 2, r.w + w, r.h + w); g.restore(); };
  const L = opt.layout;

  if (L === 'minimal') {
    const T = N * 0.17; const D = Math.min(N - 2 * M - T, N - 2 * M);
    const x = (N - D) / 2, y = top ? M + T : M;
    const r = contain(g, img, x, y, D, D); frame(r);
    const ty = top ? M + T * 0.08 : y + D + T * 0.2;
    textBlock(g, { title, name, x: M, y: ty, w: N - 2 * M, align, color, fam, tSize: N * 0.042 * k, nSize: N * 0.026 * k });
  } else if (L === 'museum') {
    const T = N * 0.2; const pad = N * 0.03;
    const D = N - 2 * M - T - 2 * pad; const x = (N - D) / 2 - pad, y = top ? M + T : M;
    g.fillStyle = '#ffffff'; g.fillRect(x, y, D + 2 * pad, D + 2 * pad);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = N * 0.0015; g.strokeRect(x, y, D + 2 * pad, D + 2 * pad);
    const r = contain(g, img, x + pad, y + pad, D, D); frame(r, N * 0.002);
    const ly = top ? M : y + D + 2 * pad + T * 0.18;
    g.fillStyle = color; g.fillRect(align === 'right' ? x + D + 2 * pad - N * 0.06 : align === 'center' ? N / 2 - N * 0.03 : x, ly, N * 0.06, N * 0.004);
    textBlock(g, { title, name, x, y: ly + N * 0.01, w: D + 2 * pad, align, color, fam, tSize: N * 0.05 * k, nSize: N * 0.028 * k });
  } else if (L === 'vinyl') {
    const T = N * 0.19; const D = N - 2 * M - T; const x = M, y = top ? M + T : M;
    const R = D * 0.48, cx = Math.min(N - M - R, x + D * 0.98), cy = y + D / 2;
    g.save(); g.fillStyle = '#151515'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 1; i < 9; i++) { g.lineWidth = N * 0.0015; g.beginPath(); g.arc(cx, cy, R * (0.4 + i * 0.065), 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = color; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R * 0.04, 0, Math.PI * 2); g.fill(); g.restore();
    g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = N * 0.02; g.shadowOffsetY = N * 0.008; g.fillStyle = bg; g.fillRect(x, y, D, D); g.restore();
    const r = contain(g, img, x, y, D, D); frame(r);
    const ty = top ? M * 0.9 : y + D + T * 0.15;
    textBlock(g, { title, name, x: M, y: ty, w: N - 2 * M, align, color, fam, tSize: N * 0.055 * k, nSize: N * 0.027 * k });
  } else if (L === 'editorial') {
    const D = (N - 2 * M) * 0.62; const x = N - M - D; const y = top ? N - M - D : M;
    g.fillStyle = color; g.fillRect(M, top ? M : N - M - N * 0.004, N - 2 * M, N * 0.004);
    const r = contain(g, img, x, y, D, D); frame(r);
    const tw = N - 2 * M - D - N * 0.04;
    g.save(); g.fillStyle = color; g.font = `700 ${N * 0.07 * k}px ${fam}`; g.textAlign = 'left'; g.textBaseline = 'top';
    const words = (() => { const out = []; let line = ''; for (const ch of title) { if (g.measureText(line + ch).width > tw && line) { out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out.slice(0, 6); })();
    words.forEach((l, i) => g.fillText(l, M, (top ? M + N * 0.03 : M) + i * N * 0.08 * k));
    g.font = `400 ${N * 0.026 * k}px ${fam}`; g.globalAlpha = 0.82;
    g.fillText(name, M, top ? M + N * 0.03 + words.length * N * 0.08 * k + N * 0.02 : N - M - N * 0.06);
    g.restore();
  } else { // immersive
    const r = contain(g, img, 0, 0, N, N);
    if (opt.border) { g.save(); g.strokeStyle = bg; g.lineWidth = M * 0.6 || N * 0.02; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, N - g.lineWidth, N - g.lineWidth); g.restore(); }
    const BH = N * 0.2 * Math.max(0.8, k);
    const by = top ? M * 0.5 : N - BH - M * 0.5;
    g.fillStyle = hexA(bg, 0.82); g.fillRect(0, by, N, BH);
    textBlock(g, { title, name, x: M || N * 0.06, y: by + BH * 0.12, w: N - 2 * (M || N * 0.06), align, color, fam, tSize: N * 0.05 * k, nSize: N * 0.026 * k });
    void r;
  }
  g.restore();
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
