// 直接下載 PDF（不經瀏覽器列印視窗）
// 使用本機 vendor/ 內的 html2canvas 1.4.1 與 jsPDF 2.5.2（皆 MIT），不呼叫任何外部服務。
import { download } from './ui.js';

const PX_PER_MM = 96 / 25.4;
let libs = null;

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('無法載入 ' + src));
    document.head.appendChild(s);
  });
}
export async function loadLibs() {
  if (!libs) {
    libs = (async () => {
      const base = new URL('../vendor/', import.meta.url).href;
      if (!window.html2canvas) await loadScript(base + 'html2canvas.min.js');
      if (!window.jspdf) await loadScript(base + 'jspdf.umd.min.js');
      return { html2canvas: window.html2canvas, jsPDF: window.jspdf.jsPDF };
    })().catch((e) => { libs = null; throw e; });
  }
  return libs;
}

// 建立畫面外的排版區
async function stage(html, widthMm) {
  const wrap = document.createElement('div');
  wrap.className = 'pdfstage';
  wrap.style.cssText = `position:absolute;left:-20000px;top:0;width:${widthMm}mm;background:#fff;`;
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  await Promise.all([...wrap.querySelectorAll('img')].map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
  try { await document.fonts?.ready; } catch {}
  return wrap;
}

// 不可被切開的範圍：每一行文字、圖片、QR、表格列
function keepRanges(root, top0, pageHpx) {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const r = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.height > 0) out.push([b.top - top0, b.bottom - top0]);
  }
  // 不到半頁高的區塊整塊保留，不切開
  [...root.children].forEach((el) => {
    const b = el.getBoundingClientRect();
    if (b.height > 0 && b.height < pageHpx * 0.5) out.push([b.top - top0, b.bottom - top0]);
  });
  root.querySelectorAll('img,svg,figure,tr,.pq,.ev,.ev-row').forEach((el) => {
    const b = el.getBoundingClientRect();
    if (b.height > 0) out.push([b.top - top0, b.bottom - top0]);
  });
  return out;
}

// 計算完整版的分頁位置（px，相對於內容頂端）
export function pageBreaks(root, pageHpx) {
  const top0 = root.getBoundingClientRect().top;
  const total = root.scrollHeight;
  const keeps = keepRanges(root, top0, pageHpx);
  const forced = [...root.querySelectorAll('.pb')].map((el) => el.getBoundingClientRect().top - top0).filter((y) => y > 1).sort((a, b) => a - b);
  const heads = [...root.querySelectorAll('h2,h3')].map((el) => { const b = el.getBoundingClientRect(); return [b.top - top0, b.bottom - top0]; });
  const minFill = pageHpx * 0.35;
  const pages = [];
  let start = 0;
  while (start < total - 2) {
    let end = Math.min(start + pageHpx, total);
    const f = forced.find((y) => y > start + 1 && y <= end);
    if (f !== undefined) end = f;
    else if (end < total) {
      // 往上找不會切到文字或圖片的位置
      let y = end, moved = true, guard = 0;
      while (moved && guard++ < 500) {
        moved = false;
        for (const [a, b] of keeps) if (a < y - 0.5 && b > y + 0.5 && b - a < pageHpx) { y = a; moved = true; }
      }
      if (y > start + minFill) end = y;
      // 標題不留在頁尾
      for (const [a, b] of heads) if (b <= end + 0.5 && a >= end - 16 * PX_PER_MM && a > start + minFill) { end = a; break; }
    }
    pages.push([start, end]);
    start = end;
  }
  return pages.length ? pages : [[0, total]];
}

async function snap(h2c, el, scale) {
  return h2c(el, { scale, backgroundColor: '#ffffff', useCORS: true, logging: false, scrollX: 0, scrollY: 0 });
}
function crop(src, y, h, scale) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = Math.max(1, Math.round(h * scale));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, Math.round(y * scale), src.width, c.height, 0, 0, c.width, c.height);
  return c;
}

function addImage(doc, canvas, x, y, w, h) {
  doc.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', x, y, w, h, undefined, 'FAST');
}

// 精華版：單頁 A4
export async function summaryPDF(html) {
  const { html2canvas, jsPDF } = await loadLibs();
  const wrap = await stage(html, 210);
  try {
    const sheet = wrap.querySelector('.sheet') || wrap;
    const c = await snap(html2canvas, sheet, 2.5);
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    addImage(doc, c, 0, 0, 210, 297);
    return { blob: doc.output('blob'), pages: 1 };
  } finally { wrap.remove(); }
}

// 完整版：A4 多頁，上 14、左右 14、下 16 mm，依內容分頁
export async function fullPDF(html, headHtml = '') {
  const M = { t: 14, l: 14, r: 14, b: 16 };
  const W = 210 - M.l - M.r, H = 297 - M.t - M.b;
  const { html2canvas, jsPDF } = await loadLibs();
  const wrap = await stage(html, W);
  try {
    const flow = wrap.querySelector('.flow') || wrap;
    const pages = pageBreaks(flow, H * PX_PER_MM);
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    // 整份畫一次再切頁；依長度調整解析度，避免平板瀏覽器的畫布尺寸上限
    const scale = Math.max(1.2, Math.min(2, Math.sqrt(14e6 / (flow.offsetWidth * flow.scrollHeight))));
    const all = await snap(html2canvas, flow, scale);
    let head = null;
    if (headHtml) { const hw = await stage(headHtml, W); try { head = await snap(html2canvas, hw.firstElementChild, 3); } finally { hw.remove(); } }
    for (let i = 0; i < pages.length; i++) {
      const [a, b] = pages[i];
      const c = crop(all, a, b - a, scale);
      if (i) doc.addPage('a4', 'portrait');
      addImage(doc, c, M.l, M.t, W, (b - a) / PX_PER_MM);
      if (head && i) addImage(doc, head, M.l, 7, W, W * head.height / head.width);
      doc.setFontSize(8); doc.setTextColor(120);
      doc.text(`${i + 1} / ${pages.length}`, 210 - M.r, 297 - 8, { align: 'right' });
    }
    return { blob: doc.output('blob'), pages: pages.length };
  } finally { wrap.remove(); }
}

export function savePDF(blob, name) { download(blob, name); }
