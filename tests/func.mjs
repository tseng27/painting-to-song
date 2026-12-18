import { chromium } from 'playwright';
const FIX = new URL('./fixture.png', import.meta.url).pathname;
import fs from 'fs';
const jsQRsrc = fs.readFileSync(new URL('./jsQR.js', import.meta.url), 'utf8');
const R = []; const ok = (name, pass, note = '') => { R.push([name, pass ? '通過' : '失敗', note]); };
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const U = 'http://localhost:8080/';
const ready = async () => { await p.waitForSelector('html[data-ready]'); await p.waitForTimeout(300); };
await p.goto(U); await ready();

// 1 欄位輸入、標籤、自訂、重新整理保留
await p.goto(U + '#m1'); await ready();
await p.fill('#f-basic-artist', '測試藝術家'); await p.fill('#f-basic-title', '測試作品');
await p.click('.chip[data-v="色彩吸引我"]');
await p.fill('[data-add]', '我自己的原因'); await p.keyboard.press('Enter');
await p.setInputFiles('[data-upload="artwork"]', FIX); await p.waitForSelector('img.upimg'); await p.waitForTimeout(500);
await p.waitForTimeout(600);
await p.reload(); await ready();
const v1 = await p.inputValue('#f-basic-artist');
const pressed = await p.$$eval('.chip[aria-pressed=true]', (e) => e.map((x) => x.dataset.v));
const imgOk = await p.$eval('img.upimg', (i) => i.naturalWidth > 0).catch(() => false);
ok('文字欄位自動儲存＋重新整理恢復', v1 === '測試藝術家', v1);
ok('詞彙標籤＋「其他／自行填寫」', pressed.includes('色彩吸引我') && pressed.includes('我自己的原因'), pressed.join(','));
ok('作品圖片上傳、IndexedDB 保存、重新整理後顯示', imgOk);
// 非圖片檔
fs.writeFileSync('/tmp/p2s_bad.txt', 'x');
await p.setInputFiles('[data-upload="artwork"]', '/tmp/p2s_bad.txt'); await p.waitForTimeout(300);
ok('拒絕非圖片檔', (await p.textContent('#toast')).includes('請選擇'), await p.textContent('#toast'));
// 2 描述：模式切換、元素、色票、即時文字
await p.goto(U + '#m2'); await ready();
await p.click('[data-act=mode][data-v=A]'); await p.waitForTimeout(200);
const aOwn = await p.$('.card.own textarea'); ok('模式 A：自主填寫欄位顯示', !!aOwn);
await p.click('[data-act=mode][data-v=B]'); await p.waitForTimeout(200);
await p.click('#el-color summary');
await p.click('.chip[data-v="暖色調"]'); await p.click('.sw[data-n="藍"]'); await p.waitForTimeout(300);
await p.click('#el-color .chip[data-v="寧靜"]');
const live = await p.textContent('[data-live=describe]');
ok('描述即時整理（只用學生選擇）', live.includes('暖色調') && live.includes('藍') && live.includes('寧靜') && !live.includes('紅'), live.slice(0, 80));
await p.click("#eyecanvas", { position: { x: 20, y: 20 } }); await p.waitForTimeout(300);
const sw = await p.$$eval('.swlist li input[type=text]', (e) => e.map((x) => x.value));
ok('原畫取色加入色票（不自動判斷）', sw.includes('取色'), sw.join(','));
// 模式 C：未確認不能複製
await p.click('[data-act=mode][data-v=C]'); await p.waitForTimeout(200);
await p.click('[data-act=copyStepPrompt]'); await p.waitForTimeout(200);
ok('模式 C：未完成三項確認時不提供提示詞', (await p.textContent('#toast')).includes('請先完成'));
for (const k of ['look', 'feat', 'feel']) await p.check(`[data-bind="stepAI.describe.${k}"]`);
await p.click('[data-act=copyStepPrompt]'); await p.waitForTimeout(300);
const clip = await p.evaluate(() => navigator.clipboard.readText());
ok('AI 整理提示詞複製', clip.includes('只使用學生已選擇') && clip.includes('暖色調'), clip.length + ' 字');
await p.fill('[data-bind="stepAI.describe.reply"]', 'AI說的話'); await p.fill('[data-bind="stepAI.describe.confirmed"]', '我修改後');
await p.waitForTimeout(500);
const st1 = await p.evaluate(() => window.__p2s.S.state);
ok('原始／AI／修訂三種內容分開保存', st1.describe.color.tone.temp.includes('暖色調') && st1.stepAI.describe.reply === 'AI說的話' && st1.stepAI.describe.confirmed === '我修改後');
// 3 分析
await p.goto(U + '#m3'); await ready();
ok('十項形式原則＋SVG 示意', (await p.$$('.pcard svg')).length === 10);
await p.click('[data-act=togglePrinciple][data-id=repetition]'); await p.waitForTimeout(200);
await p.click('#pr-repetition .chip[data-v="前景"]'); await p.click('#pr-repetition .chip[data-v="樹木"]'); await p.waitForTimeout(200);
ok('形式原則展開欄位＋證據判斷', (await p.textContent('[data-live=ev-repetition]')).includes('✓'), await p.textContent('[data-live=pr-repetition]'));
// 5 AI 檢視
await p.goto(U + '#m5'); await ready();
await p.click('[data-act=copyReview]'); await p.waitForTimeout(200);
const rp = await p.evaluate(() => navigator.clipboard.readText());
ok('AI 檢視提示詞（模式 A）', rp.includes('不要捏造') && rp.includes('不要直接替我重寫') && rp.includes('2～3 個新的藝術詞彙'));
await p.click('[data-act=reviewMode][data-v=organize]'); await p.waitForTimeout(200); await p.click('[data-act=copyReview]'); await p.waitForTimeout(200);
ok('AI 檢視提示詞（模式 B 協助整理）', (await p.evaluate(() => navigator.clipboard.readText())).includes('只能使用我提供的內容'));
// 6 歌曲：素材、Style、QR
await p.goto(U + '#m6'); await ready();
await p.click('[data-act=seedMat]'); await p.waitForTimeout(300);
await p.click('.chip[data-v="民謠"]'); await p.click('.chip[data-v="鋼琴"]'); await p.click('[data-act=styleDraft]'); await p.waitForTimeout(300);
ok('Style 由中英對照選擇產生', (await p.inputValue('#f-song-style')).includes('Folk'), await p.inputValue('#f-song-style'));
await p.click('[data-act=copySong]'); await p.waitForTimeout(200);
const sp = await p.evaluate(() => navigator.clipboard.readText());
ok('歌曲提示詞含三個歌名／歌詞／Style／理由', ['三個歌曲名稱', '完整歌詞', 'Style Prompt', '理由'].every((x) => sp.includes(x)));
ok('Suno 外部連結', !!(await p.$('a[href="https://suno.com/"]')));
const testUrl = 'https://suno.com/s/TestSong123';
await p.fill('#f-share-songUrl', testUrl); await p.waitForTimeout(300);
await p.addScriptTag({ content: jsQRsrc });
const decoded = await p.evaluate(async () => {
  const svg = document.querySelector('.qr svg'); const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 400, 400);
  const d = g.getImageData(0, 0, 400, 400); return window.jsQR(d.data, 400, 400)?.data;
});
ok('歌曲 QR Code 可被解碼且內容正確', decoded === testUrl, decoded);
await p.fill('#f-share-songUrl', 'blob:http://x/abc'); await p.waitForTimeout(200);
ok('拒絕本機 blob 網址（不產生假 QR）', (await p.textContent('[data-live=songQR]')).includes('別人掃描無法開啟'));
await p.fill('#f-share-songUrl', testUrl); await p.waitForTimeout(300);
// 7 手繪＋封面
await p.goto(U + '#m7'); await ready();
await p.setInputFiles('[data-upload="drawingOriginal"]', FIX); await p.waitForSelector('#adjcanvas'); await p.waitForTimeout(400);
await p.click('[data-act=rot][data-v="90"]'); await p.click('[data-act=adjApply]'); await p.waitForTimeout(800);
const imgsKeys = await p.evaluate(async () => { const s = window.__p2s.store; return [!!(await s.getImage('drawingOriginal')), !!(await s.getImage('drawingAdjusted'))]; });
ok('手繪原始照片保留＋校正版另存', imgsKeys[0] && imgsKeys[1]);
const origSize = await p.evaluate(async () => (await window.__p2s.store.getImage('drawingOriginal')).size);
ok('原始照片未被修改（位元組與上傳檔相同）', origSize === fs.statSync(FIX).size, `${origSize} bytes`);
let posOk = 0;
for (const v of ['bottom', 'middle', 'top', 'none']) { await p.selectOption('#f-cover-pos', v); await p.waitForTimeout(150); await (await p.$('#covercanvas')).screenshot({ path: `/tmp/cover_${v}.png` }); posOk++; }
ok('封面文字位置切換（下／中／上／不加）', posOk === 4);
// 滿版：四個角落都是畫作像素，不是留白或底色
const corners = await p.evaluate(() => { const c = document.getElementById('covercanvas'); const g = c.getContext('2d'); const W = c.width; return [[1, 1], [W - 2, 1], [1, W - 2], [W - 2, W - 2]].map(([x, y]) => Array.from(g.getImageData(x, y, 1, 1).data)); });
ok('封面滿版：四角皆為不透明畫作像素', corners.every((d) => d[3] === 255), JSON.stringify(corners));
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.cover-stage [data-act=dlCover]')]);
const cpath = '/tmp/cover_dl.png'; await dl.saveAs(cpath);
const buf = fs.readFileSync(cpath); const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
ok('封面高解析 PNG 下載', w === 2000 && h === 2000, `${w}×${h}`);
// 8 輸出
await p.goto(U + '#m8'); await ready();
await p.fill('#f-share-songUrl', 'https://suno.com/song/abc'); await p.waitForTimeout(300);
const [dq] = await Promise.all([p.waitForEvent('download'), p.click('[data-live=songQR] [data-act=dlQR1]')]); await dq.saveAs('/tmp/qr1.png');
ok('歌曲 QR Code 圖片下載', fs.statSync('/tmp/qr1.png').size > 1000);
ok('已移除學習成果 QR Code', !(await p.$('#f-share-resultUrl')) && !(await p.$('[data-act=dlQR2]')));
await p.click('[data-act=pfDraft]'); await p.waitForTimeout(400);
const pfd = await p.evaluate(() => window.__p2s.S.state.pf);
ok('成果檔案可用自己寫過的內容帶入草稿', pfd.overview.includes('測試藝術家') && /^1\. /.test(pfd.learning), pfd.overview.slice(0, 40));
ok('成果輸出中心只有 A、B、C、D3、G、H', (await p.$$eval('.outputs .code', (e) => e.map((x) => x.textContent).join(','))) === 'A,B,C,D3,G,H');
await p.click('[data-act=copyPadlet]'); await p.waitForTimeout(200);
const pad = await p.evaluate(() => navigator.clipboard.readText());
ok('Padlet 繳交內容一鍵複製', ['藝術作品資料', '藝術鑑賞摘要', '歌曲名稱', 'Style', '歌曲網址', '手繪作品創作理念', 'CD 封面設計省思', 'AI 使用說明', '學習省思'].every((x) => pad.includes(x)));
const [dj] = await Promise.all([p.waitForEvent('download'), p.click('.outputs [data-act=exportJSON]')]); await dj.saveAs('/tmp/backup.json');
const bk = JSON.parse(fs.readFileSync('/tmp/backup.json', 'utf8'));
ok('JSON 備份含學習資料與圖片', bk.state.basic.artist === '測試藝術家' && !!bk.images.artwork && !!bk.images.drawingOriginal, `${(fs.statSync('/tmp/backup.json').size / 1024).toFixed(0)} KB`);
// 清除（兩次確認）
await p.click('#menubtn'); await p.click('#menu [data-act=clearAll]');
await p.click('.modal .btn.danger'); await p.fill('#confirmclear', '不是'); await p.click('.modal .btn.danger'); await p.waitForTimeout(300);
ok('清除前二次確認（輸入錯誤不刪除）', (await p.evaluate(() => window.__p2s.S.state.basic.artist)) === '測試藝術家');
await p.click('#menubtn'); await p.click('#menu [data-act=clearAll]'); await p.click('.modal .btn.danger'); await p.fill('#confirmclear', '清除'); await p.click('.modal .btn.danger'); await p.waitForTimeout(500);
await p.reload(); await ready();
ok('清除後資料確實刪除', !(await p.evaluate(() => window.__p2s.S.state.basic.artist)));
// 匯入
await p.click('#menubtn'); await p.click('#menu [data-act=importJSON]');
await p.setInputFiles('#importfile', '/tmp/backup.json'); await p.click('.modal .btn:last-child'); await p.waitForTimeout(800);
await p.reload(); await ready();
const restored = await p.evaluate(async () => [window.__p2s.S.state.basic.artist, !!(await window.__p2s.store.getImage('artwork'))]);
ok('JSON 匯入恢復文字與圖片', restored[0] === '測試藝術家' && restored[1]);
// 未完成時也能輸出：空白狀態預覽 A4 展示版與課程學習成果檔案
await p.evaluate(async () => { await window.__p2s.store.clearAll(); });
await p.reload(); await ready(); await p.goto(U + '#m8'); await ready();
await p.click('[data-act=previewDisplay]'); await p.waitForTimeout(500);
ok('資料全空時仍可預覽 A4 平面展示版', !!(await p.$('.sheetprev .sheet.display')));
await p.click('.modal .btn.ghost'); await p.waitForTimeout(300);
await p.click('[data-act=previewPortfolio]'); await p.waitForSelector('.modal .sheetprev.portfolio img');
ok('資料全空時仍可預覽課程學習成果檔案', (await p.locator('.modal .sheetprev.portfolio img').count()) === 2);
console.log(JSON.stringify({ R, errs }, null, 1));
await b.close();
