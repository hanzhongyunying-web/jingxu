const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const url=pathToFileURL(path.resolve(__dirname,'../JX-Platform-Demo-V2.8.html')).href+'?blank=1';
const edge=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const roles=['sales-lead','test-lead','audit-lead','quality-lead','finance-lead','admin-lead'];
const button=(p,action)=>p.locator('[data-action="'+action+'"]:visible').first();
const click=(p,action)=>button(p,action).click();
const enter=async(p,tier,role)=>{
 await p.goto(url+'#/login/'+tier+'/'+role);
 await click(p,'enter:'+tier+':'+role);
};
const close=async p=>{
 await p.locator('#dialog .drawer-head [data-action="close"]').click();
 await p.locator('#dialog').waitFor({state:'hidden'});
};
const viewport=(p,width,height)=>p.setViewportSize({width,height});
const market=p=>p.locator('#market-board');
async function addRecords(p){
 await p.evaluate(()=>{
  const today=dateKey(),past='2020-01-12',now=nowISO();
  const record=(id,title,status,fields={})=>({id,title,status,owner:'',created:now,updated:now,...fields});
  db={...cleanState(),records:{
   staff:[
    record('verify-target','测试员工甲','在岗',{department:'测试工程部',position:'测试工程师',employeeNo:'EX-0001',phone:'555-0100',email:'demo@example.invalid',wecom:'demo-work'}),
    record('verify-outside','财务员工乙','在岗',{department:'财务部',position:'财务专员',employeeNo:'EX-0002'})
   ],
   clients:[record('verify-client','虚构测试客户','合作中',{market:'德国'})],
   inquiries:[record('verify-inquiry','欧洲询盘','待跟进',{market:'德国',client:'verify-client'})],
   quotes:[record('verify-quote','确认报价','已确认',{inquiry:'verify-inquiry',market:'德国',client:'verify-client'})],
   orders:[
    record('verify-order','欧洲订单','已签约',{quote:'verify-quote',amount:'52000',signedAt:today,project:'verify-project'}),
    record('verify-old-order','历史市场订单','已签约',{quote:'verify-quote',amount:'12000',signedAt:past})
   ],
   projects:[record('verify-project','欧洲延期项目','检测中',{quote:'verify-quote',client:'verify-client',owner:'测试员工甲',_ownerStaff:'verify-target',due:past})],
   jobs:[record('verify-job','设备检测任务','测试中',{project:'verify-project',owner:'测试员工甲',_ownerStaff:'verify-target',due:past})],
   receivables:[record('verify-cash','测试回款','部分收款',{project:'verify-project',_case:'verify-project',client:'verify-client',amount:'52000',paid:'23000',due:past})],
   payables:[record('verify-outflow','测试付款','部分付款',{project:'verify-project',amount:'6000',paid:'3000',paidAt:today,due:past})],
   costs:[record('verify-cost','测试成本','已核算',{project:'verify-project',amount:'4300',date:today})],
   quality:[record('verify-quality','待验证样品','待验证',{project:'verify-project',due:past})]
  },flows:{'verify-project':{stage:'testing',receipts:[{date:today,cents:2300000}],tasks:[]}}};
  renderMain();
 });
}

async function interface26(p){
 await p.clock.setFixedTime(new Date(2026,11,28,12));
 await enter(p,'a','sales-lead');
 assert.deepEqual(await p.evaluate(()=>[getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()]),['#F3F5F6','#035E52']);
 assert.equal(await p.locator('.dept-empty26 a,.dept-empty26 button').count(),2);
 assert.equal(await p.locator('.dept-kpi.is-empty').count(),4);
 const geometry=await p.evaluate(()=>[...document.querySelectorAll('.dept-header,.dept-charts,.dept-alerts')].map(node=>node.getBoundingClientRect().height));
 assert.ok(geometry[1]>geometry[0]+geometry[2]);
 await p.locator('.dept-kpi').first().focus();
 assert.match(await p.locator('#dept-metric-hint').innerText(),/统计/);
 const trigger=p.locator('#dept-period-trigger');
 await trigger.focus();
 await p.keyboard.press('ArrowDown');
 await p.keyboard.press('End');
 await p.keyboard.press('Enter');
 assert.match(await trigger.innerText(),/全部日期/);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'dept-period-trigger');
 await p.keyboard.press('ArrowDown');
 await p.keyboard.press('Escape');
 assert.equal(await trigger.getAttribute('aria-expanded'),'false');

 await enter(p,'b','sales-lead');
 const createOrders=()=>p.evaluate(()=>{
  const stamp=nowISO(),month=dateKey().slice(0,7);
  const makeOrder=(id,day,amount)=>({id,title:id,status:'已签约',amount,signedAt:month+'-'+day,created:stamp,updated:stamp,_assignee:'sales-lead'});
  db={...cleanState(),records:{orders:[makeOrder('测试前区间','01','4100'),makeOrder('测试当前区间','24','7200')]}};
  renderMain();
 });
 await createOrders();
  const activePoint=p.locator('.trend-scrub26 circle[data-now*="7,200"]');
 await activePoint.hover();
 assert.match(await p.locator('.trend-readout26').innerText(),/7,200[\s\S]+上一区间/);
 await activePoint.focus();
 await p.keyboard.press('ArrowLeft');
 assert.equal(await p.evaluate(()=>document.activeElement.tagName.toLowerCase()),'circle');
 await activePoint.focus();
 await p.keyboard.press('Enter');
 assert.match(await p.locator('#dialog').innerText(),/测试当前区间/);
 await close(p);

 await enter(p,'c','sales-lead');
 await createOrders();
 await click(p,'dept-history');
 assert.equal(await p.locator('.history-chapters26 button[aria-pressed=true]').count(),1);
 assert.match(await p.locator('#history-summary').innerText(),/11,300/);
 assert.equal(await p.evaluate(()=>departmentHistoryMonth),'');
 const month=await p.locator('#history-month').innerText();
 await p.locator('#history-look').click();
 await p.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>departmentHistoryMonth),month);
 await click(p,'dept-history');
 await p.locator('#history-clear').click();
 assert.equal(await p.evaluate(()=>departmentHistoryMonth),'');
 console.log('V2.8 配色、空态入口、周期键盘操作、扫读下钻和部门回放已通过');
}

async function departments(p){
 for(const tier of ['a','b','c'])for(const role of roles){
  await enter(p,tier,role);
  assert.equal(await p.locator('.dept-kpi').count(),4);
  assert.equal(await p.locator('.dept-panel').count(),2);
  assert.equal(await p.locator('#department-office').count(),1);
  assert.equal(await p.locator('#department-screen [data-action="dept-full"]').count(),tier==='a'?0:1);
  assert.equal(await p.locator('#department-screen [data-action="directory"]').count(),tier==='a'?0:1);
  assert.equal(await p.locator('#department-screen [data-action="dept-object"]').count(),tier==='c'?2:0);
  if(tier==='c'){
   await click(p,'dept-object');
   await p.locator('#dept-object-canvas').waitFor({state:'visible'});
   assert.equal(await p.locator('#dialog .dept-object-view.has-3d').count(),1);
   await close(p);
  }
 }
 await enter(p,'b','test-lead');await addRecords(p);
 await click(p,'dept-metric:1');
 assert.match(await p.locator('#dialog').innerText(),/设备检测任务/);
 await click(p,'staff-card:verify-target');
 assert.match(await p.locator('#dialog').innerText(),/555-0100/);
 assert.equal(await p.locator('a[href="tel:5550100"]').count(),1);
 await close(p);
 await click(p,'directory');
 assert.match(await p.locator('#dialog').innerText(),/测试员工甲/);
 assert.doesNotMatch(await p.locator('#dialog').innerText(),/财务员工乙/);
 await p.evaluate(()=>staffCard('verify-outside'));
 assert.match(await p.locator('#dialog-title').innerText(),/通讯录/);
 await close(p);
 await click(p,'dept-full');
 await p.waitForFunction(()=>document.fullscreenElement?.classList.contains('dept-only'));
 assert.equal(await p.locator('#department-office').isVisible(),false);
 await p.locator('#dept-period-trigger').click();
 await p.locator('#dept-period-choices button[value="quarter"]').click();
 assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'main');
 await click(p,'dept-full');await p.waitForFunction(()=>!document.fullscreenElement);
 await click(p,'dept-office');
 await p.waitForFunction(()=>document.activeElement?.textContent==='主管办公区');
 await click(p,'dept-top');
 await p.waitForFunction(()=>document.activeElement?.id==='');
 assert.match(await p.locator('#main h1').innerText(),/测试工程部/);
 console.log('18 组主管看板通过，部门下钻、人员范围、早会模式和办公区跳转通过');
}
async function markets(p){
 await enter(p,'b','executive');await addRecords(p);
 assert.equal(await market(p).locator('[data-action="map-shape:globe"]').count(),0);
 assert.match(await button(p,'board-market:europe').getAttribute('aria-label'),/¥52,000/);
 await click(p,'board-map-mode:receipt');
 assert.match(await button(p,'board-market:europe').getAttribute('aria-label'),/¥23,000/);
 await click(p,'board-map-mode:delivery');
 assert.match(await button(p,'board-market:europe').getAttribute('aria-label'),/项目交付 1/);
 await click(p,'board-map-mode:risk');
 assert.equal(await market(p).locator('.board-market-dot.late').count(),1);
 await click(p,'board-market:europe');assert.match(await p.locator('#dialog').innerText(),/欧洲延期项目/);await close(p);
 await click(p,'map-full');
 await p.waitForFunction(()=>document.fullscreenElement?.classList.contains('map-only'));
 await click(p,'board-map-mode:order');
 assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'main');
 await click(p,'map-full');await p.waitForFunction(()=>!document.fullscreenElement);
 await enter(p,'c','executive');await addRecords(p);
 await click(p,'map-intro');
 await p.waitForFunction(()=>!document.querySelector('#market-board.map-intro-playing')&&document.querySelector('#market-board.show-globe'),null,{timeout:10000});
 assert.equal(await market(p).locator('.board-map-stage').isVisible(),false);
 assert.equal(await p.evaluate(()=>Boolean(boardMapChart)),true);
 await p.waitForFunction(()=>document.querySelector('.globe-home')&&!document.querySelector('.globe-home').hidden);
 const canvas=p.locator('#map-globe-canvas');
 const rect=await canvas.boundingBox();
 await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
 await p.mouse.down();await p.mouse.move(rect.x+rect.width/2-70,rect.y+rect.height/2+12,{steps:7});await p.mouse.up();
 await click(p,'map-shape:flat');
 await p.locator('#market-board:not(.show-globe) .board-map-stage').waitFor({state:'visible',timeout:6500});
 await click(p,'board-drill:projects:overdue');
 await click(p,'board-record:projects:verify-project');
 await click(p,'map-risk:projects:verify-project');
 assert.deepEqual(await p.evaluate(()=>[boardMapMode,boardMapRegion]),['risk','europe']);
 assert.match(await market(p).locator('.map-region-tag').innerText(),/欧洲/);
 await click(p,'board-map-mode:order');
 await click(p,'map-history');
 await p.locator('#history-range').fill('0');
 assert.equal(await p.evaluate(()=>boardMapHistoryMonth),'');
 assert.match(await p.locator('#history-summary').innerText(),/笔记录/);
 await p.locator('.history-chapters26 button').first().click();
 assert.equal(await p.locator('.history-chapters26 button').first().getAttribute('aria-pressed'),'true');
 await p.locator('#history-look').click();
 assert.match(await market(p).innerText(),/回放/);
 console.log('老板地图签约、回款、交付、风险、独立全屏、三维展开、拖动及回放通过');
}

(async()=>{
 const browser=await chromium.launch({executablePath:edge,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const p=await context.newPage();p.setDefaultTimeout(6500);
  const errors=[],requests=[];
  p.on('pageerror',error=>errors.push(error.message));p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url());});
  await interface26(p);
  await departments(p);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await markets(p);
  for(const [width,height] of [[1440,960],[1366,768],[1280,720],[390,844]]){
   await viewport(p,width,height);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await enter(p,'b','test-lead');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width>=1280)assert.ok((await p.locator('#department-screen').boundingBox()).height<=height+5);
   await enter(p,'b','executive');
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  await context.close();
  const safe=await browser.newContext({offline:true});
  await safe.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};
  });
  const fallback=await safe.newPage();
  await enter(fallback,'c','executive');await click(fallback,'map-shape:globe');
  assert.equal(await fallback.locator('.map-no-3d').count(),1);
  assert.equal(await fallback.locator('.board-map-stage').isVisible(),true);
  await safe.close();
  console.log('1440、1366、1280、390px 离线显示和 WebGL 回退通过');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
