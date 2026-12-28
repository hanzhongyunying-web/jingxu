const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');

const url=pathToFileURL(path.resolve(__dirname,'../JX-Platform-Demo-V2.8.html')).href+'?blank=1';
const edge=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const button=(p,action)=>p.locator('[data-action="'+action+'"]:visible').first();
const click=(p,action)=>button(p,action).click();
const inside=(p,action)=>p.locator('#dialog [data-action="'+action+'"]').first().click();
const title=(p,text)=>p.waitForFunction(t=>document.querySelector('#dialog[open] #dialog-title')?.textContent===t,text);
const route=(p,hash)=>p.waitForFunction(wanted=>location.hash===wanted,hash);
const closed=p=>p.locator('#dialog').waitFor({state:'hidden'});
async function enter(p,tier,role) {
 await p.goto(url+'#/login/'+tier+'/'+role);
 await click(p,'enter:'+tier+':'+role);
}
async function seed(p){
 await p.evaluate(()=>{
  const now=nowISO(), today=dateKey();
  const row=(id,title,status,fields={})=>({id,title,status,created:now,updated:now,owner:'',...fields});
  db={...cleanState(),records:{
   staff:[row('qa-person','浏览测试联系人','在岗',{department:'业务部',position:'业务员',phone:'555-0100',wecom:'qa-only',email:'test@example.invalid'})],
   inquiries:Array.from({length:36},(_,i)=>row('qa-inquiry-'+i,'回归测试询盘 '+i,'待跟进',{market:'德国',due:'2020-01-01'})),
   orders:[row('qa-order','回归测试订单','已签约',{market:'德国',amount:'23456',signedAt:today})]
  }};
  persist(db);
  refreshPage();
 });
}
async function executive(p){
 await enter(p,'c','executive');
 await seed(p);
 assert.equal(await p.locator('#work-tabs').isHidden(),true);
 assert.equal(await p.locator('#market-board .map-hq-mark').count(),1);
 await click(p,'map-shape:globe');
 await p.waitForFunction(()=>Boolean(boardMapChart?.view));
 const size=await p.locator('#map-globe-canvas').boundingBox();
 await p.mouse.move(size.x+size.width/2,size.y+size.height/2);
 await p.mouse.down();
 await p.mouse.move(size.x+size.width/2-48,size.y+size.height/2+14,{steps:5});
 await p.mouse.up();
 await click(p,'board-map-zoom:in');
 const previous=await p.evaluate(()=>boardMapChart.view());
 await click(p,'board-departments');
 await inside(p,'board-team:business');
 await inside(p,'directory:business');
 await p.locator('#board-person-q').fill('测试联系');
 await inside(p,'staff-card:qa-person');
 await title(p,'浏览测试联系人');
 assert.equal(await p.locator('#dialog a[href="tel:5550100"]').count(),1);
 assert.equal(await p.locator('#dialog .layer-path button').count(),3);
 const back=p.locator('#dialog .detail-back');
 assert.equal(await back.evaluate(button=>getComputedStyle(button).transform),'none');
 assert.ok((await back.boundingBox()).y+26<(await p.locator('#dialog-title').boundingBox()).y);
 await p.keyboard.press('Escape');
 await title(p,'员工通讯录');
 assert.equal(await p.locator('#board-person-q').inputValue(),'测试联系');
 await p.goBack();
 await title(p,'业务部');
 await p.goForward();
 await title(p,'员工通讯录');
 await inside(p,'layer-jump:0');
 await title(p,'六部门运行');
 await inside(p,'board-team:business');
 await inside(p,'directory:business');
 await inside(p,'staff-card:qa-person');
 assert.equal(await p.locator('#dialog .drawer-head [data-action="close"]').getAttribute('aria-label'),'回到大屏');
 await inside(p,'close');
 await closed(p);
 assert.deepEqual(await p.evaluate(()=>boardMapChart.view()),previous);
 await click(p,'switch-workspace');
 await inside(p,'switch-tier:b');
 await route(p,'#/work/b/executive/home');
 assert.equal(await p.locator('[data-action="map-shape:globe"]').count(),0);
 await p.goBack();
 await route(p,'#/work/c/executive/home');
 assert.deepEqual(await p.evaluate(()=>boardMapChart.view()),previous);
 await click(p,'switch-workspace');
 await inside(p,'switch-tier:b');
 await route(p,'#/work/b/executive/home');
 await click(p,'switch-workspace');
 await inside(p,'switch-tier:c');
 await route(p,'#/work/c/executive/home');
 assert.deepEqual(await p.evaluate(()=>boardMapChart.view()),previous);
 await click(p,'switch-workspace');
 await inside(p,'switch-tier:a');
 await route(p,'#/roles/a');
 assert.equal(await p.locator('.executive-entry').count(),0);
 console.log('老板大屏四层下钻、员工联系方式、直接回大屏及三维视角恢复通过');
}
async function office(p) {
 await enter(p,'b','sales-rep');
 await seed(p);
 const keyboardSearch=async query=>{
  await p.keyboard.press('Control+k');
  await title(p,'全局搜索');
  await p.locator('#global-q').fill(query);
 };
 await keyboardSearch('询盘管理');
 await p.keyboard.press('ArrowDown');
 await p.keyboard.press('Enter');
 await p.locator('#ledger-q').fill('回归测试');
 await p.locator('#ledger-status').selectOption('待跟进');
 await click(p,'page:1');
 await p.evaluate(()=>window.scrollTo(0,250));
 const scroll=await p.evaluate(()=>window.scrollY);
 await click(p,'switch-workspace');
 await inside(p,'scene-choose:0');
 await inside(p,'scene-start:b:0');
 await p.locator('#scenario-controls').waitFor({state:'visible'});
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length),0);
 await click(p,'scene-exit');
 await route(p,'#/work/b/sales-rep/inquiries');
 assert.equal(await p.locator('#ledger-q').inputValue(),'回归测试');
 assert.equal(await p.locator('.pagination span').innerText(),'2 / 3');
 assert.equal(await p.evaluate(()=>window.scrollY),scroll);
 await keyboardSearch('智能报价');
 await p.keyboard.press('Enter');
 await p.locator('.work-tab.is-current').filter({hasText:'智能报价'}).waitFor();
 await click(p,'work-tab:inquiries');
 assert.equal(await p.locator('#ledger-q').inputValue(),'回归测试');
 assert.equal(await p.locator('#ledger-status').inputValue(),'待跟进');
 assert.equal(await p.locator('.pagination span').innerText(),'2 / 3');
 assert.equal(await p.evaluate(()=>window.scrollY),scroll);
 await keyboardSearch('回归测试询盘 17');
 await inside(p,'detail:inquiries:qa-inquiry-17');
 await p.keyboard.press('Escape');
 await title(p,'全局搜索');
 assert.equal(await p.locator('#global-q').inputValue(),'回归测试询盘 17');
 await inside(p,'close');
 await closed(p);
 assert.equal(await p.locator('.pagination span').innerText(),'2 / 3');
 for(const id of ['clients','followups','worklogs','settings','project-view','handoffs']) {
  await p.evaluate(id=>go(id),id);
 }
 assert.equal(await p.locator('#work-tabs [role="tab"]').count(),5);
 assert.equal(await p.locator('.work-tab.is-current').innerText(),'协同交接');
 await click(p,'tab-menu');
 assert.match(await p.locator('#dialog-title').innerText(),/已打开的页面/);
 assert.ok(await p.locator('#dialog [data-action^="work-tab:"]').count()>5);
 await inside(p,'work-tab:inquiries');
 await p.locator('.work-tab.is-current').filter({hasText:'询盘管理'}).waitFor();
 await click(p,'tab-menu');
 await inside(p,'tab-prune:right');
 await closed(p);
 assert.deepEqual(await p.evaluate(()=>workTabItems()),['home','inquiries']);
 await click(p,'tab-menu');
 await inside(p,'tab-prune:others');
 await closed(p);
 assert.equal(await p.locator('#work-tabs').isHidden(),true);
 assert.deepEqual(await p.evaluate(()=>workTabItems()),['inquiries']);
 console.log('搜索键盘操作、记录返回、标签页溢出、关闭与工作位置恢复通过');
}
async function mobile(p){
 await p.goto(url);
 assert.equal(await p.locator('#brand-intro[open]').count(),0);
 await button(p,'roles:b').tap();
 await button(p,'login:b:sales-rep').tap();
 await button(p,'enter:b:sales-rep').tap();
 await button(p,'switch-workspace').tap();
 await p.locator('#switch-role-search').fill('测试主管');
 assert.deepEqual(await p.locator('#switch-roles .switch-position').allInnerTexts(),['测试主管']);
 await button(p,'switch-role:test-lead').tap();
 await route(p,'#/work/b/test-lead/home');
 await button(p,'dept-office').tap();
 await button(p,'switch-workspace').tap();
 await p.locator('#dialog .drawer-head [data-action="close"]').tap();
 await closed(p);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=390),true);
 console.log('390px 触控、岗位搜索、主管办公区跳转及页面宽度通过');
}
async function widths(p){
 for(const width of [1440,1280,390]){
  await p.setViewportSize({width,height:960});
  await enter(p,'b','executive');
  for(const action of ['switch-workspace','directory']){
   await click(p,action);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await p.locator('#dialog').evaluate(d=>d.getBoundingClientRect().width<=innerWidth),true);
   await inside(p,'close');
   await closed(p);
  }
 }
 console.log('1440、1280、390px 下的经营大屏、切换器和通讯录通过');
}
async function launch(p){
 await p.emulateMedia({reducedMotion:'no-preference'});
 const started=Date.now();
 await p.goto(url);
 await p.locator('#brand-intro[open] .intro-mark .jx-mark').waitFor();
 assert.equal(await p.locator('#brand-intro .mark-axis').count(),4);
 assert.equal(await p.locator('#brand-intro .mark-rings path').count(),3);
 await p.locator('.brand-flight').waitFor({state:'visible',timeout:5200});
 await p.locator('.brand-flight').waitFor({state:'hidden'});
 assert.ok(Date.now()-started>=2100);
 assert.equal(await p.locator('link[rel="icon"]').count(),1);
 await click(p,'roles:b');
 await click(p,'login:b:sales-rep');
 await click(p,'enter:b:sales-rep');
 const transitionSupported=await p.evaluate(()=>Boolean(document.startViewTransition));
 await click(p,'nav:project-view');
 await route(p,'#/work/b/sales-rep/project-view');
 if(transitionSupported)await p.waitForFunction(()=>!workViewTransition);
 console.log('精密校准开场、品牌标志归位和原生页面过渡通过');
}

async function formLinks(p){
 await enter(p,'a','sales-rep');
 await click(p,'new:inquiries');
 await p.locator('#fld-title').fill('询盘仍在编辑');
 await inside(p,'create-ref:clients:client');
 await title(p,'创建关联记录');
 await p.locator('#fld-title').fill('临时关联客户');
 await p.locator('#workflow-form button[type=submit]').click();
 await title(p,'新建记录');
 assert.equal(await p.locator('#fld-title').inputValue(),'询盘仍在编辑');
 assert.equal(await p.locator('#fld-client option:checked').innerText(),'临时关联客户');
 await p.locator('#record-form button[type=submit]').click();
 await title(p,'询盘仍在编辑');
 await inside(p,'close');await closed(p);
 await click(p,'assistant');
 await inside(p,'alerts');
 await p.mouse.click(12,360);
 await title(p,'AI 助手');
 await inside(p,'close');await closed(p);
 console.log('关联子表单返回、保留输入及点击外部逐级收起通过');
}


async function migration(p){
 const previous=url.replace('Demo-V2.8.html','Demo-V2.7.html');
 if(!require('node:fs').existsSync(require('node:url').fileURLToPath(previous.split('?')[0]))){console.log('未提供旧版文件，跳过旧版备份迁移用例');return}
 await p.goto(previous+'#/login/b/sales-rep');
 await click(p,'enter:b:sales-rep');
 await click(p,'new:inquiries');
 await p.locator('#fld-title').fill('迁移验证询盘');
 await p.locator('#record-form button[type=submit]').click();
 await title(p,'迁移验证询盘');
 const backup=await p.evaluate(()=>repository.backup());
 await p.goto(url);
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length),0);
 await click(p,'local-data');
 await inside(p,'restore');
 await p.locator('#backup-file').setInputFiles({name:'v27-test.json',mimeType:'application/json',buffer:Buffer.from(backup)});
 await p.locator('#restore-form input[name=confirm]').check();
 await p.locator('#restore-form button[type=submit]').click();
 await closed(p);
 assert.equal(await p.evaluate(()=>db.records.inquiries[0].title),'迁移验证询盘');
 await p.goto(previous);
 assert.equal(await p.evaluate(()=>db.records.inquiries[0].title),'迁移验证询盘');
 console.log('V2.7 实际备份通过 V2.8 导入入口迁移，新版初始为空');
}

(async()=>{
 const b=await chromium.launch({executablePath:edge,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const test of [executive,office,mobile,widths,launch,formLinks,migration]){
   if(process.argv[2]&&test.name!==process.argv[2])continue;
   const context=await b.newContext({viewport:{width:test===mobile?390:1440,height:960},offline:true,reducedMotion:'reduce',hasTouch:test===mobile});
   const p=await context.newPage();p.setDefaultTimeout(6500);
   const errors=[],network=[];
   p.on('pageerror',error=>errors.push(error.message));
   p.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
   try{await test(p);}catch(error){console.log(p.url(),errors);throw error;}
   assert.deepEqual(errors,[]);
   assert.deepEqual(network,[]);
   await context.close();
  }
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
