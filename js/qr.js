// 真實 QR Code 產生（使用 qrcode-generator, MIT, Kazuhiko Arase）
import qrcode from '../vendor/qrcode.mjs';

export function isUrl(u) {
  try { const x = new URL(String(u).trim()); return x.protocol === 'https:' || x.protocol === 'http:'; } catch { return false; }
}
export function isLocalUrl(u) { return /^(blob:|file:|data:)/i.test(String(u).trim()) || /localhost|127\.0\.0\.1/.test(u); }

export function matrix(text, ecc = 'M') {
  const q = qrcode(0, ecc);
  q.addData(unescape(encodeURIComponent(text)), 'Byte'); // UTF-8 位元組
  q.make();
  const n = q.getModuleCount();
  const m = []; for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); m.push(row); }
  return m;
}
// SVG：quiet 為靜區模組數（標準為 4）
export function svg(text, { quiet = 4, dark = '#000', light = '#fff', size = null, x = 0, y = 0, asGroup = false } = {}) {
  const m = matrix(text); const n = m.length; const total = n + quiet * 2;
  let d = '';
  for (let r = 0; r < n; r++) { let c = 0; while (c < n) { if (m[r][c]) { let e = c; while (e < n && m[r][e]) e++; d += `M${c + quiet} ${r + quiet}h${e - c}v1h-${e - c}z`; c = e; } else c++; } }
  if (asGroup) { const s = size / total; return `<g transform="translate(${x} ${y}) scale(${s})"><rect width="${total}" height="${total}" fill="${light}"/><path d="${d}" fill="${dark}" shape-rendering="crispEdges"/></g>`; }
  const wh = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${wh} role="img" aria-label="QR Code" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}
export function canvas(text, px = 1024, quiet = 4) {
  const m = matrix(text); const n = m.length; const total = n + quiet * 2;
  const scale = Math.max(1, Math.floor(px / total)); const size = scale * total;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (m[r][k]) g.fillRect((k + quiet) * scale, (r + quiet) * scale, scale, scale);
  return c;
}
export function pngBlob(text, px = 1024) { return new Promise((res) => canvas(text, px).toBlob(res, 'image/png')); }
export function dataUrl(text, px = 600) { return canvas(text, px).toDataURL('image/png'); }
