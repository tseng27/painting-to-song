// 直接下載 PDF：精華版 1 頁、完整版多頁、頁首有班級座號姓名、可隱藏個資、空白狀態也能下載
import { chromium } from 'playwright';
import fs from 'fs';
import { execFileSync } from 'child_process';
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const U = 'http://localhost:8080/';
const res = [];
const check = (name, ok, info = '') => res.push({ name, ok: !!ok, info });
const pdfText = (f) => execFileSync('pdftotext', ['-layout', f, '-']).toString();
const pages = (f) => +execFileSync('pdfinfo', [f]).toString().match(/Pages:\s+(\d+)/)[1];
async function dl(sel) {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]);
  const f = '/tmp/' + d.suggestedFilename(); await d.saveAs(f); return { f, name: d.suggestedFilename() };
}
await p.goto(U); await p.waitForSelector('html[data-ready]');
// 空白狀態
await p.goto(U + '#m8'); await p.waitForTimeout(600);
check('空白狀態提醒填寫班級座號姓名', await p.locator('#finish .warn').count());
let r = await dl('#finish [data-act=pdfSummary]');
check('空白狀態可下載精華版 PDF（1 頁）', pages(r.f) === 1, r.name);
// 載入範本
await p.goto(U);
await p.click('.hero [data-act=loadDemo]'); await p.click('.modal .btn:last-child'); await p.waitForFunction(() => location.hash === '#m1'); await p.waitForTimeout(1500);
await p.goto(U + '#m8'); await p.waitForTimeout(800);
check('完成卡顯示班級座號姓名', /高一1班.*00.*示範學生/.test(await p.locator('#finish .finwho').innerText()));
r = await dl('#finish [data-act=pdfSummary]');
fs.copyFileSync(r.f, '/tmp/dl_summary.pdf');
check('精華版 PDF 為 1 頁 A4', pages(r.f) === 1 && /595\.\d* x 841/.test(execFileSync('pdfinfo', [r.f]).toString()), r.name);
const s1 = await p.evaluate(() => window.__p2s.lastPDF);
check('檔名含班級座號姓名', /高一1班.*00號.*示範學生/.test(s1.name), s1.name);
r = await dl('#finish [data-act=pdfFull]');
fs.copyFileSync(r.f, '/tmp/dl_full.pdf');
const nFull = pages(r.f);
check('完整版 PDF 多頁', nFull >= 4, `${nFull} 頁，${r.name}`);
// 隱藏個資
await p.check('[data-bind="share.hidePersonal"]'); await p.waitForTimeout(400);
check('勾選後完成卡改顯示署名', /署名 晨光/.test(await p.locator('#finish .finwho').innerText()));
r = await dl('#finish [data-act=pdfSummary]');
fs.copyFileSync(r.f, '/tmp/dl_summary_pub.pdf');
const s2 = await p.evaluate(() => window.__p2s.lastPDF.name);
check('公開版檔名不含姓名', !/示範學生/.test(s2), s2);
await p.uncheck('[data-bind="share.hidePersonal"]');
// 預覽視窗的下載按鈕
await p.click('[data-act=previewSummary]'); await p.waitForSelector('.modal');
r = await dl('.modal button:has-text("下載 PDF")');
check('預覽視窗可直接下載 PDF', pages(r.f) === 1);
await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
check('手機寬度完成卡不溢出', !ov);
check('沒有 JS 錯誤', !errs.length, errs.join(' | '));
console.log(JSON.stringify({ res, s1 }, null, 1));
console.log(res.filter((x) => x.ok).length + '/' + res.length + ' pass');
await b.close();
