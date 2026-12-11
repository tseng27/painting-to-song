import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const vp = process.argv[2] || '1280x800';
const [w,h] = vp.split('x').map(Number);
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w<900 });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
await p.waitForSelector('html[data-ready]');
await p.click('.hero [data-act=loadDemo]');
await p.click('.modal .btn:last-child');
await p.waitForFunction(() => location.hash === '#m1');
await p.waitForTimeout(800);
for (const r of ['home','m1','m2','m3','m4','m5','m6','m7','m8']) {
  await p.goto('http://localhost:8080/#'+r); await p.waitForTimeout(700);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (ov > 0) errs.push(`${r} horizontal overflow ${ov}px`);
  await p.screenshot({ path: `/tmp/s_${vp}_${r}.png`, fullPage: r!=='m2' });
}
console.log(errs.join('\n') || 'no errors');
await b.close();
