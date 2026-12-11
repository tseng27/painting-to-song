import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const out = []; const errs = [];
for (const [w, h] of [[1280, 800], [800, 1280], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8080/'); await p.waitForSelector('html[data-ready]');
  await p.goto('http://localhost:8080/#m1'); await p.waitForTimeout(300);
  await p.fill('#f-basic-artist', '我的藝術家'); await p.waitForTimeout(500);
  await p.click('.guidebtn'); await p.waitForTimeout(600);
  const modalOk = await p.$eval('.modal', (m) => m.textContent.includes('操作步驟') && m.textContent.includes('範本'));
  const imgOk = await p.$eval('.modal img[data-guideimg]', (i) => i.naturalWidth > 0).catch(() => false);
  await p.click('.modal .btn.ghost'); await p.waitForTimeout(400);
  const onGuide = await p.evaluate(() => location.hash === '#guide');
  const secs = await p.$$eval('.gsec', (s) => s.length);
  const exFilled = await p.$$eval('.gex-body', (e) => e.every((x) => x.textContent.trim().length > 20));
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.screenshot({ path: `/tmp/guide_${w}.png`, fullPage: true });
  await p.reload(); await p.waitForSelector('html[data-ready]');
  const kept = await p.evaluate(() => window.__p2s.S.state.basic.artist);
  out.push({ vp: `${w}x${h}`, modalOk, imgOk, onGuide, secs, exFilled, overflow: ov, studentDataKept: kept === '我的藝術家' });
  if (w === 1280) {
    await p.evaluate(() => { window.print = () => {}; }); await p.evaluate(() => window.__p2s.ACT.printGuide()); await p.waitForTimeout(1500);
    await p.evaluate(() => document.body.classList.add('printing')); await p.emulateMedia({ media: 'print' });
    await p.pdf({ path: '/tmp/guide.pdf', preferCSSPageSize: true, printBackground: true });
  }
  await ctx.close();
}
console.log(JSON.stringify({ out, errs }, null, 1)); await b.close();
