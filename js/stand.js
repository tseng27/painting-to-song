// A4 紙製立體展架刀模（原型，尚未經實體測試）
// 所有座標單位為 mm，SVG 以 width=210mm height=297mm 輸出，列印時必須 100% 原尺寸。
import * as QR from './qr.js';
import { esc } from './ui.js';

const W = 210, H = 297;
const CUT = 'stroke="#d0021b" stroke-width="0.35" fill="none"';
const MOUNTAIN = 'stroke="#1f4e79" stroke-width="0.35" stroke-dasharray="4 1.2 0.8 1.2" fill="none"';
const VALLEY = 'stroke="#1f7a3a" stroke-width="0.35" stroke-dasharray="2.2 1.4" fill="none"';
const FONT = 'font-family="Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif"';

// ───── 主結構「一體式背腳展架」參數 ─────
export const MAIN = {
  sq: 120, sx: 45,          // 正方形作品 120×120，左緣 x=45
  tab: 10, top: 25,          // 頂端舌片 10mm；作品上緣 y=25
  get hinge() { return this.top + this.sq; },       // 作品下緣（不摺，與標籤台相連）y=145
  shoulder: 30,              // 肩部高度：背腳摺線在作品下緣上方 30mm
  get c1() { return this.hinge - this.shoulder; },  // 背腳山摺 y=115
  plinth: 45,                // 標籤台高度（底座正面）45mm
  get c2() { return this.hinge + this.plinth; },    // 底板山摺 y=190
  lean: 8,                   // 設計後傾角（度）
  tabW: 80,
};
export function mainGeometry(p = MAIN) {
  const s = p.plinth + p.shoulder;               // 背腳支點離桌面沿面板距離
  const L = p.c1 - p.tab;                        // 背腳長度（摺線到腳端摺線）
  const th = (p.lean * Math.PI) / 180;
  const px = s * Math.sin(th), py = s * Math.cos(th);
  const d = px + Math.sqrt(L * L - py * py);     // 腳端到正面底邊的水平距離＝插槽位置
  const floor = H - p.c2;
  const slitY = p.c2 + d;
  const topH = (p.plinth + p.sq) * Math.cos(th); // 作品頂端高度
  // 粗估重心（以紙面面積加權，紙張均勻）：正面板 = 標籤台 + 肩部 + 作品
  const frontArea = W * p.plinth + 2 * p.sx * p.shoulder + p.sq * p.sq;
  const frontCx = (W * p.plinth * (p.plinth / 2) + 2 * p.sx * p.shoulder * (p.plinth + p.shoulder / 2) + p.sq * p.sq * (p.plinth + p.sq / 2)) / frontArea;
  const legArea = 2 * p.sx * (L - (p.top - p.tab)) + W * (p.top - p.tab);
  const comX = (frontArea * frontCx * Math.sin(th) + legArea * (px + d) / 2 + W * floor * Math.min(floor, d) / 2) / (frontArea + legArea + W * floor);
  return { s, L, d, slitY, floor, topH, comX, footprint: d, ok: {
    slitInside: slitY + 8 < H,
    legReaches: L > py,
    comInside: comX > 3 && comX < d - 3,
    qrClear: true, insideA4: true,
  } };
}

function qrBlock(url, x, y, size, label) {
  if (url && QR.isUrl(url)) return QR.svg(url, { size, x, y, asGroup: true, quiet: 4 }) + `<text x="${x + size / 2}" y="${y + size + 4.2}" ${FONT} font-size="3" text-anchor="middle" fill="#222">${esc(label)}</text>`;
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1 1"/><text x="${x + size / 2}" y="${y + size / 2}" ${FONT} font-size="2.6" text-anchor="middle" fill="#888">尚未填寫網址</text><text x="${x + size / 2}" y="${y + size / 2 + 4}" ${FONT} font-size="2.2" text-anchor="middle" fill="#888">（不產生假 QR）</text><text x="${x + size / 2}" y="${y + size + 4.2}" ${FONT} font-size="3" text-anchor="middle" fill="#222">${esc(label)}</text>`;
}
function wrapLines(text, maxChars, maxLines = 2) {
  const out = []; let line = '';
  for (const ch of String(text || '')) { if (line.length >= maxChars) { out.push(line); line = ''; } line += ch; }
  if (line) out.push(line);
  return out.slice(0, maxLines);
}
function legend(x, y) {
  return `<g ${FONT} font-size="2.6" fill="#333">
  <line x1="${x}" y1="${y}" x2="${x + 10}" y2="${y}" ${CUT}/><text x="${x + 12}" y="${y + 1}">裁切實線</text>
  <line x1="${x + 30}" y1="${y}" x2="${x + 40}" y2="${y}" ${MOUNTAIN}/><text x="${x + 42}" y="${y + 1}">山摺（印刷面朝外凸起）</text>
  <line x1="${x + 82}" y1="${y}" x2="${x + 92}" y2="${y}" ${VALLEY}/><text x="${x + 94}" y="${y + 1}">谷摺（印刷面朝內凹）</text></g>`;
}
function ruler(x, y, u = 1) {
  let s = `<g ${FONT} font-size="2.3" fill="#333"><line x1="${x}" y1="${y}" x2="${x + 50 * u}" y2="${y}" stroke="#000" stroke-width="0.3"/>`;
  for (let i = 0; i <= 50; i += 5) s += `<line x1="${x + i * u}" y1="${y}" x2="${x + i * u}" y2="${y - (i % 10 === 0 ? 2.5 : 1.4)}" stroke="#000" stroke-width="0.25"/>`;
  return s + `<text x="${x}" y="${y + 3.6}">校正尺：此線應為 50 mm（不是請改 100% 實際大小重印）</text></g>`;
}

// 主版型
export function mainSVG({ cover, title, name, artRef, songUrl, resultUrl }, p = MAIN) {
  const g = mainGeometry(p);
  const { sq, sx, tab, top, tabW } = p;
  const hinge = p.hinge, c1 = p.c1, c2 = p.c2;
  const tx0 = (W - tabW) / 2, tx1 = tx0 + tabW;
  const slitY = +g.slitY.toFixed(1);
  const qs = 28; // QR（含靜區）28mm，碼區約 23mm
  const art = cover ? `<image href="${cover}" x="${sx - 1}" y="${top - 1}" width="${sq + 2}" height="${sq + 1}" preserveAspectRatio="none"/>` : `<rect x="${sx}" y="${top}" width="${sq}" height="${sq}" fill="#eee"/><text x="${W / 2}" y="${top + sq / 2}" ${FONT} font-size="5" text-anchor="middle" fill="#999">CD 封面尚未完成</text>`;
  const tl = wrapLines(title || '歌曲名稱', 16, 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 ${W} ${H}" class="dieline">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <!-- 剪除區（頂端舌片兩側） -->
  <rect x="0" y="0" width="${tx0}" height="${tab}" fill="url(#hatch)"/><rect x="${tx1}" y="0" width="${W - tx1}" height="${tab}" fill="url(#hatch)"/>
  <defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="#bbb" stroke-width="0.5"/></pattern></defs>
  <!-- 背腳（印刷面朝後上方，展示時在背面） -->
  <rect x="0" y="${tab}" width="${W}" height="${top - tab}" fill="#f2efe8"/>
  <rect x="0" y="${top}" width="${sx}" height="${c1 - top}" fill="#f2efe8"/><rect x="${sx + sq}" y="${top}" width="${W - sx - sq}" height="${c1 - top}" fill="#f2efe8"/>
  <text x="${sx / 2}" y="${(top + c1) / 2}" ${FONT} font-size="3" text-anchor="middle" fill="#8a8170">背腳</text><text x="${W - sx / 2}" y="${(top + c1) / 2}" ${FONT} font-size="3" text-anchor="middle" fill="#8a8170">背腳</text>
  <text x="${W / 2}" y="${tab + 9}" ${FONT} font-size="2.8" text-anchor="middle" fill="#8a8170">背腳橫桿　↓舌片插入底板插槽</text>
  <text x="${W / 2}" y="${tab - 3.5}" ${FONT} font-size="2.6" text-anchor="middle" fill="#8a8170">舌片</text>
  <!-- 作品 -->
  ${art}
  <!-- 標籤台（展示時在作品正下方，朝向觀眾） -->
  <rect x="0" y="${hinge}" width="${W}" height="${p.plinth}" fill="#fbfaf7"/>
  ${qrBlock(songUrl, 8, hinge + 3, qs, '聆聽我的歌曲')}
  ${qrBlock(resultUrl, W - 8 - qs, hinge + 3, qs, '閱讀學習成果')}
  <g ${FONT} text-anchor="middle" fill="#1d1d1b">
    ${tl.map((l, i) => `<text x="${W / 2}" y="${hinge + 11 + i * 6}" font-size="5" font-weight="700">${esc(l)}</text>`).join('')}
    <text x="${W / 2}" y="${hinge + 13 + tl.length * 6}" font-size="3.4">${esc(name || '創作者署名')}</text>
    ${artRef ? `<text x="${W / 2}" y="${hinge + 19 + tl.length * 6}" font-size="2.5" fill="#555">${esc(artRef.slice(0, 40))}</text>` : ''}
    <text x="${W / 2}" y="${c2 - 3}" font-size="2.3" fill="#777">從畫到歌，再從歌到畫｜臺灣藝術鑑賞</text>
  </g>
  <!-- 底板（展示時平放桌面，印刷面朝下，看不到） -->
  <rect x="0" y="${c2}" width="${W}" height="${H - c2}" fill="#fff"/>
  <g ${FONT} font-size="3" fill="#333">
    <text x="10" y="${c2 + 7}" font-size="3.6" font-weight="700">一體式背腳展架｜組裝步驟（原型，尚未經實體測試）</text>
    <text x="10" y="${c2 + 13}">1. 以 100% 實際大小列印在 180～200 g/m² 卡紙，先用校正尺確認尺寸。</text>
    <text x="10" y="${c2 + 18}">2. 沿紅色實線裁切：作品上、左、右三邊，頂端舌片兩側，以及底板插槽。</text>
    <text x="10" y="${c2 + 23}">3. 作品下緣「不要摺」——作品與標籤台保持同一平面。</text>
    <text x="10" y="${c2 + 28}">4. 兩側肩部藍色線山摺：背腳（兩側＋頂端橫桿）向後翻。</text>
    <text x="10" y="${c2 + 33}">5. 標籤台下緣藍色線山摺：底板向後平放桌面。</text>
    <text x="10" y="${c2 + 38}">6. 舌片綠色線谷摺，插入底板插槽並塞到底板下方。</text>
    <text x="10" y="${c2 + 43}">7. 微調角度，作品後傾約 ${p.lean}°；不穩時可在舌片下方加一小塊紙膠帶。</text>
  </g>
  ${sideView(168, c2 + 10, g, p)}
  ${ruler(10, c2 + 60)}
  ${legend(10, c2 + 70)}
  <!-- 裁切線 -->
  <path d="M${sx} ${hinge} V${top} H${sx + sq} V${hinge}" ${CUT}/>
  <path d="M0 ${tab} H${tx0} V3 L${tx0 + 3} 0 M${tx1 - 3} 0 L${tx1} 3 V${tab} H${W}" ${CUT}/>
  <rect x="${tx0 - 2}" y="${slitY - 0.6}" width="${tabW + 4}" height="1.2" ${CUT}/>
  <text x="${W / 2}" y="${slitY - 2}" ${FONT} font-size="2.6" text-anchor="middle" fill="#d0021b">插槽（裁開）</text>
  <!-- 摺線 -->
  <line x1="0" y1="${c1}" x2="${sx}" y2="${c1}" ${MOUNTAIN}/><line x1="${sx + sq}" y1="${c1}" x2="${W}" y2="${c1}" ${MOUNTAIN}/>
  <line x1="0" y1="${c2}" x2="${W}" y2="${c2}" ${MOUNTAIN}/>
  <line x1="${tx0}" y1="${tab}" x2="${tx1}" y2="${tab}" ${VALLEY}/>
  <line x1="${sx}" y1="${hinge}" x2="${sx + sq}" y2="${hinge}" stroke="#999" stroke-width="0.2" stroke-dasharray="0.6 1.4"/>
  <!-- 尺寸標示 -->
  <g ${FONT} font-size="2.4" fill="#555">
    <text x="${sx + 2}" y="${hinge - 2}">作品 ${sq}×${sq} mm</text>
    <text x="2" y="${c1 - 1.2}">山摺 y=${c1}</text>
    <text x="2" y="${c2 - 1.2}">山摺 y=${c2}</text>
    <text x="${W - 2}" y="${c2 + 4}" text-anchor="end">底板 ${H - c2} mm</text>
    <text x="${W - 2}" y="${hinge + 1.5 + p.plinth / 2}" text-anchor="end" transform="rotate(-90 ${W - 1.5} ${hinge + p.plinth / 2})"></text>
    <text x="${W - 2}" y="${slitY + 4}" text-anchor="end">插槽距底板摺線 ${g.d.toFixed(1)} mm</text>
  </g>
</svg>`;
}

function sideView(x, y, g, p) {
  // 側視示意（縮小 0.25 倍）：正面板、背腳、底板
  const k = 0.25; const th = (p.lean * Math.PI) / 180;
  const fx = x, fy = y + 50 * k * 0 + 40;
  const top = [fx + (p.plinth + p.sq) * Math.sin(th) * k, fy - (p.plinth + p.sq) * Math.cos(th) * k];
  const piv = [fx + g.s * Math.sin(th) * k, fy - g.s * Math.cos(th) * k];
  const foot = [fx + g.d * k, fy];
  const plt = [fx + p.plinth * Math.sin(th) * k, fy - p.plinth * Math.cos(th) * k];
  return `<g ${FONT} font-size="2.4" fill="#333">
  <text x="${x}" y="${y - 2}" font-weight="700">側視示意（約 1:4）</text>
  <line x1="${fx - 6}" y1="${fy}" x2="${fx + g.floor * k + 8}" y2="${fy}" stroke="#bbb" stroke-width="0.3"/>
  <line x1="${fx}" y1="${fy}" x2="${plt[0]}" y2="${plt[1]}" stroke="#555" stroke-width="0.9"/>
  <line x1="${plt[0]}" y1="${plt[1]}" x2="${top[0]}" y2="${top[1]}" stroke="#1f4e79" stroke-width="1.2"/>
  <line x1="${piv[0]}" y1="${piv[1]}" x2="${foot[0]}" y2="${foot[1]}" stroke="#8a8170" stroke-width="0.7"/>
  <line x1="${fx}" y1="${fy + 0.6}" x2="${fx + g.floor * k}" y2="${fy + 0.6}" stroke="#555" stroke-width="0.7"/>
  <text x="${top[0] + 2}" y="${top[1] + 3}">作品</text>
  <text x="${fx - 2}" y="${plt[1] + 4}" text-anchor="end">標籤台</text>
  <text x="${foot[0] - 3}" y="${(piv[1] + foot[1]) / 2}">背腳</text>
  <text x="${fx + 2}" y="${fy + 3.5}">底板（深 ${Math.round(g.d)} mm 處插槽）</text>
  </g>`;
}

// ───── 備用：三角帳篷式展架 ─────
export const TENT = { back: 124, front: 124, base: 34, tab: 15, sq: 120, tabW: 52 };
export function tentGeometry(t = TENT) {
  const half = t.base / 2; const tilt = Math.asin(half / t.front) * 180 / Math.PI;
  return { tilt, height: Math.sqrt(t.front ** 2 - half ** 2), footprint: t.base, total: t.back + t.front + t.base + t.tab };
}
export function tentSVG({ cover, title, name, songUrl, resultUrl }, t = TENT) {
  const y1 = t.back, y2 = y1 + t.front, y3 = y2 + t.base, sx = (W - t.sq) / 2;
  const ay = y1 + (t.front - t.sq) / 2;
  const tx0 = (W - t.tabW) / 2, tx1 = tx0 + t.tabW, slitY = 12;
  const art = cover ? `<image href="${cover}" x="${sx}" y="${ay}" width="${t.sq}" height="${t.sq}" preserveAspectRatio="none"/>` : `<rect x="${sx}" y="${ay}" width="${t.sq}" height="${t.sq}" fill="#eee"/>`;
  const qs = 28; const tl = wrapLines(title || '歌曲名稱', 6, 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 ${W} ${H}" class="dieline">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <g ${FONT} font-size="3" fill="#333">
    <text x="10" y="24" font-size="3.6" font-weight="700">備用：三角帳篷式展架（原型，尚未經實體測試）</text>
    <text x="10" y="31">1. 100% 實際大小列印，沿紅色實線裁切外形與背面插槽。</text>
    <text x="10" y="36">2. 三條藍色線全部山摺，折成三角柱：背面、正面、底面。</text>
    <text x="10" y="41">3. 底面末端的舌片向內摺，從內側穿出背面插槽固定。</text>
    <text x="10" y="46">4. 正面後傾約 ${tentGeometry(t).tilt.toFixed(0)}°，底面深 ${t.base} mm。</text>
    <text x="10" y="56" fill="#8a8170">（此面為背面，展示時朝後）</text>
    ${ruler(10, 70)}
    ${legend(10, 82)}
  </g>
  ${art}
  ${qrBlock(songUrl, (sx - qs) / 2, y2 - qs - 9, qs, '聆聽我的歌曲')}
  ${qrBlock(resultUrl, W - sx + (sx - qs) / 2, y2 - qs - 9, qs, '閱讀學習成果')}
  <g ${FONT} fill="#1d1d1b" text-anchor="middle">
    ${tl.map((l, i) => `<text x="${sx / 2}" y="${y1 + 12 + i * 5.4}" font-size="4.4" font-weight="700">${esc(l)}</text>`).join('')}
    <text x="${W - sx / 2}" y="${y1 + 12}" font-size="3.2">${esc((name || '創作者署名').slice(0, 10))}</text>
  </g>
  <rect x="0" y="${y2}" width="${W}" height="${t.base}" fill="#f6f4ef"/><text x="${W / 2}" y="${y2 + t.base / 2 + 1}" ${FONT} font-size="3" text-anchor="middle" fill="#8a8170">底面（平放桌面）</text>
  <text x="${W / 2}" y="${y3 + 9}" ${FONT} font-size="2.8" text-anchor="middle" fill="#8a8170">舌片</text>
  <!-- 外形與插槽 -->
  <path d="M0 ${y3} H${tx0} V${H - 3} L${tx0 + 3} ${H} M${tx1 - 3} ${H} L${tx1} ${H - 3} V${y3} H${W}" ${CUT}/>
  <rect x="0" y="${y3}" width="${tx0}" height="${H - y3}" fill="url(#hatch2)"/><rect x="${tx1}" y="${y3}" width="${W - tx1}" height="${H - y3}" fill="url(#hatch2)"/>
  <defs><pattern id="hatch2" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="#bbb" stroke-width="0.5"/></pattern></defs>
  <rect x="${tx0 - 2}" y="${slitY - 0.6}" width="${t.tabW + 4}" height="1.2" ${CUT}/>
  <text x="${W / 2}" y="${slitY - 2}" ${FONT} font-size="2.6" text-anchor="middle" fill="#d0021b">背面插槽（裁開）</text>
  <line x1="0" y1="${y1}" x2="${W}" y2="${y1}" ${MOUNTAIN}/><line x1="0" y1="${y2}" x2="${W}" y2="${y2}" ${MOUNTAIN}/><line x1="${tx0}" y1="${y3}" x2="${tx1}" y2="${y3}" ${MOUNTAIN}/>
  <g ${FONT} font-size="2.4" fill="#555"><text x="2" y="${y1 - 1.2}">山摺（頂端）y=${y1}</text><text x="2" y="${y2 - 1.2}">山摺 y=${y2}</text><text x="${tx1 + 2}" y="${y3 - 1.2}">山摺 y=${y3}</text></g>
</svg>`;
}

// ───── A4 直立三角柱展架（一般影印紙即可，不用裁切） ─────
// 紙張橫放（297×210）：由左到右 正面 94｜QR 面 94｜說明面 94｜黏貼舌片 15 mm，三條直摺線。
// 摺成正三角柱後「站立」：高 210 mm、每面寬 94 mm。輸出時整張旋轉 90° 放進 A4 直式頁面。
export const PRISM = { tab: 15, face: 94, cover: 70, qr: 32 };
export function prismGeometry(p = PRISM) {
  return { total: p.tab + p.face * 3, height: 210, side: p.face, depth: (p.face * Math.sqrt(3)) / 2 };
}
export const PAPERS = { A4: { w: 210, h: 297, label: 'A4' }, B4: { w: 257, h: 364, label: 'B4' } };
export function prismSVG({ cover, front, drawing, artwork, title, name, author, art = {}, concept, drawingConcept, songUrl, resultUrl }, paper = 'A4', p = PRISM) {
  const P = PAPERS[paper] || PAPERS.A4, k = P.w / 210, realH = P.w, realF = (P.h - p.tab * k) / 3;
  const LW = 297, LH = 210, F = p.face, x1 = F, x2 = 2 * F, x3 = 3 * F, mid = F / 2;
  const img = (x, y, s) => (cover ? `<image href="${cover}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#eee"/><text x="${x + s / 2}" y="${y + s / 2}" ${FONT} font-size="3" text-anchor="middle" fill="#999">尚未完成 CD 封面</text>`)
    + `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="#1d1d1b" stroke-width="0.25"/>`;
  // 正面放到最大：優先用學生上傳的 CD 封面設計圖，其次是手繪作品，最後才是網站排版的封面
  const frontImg = (x, y, sz) => (front ? `<image href="${front}" x="${x}" y="${y}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid slice"/><rect x="${x}" y="${y}" width="${sz}" height="${sz}" fill="none" stroke="#1d1d1b" stroke-width="0.25"/>` : drawing ? `<image href="${drawing}" x="${x}" y="${y}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid slice"/><rect x="${x}" y="${y}" width="${sz}" height="${sz}" fill="none" stroke="#1d1d1b" stroke-width="0.25"/>` : img(x, y, sz));
  const tl = wrapLines(title || '歌曲名稱', 11, 2);
  const au = (author || name || '（未填寫作者）').slice(0, 18);
  // 第 1 面（正面）：CD 封面、歌名、作者、歌曲 QR Code
  const cs = 88, cx = (F - cs) / 2, cy = 19, ty = cy + cs + 10, q1 = 30;
  const ay = ty + (tl.length - 1) * 7.5 + 8.5, qy = ay + 7;
  const face1 = `<g ${FONT} fill="#1d1d1b" text-anchor="middle">
    <text x="${mid}" y="14" font-size="3" fill="#1f5568" letter-spacing="0.4">從畫到歌，再從歌到畫</text>
    ${frontImg(cx, cy, cs)}
    ${tl.map((l, i) => `<text x="${mid}" y="${ty + i * 7.5}" font-size="6.4" font-weight="700" font-family="Noto Serif TC, serif">${esc(l)}</text>`).join('')}
    <text x="${mid}" y="${ay}" font-size="3.9"><tspan fill="#6b665c" font-size="3">作者　</tspan>${esc(au)}</text>
  </g>
  ${qrBlock(songUrl, (F - q1) / 2, qy, q1, '聆聽我的歌曲')}`;
  // 第 2 面：畫作參考資料
  const rows = [['藝術家', art.artist], ['作品名稱', art.title ? `〈${art.title}〉` : ''], ['創作年代', art.year], ['媒材', art.medium], ['尺寸', art.size], ['典藏單位', art.collection], ['資料來源', art.imageSource]];
  const lx2 = x1 + 8, AH = artwork ? 54 : 0, RS = artwork ? 6.4 : 7.6, ry = artwork ? 33 + AH + 7 : 40;
  const face2 = `<g ${FONT} fill="#1d1d1b">
    <text x="${lx2}" y="18" font-size="3" fill="#1f5568">畫作參考資料</text>
    <text x="${lx2}" y="28" font-size="5" font-weight="700" font-family="Noto Serif TC, serif">${esc((`${art.artist || '藝術家'}〈${art.title || '作品名稱'}〉`).slice(0, 16))}</text>
    ${artwork ? `<image href="${artwork}" x="${lx2}" y="33" width="${F - 16}" height="${AH}" preserveAspectRatio="xMidYMid meet"/>` : ''}
    ${rows.map(([k, v], i) => `<text x="${lx2}" y="${ry + i * RS}" font-size="3.1"><tspan fill="#6b665c">${k}　</tspan>${esc(String(v || '—').slice(0, 20))}</text>`).join('')}
    <line x1="${lx2}" y1="${ry + rows.length * RS - 3}" x2="${x2 - 8}" y2="${ry + rows.length * RS - 3}" stroke="#ccc" stroke-width="0.3"/>
    <text x="${lx2}" y="${LH - 14}" font-size="2.5" fill="#8a8170">作品圖片僅供課堂學習使用，著作權屬原作者。</text>
  </g>
  ${qrBlock(art.sourceUrl, x1 + (F - (artwork ? 28 : q1)) / 2, ry + rows.length * RS + 3, artwork ? 28 : q1, '看原作（典藏單位網頁）')}`;
  // 第 3 面：創作理念、組裝方式（不放學習成果 QR）
  const cl = wrapLines(concept || '（尚未填寫歌曲創作理念）', 24, 7);
  const dl = wrapLines(drawingConcept || '（尚未填寫畫作創作理念）', 24, 8);
  const lx = x2 + 8;
  const face3 = `<g ${FONT} fill="#1d1d1b">
    <text x="${lx}" y="18" font-size="3" fill="#1f5568">我的創作理念</text>
    <text x="${lx}" y="28" font-size="5" font-weight="700" font-family="Noto Serif TC, serif">${esc((title || '歌曲名稱').slice(0, 14))}</text>
    <text x="${lx}" y="35" font-size="3.2">${esc(au)}</text>
    <text x="${lx}" y="46" font-size="3" font-weight="700" fill="#d0582a">歌曲</text>
    ${cl.map((l, i) => `<text x="${lx}" y="${52 + i * 5}" font-size="3">${esc(l)}</text>`).join('')}
    <text x="${lx}" y="${52 + cl.length * 5 + 6}" font-size="3" font-weight="700" fill="#d0582a">畫作</text>
    ${dl.map((l, i) => `<text x="${lx}" y="${58 + cl.length * 5 + 6 + i * 5}" font-size="3">${esc(l)}</text>`).join('')}
  </g>
  <g ${FONT} font-size="2.5" fill="#6b665c">
    <text x="${lx}" y="${LH - 52}" font-weight="700" fill="#333">組裝（影印紙即可，不用剪）</text>
    <text x="${lx}" y="${LH - 47}">1. ${P.label} 紙、實際大小 100% 列印。</text>
    <text x="${lx}" y="${LH - 43}">2. 三條藍色直線都向背面摺，印刷面朝外。</text>
    <text x="${lx}" y="${LH - 39}">3. 舌片塗膠水或雙面膠，黏在正面左緣內側。</text>
    <text x="${lx}" y="${LH - 35}">4. 立起來就是三角柱（高 ${realH} mm，每面約 ${realF.toFixed(0)} mm）。</text>
    <text x="${lx}" y="${LH - 31}">原型，尚未經實體測試。</text>
  </g>
  ${ruler(lx, LH - 18, 1 / k).replace('校正尺：此線應為 50 mm（不是請改 100% 實際大小重印）', '校正尺：應為 50 mm')}`;
  const tab = `<rect x="${x3}" y="0" width="${p.tab}" height="${LH}" fill="url(#gluehatch)"/>
  <text transform="translate(${x3 + p.tab / 2 + 1.2} ${LH / 2}) rotate(-90)" ${FONT} font-size="3" text-anchor="middle" fill="#8a6d3b">黏貼處：塗膠水或雙面膠，黏在正面左緣內側</text>`;
  const folds = [x1, x2, x3].map((x, i) => `<line x1="${x}" y1="0" x2="${x}" y2="${LH}" ${MOUNTAIN}/><text x="${x - 1.5}" y="8" ${FONT} font-size="2.3" fill="#1f4e79" text-anchor="end">山摺 ${i + 1}</text>`).join('');
  const land = `${face1}${face2}${face3}${tab}${folds}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${P.w}mm" height="${P.h}mm" viewBox="0 0 ${W} ${H}" class="dieline">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <defs><pattern id="gluehatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="#e0d6c2" stroke-width="0.8"/></pattern></defs>
  <g transform="translate(${W} 0) rotate(90)">${land}</g>
</svg>`;
}
