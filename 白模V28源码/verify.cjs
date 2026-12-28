const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./test-driver.cjs');

const entry = pathToFileURL(path.resolve(__dirname,'../JX-Platform-Blank-V2.3.html')).href;
const edge = process.env.JX_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const click = (page,action) => page.locator(`[data-action="${action}"]:visible`).first().click();
const text = (page,selector) => page.locator(selector).innerText();
const count = (page,selector) => page.locator(selector).count();
const expectRoute = async (page,hash) => {
 await page.waitForFunction(expected=>location.hash===expected,hash);
};
const shut = async page => {
 await page.locator('#dialog .drawer-head [data-action="close"]').click();
 await page.locator('#dialog').waitFor({state:'hidden'});
};
async function enter(page,tier,role) {
 await page.goto(entry);
 await click(page,'roles:'+tier);
 await click(page,'login:'+tier+':'+role);
 await click(page,'enter:'+tier+':'+role);
 await expectRoute(page,`#/work/${tier}/${role}/home`);
}
async function fill(page,values) {
 for (const [key,value] of Object.entries(values)) {
  const field=page.locator('#fld-'+key);
  if (await field.evaluate(el=>el.tagName==='SELECT')) await field.selectOption(value);
  else await field.fill(value);
 }
}
async function save(page) {
 await page.locator('#record-form button[type=submit]').click();
 await page.getByRole('status').filter({hasText:/已保存/}).waitFor();
 if (await page.locator('#dialog').isVisible()) {
  await page.locator('#record-form').waitFor({state:'hidden'});
  await shut(page);
 }
}
async function create(page,module,values){
 await click(page,'nav:'+module);
 await click(page,'new:'+module);
 await fill(page,values);
 await save(page);
}
async function openRecord(page,module,title){
 await click(page,'nav:'+module);
 await page.getByRole('button',{name:title,exact:true}).click();
}
async function flow(page,source,title,destination,fields={}){
 await openRecord(page,source,title);
 await page.locator(`[data-action^="flow:${source}:"][data-action*=":${destination}:"]`).click();
 await fill(page,fields);
 await save(page);
}
async function widthOK(page){
 const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,window.innerWidth]);
 assert.ok(dimensions[0]<=dimensions[1]+1,`page overflow at ${dimensions[1]}: ${dimensions[0]}`);
}
async function inspect(width,browser,smokeOnly) {
 const context=await browser.newContext({viewport:{width,height:width===390?844:960},offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();
 const errors=[],network=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
 await page.goto(entry);
 await widthOK(page);
 assert.equal(await count(page,'.tier-card'),3);
 assert.doesNotMatch(await text(page,'#portal'),/10 万|23 万|35 万|¥|元/);
 const positions=await page.evaluate(()=>POSITIONS.map(role=>({id:role.id,name:role.name,department:role.department,scope:role.scope,title:role.title})));
 assert.equal(positions.length,18);
 assert.equal(new Set(positions.map(role=>role.title)).size,18);
 const state=await page.evaluate(()=>({records:Object.keys(db.records).length,activity:db.activity.length,storage:localStorage.getItem(STORAGE_KEY),modules:MODULES.length}));
 assert.deepEqual(state,{records:0,activity:0,storage:null,modules:41});
 if (smokeOnly) {
  await click(page,'roles:b');
  await widthOK(page);
  assert.equal(await count(page,'.department-card'),6);
  const executive = page.getByRole('button',{name:'老板驾驶舱',exact:true});
  const board = await executive.boundingBox();
  const grid = await page.locator('.department-grid').boundingBox();
  assert.ok(board && grid && board.y+board.height<=grid.y);
  assert.ok(board.height>=145 && Math.abs(board.width-grid.width)<2);
  await executive.click();
  await expectRoute(page,'#/login/b/executive');
  await click(page,'roles:b');
  await page.getByRole('button',{name:'业务主管',exact:true}).click();
  await expectRoute(page,'#/login/b/sales-lead');
  await click(page,'roles:b');
  await click(page,'login:b:sales-rep');
  await widthOK(page);
  await click(page,'enter:b:sales-rep');
  await widthOK(page);
  if(width===390) {
   await click(page,'menu');
   assert.equal(await page.evaluate(()=>document.body.classList.contains('menu-open')),true);
   await page.keyboard.press('Escape');
  }
  await click(page,'assistant');
  await shut(page);
 } else {
  let paths=0;
  const visitedModules=new Set();
  const scenes=new Set();
  for(const tier of ['a','b','c']) {
   await click(page,'roles:'+tier);
   assert.equal(await count(page,'.department-card'),6);
   assert.equal(await count(page,'.employee-positions .position-link'),12);
   assert.equal(await count(page,'.lead-positions .supervisor-entry'),6);
   assert.equal(await count(page,'.lead-positions .supervisor-entry small'),6);
   assert.equal(await count(page,'.portal-top .executive-entry'),0);
   assert.equal(await count(page,'.executive-entry'),tier==='a'?0:1);
   assert.equal(await count(page,`#portal [data-action="login:${tier}:executive"]`),tier==='a'?0:1);
   const roles=tier==='a'?positions:[...positions,{id:'executive',name:'老板驾驶舱',title:tier==='c'?'企业智能经营大屏':'企业经营大屏',scope:'company'}];
   for(const role of roles) {
    await click(page,`login:${tier}:${role.id}`);
    await expectRoute(page,`#/login/${tier}/${role.id}`);
    assert.match(await text(page,'#login-heading'),new RegExp(role.name));
    assert.equal(await count(page,'.login-fields input:disabled'),2);
    scenes.add(await page.locator('.login-scene').getAttribute('data-scene'));
    await click(page,`enter:${tier}:${role.id}`);
    await expectRoute(page,`#/work/${tier}/${role.id}/home`);
    const title=role.scope==='department'?'主管看板 · '+await page.evaluate(id=>departmentOf(id).name,role.department):role.title;
    assert.equal(await text(page,'#main h1'),title);
    assert.equal(await count(page,'[data-action="nav:supervisor"]:visible'),role.scope==='department'?1:0);
    assert.equal(await count(page,'[data-action="nav:executive"]:visible'),0);
    if(role.scope==='company'){
     await click(page,'menu');
     await page.locator('#sidebar [data-action="nav:executive"]').waitFor({state:'visible'});
     await click(page,'menu');
    }
    assert.equal(await count(page,'#sidebar [data-action="nav:handoffs"]'),tier==='a'?0:1);
    assert.equal(await count(page,'#sidebar [data-action="nav:risks"]'),tier==='c'?1:0);
    const ledgers=await page.evaluate(()=>allowedModules());
    ledgers.forEach(module=>visitedModules.add(module));
    assert.ok(ledgers.includes('worklogs'));
    await click(page,'assistant');
    assert.equal(await count(page,'[data-action="voice"]:visible'),tier==='a'?0:1);
    await shut(page);
    await click(page,'switch-workspace');
    const other=tier==='a'?'b':'a';
    await click(page,'switch-tier:'+other);
    await expectRoute(page,other==='a'&&role.id==='executive'?'#/roles/a':'#/work/'+other+'/'+role.id+'/home');
    await page.goBack();
    await expectRoute(page,'#/work/'+tier+'/'+role.id+'/home');
    await click(page,'switch-workspace');
    await click(page,'roles:'+tier);
    paths++;
   }
   await click(page,'portal');
  }
  assert.equal(paths,56);
  assert.equal(visitedModules.size,41);
  assert.equal(scenes.size,7);
  await page.goto(entry+'#/work/a/executive/executive');
  await expectRoute(page,'#/roles/a');
  await page.goto(entry+'#/work/b/sales-rep/certs');
  await expectRoute(page,'#/login/b/sales-rep');

  // 测试用记录只写入一次性浏览器上下文。
  await enter(page,'b','sales-rep');
  await create(page,'inquiries',{title:'TEST-询盘',status:'待跟进',market:'TEST-市场',notes:'TEST-需求'});
  await flow(page,'inquiries','TEST-询盘','quotes',{title:'TEST-报价',min:'800',max:'1000'});
  await click(page,'nav:home');
  await click(page,'report');
  await click(page,'generate-report');
  assert.match(await page.locator('#report-text').inputValue(),/TEST-询盘/);
  await click(page,'save-report');
  await save(page);

  await enter(page,'b','engineer');
  await create(page,'projects',{title:'TEST-项目',lane:'EMC'});
  await click(page,'nav:home');
  await create(page,'jobs',{title:'TEST-工单',project:{label:'TEST-项目'},status:'待执行'});
  await click(page,'nav:home');
  await click(page,'lane:EMC');
  assert.match(await text(page,'#ledger-results'),/TEST-工单/);
  await page.locator('#lane-select').selectOption('安规');
  assert.doesNotMatch(await text(page,'#ledger-results'),/TEST-工单/);
  await page.locator('#lane-select').selectOption('EMC');
  await page.locator('#ledger-q').fill('TEST-工单');
  const download=page.waitForEvent('download');
  await click(page,'csv:jobs');
  assert.match((await download).suggestedFilename(),/检测工单.*\.csv/);
  await create(page,'labreports',{title:'TEST-报告',project:{label:'TEST-项目'}});
  await flow(page,'labreports','TEST-报告','certs',{title:'TEST-证书',issued:'2020-02-29',term:'3 年',status:'有效'});
  assert.equal(await count(page,'[data-action="new:certs"]:visible'),0);

  await enter(page,'a','certifier');
  await click(page,'alerts');
  assert.match(await text(page,'#dialog'),/TEST-证书/);
  assert.match(await text(page,'#dialog'),/2023-02-28/);
  await shut(page);
  await openRecord(page,'certs','TEST-证书');
  await page.locator('[data-action^="edit:certs:"]').click();
  await fill(page,{title:'TEST-续证台账'});
  await save(page);
  await page.locator('#ledger-q').fill('续证');
  assert.match(await text(page,'#ledger-results'),/TEST-续证台账/);

  await enter(page,'a','quality-specialist');
  await create(page,'watch',{title:'TEST-官网',url:'https://example.invalid',checked:'2026-06-01',frequency:'14',current:'TEST-V1'});
  assert.match(await text(page,'#main'),/自动抓取需要后续部署/);
  assert.equal(await page.evaluate(()=>repository.list('watch')[0].due),'2026-06-15');
  await enter(page,'b','geo-operator');
  await click(page,'search');
  await page.locator('#global-q').fill('TEST-询盘');
  assert.doesNotMatch(await text(page,'#search-results'),/TEST-询盘/);
  await shut(page);
  await page.goto(entry+'#/work/b/geo-operator/certs');
  await expectRoute(page,'#/work/b/geo-operator/home');
  assert.equal(await count(page,'[data-action="nav:certs"]:visible'),0);
  await enter(page,'c','executive');
  assert.equal(await count(page,'[data-action="nav:risks"]:visible')>0,true);
  await click(page,'nav:risks');
  assert.match(await text(page,'#main'),/模型待配置/);
  assert.match(await text(page,'#main'),/TEST-续证台账/);
  for (const {id,name} of await page.evaluate(()=>MODULES.map(({id,name})=>({id,name})))) {
   await page.goto(entry+'#/work/c/executive/'+id);
   await expectRoute(page,'#/work/c/executive/'+id);
   assert.equal(await text(page,'#main h1'),name);
   assert.equal(await count(page,'#ledger-results table'),1);
  }
  console.log('56 条岗位路径、41 个台账入口、7 类登录场景。通过跨档切换、受限深链接、录入、报价与检测交接、证书提醒、资质登记、汇报和 CSV 导出。');
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(network,[]);
 console.log(`${width}px 离线通过，无页面异常和外部请求。`);
 await context.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:edge,headless:true});
 try {
  for (const width of [390,1280,1440]) await inspect(width,browser,width!==1440);
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
