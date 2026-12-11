// 產生教師示範組：A4 平面展示版、課程學習成果檔案（學校格式）、B4 三角柱（含國美館原作圖與教師提供的 AI 示範圖）
// 用法：node tests/sample-set.mjs <原作圖片> <手繪圖片> <輸出資料夾> [CD 封面圖]（圖片不放進 repo）
import { chromium } from 'playwright';
import fs from 'fs';
import { execFileSync } from 'child_process';
const [art, drawing, outDir, coverImg] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const U = 'http://localhost:8080/';
await p.goto(U); await p.waitForSelector('html[data-ready]');
await p.click('.hero [data-act=loadDemo]'); await p.click('.modal .btn:last-child'); await p.waitForTimeout(3000);
if (art) { await p.goto(U + '#m1'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=artwork]', art); await p.waitForTimeout(2500); }
if (drawing) { await p.goto(U + '#m7'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=drawingOriginal]', drawing); await p.waitForTimeout(2500); }
if (coverImg) { await p.goto(U + '#m7'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=coverCustom]', coverImg); await p.waitForTimeout(2500); }
await p.evaluate(() => { const s = window.__p2s.S.state; s.basic.imageSource = '美術館／典藏單位網站'; s.reflect.ai.push({ tool: 'AI 繪圖（示範用）', help: '教師示範：依歌詞生成蠟筆風格示意圖與 CD 封面，代替學生作品', mine: '學生實作時請上傳自己的手繪作品' }); s.song.title = '破曉蓮池畔'; s.drawing.concept = '我用蠟筆一層層疊色，以橘黃色的旋轉筆觸畫出破曉的太陽，用青綠和藍紫的斜向筆觸畫出交疊的荷葉與水波，粉紅色的荷花在晨光中綻放，呼應歌詞「金色的晨光灑落心田」。'; s.cover.why = '封面直接用蠟筆畫作滿版呈現，標題放在上方晨光處，讓畫面的色彩和筆觸成為主角。'; s.cover.echo = '溫暖明亮的色彩和蠟筆的手感，呼應 Bossa Nova 輕鬆溫暖的節奏。';
  Object.assign(s.pf, {
    overview: '在美術課「從畫到歌，再從歌到畫」單元，我用描述、分析、詮釋、判斷四個步驟鑑賞林玉山〈蓮池〉，再把畫面的金色調和荷花從含苞到凋零的變化轉譯成歌曲，最後聽著自己的歌，用蠟筆畫出〈破曉蓮池畔〉，並設計成 CD 封面，做成 B4 立體展架。',
    learning: '1. 選擇作品：我選了〈蓮池〉，因為整片金色的池水很安靜，荷花從含苞到凋零都在同一個畫面裡。\n2. 藝術鑑賞：用形式元素與形式原則觀察，發現藝術家用一致的金色調統一畫面，再用白鷺鷥的白色製造焦點。\n3. 從畫到歌：把金色轉成溫暖的鋼琴、把荷花的漸變轉成慢慢升起的旋律，用 ChatGPT 整理歌詞初稿，我改寫副歌後用 Suno 生成，從兩個版本中選了第二版。\n4. 從歌到畫：聽歌後不臨摹原畫，改用蠟筆一層層疊色，用橘黃色旋轉筆觸畫破曉的太陽，表現「金色的晨光灑落心田」。\n5. CD 封面與展架：讓蠟筆畫作滿版成為封面，再做成 B4 直立三角柱展架。',
    p4: '自選照片', c4: 'B4 直立三角柱展架完成稿（列印前預覽）', c2: '聽歌後完成的蠟筆畫〈破曉蓮池畔〉（教師示範圖）',
  }); });
await p.goto(U + '#m8'); await p.waitForTimeout(1000);
await p.evaluate(() => { window.print = () => {}; });
await p.evaluate(() => window.__p2s.ACT.printPrismB4()); await p.waitForTimeout(2500);
await p.evaluate(() => document.body.classList.add('printing'));
await p.emulateMedia({ media: 'print' });
const b4 = `${outDir}/B4直立三角柱展架_破曉蓮池畔範例.pdf`;
await p.pdf({ path: b4, preferCSSPageSize: true, printBackground: true });
await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => document.body.classList.remove('printing'));
// 佐證照片 4：B4 展架完成稿（由剛產生的 PDF 轉成圖片）
execFileSync('pdftoppm', ['-r', '50', '-png', '-singlefile', b4, '/tmp/b4_evidence']);
await p.goto(U + '#m8'); await p.waitForTimeout(1000);
await p.setInputFiles('[data-upload=evidence]', '/tmp/b4_evidence.png'); await p.waitForTimeout(2500);
await p.evaluate(() => { const s = window.__p2s.S.state; s.pf.p4 = '自選照片'; s.pf.c4 = 'B4 直立三角柱展架完成稿（列印前預覽）'; });
await p.goto(U + '#m8'); await p.waitForTimeout(1000);
for (const [sel, name] of [['#finish [data-act=pdfDisplay]', 'A4平面展示版_破曉蓮池畔範例.pdf'], ['#finish [data-act=pdfPortfolio]', '課程學習成果檔案_破曉蓮池畔範例.pdf']]) {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click(sel)]);
  await d.saveAs(`${outDir}/${name}`);
}
console.log(JSON.stringify(await p.evaluate(() => window.__p2s.lastPDF)));
console.log(JSON.stringify({ errs }));
await b.close();
