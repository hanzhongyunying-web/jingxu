const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const entry=pathToFileURL(path.resolve(__dirname,'../JX-Platform-Demo-V2.8.html')).href+'?blank=1';
const edge=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const click=(p,action)=>p.locator('[data-action="'+action+'"]:visible').first().click();
const rolePage=async(p,role,tier='b')=>{
 await p.goto(entry+'#/login/'+tier+'/'+role);
 await click(p,'enter:'+tier+':'+role);
 assert.equal(await p.evaluate(()=>currentRole().id),role);
};
const main=p=>p.locator('#main').innerText();
const check=async(p,selector)=>p.locator(selector).check();
async function fill(p,fields){
 for(const [name,value] of Object.entries(fields)){
  const field=p.locator('#fld-'+name);
  if(await field.evaluate(el=>el.tagName==='SELECT'))await field.selectOption(value);
  else await field.fill(value);
 }
}
async function submit(p,form,expected=''){
 await p.locator('#'+form+' button[type=submit]').click();
 if(expected)assert.match(await p.locator('#form-error').innerText(),new RegExp(expected));
 else if(form==='workflow-form')await p.locator('#dialog').waitFor({state:'hidden'});
 else await p.locator('#record-form').waitFor({state:'hidden'});
}
async function openWorkflow(p,id,action,arg){
 await click(p,'workflow-form:'+id+':'+action+(arg?':'+arg:''));
}
async function operate(p,id,action,fields={},opts={}){
 await openWorkflow(p,id,action,opts.arg);
 await fill(p,fields);
 for(const selector of opts.checks||[]) await check(p,selector);
 await submit(p,'workflow-form',opts.error);
 if(opts.error){
  const accept=dialog=>dialog.accept();
  p.on('dialog',accept);
  try{await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});}
  finally{p.off('dialog',accept);}
 }
}
async function quoteProject(p,title){
 await rolePage(p,'sales-rep');
 await click(p,'nav:inquiries');
 await click(p,'new:inquiries');
 await fill(p,{title:title+' 询盘',notes:'测试使用的需求摘要'});
 await submit(p,'record-form');
 await p.locator('[data-action^="flow:inquiries:"][data-action$=":quotes:inquiry"]').click();
 await fill(p,{title,product:'验收投光灯',status:'已确认',min:'1000',max:'1000'});
 await submit(p,'record-form');
 await p.locator('[data-action^="flow:quotes:"][data-action$=":projects:quote"]').click();
 await fill(p,{title,due:'2031-11-20',amount:'1000'});
 await check(p,'[name="lanes"][value="EMC"]');
 await check(p,'[name="lanes"][value="安规"]');
 await submit(p,'workflow-form');
 assert.match(await main(p),new RegExp(title));
 return p.evaluate(()=>Object.values(db.flows).find(flow=>repository.find('projects',flow.id)?.title===document.querySelector('.flow-heading h2')?.textContent).id);
}

const inside=(page,action)=>page.locator('#dialog [data-action="'+action+'"]').first().click();
async function openLedger(page,module,group){
 const item=page.locator('[data-action="nav:'+module+'"]:visible');
 if(!await item.count())await click(page,'group:'+group);
 await click(page,'nav:'+module);
}
async function allPaths(page){
 await page.goto(entry);
 assert.equal(await page.evaluate(()=>Object.keys(db.records).length),0);
 const roles=await page.evaluate(()=>POSITIONS.map(role=>role.id));
 let count=0;
 for(const tier of ['a','b','c']){
  for(const role of [...roles,...(tier==='a'?[]:['executive'])]){
   await rolePage(page,role,tier);
   assert.ok(await page.locator('#main h1').textContent());
   assert.equal(await page.evaluate(()=>Object.keys(db.records).length),0);
   assert.equal(await page.evaluate(()=>currentTier().id),tier);
   count++;
  }
 }
 assert.equal(count,56);
 for(const width of [1440,1280,390]){
  await page.setViewportSize({width,height:width===390?844:960});
  for(const [tier,role] of [['a','sales-rep'],['b','test-lead'],['c','executive']]){
   await rolePage(page,role,tier);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
 }
 console.log('56 条岗位路径、三种宽度及初始零业务记录');
}
async function confirmFeedback(p,pattern){
 await p.waitForFunction(source=>window.__relayLog.some(line=>new RegExp(source).test(line)),pattern.source,{timeout:3600});
 await p.evaluate(()=>window.__relayLog=[]);
}
async function manualWorkflow(p){
 const inside=action=>p.locator('#dialog [data-action="'+action+'"]').first().click();

const wp=async(id,action,vals,opts={})=>operate(p,id,action,vals,opts);
const role=async(id,dest,tier='a')=>{await rolePage(p,id,tier);if(dest)await click(p,'nav:'+dest);};
const close=async()=>{if(await p.locator('#dialog').isVisible()){await inside('close');await p.locator('#dialog').waitFor({state:'hidden'})}};
const ledgers=async(mod,group)=>{if(!await p.locator('[data-action="nav:'+mod+'"]:visible').count())await click(p,'group:'+group);await click(p,'nav:'+mod);};
const add=async(mod,values)=>{await click(p,'new:'+mod);await fill(p,values);await submit(p,'record-form');};
const title='临时自测全流程';
await role('sales-rep');await ledgers('clients','sales');await add('clients',{title:'仅本地验收客户',status:'合作中',history:'老客户已核验',market:'欧盟'});const client=await p.evaluate(()=>db.records.clients[0].id);await close();
await ledgers('inquiries','sales');await add('inquiries',{title,client,market:'欧盟'});await inside('quote-wizard:'+await p.evaluate(()=>db.records.inquiries[0].id));
await fill(p,{product:'JX-test',market:'欧盟',power:'100W'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{title,scope:'安规与 EMC',min:'1000',max:'1000'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{status:'已确认'});await p.locator('#quote-wizard-form [name=confirmed]').check();await p.locator('#quote-wizard-form button[type=submit]').click();
await p.locator('#dialog [data-action$=":projects:quote"]').click();await fill(p,{title,due:'2040-01-02',mode:'寄样检测',amount:'1000'});
await p.locator('[name=lanes][value=安规]').check();await p.locator('[name=lanes][value=EMC]').check();await submit(p,'workflow-form');
const id=await p.evaluate(()=>Object.keys(db.flows)[0]);console.log('after order',await p.evaluate(()=>[db.records.orders.length,db.records.receivables.length,Object.values(db.flows)[0].tasks[0].status]));
await p.waitForTimeout(180);
assert.deepEqual(await p.evaluate(()=>window.__relayLog),[],'Manual handoff should not play before confirming');
await wp(id,'send-next',{});
await confirmFeedback(p,/已交接.*跟单客服/);
await role('order-coordinator','intake');await wp(id,'sample-register',{title:'验收样件',code:'QA-LAMP',quantity:'2'});
const sample=await p.evaluate(()=>db.records.samples[0].id);
await wp(id,'send-next',{});
const checks=await p.evaluate(()=>FLOW_CHECKS.map(([key])=>'[name="checks"][value="'+key+'"]'));
await wp(id,'intake-submit',{}, {checks});await p.locator('[data-action="nav:intake"]').click();await p.locator('[data-action="nav:project-view"]').click();await wp(id,'send-next',{});
await role('test-lead','dispatch');await wp(id,'assign',{owner:'验收工位',start:'2038-01-01',due:'2040-01-02',sample},{checks:['[name="lanes"][value="安规"]','[name="lanes"][value="EMC"]']});await wp(id,'send-next',{});
const jobs=await p.evaluate(()=>db.records.jobs.map(j=>j.id));
await role('engineer','testing');await wp(id,'job-update',{status:'测试中'},{arg:jobs[0],error:'确认样品实收'});
await role('sample-keeper','sample-intake');await wp(id,'sample-receive',{sample,quantity:'2',location:'测试库位'});console.log('sample received',await p.evaluate(()=>db.records.samples[0].status));
await role('engineer','testing');for(const jid of jobs){await wp(id,'job-update',{status:'测试中'},{arg:jid});await wp(id,'job-result',{result:'合格',status:'完成',note:'仅验证流程'},{arg:jid});}
await wp(id,'report-submit',{filename:'qa-report.pdf',note:'双项已完成'});await wp(id,'send-next',{});
await role('test-lead','review');await wp(id,'report-approve',{note:'验收复核通过'});await wp(id,'send-next',{});
await role('certifier','certification');await wp(id,'cert-prepare',{number:'QA-CERT-01',note:'仅用于核对'});
const today=await p.evaluate(()=>dateKey());
await role('finance-specialist','settlement');await wp(id,'finance-receipt',{amount:'400',date:today,ref:'QA-PAID-1'});await wp(id,'finance-check',{note:'核对首款'});await wp(id,'send-next',{});
await role('sales-lead','settlement');await wp(id,'exception-ask',{due:'2040-02-05',note:'老客分期'});await wp(id,'send-next',{});
await role('finance-lead','settlement');await wp(id,'exception-allow',{note:'同意至承诺日期'});
await role('audit-lead','certification');await wp(id,'cert-issue',{date:today,term:'3 年'},{checks:['[name="confirm"]']});await wp(id,'archive',{filename:'QA-archive.pdf'});await wp(id,'send-next',{});
console.log('待尾款',await p.evaluate(()=>[db.records.projects[0].status,db.records.certs[0].status,db.records.orders.length,db.records.receivables[0].paid]));
await role('finance-specialist','settlement');await wp(id,'finance-receipt',{amount:'600',date:today,ref:'QA-PAID-2'});await wp(id,'finance-check',{note:'核对尾款'});
assert.deepEqual(await p.evaluate(()=>[db.records.projects[0].status,db.records.quotes[0].status,db.records.certs[0].status,db.records.orders.length,db.records.receivables[0].paid]),['已完成','已结案','有效',1,'1000.00']);
console.log('A 档手动交接、寄样开测门槛、唯一订单、特批、归档后收尾款并结案通过');
}
async function collaborativeWorkflow(p){
 const inside=action=>p.locator('#dialog [data-action="'+action+'"]').first().click();

const wp=async(id,action,vals,opts={})=>operate(p,id,action,vals,opts);
const role=async(id,dest,tier='b')=>{await rolePage(p,id,tier);if(dest)await click(p,'nav:'+dest);};
const close=async()=>{if(await p.locator('#dialog').isVisible()){await inside('close');await p.locator('#dialog').waitFor({state:'hidden'})}};
const ledgers=async(mod,group)=>{if(!await p.locator('[data-action="nav:'+mod+'"]:visible').count())await click(p,'group:'+group);await click(p,'nav:'+mod);};
const add=async(mod,values)=>{await click(p,'new:'+mod);await fill(p,values);await submit(p,'record-form');};
const title='临时自测全流程';
await role('sales-rep');await ledgers('clients','sales');await add('clients',{title:'仅本地验收客户',status:'合作中',history:'老客户已核验',market:'欧盟'});const client=await p.evaluate(()=>db.records.clients[0].id);await close();
await ledgers('inquiries','sales');await add('inquiries',{title,client,market:'欧盟'});await inside('quote-wizard:'+await p.evaluate(()=>db.records.inquiries[0].id));
await fill(p,{product:'JX-test',market:'欧盟',power:'100W'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{title,scope:'安规与 EMC',min:'1000',max:'1000'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{status:'已确认'});await p.locator('#quote-wizard-form [name=confirmed]').check();await p.locator('#quote-wizard-form button[type=submit]').click();
await p.locator('#dialog [data-action$=":projects:quote"]').click();await fill(p,{title,due:'2040-01-02',mode:'寄样检测',amount:'1000'});
await p.locator('[name=lanes][value=安规]').check();await p.locator('[name=lanes][value=EMC]').check();
await p.evaluate(()=>{
 window.originalSetItem=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,value){
  if(key===STORAGE_KEY)throw new Error('预设存储失败');
  return window.originalSetItem.call(this,key,value);
 };
});
try{
 await submit(p,'workflow-form','浏览器未能保存');
 assert.equal(await p.evaluate(()=>Object.keys(db.flows).length),0);
 assert.deepEqual(await p.evaluate(()=>window.__relayLog),[]);
}finally{await p.evaluate(()=>Storage.prototype.setItem=window.originalSetItem)}
await submit(p,'workflow-form');
const id=await p.evaluate(()=>Object.keys(db.flows)[0]);assert.equal(await p.evaluate(()=>Object.values(db.flows)[0].tasks[0].status),'pending');
await confirmFeedback(p,/已交接.*业务员.*跟单客服.*临时自测全流程/);

await role('order-coordinator','intake');await wp(id,'sample-register',{title:'验收样件',code:'QA-LAMP',quantity:'2'});
const sample=await p.evaluate(()=>db.records.samples[0].id);

const checks=await p.evaluate(()=>FLOW_CHECKS.map(([key])=>'[name="checks"][value="'+key+'"]'));
await wp(id,'intake-submit',{}, {checks});await p.locator('[data-action="nav:intake"]').click();await p.locator('[data-action="nav:project-view"]').click();
await role('test-lead','dispatch');await wp(id,'assign',{owner:'验收工位',start:'2038-01-01',due:'2040-01-02',sample},{checks:['[name="lanes"][value="安规"]','[name="lanes"][value="EMC"]']});
const jobs=await p.evaluate(()=>db.records.jobs.map(j=>j.id));
await role('engineer','testing');await wp(id,'job-update',{status:'测试中'},{arg:jobs[0],error:'确认样品实收'});
await role('sample-keeper','sample-intake');await wp(id,'sample-receive',{sample,quantity:'2',location:'测试库位'});console.log('sample received',await p.evaluate(()=>db.records.samples[0].status));
await role('engineer','testing');for(const jid of jobs){await wp(id,'job-update',{status:'测试中'},{arg:jid});await wp(id,'job-result',{result:'合格',status:'完成',note:'仅验证流程'},{arg:jid});}
await wp(id,'report-submit',{filename:'qa-report.pdf',note:'双项已完成'});
await role('test-lead','review');await wp(id,'report-approve',{note:'验收复核通过'});
await role('certifier','certification');await wp(id,'cert-prepare',{number:'QA-CERT-01',note:'仅用于核对'});
const today=await p.evaluate(()=>dateKey());
await role('finance-specialist','settlement');await wp(id,'finance-receipt',{amount:'400',date:today,ref:'QA-PAID-1'});await wp(id,'finance-check',{note:'核对首款'});
await role('sales-lead','settlement');await wp(id,'exception-ask',{due:'2040-02-05',note:'老客分期'});
await role('finance-lead','settlement');await wp(id,'exception-allow',{note:'同意至承诺日期'});
await role('audit-lead','certification');await wp(id,'cert-issue',{date:today,term:'3 年'},{checks:['[name="confirm"]']});await wp(id,'archive',{filename:'QA-archive.pdf'});
console.log('待尾款',await p.evaluate(()=>[db.records.projects[0].status,db.records.certs[0].status,db.records.orders.length,db.records.receivables[0].paid]));
await role('finance-specialist','settlement');await wp(id,'finance-receipt',{amount:'600',date:today,ref:'QA-PAID-2'});await wp(id,'finance-check',{note:'核对尾款'});
assert.deepEqual(await p.evaluate(()=>[db.records.projects[0].status,db.records.quotes[0].status,db.records.certs[0].status,db.records.orders.length,db.records.receivables[0].paid]),['已完成','已结案','有效',1,'1000.00']);
console.log('B 档自动派发、寄样开测门槛、唯一订单、特批、归档后收尾款并结案通过');
}
async function branchedWorkflow(p){
 const inside=action=>p.locator('#dialog [data-action="'+action+'"]').first().click();

await rolePage(p,'executive','c');
if(!await p.locator('[data-action="nav:settings"]:visible').count())await click(p,'menu');
await click(p,'nav:settings');await click(p,'routing-rules');await inside('rule-editor');
await fill(p,{name:'测试会签规则',trigger:'report-approve',field:'amount',op:'至少',value:'500',hours:'2',escalate:'exec'});
await p.locator('[name=roles][value=sales-lead]').check();await p.locator('[name=roles][value=quality-lead]').check();
await p.locator('[name=enabled]').check();
await p.locator('#jx-rule-form button[type=submit]').click();await p.getByRole('button',{name:/测试会签规则/}).waitFor();await inside('rule-demo');
await fill(p,{trigger:'report-approve',amount:'1000',balance:'1000',mode:'现场检测'});await p.locator('#jx-rule-demo button[type=submit]').click();
assert.match(await p.locator('#jx-rule-out').innerText(),/命中/);
await fill(p,{amount:'100'});await p.locator('#jx-rule-demo button[type=submit]').click();assert.match(await p.locator('#jx-rule-out').innerText(),/未命中/);
console.log('configured',await p.evaluate(()=>db.work.rules[0]));

await inside('close');await p.locator('#dialog').waitFor({state:'hidden'});

const wp=async(id,action,vals,opts={})=>operate(p,id,action,vals,opts);
const role=async(id,dest,tier='c')=>{await rolePage(p,id,tier);if(dest)await click(p,'nav:'+dest);};
const close=async()=>{if(await p.locator('#dialog').isVisible()){await inside('close');await p.locator('#dialog').waitFor({state:'hidden'})}};
const ledgers=async(mod,group)=>{if(!await p.locator('[data-action="nav:'+mod+'"]:visible').count())await click(p,'group:'+group);await click(p,'nav:'+mod);};
const add=async(mod,values)=>{await click(p,'new:'+mod);await fill(p,values);await submit(p,'record-form');};
const title='临时自测全流程';
await role('sales-rep');await ledgers('clients','sales');await add('clients',{title:'仅本地验收客户',status:'合作中',history:'老客户已核验',market:'欧盟'});const client=await p.evaluate(()=>db.records.clients[0].id);await close();
await ledgers('inquiries','sales');await add('inquiries',{title,client,market:'欧盟'});await inside('quote-wizard:'+await p.evaluate(()=>db.records.inquiries[0].id));
await fill(p,{product:'JX-test',market:'欧盟',power:'100W'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{title,scope:'安规与 EMC',min:'1000',max:'1000'});await p.locator('#quote-wizard-form button[type=submit]').click();
await fill(p,{status:'已确认'});await p.locator('#quote-wizard-form [name=confirmed]').check();await p.locator('#quote-wizard-form button[type=submit]').click();
await p.locator('#dialog [data-action$=":projects:quote"]').click();await fill(p,{title,due:'2040-01-02',mode:'现场检测',site:'隔离验收地点',basis:'现场委托说明',amount:'1000'});
await p.locator('[name=lanes][value=安规]').check();await p.locator('[name=lanes][value=EMC]').check();await submit(p,'workflow-form');
const id=await p.evaluate(()=>Object.keys(db.flows)[0]);console.log('after order',await p.evaluate(()=>[db.records.orders.length,db.records.receivables.length,Object.values(db.flows)[0].tasks[0].status]));
await confirmFeedback(p,/已交接.*跟单客服/);
await click(p,'nav:project-view');
await click(p,'object-open:'+id);
await click(p,'object-layer:files:'+id);
assert.match(await p.locator('#dialog').innerText(),/临时自测全流程/);
await inside('close');await p.locator('#dialog').waitFor({state:'hidden'});
await role('order-coordinator','intake');
const checks=await p.evaluate(()=>FLOW_CHECKS.map(([key])=>'[name="checks"][value="'+key+'"]'));
await wp(id,'intake-submit',{}, {checks});await role('test-lead','dispatch');await wp(id,'assign',{owner:'验收工位',start:'2038-01-01',due:'2040-01-02'},{checks:['[name="lanes"][value="安规"]','[name="lanes"][value="EMC"]']});
const jobs=await p.evaluate(()=>db.records.jobs.map(j=>j.id));
await role('engineer','testing');for(const jid of jobs){await wp(id,'job-update',{status:'测试中'},{arg:jid});await wp(id,'job-result',{result:'合格',status:'完成',note:'仅验证流程'},{arg:jid});}

await wp(id,'report-submit',{filename:'qa-report.pdf',note:'双项已完成'});
await role('test-lead','review');
assert.equal(await p.locator('[data-action$=":report-approve"][data-action^="workflow-form"]').count(),0);
await p.locator('[data-action^="signoff-start:"]').click();await p.locator('[data-action^="signoff-list:"]').waitFor();
assert.equal(await p.evaluate(()=>Object.values(db.flows)[0].signoffs[0].status),'pending');
await confirmFeedback(p,/已发起会签.*(业务主管.*质量主管|质量主管.*业务主管)/);
for(const reviewer of ['sales-lead','quality-lead']){
 await role(reviewer);await click(p,'messages');await p.locator('#dialog [data-action^="signoff-open:"]').click();
 await fill(p,{note:'已人工确认'});await submit(p,'workflow-form');
}
assert.equal(await p.evaluate(()=>Object.values(db.flows)[0].signoffs[0].status),'done');
await role('test-lead','review');await wp(id,'report-approve',{note:'两岗已会签'});
assert.equal(await p.evaluate(()=>[Object.values(db.flows)[0].stage,db.records.orders.length].join('/')),'release/1');
console.log('C 现场检查、自动派发、条件命中后双人并行会签，阻止提前复核通过');

}
async function officeAndInspection(p){
 const clickInside=action=>inside(p,action);
 await rolePage(p,'sales-rep','b');
 await click(p,'nav:settings');await click(p,'feature-check');await p.locator('#fld-checkTier').selectOption('a');
 await p.locator('#fld-checkSearch').fill('证书签发');
 await p.getByRole('button',{name:'打开 证书签发条件核对',exact:true}).click();
 assert.match(await p.locator('#dialog').innerText(),/前置条件/);
 assert.equal(await p.locator('#fld-preview-number').inputValue(),'');
 await p.keyboard.press('Escape');await p.locator('#feature-rows').waitFor();await clickInside('close');await p.locator('#dialog').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>Object.keys(db.records).length),0);
 await click(p,'nav:office');await click(p,'office-new');
 await fill(p,{title:'验收请假',kind:'请假',start:'2027-01-12',end:'2027-01-12',notes:'仅验证流转'});
 await submit(p,'workflow-form');
 assert.equal(await p.evaluate(()=>repository.list('approvals')[0]._approver),'sales-lead');
 await rolePage(p,'engineer','b');
 assert.equal(await p.evaluate(()=>repository.list('approvals').length),0);
 await rolePage(p,'sales-lead','b');
 await click(p,'nav:office');await click(p,'office-approvals');await p.locator('#dialog [data-action^="detail:approvals:"]').click();
 await p.locator('#dialog [data-action$=":no"]').click();await fill(p,{note:'补充说明'});await submit(p,'workflow-form');
 assert.equal(await p.evaluate(()=>repository.list('approvals')[0].status),'退回');
 console.log('功能检查表、待配置空表单、全员办公及主管退回');
}
async function scenarioTests(p){
 await rolePage(p,'sales-rep');
 await click(p,'nav:inquiries');
 await click(p,'new:inquiries');
 await fill(p,{title:'仅普通台账记录'});
 await submit(p,'record-form');
 const stored=await p.evaluate(()=>localStorage.getItem(STORAGE_KEY));
 await p.goto(entry);
 const widths=[[1440,960],[1366,768],[1280,800],[390,844]];
 for(const [width,height] of widths){
  await p.setViewportSize({width,height});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await p.locator('.scenario-hero').count(),1);
  if(width===1366)assert.equal(await p.locator('.tier-enter').evaluateAll(nodes=>nodes.every(node=>node.getBoundingClientRect().bottom<=innerHeight)),true);
 }
 await p.setViewportSize({width:1440,height:960});
 for(const tier of ['a','b','c']){
  await click(p,'scene-choose:0');
  await click(p,'scene-start:'+tier+':0');
  for(let i=0;i<10;i++){
   await click(p,'scene-jump:'+i);
   const actual=await p.evaluate(()=>({tier:currentTier().id,role:currentRole().id,page,at:scenario.index,
    expected:SCENE_STEPS[scenario.index],highlight:!!document.querySelector('.scene-highlight'),records:Object.keys(db.records).length}));
   assert.equal(actual.tier,tier);
   assert.equal(actual.at,i);
   assert.equal(actual.role,actual.expected.role);
   assert.equal(actual.page,actual.expected.page);
   assert.equal(actual.records,0);
   assert.equal(actual.highlight,true);
  }
  await click(p,'scene-next');
  assert.equal(await p.locator('.scene-finish').count(),1);
  await click(p,'scene-review');
  assert.match(await main(p),tier==='a'?/主管看板/:/企业(?:智能)?经营大屏/);
  await click(p,'scene-exit');
 }
 await click(p,'scene-choose:0');
 await click(p,'scene-start:b:0');
 await p.locator('#scene-speed').selectOption('2');
 await p.waitForFunction(()=>scenario?.index===1,{},{timeout:7500});
 await click(p,'scene-toggle');
 assert.equal(await p.evaluate(()=>scenario.running),false);
 await p.locator('#scene-range').fill('0');
 await click(p,'scene-toggle');
 await click(p,'new:inquiries');
 assert.equal(await p.evaluate(()=>scenario.manual),true);
 await fill(p,{title:'仅演示内存记录'});
 await submit(p,'record-form');
 assert.equal(await p.evaluate(()=>db.records.inquiries.length),1);
 await p.keyboard.press('Escape');
 await click(p,'scene-caption');
 await click(p,'scene-toggle');
 assert.equal(await p.locator('#scenario-caption').isHidden(),true);
 await click(p,'scene-full');
 await p.waitForFunction(()=>document.fullscreenElement!==null);
 await click(p,'scene-full');
 await p.waitForFunction(()=>document.fullscreenElement===null);
 await click(p,'scene-exit');
 assert.equal(await p.evaluate(()=>localStorage.getItem(STORAGE_KEY)),stored);
 await rolePage(p,'sales-rep');
 await click(p,'nav:inquiries');
 assert.match(await main(p),/仅普通台账记录/);
 assert.doesNotMatch(await main(p),/仅演示内存记录/);
 console.log('场景验收通过 · 30 个节点组合、全屏、字幕、倍速自动前进、接管和内存隔离');
}

async function run(){
 const browser=await chromium.launch({headless:true,executablePath:edge,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const verify of [allPaths,officeAndInspection,manualWorkflow,collaborativeWorkflow,branchedWorkflow,scenarioTests]){
   if(process.argv[2]&&!process.argv.includes(verify.name))continue;
   const context=await browser.newContext({viewport:{width:1440,height:960},offline:true,reducedMotion:'reduce'});
   await context.addInitScript(()=>{
    window.__relayLog=[];
    new MutationObserver(changes=>{for(const item of changes)for(const el of item.addedNodes){
     if(el.nodeType===1&&el.matches('.transfer25'))window.__relayLog.push(el.textContent.replace(/\s+/g,''));
    }}).observe(document,{childList:true,subtree:true});
   });
   const page=await context.newPage();page.setDefaultTimeout(7500);
   const exceptions=[],network=[];
   page.on('pageerror',error=>exceptions.push(error.message));
   page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
   try{
    await verify(page);
    assert.deepEqual(exceptions,[]);
    assert.deepEqual(network,[]);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
