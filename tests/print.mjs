import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const U = 'http://localhost:8080/';
await p.goto(U); await p.waitForSelector('html[data-ready]');
await p.click('.hero [data-act=loadDemo]'); await p.click('.modal .btn:last-child'); await p.waitForFunction(() => location.hash === '#m1'); await p.waitForTimeout(1500);
await p.evaluate(() => { const s = window.__p2s.S.state; s.share.songUrl = 'https://suno.com/s/ExampleOnlyTest'; s.share.resultUrl = 'https://drive.google.com/file/d/EXAMPLE/view'; });
await p.goto(U + '#m8'); await p.waitForTimeout(800);
await p.evaluate(() => { window.print = () => {}; });
const out = {};
for (const [act, name] of [['printDisplay', 'display'], ['printFull', 'full'], ['printStand', 'stand'], ['printPrism', 'prism'], ['printPrismB4', 'prismB4']]) {
  await p.evaluate((a) => window.__p2s.ACT[a](), act); await p.waitForTimeout(1700);
  const ov = await p.evaluate(() => { const s = document.querySelector('#print-root .sheet'); if (!s) return null; const kids = [...s.children]; const bottom = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom)); return { sheetBottom: s.getBoundingClientRect().bottom, contentBottom: bottom, over: [...s.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflow !== 'visible').length }; });
  await p.evaluate(() => document.body.classList.add('printing'));
  await p.emulateMedia({ media: 'print' });
  const pdf = `/tmp/out_${name}.pdf`;
  await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  const pages = (fs.readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  out[name] = { pages, ov };
  await p.evaluate(() => document.body.classList.remove('printing'));
}
console.log(JSON.stringify({ out, errs }, null, 1));
await b.close();
