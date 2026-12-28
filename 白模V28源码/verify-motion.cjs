const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const entry=pathToFileURL(path.resolve(__dirname,process.env.JX_FILE||'../JX-Platform-Demo-V2.8.html')).href+'?blank=1';
const edge=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const click=(p,a)=>p.locator('[data-action="'+a+'"]:visible').first().click({timeout:4000});
const targets={},errors=[];
const test=(name,action)=>targets[name]=action;
const login=async (p,t,r)=>{await p.goto(entry+'#/login/'+t+'/'+r);await p.locator('.login-enter').waitFor()};
const enter=async(p,t,r)=>{await login(p,t,r);await click(p,'enter:'+t+':'+r);await p.waitForFunction(()=>!document.querySelector('.app').hidden)};
test('intro',async p=>{
 await p.goto(entry);
 assert.equal(await p.locator('#brand-intro[open] .calibration-ring').count(),3,'Three instrument rings');
 await p.locator('[data-action=brand-skip]').dispatchEvent('click');assert.equal(await p.locator('.tier-art').count(),3);
 await click(p,'brand-replay');await p.locator('#brand-intro').waitFor({state:'hidden',timeout:6000});
 await p.locator('.brand-flight').waitFor({state:'detached',timeout:1200});assert.equal(await p.locator('.brand-flight').count(),0);
 assert.equal(await p.locator('.tier-enter:visible').count(),3);
 await click(p,'motion-settings');await click(p,'set-motion:daily');
 await p.reload();assert.equal(await p.locator('html').getAttribute('data-motion'),'daily');
 assert.equal(await p.locator('#brand-intro[open]').count(),0);
});
test('login',async p=>{
 for (const t of ['a','b','c']){
  await login(p,t,'sales-rep');assert.equal(await p.locator('.jx-stage[data-grade="'+t+'"]').count(),1,'Grade scene '+t);
  if(t==='c'){await click(p,'lamp-part:3');assert.match(await p.locator('.scene-info').innerText(),/温升/)}
  await click(p,'enter:'+t+':sales-rep');
  assert.equal(await p.locator('.desk-'+t).count(),1,'Different home '+t);
  if(t==='c')assert.equal(await p.locator('.jx-continuity').count(),1,'shared element');
 }
});
test('project',async p=>{
 await enter(p,'c','sales-rep');
 assert.equal(await p.locator('[data-action="object-open"]:visible').count(),1,'Project preview');
 await click(p,'object-open');await click(p,'object-toggle');
 assert.equal(await p.locator('.jx-sheet').count(),4);
 await click(p,'object-layer:test');assert.match(await p.locator('#dialog').innerText(),/检测/);
 await p.keyboard.press('Escape');await p.waitForTimeout(365);
 assert.equal(await p.locator('.jx-stack.is-open:visible').count(),1);
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 assert.equal(await p.locator('#dialog[open]').count(),0);
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length),0);
});
test('direct',async p=>{
 await enter(p,'c','sales-rep');
 const r=await p.locator('.desk-object-visual').boundingBox(),x=r.x+r.width*.5,y=r.y+r.height*.5;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-80,y-25,{steps:5});await p.mouse.up();
 await p.locator('#dialog[open] .jx-stack.is-open').waitFor({timeout:1700});
 await click(p,'object-layer:test');await click(p,'lane-demo:both');
 assert.match(await p.locator('.lane-schematic25').innerText(),/EMC/);
 assert.match(await p.locator('.lane-schematic25').innerText(),/安规/);
 await click(p,'lane-demo:emc');
 assert.doesNotMatch(await p.locator('.lane-schematic25').innerText(),/安规/);
 await p.keyboard.press('Escape');await p.locator('.jx-stack.is-open').waitFor();
 await click(p,'object-layer:money');await click(p,'payment-demo:terms');
 assert.match(await p.locator('.payment-path25').innerText(),/待收尾款/);
 await p.keyboard.press('Escape');await p.locator('.jx-stack.is-open').waitFor();
 await click(p,'object-view');assert.equal(await p.locator('.jx-explorer.simple').count(),1);
 await click(p,'object-view');await click(p,'object-reset');
 await p.locator('#object-slide').focus();await p.keyboard.press('ArrowRight');
 assert.equal(await p.locator('#object-slide').inputValue(),'100');
 await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length+Object.keys(db.flows).length),0);
});
test('earth',async p=>{
 await enter(p,'c','executive');await p.waitForTimeout(5250);
 assert.equal(await p.locator('#market-board.show-globe').count(),1,'Globe stays in view');
 await click(p,'map-shape:flat');await p.waitForTimeout(1450);
 assert.equal(await p.locator('#market-board.show-globe').count(),0);
 await click(p,'map-shape:globe');await p.waitForTimeout(1600);
 assert.equal(await p.locator('#market-board.show-globe').count(),1);
 await p.locator('.globe-home:visible').first().click();
 await enter(p,'b','executive');assert.equal(await p.locator('.map-globe-surface').count(),0);
});
test('returnPath',async p=>{
 await enter(p,'c','sales-rep');
 await click(p,'object-open');await click(p,'object-toggle');await click(p,'object-layer:files');
 await p.locator('#dialog [data-action="nav:inquiries"]').click();
 await p.locator('#ledger-q').waitFor();
 assert.match(await p.locator('.source-return:visible').first().innerText(),/资料与样品/);
 await p.keyboard.press('Escape');
 await p.locator('#dialog[open] .object-detail25').waitFor({timeout:1900});
 await p.keyboard.press('Escape');await p.locator('.jx-stack.is-open').waitFor();
 await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>page),'home');
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'object-open');
});
test('continuity',async p=>{
 await login(p,'c','executive');
 const sphere=p.locator('.stage-world canvas.model25');
 await sphere.focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(190);
 const view=await p.evaluate(()=>activeStage25.view().quaternion);
 await click(p,'enter:c:executive');
 await p.waitForFunction(()=>Boolean(boardMapChart),{},{timeout:6000});
 assert.deepEqual(await p.evaluate(()=>boardMapChart.view().quaternion.map(q=>q.toFixed(4))),view.map(q=>q.toFixed(4)));
 await click(p,'map-shape:flat');await p.waitForTimeout(110);
 await click(p,'board-map-zoom:in');
 await p.locator('#market-board:not(.map-morphing) .board-map-stage').waitFor({state:'visible',timeout:3800});
 await click(p,'map-shape:globe');await p.waitForTimeout(120);
 await click(p,'map-shape:flat');await p.waitForTimeout(140);await click(p,'map-shape:globe');
 await p.locator('#market-board.show-globe:not(.map-morphing)').waitFor({timeout:4000});
 assert.equal(await p.locator('[data-action="map-shape:globe"]').getAttribute('aria-pressed'),'true');
 await p.locator('#map-globe-canvas').focus();await p.keyboard.press('Home');
 await p.waitForTimeout(850);assert.equal(await p.evaluate(()=>boardMapChart.view().zoom),1);
});
test('reduced',async p=>{
 await p.emulateMedia({reducedMotion:'reduce'});await p.goto(entry);
 assert.equal(await p.locator('#brand-intro[open]').count(),0);
 await enter(p,'c','sales-rep');
 assert.equal(await p.locator('html').getAttribute('data-motion'),'reduce');
 assert.equal(await p.locator('.jx-continuity').count(),0);
 await click(p,'object-open');assert.equal(await p.locator('.jx-stack.is-open').count(),1);
});
test('annotations',async p=>{
 await login(p,'c','sales-rep');
 for(const [width,part,label] of [[1440,3,'温升'],[1280,1,'外壳防护'],[390,6,'电气安全']]){
  await p.setViewportSize({width,height:width===390?844:900});
  await click(p,'lamp-part:'+part);
  const note=p.locator('.focus-caption25:visible');await note.waitFor({timeout:2100});
  await p.waitForTimeout(500);
  assert.match(await note.innerText(),new RegExp(label));
  const bounds=await p.locator('.jx-stage').boundingBox(),b=await note.boundingBox();
  assert.ok(b.x>=bounds.x&&b.x+b.width<=bounds.x+bounds.width&&b.y>=bounds.y&&b.y+b.height<=bounds.y+bounds.height,'caption stays on bench');
 }
 await click(p,'stage-reset');await p.locator('.focus-caption25').waitFor({state:'hidden'});
 await login(p,'c','geo-operator');
 assert.match(await p.locator('.part-picks').innerText(),/选题/);
 assert.doesNotMatch(await p.locator('.part-picks').innerText(),/样品资料/);
});
test('handoff',async p=>{
 await enter(p,'b','sales-rep');
 const result=await p.evaluate(()=>{
  const prior={flows:{}},first={flows:{k:{id:'k',stage:'intake',tasks:[{id:'t1',to:'order-coordinator',from:'sales-rep',status:'pending',label:'核对资料'}]}}};
  if(typeof handoffDelta25!=='function')return 'missing';
  const notice=handoffDelta25(prior,first);
  if(handoffDelta25(first,first))return 'duplicated';
  const send={flows:{k:{id:'k',stage:'intake',tasks:[{...first.flows.k.tasks[0],status:'queued'}]}}};
  if(handoffDelta25(prior,send)||!handoffDelta25(send,first))return 'bad-manual-gate';
  presentRelay25(notice);
  return document.querySelector('.transfer25')?.textContent||'no motion';
 });
 assert.match(result,/跟单客服/);
 await p.waitForTimeout(2150);assert.equal(await p.locator('.transfer25').count(),0);
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length),0);
});
test('gates',async p=>{
 await enter(p,'c','sales-rep');
 const checks=await p.evaluate(()=>{
  const mk=(status,revision,signoffs=[],jobs=[])=>({records:{jobs},flows:{p:{id:'p',delivery:'manual',revision,stage:'testing',tasks:[{id:'t',to:'engineer',from:'test-lead',status}],signoffs}}});
  const names=['安规','EMC'],jobs=names.map((lane,i)=>({id:'j'+i,_case:'p',_lane:lane})),empty={records:{},flows:{}};
  const waiting=mk('queued',1,[],jobs);
  const s={id:'s1',roles:['audit-lead','finance-lead'],status:'pending',sequence:'serial',done:{}};
  const serial=mk('pending',2,[s],jobs);
  return [handoffDelta25(empty,waiting),handoffDelta25(mk('pending',1,[],jobs),serial)?.to,
   handoffDelta25(serial,mk('pending',3,[{...s,done:{'audit-lead':{}}}],jobs))?.to,
   handoffDelta25(serial,mk('returned',3,[s],jobs))?.label];
 });
 assert.deepEqual(checks,[null,['稽核主管'],['财务主管'],'已退回']);
});
test('noGPU',async p=>{
 await p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(t,...args){return /^webgl/.test(t)?null:get.call(this,t,...args)};
 });
 await login(p,'c','sales-rep');await click(p,'lamp-part:6');
 await p.locator('.focus-caption25').waitFor({state:'visible',timeout:1500});
 assert.equal(await p.locator('.stage-fallback .lx-component').count(),7);
 await click(p,'enter:c:sales-rep');await click(p,'object-open');
 await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});
 await login(p,'c','geo-operator');await click(p,'lamp-part:1');await p.waitForTimeout(560);
 assert.equal(await p.locator('.still-layer25').count(),3);
 assert.match(await p.locator('.scene-info').innerText(),/审核与分发/);
});
test('responsive',async p=>{
 for(const width of [1440,1280,390]){
  await p.setViewportSize({width,height:width===390?844:960});
  for(const route of ['','#/roles/c','#/login/c/sales-rep','#/login/a/engineer','#/login/b/executive']){
   await p.goto(entry+route);if(await p.locator('#brand-intro[open]').count())await click(p,'brand-skip');
   await p.waitForTimeout(120);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+route+' '+width);
  }
 }
});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:edge,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const [name,run] of Object.entries(targets)){
   if(process.argv.length>2&&!process.argv.includes(name))continue;
   const p=await browser.newPage({viewport:{width:1440,height:960},offline:true});p.setDefaultTimeout(5000);
   p.on('pageerror',e=>errors.push(name+' '+e.stack));p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request '+req.url())});
   try{await run(p);console.log('PASS',name)}catch(e){errors.push('FAIL '+name+' '+e.stack)}finally{await p.close()}
  }
 }finally{await browser.close()}
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1});
