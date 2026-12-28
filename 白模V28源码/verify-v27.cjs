const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const entry=pathToFileURL(path.resolve(__dirname,process.env.JX_FILE||'../JX-Platform-Demo-V2.8.html')).href;
const edge=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const buttons=(p,action)=>p.locator('[data-action="'+action+'"]:visible');
const click=(p,action)=>buttons(p,action).first().click();
async function enter(p,version,role,suffix=''){
 await p.goto(entry+suffix+'#/login/'+version+'/'+role);
 await click(p,'enter:'+version+':'+role);
 await p.locator('#main h1').waitFor();
}
async function fits(p){
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:edge,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const context=await browser.newContext({offline:true,reducedMotion:'reduce',viewport:{width:1440,height:960}});
  const p=await context.newPage(),errors=[],network=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/i.test(r.url()))network.push(r.url())});
  await enter(p,'a','sales-lead');
  const imported=await p.evaluate(()=>({issue:demoImportIssue27,people:db.records.staff?.length,modules:Object.keys(db.records).length,flows:Object.keys(db.flows).length,persisted:!!localStorage.getItem(STORAGE_KEY)}));
  assert.deepEqual(imported,{issue:'',people:18,modules:41,flows:50,persisted:true});
  assert.match(await p.locator('.dept-kpis').innerText(),/¥/);
  const fullWidth=(await p.locator('#sidebar').boundingBox()).width;
  await click(p,'nav-collapse');
  await p.waitForFunction(()=>document.querySelector('#sidebar').offsetWidth===62);
  assert.ok(fullWidth>62);
  assert.equal(await p.locator('#sidebar [data-action="nav:supervisor"]').getAttribute('aria-label'),'主管看板');
  await click(p,'theme-toggle');
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  assert.notEqual(await p.locator('.dept-panel').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  assert.notEqual(await p.locator('.dept-kpi strong').first().evaluate(el=>getComputedStyle(el).color),'rgb(3, 94, 82)');
  const menu=p.locator('#dept-period-trigger');
  await menu.focus();await p.keyboard.press('ArrowDown');
  assert.match(await p.locator('.period-options27').innerText(),/\d{4}\.\d{2}\.\d{2}/);
  await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
  assert.match(await menu.innerText(),/本季度/);
  await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  assert.equal(await p.locator('html').getAttribute('data-nav'),'compact');
  assert.equal(await p.evaluate(()=>db.records.staff.length),18);

  await p.setViewportSize({width:390,height:844});
  await enter(p,'a','sales-lead');await fits(p);
  await click(p,'menu');
  assert.equal(await p.locator('body').evaluate(el=>el.classList.contains('menu-open')),true);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('body').evaluate(el=>el.classList.contains('menu-open')),false);
  await p.locator('#dept-period-trigger').click();await fits(p);
  const pop=await p.locator('#dept-period-choices').boundingBox();
  assert.ok(pop.x>=0&&pop.x+pop.width<=391);
  await p.keyboard.press('Escape');

  await p.setViewportSize({width:1280,height:800});
  await enter(p,'b','executive');await fits(p);
  await click(p,'board-filters');
  assert.equal(await p.locator('.board-period-cards27 button').count(),5);
  await p.locator('.board-period-cards27 button[value="custom"]').click();
  assert.equal(await p.locator('#fld-periodStart').isVisible(),true);
  await p.locator('.board-period-cards27 button[value="quarter"]').click();
  await p.locator('#board-filter-form button[type="submit"]').click();
  await p.waitForFunction(()=>boardPeriod==='quarter');
  await click(p,'directory');
  assert.match(await p.locator('#dialog').innerText(),/林若衡/);
  await p.keyboard.press('Escape');
  await click(p,'theme-toggle');
  assert.equal(await p.locator('html').getAttribute('data-theme'),'light');

  await enter(p,'c','executive');await fits(p);
  assert.ok(await p.locator('[data-action="home-globe"]:visible').count()||await p.locator('.board-map-stage:visible').count());
  await click(p,'board-filters');
  await p.locator('.board-period-cards27 button[value="all"]').click();
  await p.locator('#board-filter-form button[type="submit"]').click();
  await p.waitForFunction(()=>boardPeriod==='all');
  await click(p,'map-history');
  assert.ok(await p.locator('.history-chapters26 button').count()>=6);
  await p.locator('.history-chapters26 button').first().click();
  assert.match(await p.locator('#history-summary').innerText(),/\d+ 笔记录/);
  assert.deepEqual(network,[]);
  assert.deepEqual(errors,[]);
  await context.close();

  const isolated=await browser.newContext({offline:true,reducedMotion:'reduce'});
  const q=await isolated.newPage();
  await q.goto(entry+'?blank=1');
  assert.equal(await q.evaluate(()=>Object.keys(db.records).length),0);
  const jsonPath=path.resolve(__dirname,'../经续检测-V2.8模拟数据.json');
  assert.ok(fs.existsSync(jsonPath));
  await click(q,'local-data');
  await click(q,'restore');
  await q.locator('#backup-file').setInputFiles(jsonPath);
  await q.locator('#restore-form input[name=confirm]').check();
  await q.locator('#restore-form button[type=submit]').click();
  await q.locator('#dialog').waitFor({state:'hidden'});
  assert.equal(await q.evaluate(()=>db.records.staff.length),18);
  await isolated.close();
  console.log('PASS V2.8 · 18 位虚构员工 · 50 个项目 · 41 个台账 · 首次导入和手动恢复 · 桌面收起及移动抽屉 · 明暗主题 · 周期选择和回放 · 零外网请求');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

