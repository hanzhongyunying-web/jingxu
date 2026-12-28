
const OFFICE_MODULES = ['approvals','notices','knowledge','worklogs'];
const ROLE_HOME_ACTIONS = {
 'sales-rep':[['new:inquiries','新建询盘','inbox'],['quote-wizard','快速报价','calculator'],['v24:followup','记录跟进','messages-square'],['case-action:sales-help','申请主管协助','users-round']],
 'order-coordinator':[['nav:intake','核对送检资料','clipboard-list'],['v24:queue:returned','查看退回事项','rotate-ccw'],['nav:intake','预登记送样','package'],['nav:project-view','跟进项目','folders']],
 'geo-operator':[['new:topics','创建选题','search'],['text-service:geo','创作内容','sparkles'],['nav:content','审核与排期','calendar-range'],['nav:mentions','登记提及结果','radar']],
 engineer:[['nav:testing','办理检测工单','flask-conical'],['nav:standards','查标准版本','book-open'],['case-action:test-raw','登记原始检测记录','file-text']],
 'equipment-keeper':[['case-action:equipment-check','设备点检','list-checks'],['case-action:equipment-cal','校准登记','calendar-clock'],['new:alarms','登记设备故障','bell-ring'],['nav:equipment','设备管理','activity']],
 certifier:[['nav:certification','办理制证与复核','award'],['nav:archives','查看项目档案','folders'],['new:certs','登记外部证书','plus']],
 'sample-keeper':[['nav:sample-intake','确认实收','package'],['v24:sample:领用','登记领用','arrow-right'],['v24:sample:退回','登记退样','rotate-ccw'],['nav:samples','查看样品台账','folders']],
 'quality-specialist':[['text-service:watch','核查官网版本','scan-line'],['new:quality','登记质量问题','badge-alert'],['case-action:qa-verify','验证整改','check'],['nav:standards','管理标准资料','book-open']],
 'finance-specialist':[['nav:settlement','核对项目到账','wallet'],['nav:invoices','处理开票','receipt'],['nav:payables','供应商付款','arrow-right'],['nav:receivables','查看应收台账','list-checks']],
 'admin-buyer':[['office-approvals','处理申请','clipboard-check'],['new:purchase','发起采购','shopping-bag'],['case-action:office-assets','资产领用与归还','package'],['nav:outsourcing','委外管理','folders']],
 'training-specialist':[['case-action:hr-employee','办理人员变更','id-card'],['new:courses','安排培训','graduation-cap'],['text-service:quiz','出题与测验','list-checks'],['nav:progress','查看考核进度','chart-line']],
 'new-hire':[['learning','继续学习','book-open'],['text-service:exam','开始测验','list-checks'],['text-service:practice','情景对练','messages-square'],['training-assessment','查看学习点评','graduation-cap']]
};
const WORK_QUEUE = {mine:'待我处理',waiting:'等别人处理',returned:'已退回',late:'逾期与临期'};
const PROJECT_SECTIONS = [
 ['overview','项目概览',[]],['customer','客户与沟通',['clients','inquiries','followups']],
 ['order','报价与订单',['quotes','orders']],['sample','样品',['samples','moves']],['test','检测与报告',['jobs','labreports']],
 ['cert','证书与档案',['certs','archives']],['money','收付款',['receivables','payables','invoices','costs']],
 ['history','操作历史',[]]
];
const workHomeTabs = new Map();
const projectSectionTabs = new Map();
const projectSearch = new Map();
let pendingTaskPage='';
let selectedOffice = 'approvals';

function readV24Work(input) {
 if(input==null)return {};
 if(typeof input!=='object'||Array.isArray(input))throw Error('扩展数据结构无效');
 const work={};
 if(input.cases!==undefined){
  if(!Array.isArray(input.cases)||!input.cases.every(row=>row&&typeof row.id==='string'&&typeof row.type==='string'&&typeof row.values==='object'&&row.values&&!Array.isArray(row.values)&&Array.isArray(row.events)&&['draft','pending','returned','done'].includes(row.status)&&positionOf(row.owner)&&positionOf(row.reviewer)))throw Error('办理记录结构无效');
  work.cases=input.cases;
 }
 if(input.rules!==undefined)work.rules=validateRuleSet(input.rules);
 if(input.alerts!==undefined){
  if(!input.alerts || typeof input.alerts!=='object'||Array.isArray(input.alerts))throw Error('催办配置无效');
  work.alerts=validateReminders(input.alerts);
 }
 if(input.read!==undefined){
  if(!Array.isArray(input.read)||!input.read.every(item=>typeof item==='string'))throw Error('通知阅读记录无效');
  work.read=input.read;
 }
 return work;
}

function officeReviewer(role,kind) {
 const manager=POSITIONS.find(item=>item.department===role.department&&item.scope==='department');
 if(kind==='报销')return role.id==='finance-lead'?'admin-lead':'finance-lead';
 if(role.scope==='department')return role.id==='admin-lead'?'finance-lead':'admin-lead';
 return manager?.id||'admin-lead';
}

function officeVisible(module,row,role=currentRole()) {
 if(!row||!role)return false;
 const owner=row._creator===role.id || row._requester===role.id;
 if(module==='approvals')return owner||row._approver===role.id||(isExecutive()&&row.status!=='草稿');
 if(module==='notices')return owner||row.status==='已发布'&&(!row.audience||row.audience==='全员'||
  [departmentOf(role.department)?.name,role.name].includes(row.audience))||role.id==='admin-lead';
 if(module==='knowledge')return owner||row.status==='可学习'&&(!row.audience||row.audience==='全员'||
  [departmentOf(role.department)?.name,role.name].includes(row.audience))||role.id==='admin-lead';
 return null;
}

function officeCanEdit(module,row){
 if(module==='approvals'){
  return (row._requester||row._creator)===currentRole().id&&['草稿','退回'].includes(row.status);
 }
 if(['notices','knowledge'].includes(module)){
  return ['training-specialist','admin-lead'].includes(currentRole().id)&&
   (currentRole().id==='admin-lead'||row._creator===currentRole().id);
 }
 return null;
}

function normalizeOfficeRecord(data,module,row,old) {
 if(module==='approvals'){
  const owner=currentRole();
  requireFlow(!old||owner.id===(old._requester||old._creator),'请用审批操作处理该申请');
  requireFlow(['草稿','待审批','退回'].includes(row.status),'审批结论须由指定主管办理');
  requireFlow(row.status!=='退回'||old?.status==='退回','请用退回操作填写审批意见');
  if(row.start&&row.end)requireFlow(row.end>=row.start,'结束日期不能早于开始日期');
  if(row.status==='待审批'){
   requireFlow(row.notes,'请填写申请说明');
   if(['请假','出差'].includes(row.kind))requireFlow(row.start&&row.end,'请选择申请起止日期');
   if(['报销','采购'].includes(row.kind))requireFlow(Number(row.amount)>0,'请填写申请金额');
  }
  row._requester=owner.id;
  row._approver=officeReviewer(owner,row.kind);
  row._assignee=row.status==='待审批'?row._approver:owner.id;
  row.reviewer=positionOf(row._approver).name;
  row._officeLog=old?._officeLog||'[]';
  if(row.status==='待审批'&&old?.status!=='待审批')addOfficeLog(row,'提交申请',row.notes);
 }
}

function addOfficeLog(row,label,note) {
 let history;
 try{history=JSON.parse(row._officeLog||'[]');}catch{history=[];}
 if(!Array.isArray(history))history=[];
 history.push({label,note,role:currentRole().id,at:nowISO()});
 row._officeLog=JSON.stringify(history);
}

function decideOffice(id,accepted){
 const row=repository.find('approvals',id);
 if(!row||row._approver!==currentRole().id||row.status!=='待审批')return;
 processForm(accepted?'同意申请':'退回申请',row.title,formPlain('note','审批意见','textarea'),values=>{
  transaction(data=>{
   const saved=rawRow(data,'approvals',id);
   requireFlow(saved?.updated===row.updated&&saved.status==='待审批','申请已更新，请重新打开');
   const note=flowText(values.note,'审批意见');
   addOfficeLog(saved,accepted?'已通过':'退回',note);
   flowPatch(data,'approvals',saved,{status:accepted?'已通过':'退回',_assignee:saved._requester});
   appendActivity(data,'更新','approvals',saved.title,id);
  });
 });
}

function officePrint(row){
 let log;
 try{log=JSON.parse(row._officeLog||'[]');}catch{log=[];}
 const text=[row.title,row.kind+' · '+row.status,'申请岗位 '+(positionOf(row._requester||row._creator)?.name||'—'),
  '指定审批人 '+(row.reviewer||'—'),row.start?'期间 '+row.start+' 至 '+row.end:'',row.amount?'金额 '+row.amount+' 元':'',row.notes,
  ...log.map(item=>fullDate(item.at)+' '+(positionOf(item.role)?.name||'')+' '+item.label+' '+item.note)].filter(Boolean);
 drawer('print','申请与签核记录','receipt','<div class="jx-print">'+text.map(line=>'<p>'+h(line)+'</p>').join('')+'</div>'+
  '<div class="form-actions">'+btn('office-print','打印记录','receipt','btn primary')+'</div>','可用浏览器打印或另存 PDF');
}

function officeRecordControls(module,row){
 if(module==='approvals'){
  let log;
  try{log=JSON.parse(row._officeLog||'[]');}catch{log=[];}
  const decisions=row._approver===currentRole().id&&row.status==='待审批'?btn('office-decide:'+row.id+':yes','同意','check','btn primary')+
   btn('office-decide:'+row.id+':no','退回','rotate-ccw'):'';
  return '<div class="drawer-section"><h3>办理记录</h3>'+log.map(item=>'<p>'+h(fullDate(item.at)+' · '+(positionOf(item.role)?.name||'')+' · '+item.label+' · '+item.note)+'</p>').join('')+
   '<div class="form-actions">'+decisions+btn('office-preview:'+row.id,'查看可打印记录','receipt')+'</div></div>';
 }
 if(module==='notices'&&row.status==='已发布'){
  const read=db.work.read?.includes(currentRole().id+'/'+row.id);
  return '<div class="form-actions">'+(read?pill('已读','teal'):btn('office-read:'+row.id,'确认已读','check'))+'</div>';
 }
 return '';
}

function officeWorkspace(tab='approvals'){
 const labels={approvals:'我的申请',notices:'通知',knowledge:'岗位知识',worklogs:'工作汇报'};
 selectedOffice=labels[tab]?tab:'approvals';
 const actionBar=Object.entries(labels).map(([id,title])=>btn('office-tab:'+id,title,'',selectedOffice===id?'btn primary':'btn','aria-pressed="'+(selectedOffice===id)+'"')).join('');
 const rows=repository.list(selectedOffice).filter(row=>selectedOffice!=='approvals'||(row._requester||row._creator)===currentRole().id);
 const heading=labels[selectedOffice],def=moduleOf(selectedOffice);
 const create=selectedOffice==='approvals'?btn('office-new','新建申请','plus','btn primary'):
  selectedOffice==='worklogs'?btn('report','整理工作汇报','file-text','btn primary'):'';
 return pageHead('我的办公','',create)+'<div class="form-actions spacer-bottom">'+actionBar+
  (isManager()?btn('office-approvals','处理待审批申请','clipboard-check'):'')+'</div>'+
  flowPanel(def.icon,heading,rows.length?rows.map(row=>recordRow(def,row)).join(''):blankStage(def.icon,'暂无'+heading,selectedOffice==='approvals'?'从这里提交请假、出差、报销、采购或用印。':'发布或登记后可在此查看。'));
}

function officeInbox(){
 const rows=repository.list('approvals').filter(row=>row._approver===currentRole().id&&row.status==='待审批');
 drawer('office-inbox','待我审批','clipboard-check',rows.length?rows.map(row=>recordRow(moduleOf('approvals'),row)).join(''):blankStage('clipboard-check','暂无待审批申请','提交到本岗位的申请将出现在这里。'));
}

function queueStage(task){
 if(task.to==='sample-keeper')return 'sample-intake';
 const routes={'order-coordinator':'intake','test-lead':'dispatch',engineer:'testing',certifier:'certification',
  'audit-lead':'certification','finance-specialist':'settlement','finance-lead':'settlement','sales-lead':'settlement'};
 return routes[task.to]||'project-view';
}
function queueTaskPage(project,task){
 if(task.to==='test-lead' && flowRows(db,'labreports',project.id).some(row=>row.status==='待复核'))return 'review';
 return queueStage(task);
}
function queueOwnedBy(task,role){
 if(task.to===role.id||task.from===role.id)return true;
 return role.scope==='department' && [task.from,task.to].some(id=>positionOf(id)?.department===role.department);
}
function homeQueueData(mode) {
 const role=currentRole();
 const result=[];
 for(const project of Object.values(db.flows)){
  if(!canSeeFlow(project))continue;
  const record=rawRow(db,'projects',project.id);
  for(const task of project.tasks.filter(item=>queueOwnedBy(item,role))){
   const previous=task.status==='returned'&&task.from===role.id;
   const mine=['pending','active'].includes(task.status)&&task.to===role.id || task.status==='queued'&&task.from===role.id;
   const waiting=['pending','active'].includes(task.status)&&task.from===role.id&&task.to!==role.id;
   if(!(mode==='mine'?mine:mode==='waiting'?waiting:mode==='returned'?previous:false))continue;
   if(previous&&project.stage==='closed')continue;
   const target=mine&&task.status!=='queued'?queueTaskPage(project,task):'project-view';
   result.push({key:task.id,title:task.label,meta:record.title+' · '+(positionOf(task.to)?.name||'')+' · '+FLOW_STATUS[task.status],
    action:'flow-nav:'+(roleAllows(target)?target:'project-view')+':'+project.id,at:task.at,icon:'workflow'});
  }
 }
 if(mode==='mine'){
  for(const {module,record} of pendingRecords().filter(item=>!item.record._case)){
   result.push({key:record.id,title:record.title,meta:module.name+' · '+record.status,
    action:'detail:'+module.id+':'+record.id,at:record.updated,icon:module.icon});
  }
 }
 const relevant=repository.list('approvals').filter(row=>({
  mine:row._approver===role.id&&row.status==='待审批',waiting:row._requester===role.id&&row.status==='待审批',
  returned:row._requester===role.id&&row.status==='退回'
 })[mode]);
 for(const row of relevant)if(!result.some(item=>item.key===row.id)){
  result.push({key:row.id,title:row.title,meta:'事项审批 · '+row.status,action:'detail:approvals:'+row.id,at:row.updated,icon:'clipboard-check'});
 }
 for(const row of caseQueue(mode)){
  result.push({key:row.id,title:row.title,meta:CASE_ACTIONS[row.type].name+' · '+CASE_STATE[row.status],action:'case-record:'+row.id,at:row.updated,icon:'folders'});
 }
 result.push(...signoffQueue(mode));
 if(mode==='late')return result.concat(reminders().map(({module,record,days})=>({key:record.id,title:record.title,
  meta:module.name+' · '+(days<0?'已逾期 '+(-days)+' 天':'剩余 '+days+' 天'),action:'detail:'+module.id+':'+record.id,
  at:recordDeadline(module.id,record),icon:'calendar-clock'})),handoffOverdue().map(({project,task})=>({key:task.id,title:task.label,meta:'交接已超时 · '+rawRow(db,'projects',project.id).title,action:'flow-nav:'+queueTaskPage(project,task)+':'+project.id,at:task.at,icon:'calendar-clock'})));
 return result.sort((a,b)=>b.at.localeCompare(a.at));
}

function queueRows(rows) {
 return rows.map(item=>btn(item.action,'<span class="list-text"><b>'+h(item.title)+'</b><small>'+h(item.meta)+'</small></span>',item.icon,'list-row')).join('');
}

function personalWorkHome(){
 const role=currentRole(),key=userViewKey(),active=workHomeTabs.get(key)||'mine';
 const names=Object.entries(WORK_QUEUE);
 const data=Object.fromEntries(names.map(([id])=>[id,homeQueueData(id)]));
 const short=ROLE_HOME_ACTIONS[role.id]||[];
 const utilities=[['office-open:approvals','我的申请','clipboard-check'],['office-open:notices','通知','bell'],
  ['office-open:knowledge','岗位知识','book-open'],['office-open:worklogs','工作汇报','file-text']];
 const drafts=[...draftForms.keys()].filter(item=>item.startsWith(key+'/')).map(item=>item.split('/').slice(-2));
 const quotes=[...quoteDrafts.entries()].filter(([draftKey])=>draftKey.startsWith(key+'/报价/'));
 const quoteActions=quotes.map(([draftKey,draft])=>btn('quote-resume:'+draftKey.split('/').at(-1),'继续 '+h(draft.title||'内部参考报价'),'calculator','btn small')).join('');
 const savedDrafts=flowPanel('file-text','我的草稿',flowBody(drafts.length||quotes.length?actionDrafts(drafts)+actions(quoteActions):'暂无本次会话暂存的表单。'));
 return buildDesk25(role,active,data,short,utilities,savedDrafts);
}

function actionDrafts(drafts){
 return actions(drafts.filter(([module])=>canWrite(module)).map(([module,id])=>
  btn('v24:resume:'+module+':'+id,'继续 '+h(moduleOf(module).name),'file-text','btn small')).join(''));
}

function sampleIntakeContent(record,project){
 const list=liveSamples(db,project);
 return flowPanel('package','送样登记与实收',flowBody(list.length?list.map(sample=>recordRow(moduleOf('samples'),sample)).join(''):
  '<p>等待跟单客服完成送样预登记。</p>'),'scene-sample',flowButton(project,'sample-receive','确认实收',undefined,true));
}

function projectModules(record,project,modules){
 return modules.filter(roleAllows).flatMap(module=>repository.list(module).filter(row=>{
  if(module==='clients')return record.client===row.id;
  if(module==='inquiries')return record.inquiry===row.id;
  if(module==='followups')return row.inquiry===record.inquiry;
  if(module==='quotes')return project.quote===row.id;
  if(module==='moves')return liveSamples(db,project).some(sample=>sample.id===row.sample);
  if(module==='invoices')return flowRows(db,'orders',record.id).some(order=>order.id===row.order);
  return row._case===record.id||row.project===record.id;
 }).map(row=>recordRow(moduleOf(module),row)));
}

function projectSections(record,project){
 const available=PROJECT_SECTIONS.filter(([, ,modules])=>!modules.length||modules.some(roleAllows));
 const section=available.find(([id])=>projectSectionTabs.get(record.id)===id)||available[0];
 const tabs='<nav class="form-actions jx-section-tabs" aria-label="项目资料分区">'+available.map(([id,label])=>
  btn('project-section:'+record.id+':'+id,label,'',id===section[0]?'btn small primary':'btn small','aria-pressed="'+(id===section[0])+'"')).join('')+'</nav>';
 let content;
 if(section[0]==='overview'){
  const open=project.tasks.filter(task=>['queued','pending','active'].includes(task.status));
  const missing=FLOW_CHECKS.filter(([key])=>!project.checks[key]).map(([,label])=>label);
  content='<div class="jx-facts"><div><b>缺少资料</b><p>'+h(missing.join('、')||'清单已核对')+'</p></div>'+
   '<div><b>当前与下一步</b><p>'+h(open.map(task=>positionOf(task.to)?.name+' · '+task.label).join('、')||'暂无待办')+'</p></div></div>'+
   (currentTier().risks?btn('project-copilot:'+record.id,'项目副驾','sparkles'):'');
 }else{
  const rows=projectModules(record,project,section[2]);
  content=section[0]==='history'?projectEvents(project):rows.length?rows.join(''):'<p>暂无关联记录。</p>';
 }
 return flowPanel('folders','项目资料与办理记录',flowBody(tabs+content));
}

function runV24Action(key,a,b,c,d,el){
 if(runServiceAction(key,a,b)||runRulesAction(key,a,b))return;
 if(key==='quote-resume'){
  const draft=quoteDrafts.get(userViewKey()+'/报价/'+a);
  if(draft)quoteWizard(a==='new'?'':draft.inquiry===a?a:'',a!=='new'&&draft.id===a?a:'');
  return;
 }
 if(key==='sales-loss'){lostInquiryAnalysis();return;}
 if(key==='case-edit'){caseForm(a,'',b);return;}
 if(key==='sample-move'){sampleMove(a,b);return;}
 if(key==='quote-edit'){quoteWizard('',a);return;}
 if(key==='geo-transition'){advanceGeo(a,b);return;}
 if(key==='client-import'){clientsCsvImport();return;}
 if(key==='client-import-confirm'){saveClientCsv();return;}
 if(key==='client-template'){exportFile('\ufeff客户名称,联系人,联系方式,邮箱,目标市场\n','客户导入空白模板.csv','text/csv');return;}
 if(key==='geo-batch'){geoBatch();return;}
 if(key==='customer-prospects'){customerProspects();return;}
 if(key==='version-impact'){versionImpact();return;}
 if(key==='training-assessment'){trainingAssessment();return;}
 if(key==='forecast'){recordForecast();return;}
 if(key==='invoice-from-order'){
  const order=repository.find('orders',a);
  if(order&&order.status==='已签约'&&canWrite('invoices'))editor('invoices','',{order:a,client:order.client,title:order.title+' · 开票',status:'待开票'});
  return;
 }
 if(key==='invoice-request'){if(a)invoiceRequest(a);else invoiceRequests();return;}
 const actions24={
  'work-queue':()=>{if(WORK_QUEUE[a]){workHomeTabs.set(userViewKey(),a);renderMain();}},
  'office-open':()=>{selectedOffice=a||'approvals';go('office');if(page==='office')renderMain();},
  'office-tab':()=>{selectedOffice=a;renderMain();},
  'office-approvals':officeInbox,'office-new':()=>officeNew(),
  'office-decide':()=>decideOffice(a,b==='yes'),'office-preview':()=>{const row=repository.find('approvals',a);if(row)officePrint(row);},
  'office-print':()=>window.print(),
  'office-read':()=>{const row=repository.find('notices',a);if(row?.status==='已发布'){transaction(data=>{const read=data.work.read||=[];const k=currentRole().id+'/'+a;if(!read.includes(k))read.push(k);});detail('notices',a,false,true);}},
  'project-section':()=>{if(repository.find('projects',a)){projectSectionTabs.set(a,b);renderMain();}},
  'project-copilot':()=>projectCopilot(a),
  'quote-wizard':()=>quoteWizard(a),
  'text-service':()=>openService(a,b),
  'learning':learningWorkspace,
  'feature-check':featureCheck,
  'feature-preview':()=>previewFeature(a,b),
  'routing-rules':routingRules,
  'handoff-settings':reminderSettings,
  'case-action':()=>caseForm(a,b),
  'case-record':()=>caseRecord(a),
  'case-review':()=>reviewCase(a,b),
  'case-list':()=>caseList(a),
  'v24':()=>v24Shortcut(a,b,c)
 };
 actions24[key]?.();
}

function v24Shortcut(action, key, id){
 if(action==='queue'&&WORK_QUEUE[key])return drawer('queue',WORK_QUEUE[key],'list-checks',queueRows(homeQueueData(key))||blankStage('list-checks','暂无事项',''));
 if(action==='resume'&&canWrite(key))return editor(key,id==='new'?'':id);
 if(action==='followup'){
  const rows=repository.list('inquiries');
  return drawer('v24-followup','选择待跟进询盘','messages-square',rows.length?rows.map(row=>
   btn('flow:inquiries:'+row.id+':followups:inquiry',h(row.title),'messages-square','list-row')).join(''):
   blankStage('inbox','暂无询盘','请先创建询盘，跟进记录会自动关联。',btn('new:inquiries','新建询盘','plus')));
 }
 if(action==='sample'){
  const rows=repository.list('samples').filter(row=>SAMPLE_MOVES[key]?.from.includes(row.status));
  return drawer('v24-sample',key+'样品','package',rows.length?rows.map(row=>btn('sample-move:'+row.id+':'+key,h(row.title),'package','list-row')).join(''):
   blankStage('package','暂无可办理样品','先确认样品实收，再办理流转。',btn('nav:sample-intake','查看样品收件','package')));
 }
}

function officeNew() {
 const fields=repository.fields('approvals').filter(field=>!['reviewer','owner','status'].includes(field.key));
 processForm('新建办公申请','提交后自动送至指定主管。',fields.map(field=>fieldMarkup(field,'',field.key==='title')).join('')+
  formOptions('submitStatus','保存方式',['待审批','草稿'],'待审批'),values=>repository.save('approvals',{...values,status:values.submitStatus}));
}
