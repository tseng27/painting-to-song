// 產生教師示範組：A4 精華版、A4 完整版、B4 三角柱（含國美館原作圖與教師提供的 AI 示範圖）
// 用法：node tests/sample-set.mjs <原作圖片> <手繪圖片> <輸出資料夾>（圖片不放進 repo）
import { chromium } from 'playwright';
import fs from 'fs';
const [art, drawing, outDir] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const U = 'http://localhost:8080/';
await p.goto(U); await p.waitForSelector('html[data-ready]');
await p.click('.hero [data-act=loadDemo]'); await p.click('.modal .btn:last-child'); await p.waitForTimeout(3000);
if (art) { await p.goto(U + '#m1'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=artwork]', art); await p.waitForTimeout(2500); }
if (drawing) { await p.goto(U + '#m7'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=drawingOriginal]', drawing); await p.waitForTimeout(2500); }
await p.evaluate(() => { const s = window.__p2s.S.state; s.basic.imageSource = '美術館／典藏單位網站'; s.reflect.ai.push({ tool: 'AI 繪圖（示範用）', help: '教師示範：依歌詞生成寫意風格示意圖，代替學生手繪作品', mine: '學生實作時請上傳自己的手繪作品' }); });
await p.goto(U + '#m8'); await p.waitForTimeout(1000);
for (const [sel, name] of [['#finish [data-act=pdfSummary]', '學習成果精華版_晨光金蓮範例.pdf'], ['#finish [data-act=pdfFull]', '完整學習歷程_晨光金蓮範例.pdf']]) {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click(sel)]);
  await d.saveAs(`${outDir}/${name}`);
}
await p.evaluate(() => { window.print = () => {}; });
await p.evaluate(() => window.__p2s.ACT.printPrismB4()); await p.waitForTimeout(2500);
await p.evaluate(() => document.body.classList.add('printing'));
await p.emulateMedia({ media: 'print' });
await p.pdf({ path: `${outDir}/B4直立三角柱展架_晨光金蓮範例.pdf`, preferCSSPageSize: true, printBackground: true });
console.log(JSON.stringify({ errs }));
await b.close();
