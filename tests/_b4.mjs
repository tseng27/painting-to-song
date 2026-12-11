import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8080/'); await p.waitForSelector('html[data-ready]');
await p.click('.hero [data-act=loadDemo]'); await p.click('.modal .btn:last-child'); await p.waitForTimeout(3000);
const img = process.argv[2];
if (img) { await p.goto('http://localhost:8080/#m1'); await p.waitForTimeout(800); await p.setInputFiles('[data-upload=artwork]', img); await p.waitForTimeout(2500); }
await p.evaluate(() => { const s = window.__p2s.S.state; s.song.title = '晨光金蓮'; s.share.songUrl = 'https://suno.com/song/0e437cb9-6422-423d-98dc-26bb0d128515'; });
await p.goto('http://localhost:8080/#m8'); await p.waitForTimeout(800);
await p.evaluate(() => { window.print = () => {}; });
await p.evaluate(() => window.__p2s.ACT.printPrismB4()); await p.waitForTimeout(2500);
await p.evaluate(() => document.body.classList.add('printing'));
await p.emulateMedia({ media: 'print' });
await p.pdf({ path: '/tmp/B4_jinlian.pdf', preferCSSPageSize: true, printBackground: true });
console.log(errs);
await b.close();
