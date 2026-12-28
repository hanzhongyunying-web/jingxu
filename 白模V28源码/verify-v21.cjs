const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const entry=pathToFileURL(path.resolve(__dirname,'../JX-Platform-Blank-V2.3.html')).href;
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
async function workflowTests(p,title,exception){
 const id=await quoteProject(p,title);
 const duplicate=await p.evaluate(id=>{
  const project=workflowCase(id);
  try {startManagedProject(project.quote,{title:'重复创建',amount:'1000',lanes:['安规'],due:'2031-11-20'});}
  catch(error){return error.message;}
 },id);
 assert.match(duplicate,/已发起项目/);
 const fields=await p.evaluate(()=>FLOW_CHECKS.map(([key])=>'[name="checks"][value="'+key+'"]'));
 await rolePage(p,'order-coordinator');
 await click(p,'nav:handoffs');
 await operate(p,id,'task-accept',{}, {arg:await p.evaluate(id=>workflowCase(id).tasks[0].id,id)});
 await click(p,'nav:intake');
 await click(p,'flow-select:'+id);
 await operate(p,id,'intake-submit',{}, {error:'请核对所有'});
 if(exception){
  await operate(p,id,'intake-return',{note:'缺少铭牌'});
  await rolePage(p,'sales-rep');
  await click(p,'nav:project-view');
  await click(p,'flow-select:'+id);
  assert.match(await main(p),/缺少铭牌/);
  await operate(p,id,'reply',{note:'已补充铭牌'});
  await rolePage(p,'order-coordinator');
  await click(p,'nav:intake');
  await click(p,'flow-select:'+id);
 }
 await operate(p,id,'intake-submit',{}, {checks:fields});
 await rolePage(p,'test-lead');
 await p.getByRole('button',{name:'查看待派工'}).click();
 assert.equal(await p.locator('#ledger-status').inputValue(),'待派工');
 await click(p,'nav:dispatch');
 await click(p,'flow-select:'+id);
 await operate(p,id,'assign',{owner:'隔离验收工程师',start:'2031-11-15',due:'2031-11-20'},
  {checks:['[name="lanes"][value="EMC"]','[name="lanes"][value="安规"]']});
 await click(p,'dispatch-mode:排期');
 assert.match(await main(p),/2031-11-15 至 2031-11-20/);
 await click(p,'dispatch-mode:列表');
 assert.equal(await p.locator('[data-select-job]').count(),2);
 await p.locator('[data-select-job]:enabled').first().check();
 await operate(p,id,'assign',{owner:'验收-已调整',due:'2031-11-21'},{arg:'batch'});
 await rolePage(p,'engineer');
 await click(p,'nav:testing');
 await click(p,'flow-select:'+id);
 const jobs=await p.evaluate(id=>flowRows(db,'jobs',id).map(item=>item.id),id);
 for(const jid of jobs){
  await operate(p,id,'job-update',{status:'测试中'},{arg:jid});
  await operate(p,id,'job-result',{status:'完成',note:'检测记录已填写'},{arg:jid});
 }
 await operate(p,id,'report-draft',{filename:'report-draft.pdf',note:'草稿摘要'});
 await operate(p,id,'report-submit',{filename:'report-v1.pdf',note:'提交复核'});
 await rolePage(p,'test-lead');
 await click(p,'nav:review');
 await click(p,'flow-select:'+id);
 if(exception){
  await operate(p,id,'report-return',{note:'指定安规复测'}, {checks:['[name="jobs"][value="'+jobs[0]+'"]']});
  await rolePage(p,'engineer');
  await click(p,'nav:testing');
  await click(p,'flow-select:'+id);
  await operate(p,id,'job-update',{status:'测试中'},{arg:jobs[0]});
  await operate(p,id,'job-result',{status:'完成',note:'复测结果已填写'},{arg:jobs[0]});
  await operate(p,id,'report-submit',{filename:'report-v2.pdf',note:'复测后提交'});
  await rolePage(p,'test-lead');
  await click(p,'nav:review');
  await click(p,'flow-select:'+id);
  assert.match(await main(p),/report-v1.pdf/);
  assert.match(await main(p),/report-v2.pdf/);
 }
 await operate(p,id,'report-approve',{note:'规则复核通过'});
 await rolePage(p,'certifier');
 await click(p,'nav:certification');
 await click(p,'flow-select:'+id);
 await operate(p,id,'cert-prepare',{number:title+'-证书号',note:'已核对资料'});
 await rolePage(p,'audit-lead');
 await click(p,'nav:certification');
 await click(p,'flow-select:'+id);
 assert.equal(await p.locator('[data-action$=":cert-issue"]').count(),0);
 await rolePage(p,'finance-specialist');
 await click(p,'nav:settlement');
 await click(p,'flow-select:'+id);
 const today=await p.evaluate(()=>dateKey());
 await operate(p,id,'finance-receipt',{amount:'400',date:today,ref:title+'-凭证1'});
 await operate(p,id,'finance-receipt',{amount:'700',date:today,ref:title+'-超额'},{error:'不能超过未收'});
 await operate(p,id,'finance-check',{note:'已核对到账凭证'});
 assert.match(await main(p),/仍有未收款/);
 if(exception){
  await rolePage(p,'sales-lead');
  await click(p,'nav:settlement');
  await click(p,'flow-select:'+id);
  await operate(p,id,'exception-ask',{due:'2031-11-28',note:'验收测试账期'});
  await rolePage(p,'finance-lead');
  await click(p,'nav:settlement');
  await click(p,'flow-select:'+id);
  await operate(p,id,'exception-allow',{note:'同意分期，继续催收'});
 }else {
  await operate(p,id,'finance-receipt',{amount:'600',date:today,ref:title+'-凭证2'});
  await operate(p,id,'finance-check',{note:'已收齐并核对'});
  await operate(p,id,'finance-discrepancy',{note:'凭证附件待核查'});
  await rolePage(p,'audit-lead');
  await click(p,'nav:certification');
  await click(p,'flow-select:'+id);
  assert.equal(await p.locator('[data-action$=":cert-issue"]').count(),0);
  await rolePage(p,'finance-lead');
  await click(p,'nav:settlement');
  await click(p,'flow-select:'+id);
  await operate(p,id,'finance-resolve',{note:'凭证已核对'});
  await rolePage(p,'finance-specialist');
  await click(p,'nav:settlement');
  await click(p,'flow-select:'+id);
  await operate(p,id,'finance-check',{note:'二次确认到账'});
 }
 await rolePage(p,'audit-lead');
 await click(p,'nav:certification');
 await click(p,'flow-select:'+id);
 await operate(p,id,'cert-issue',{date:today,term:'3 年'},{checks:['[name="confirm"]']});
 await operate(p,id,'archive',{filename:'证书归档.pdf'});
 await rolePage(p,'sales-rep');
 await click(p,'nav:project-view');
 await click(p,'flow-select:'+id);
 assert.match(await main(p),/结案/);
 const result=await p.evaluate(id=>{
  const v=workflowCase(id);
  const row=rawRow(db,'projects',id);
  return [v.stage,rawRow(db,'quotes',v.quote).status,flowRows(db,'certs',id)[0].status,flowRows(db,'archives',id).length,flowBalance(v).balance,
   rawRow(db,'inquiries',row.inquiry)?.status];
 },id);
 assert.deepEqual(result,['closed','已结案','有效',1,exception?60000:0,'已成单']);
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:edge});
 try{
  const p=await b.newPage({viewport:{width:1440,height:960},offline:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(4500);
  const errors=[],net=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('request',request=>{if(/^https?:/.test(request.url()))net.push(request.url());});
  await scenarioTests(p);
  await workflowTests(p,'TEST-资料退回及特批结案',true);
  await workflowTests(p,'TEST-正常收齐后结案',false);
  assert.deepEqual(errors,[]);
  assert.deepEqual(net,[]);
  console.log('流程验收通过 · 退回补资料、双线派工、复测保留报告版本、分次收款、超额拦截、特批留痕、人工签发、结案同步');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
