// 一台平板多位學生：新增、切換、密碼、刪除，彼此資料不互相覆蓋
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 1100, height: 850 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const U = 'http://localhost:8080/', res = [];
const ok = (n, v, i = '') => res.push({ n, ok: !!v, i });
const ready = () => p.waitForSelector('html[data-ready]');
await p.goto(U); await ready();
await p.evaluate(async () => { await window.__p2s.store.clearAll(); localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await ready();
// 學生 A
await p.goto(U + '#m1'); await p.waitForTimeout(600);
await p.selectOption('#f-basic-className', '高一6班'); await p.fill('#f-basic-seat', '11'); await p.fill('#f-basic-name', '學生甲'); await p.waitForTimeout(800);
ok('按鈕顯示目前學生', /高一6班 11號 學生甲/.test(await p.locator('#profbtn').innerText()));
// 新增學生 B（設密碼 1234）
await p.click('#profbtn'); await p.click('.modal .btn:has-text("新增學生")');
await p.fill('#newpin', '1234'); await Promise.all([p.waitForNavigation(), p.click('.modal .btn:has-text("開始")')]); await ready();
ok('新增學生後是空白資料', await p.evaluate(() => !window.__p2s.S.state.basic.name));
await p.goto(U + '#m1'); await p.waitForTimeout(600);
await p.selectOption('#f-basic-className', '高一6班'); await p.fill('#f-basic-seat', '12'); await p.fill('#f-basic-name', '學生乙'); await p.waitForTimeout(800);
// 切回 A
await p.click('#profbtn'); await p.waitForSelector('.prof-row');
ok('清單列出兩位學生', (await p.locator('.prof-row').count()) === 2);
await Promise.all([p.waitForNavigation(), p.click('.prof-row:has-text("學生甲") [data-v^=open]')]); await ready();
ok('切回學生甲，資料還在', await p.evaluate(() => window.__p2s.S.state.basic.name === '學生甲'));
// 切到 B 需要密碼
await p.click('#profbtn'); await p.click('.prof-row:has-text("學生乙") [data-v^=open]');
await p.fill('#pinin', '0000'); await p.click('.modal .btn:has-text("開啟")'); await p.waitForTimeout(400);
ok('密碼錯誤打不開', await p.evaluate(() => window.__p2s.S.state.basic.name === '學生甲'));
await p.click('#profbtn'); await p.click('.prof-row:has-text("學生乙") [data-v^=open]');
await p.fill('#pinin', '1234'); await Promise.all([p.waitForNavigation(), p.click('.modal .btn:has-text("開啟")')]); await ready();
ok('密碼正確開啟學生乙', await p.evaluate(() => window.__p2s.S.state.basic.name === '學生乙'));
// 新分頁重新開啟（新 session）要密碼
const p2 = await p.context().newPage(); p2.on('pageerror', (e) => errs.push(e.message));
await p2.goto(U); await p2.waitForSelector('#pinin');
ok('有密碼的學生，新開網頁要先輸入密碼', true);
await p2.fill('#pinin', '1234'); await p2.click('.modal .btn:has-text("開啟")'); await p2.waitForSelector('html[data-ready]');
ok('輸入密碼後載入', await p2.evaluate(() => window.__p2s.S.state.basic.name === '學生乙'));
await p2.close();
// 刪除學生甲
await p.click('#profbtn'); await p.click('.prof-row:has-text("學生甲") [data-v^=del]');
await p.fill('#confirmdel', '刪除'); await p.click('.modal .btn.danger'); await p.waitForSelector('.prof-row');
ok('刪除後只剩學生乙', (await p.locator('.prof-row').count()) === 1 && /學生乙/.test(await p.locator('.prof-list').innerText()));
ok('沒有 JS 錯誤', !errs.length, errs.join(' | '));
console.log(JSON.stringify(res, null, 1)); console.log(res.filter((x) => x.ok).length + '/' + res.length + ' pass');
await b.close();
