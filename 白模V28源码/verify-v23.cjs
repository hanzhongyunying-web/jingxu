const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require('./test-driver.cjs');

const version = process.env.JX_VERIFY_BASELINE || '2.8';
const url = pathToFileURL(path.resolve(__dirname, '../JX-Platform-' + (version==='2.8'?'Demo':'Blank') + '-V' + version + '.html')).href+'?blank=1';
const edge = process.env.JX_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const button = (p, action) => p.locator('[data-action="' + action + '"]:visible').first();
const click = (p, action) => button(p, action).click();
const sheet = (p, action) => p.locator('#dialog [data-action="' + action + '"]').first().click();
const heading = (p, name) => p.waitForFunction(label => document.querySelector('#dialog[open] h2')?.textContent === label, name, {timeout:3000});
const closed = p => p.locator('#dialog').waitFor({state:'hidden'});
async function enter(p, tier, role) {
 await p.goto(url + '#/login/' + tier + '/' + role);
 await click(p, 'enter:' + tier + ':' + role);
}
async function smallTools(p) {
 await enter(p, 'b', 'sales-rep');
 await click(p, 'assistant');
 await sheet(p, 'alerts');
 await heading(p, '到期提醒');
 await p.keyboard.press('Escape');
 await heading(p, 'AI 助手');
 await p.goForward();
 await heading(p, '到期提醒');
 await p.goBack();
 await heading(p, 'AI 助手');
 await sheet(p, 'close');
 await closed(p);
 await click(p, 'quick-create');
 await sheet(p, 'new:inquiries');
 await p.locator('#fld-title').fill('暂存内容验收');
 await p.keyboard.press('Control+k');
 await heading(p, '全局搜索');
 await p.locator('#global-q').fill('询盘');
 await p.keyboard.press('Escape');
 await heading(p, '新建记录');
 assert.equal(await p.locator('#fld-title').inputValue(), '暂存内容验收');
 p.once('dialog', d => d.dismiss());
 await sheet(p, 'close');
 await heading(p, '新建记录');
 p.once('dialog', d => d.accept());
 await p.goBack();
 await heading(p, '快捷新建');
 await sheet(p, 'close');
 await closed(p);
 console.log('小功能层级、浏览器前后退及表单保护通过');
}
async function navigation(p) {
 await enter(p, 'b', 'sales-rep');
 await click(p, 'nav:inquiries');
 await p.locator('#ledger-q').fill('记录位置');
 await p.keyboard.press('Control+k');
 await sheet(p, 'nav:quotes');
 await p.locator('#ledger-q').waitFor();
 assert.equal(await p.locator('.work-tab.is-current').innerText().then(t=>t.trim()), '智能报价');
 await click(p, 'work-tab:inquiries');
 assert.equal(await p.locator('#ledger-q').inputValue(), '记录位置');
 await click(p, 'switch-workspace');
 await sheet(p, 'switch-tier:c');
 await p.locator('#ledger-q').waitFor();
 assert.match(p.url(), /work\/c\/sales-rep\/inquiries/);
 assert.equal(await p.locator('#ledger-q').inputValue(), '记录位置');
 await click(p, 'switch-workspace');
 await sheet(p, 'switch-role:test-lead');
 await p.waitForFunction(expected=>location.hash===expected,'#/work/c/test-lead/home');
 await p.goBack();
 await p.waitForFunction(expected=>location.hash===expected,'#/work/c/sales-rep/inquiries');
 assert.equal(await p.locator('#ledger-q').inputValue(), '记录位置');
 await click(p, 'switch-workspace');
 await sheet(p, 'switch-login:c:sales-rep');
 await p.waitForFunction(expected=>location.hash===expected,'#/login/c/sales-rep');
 console.log('多标签、快速切版与换岗、返回原位置通过');
}
async function brand(p) {
 await p.goto(url);
 await p.locator('#brand-intro[open]').waitFor();
 await p.keyboard.press('Enter');
 await p.locator('#brand-intro').waitFor({state:'hidden'});
 assert.ok(await p.locator('#portal .brand .jx-mark').count());
 await p.reload();
 assert.equal(await p.locator('#brand-intro[open]').count(),0);
 await click(p, 'brand-replay');
 await p.locator('#brand-intro[open]').waitFor();
 await p.keyboard.press('Escape');
 await p.locator('#brand-intro').waitFor({state:'hidden'});
 await p.emulateMedia({reducedMotion:'reduce'});
 await click(p, 'brand-replay');
 assert.ok(await p.locator('#brand-intro.is-still[open]').count());
 await click(p, 'brand-skip');
 console.log('品牌开场、跳过、重播和减少动态效果通过');
}
(async () => {
 const browser = await chromium.launch({executablePath:edge, headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try {
  for (const test of [smallTools,navigation,brand]) {
   if (process.argv[2] && test.name !== process.argv[2]) continue;
   const context = await browser.newContext({viewport:{width:1440,height:960},offline:true,reducedMotion:'reduce'});
   const page = await context.newPage();
   page.setDefaultTimeout(7500);
   if (test === brand) await page.emulateMedia({reducedMotion:'no-preference'});
   const errors = [], remote = [];
   page.on('pageerror', error => errors.push(error.message));
   page.on('request', request => { if (request.url().startsWith('http')) remote.push(request.url()); });
   try {await test(page);} catch(error) {console.log(page.url(),errors);throw error;}
   assert.deepEqual(errors,[]);
   assert.deepEqual(remote,[]);
   await context.close();
  }
 } finally {
  await browser.close();
 }
})().catch(error => { console.error(error); process.exitCode = 1; });
