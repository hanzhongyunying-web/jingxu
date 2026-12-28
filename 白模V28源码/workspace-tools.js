let pendingProjectId='';
const favorites=new Map(),recents=new Map(),draftForms=new Map(),columnModes=new Map();
const UI_STORAGE_KEY=STORAGE_KEY+'.workspace-ui';
function readWorkspacePreferences(){
 try{
  const saved=JSON.parse(localStorage.getItem(UI_STORAGE_KEY)||'{}');
  for(const [key,items] of Object.entries(saved.favorites||{})){
   if(Array.isArray(items))favorites.set(key,items.filter(id=>moduleOf(id)).slice(0,30));
  }
  for(const [key,items] of Object.entries(saved.recents||{})){
   if(Array.isArray(items))recents.set(key,items.filter(item=>moduleOf(item?.module)&&typeof item.id==='string').slice(0,6));
  }
  for(const [key,items] of Object.entries(saved.columns||{})){
   if(Array.isArray(items))columnModes.set(key,new Set(items.filter(item=>typeof item==='string')));
  }
 }catch{/* Workspace preferences are optional when storage is restricted. */}
}
function saveWorkspacePreferences(){
 if(scenarioContext())return;
 try{
  localStorage.setItem(UI_STORAGE_KEY,JSON.stringify({
   favorites:Object.fromEntries(favorites),recents:Object.fromEntries(recents),
   columns:Object.fromEntries(Array.from(columnModes).filter(([key])=>!key.startsWith('scene/')).map(([key,fields])=>[key,[...fields]]))
  }));
 }catch{/* 台账仍可使用。 */}
}
const viewKey=()=>(scenarioContext()?'scene/':'')+currentTier()?.id+'/'+currentRole()?.id+'/'+page;
const userViewKey=()=>currentTier()?.id+'/'+currentRole()?.id;
function captureWorkspaceView(){
 return workspaceContextView({query,statusFilter,metricFilter,sortOrder,mainPage,laneFilter,projectId:selectedFlowId,
  dispatchMode,handoffTab,handoffTeam,handoffDate,handoffQuery,taskId:selectedTaskId,marketSelected,
  branches:[...openGroups], selectedJobs:[...selectedJobs],scroll:window.scrollY,
  tableScroll:$('#ledger-results .table-wrap')?.scrollTop||0,tableLeft:$('#ledger-results .table-wrap')?.scrollLeft||0,
  sidebarScroll:$('.side-scroll')?.scrollTop||0});
}
function rememberWorkspaceView() {
 if(!inWorkspace()||scenarioContext())return;
 const workView=captureWorkspaceView();
 rememberOpenPage(workView);
 history.replaceState({...history.state,workView,path:location.hash},'',location.href);
}
function restoreWorkspaceView() {
 return history.state?.path===location.hash?history.state.workView:null;
}
function ledgerNamespaceReset() {
 selectedFlowId='';selectedTaskId='';laneFilter='';selectedJobs.clear();
}
function getRoleItems(map){
 if(scenarioContext())return [];
 return map.get(userViewKey())||[];
}
function addRecent(module,row) {
 if(scenarioContext()||!row)return;
 const items=getRoleItems(recents);
 recents.set(userViewKey(),[{module,id:row.id},...items.filter(item=>item.module!==module||item.id!==row.id)].slice(0,6));
 saveWorkspacePreferences();
}
function setFavorite(module){
 if(!roleAllows(module)||scenarioContext())return;
 const items=getRoleItems(favorites);
 favorites.set(userViewKey(),items.includes(module)?items.filter(id=>id!==module):[...items,module]);
 saveWorkspacePreferences();
 renderMain();
}
function homeConvenience(){
 const pinned=getRoleItems(favorites).filter(roleAllows);
 const history=getRoleItems(recents).map(item=>[moduleOf(item.module),repository.find(item.module,item.id)]).filter(([,row])=>row);
 if(!pinned.length&&!history.length)return '';
 return `<div class="flow-pair">${pinned.length?flowPanel('star','常用功能',flowBody(actions(pinned.map(id=>btn('nav:'+id,moduleOf(id).name,moduleOf(id).icon)).join('')))):''}
 ${history.length?flowPanel('history','最近访问',history.map(([mod,row])=>recordRow(mod,row)).join('')):''}</div>`;
}
function quickCreate(){
 const items=allowedModules().filter(canWrite).slice(0,10);
 drawer('quick-create','快捷新建','plus',importButton28()+items.map(id=>btn('new:'+id,`<span class="list-text"><b>${moduleOf(id).name}</b></span>`,moduleOf(id).icon,'list-row')).join(''),'从当前岗位常用台账新建。','centered');
}
function shortMetricAction(role){
 const targets={'test-lead':0,'sales-lead':1,'admin-lead':0};
 return Object.hasOwn(targets,role.id)?'metric:'+targets[role.id]:'';
}
function openNextRole(projectId,id){
 const project=workflowCase(projectId);
 const task=project?.tasks.find(task=>task.to===id&&['pending','active'].includes(task.status));
 if(!canSeeFlow(project)||!task)return;
 const tier=currentTier(),role=positionOf(id),target=queueTaskPage(project,task);
 const previouslyEntered=workspacesVisited.has(tier.id+'/'+id);
 if(previouslyEntered){
  unwindDrawerBeforeRoute(()=>{
   rememberWorkspaceView();
   activateWorkspace(tier,role);
   setPortalRoute(['work',tier.id,id,roleAllows(target)?target:'project-view'],{projectId});
  });
  return;
 }
 pendingProjectId=projectId;pendingTaskPage=target;
 freshLogin(tier.id,id);
}
function formPlain(key,label,kind='text',value='',required=true){
 return fieldMarkup(f(key,label,kind,required),value);
}
function formOptions(key,label,values,current='',required=true){
 return fieldMarkup(f(key,label,'select',required,values),current);
}
function flowCheckGroup(name,items){
 return `<div class="full flow-checks">${items.map(([key,label,checked])=>`<label><input type="checkbox" name="${name}" value="${h(key)}" ${checked?'checked':''}> ${h(label)}</label>`).join('')}</div>`;
}
function fieldSelect(name,label,items,required=false){
 return `<div class="field"><label for="fld-${name}">${h(label)}</label><select name="${name}" id="fld-${name}" ${required?'required':''}>
 <option value="">请选择</option>${items.map(([id,title])=>`<option value="${h(id)}">${h(title)}</option>`).join('')}</select></div>`;
}
function processForm(title,subtitle,fields,onSave,returnToParent){
 drawer('workflow-editor',title,'workflow',`<form id="workflow-form"><div class="fields">${fields}</div>${errorBox()}${footer('确认提交')}</form>`,subtitle);
 $('#workflow-form').onsubmit=event=>{
  event.preventDefault();
  try{
   const data=new FormData(event.currentTarget);
   const values=Object.fromEntries(Array.from(data,([name,value])=>[name,value instanceof File?value.name:value]));
   const result=onSave({...values,lanes:data.getAll('lanes'),checks:data.getAll('checks'),jobs:data.getAll('jobs')});
   drawerData.dirty=false;
   if(returnToParent)boardBack(()=>returnToParent(result));
   else closeDrawer(true);
   refreshPage();showToast('已保存');
  }catch(err){formError(err.message);}
 };
}
function quoteToProject(id){
 const quote=repository.find('quotes',id);
 if(!quote || quote.status!=='已确认' || !canEditRecord('quotes',quote)){showToast('请先人工确认报价',true);return;}
 processForm('确认客户下单','关联客户后确认下单，建立唯一订单、应收与检测项目。',
  formPlain('title','项目名称','text',quote.product||quote.title)+formPlain('confirmed','客户确认日期','date',dateKey())+
   formPlain('due','预计交期','date')+formPlain('payDue','预计收款日','date','',false)+
   formOptions('mode','检测方式',['寄样检测','现场检测'])+formPlain('site','现场地点','text','',false)+formPlain('basis','现场检测依据','text','',false)+
  formPlain('amount','确认应收金额（元）','number',quote.min===quote.max?quote.min:'')+
  `<span class="full">检测类别</span>`+flowCheckGroup('lanes',['安规','EMC','性能','其他'].map(lane=>[lane,lane,false]))+
  formPlain('notes','检测范围与资料说明','textarea',quote.notes||'',false),values=>{
   const id=startManagedProject(quote.id,values);
   drawerData.dirty=false;
   openProject(id);
  });
}
function managedForm(id,action,arg){
 const project=workflowCase(id);
 if(!project || !canSeeFlow(project)){showToast('当前岗位无法查看该项目',true);return;}
 if(action.startsWith('task-')){handoffForm(project,action,arg);return;}
 if(!managedRight(project,action)){showToast('当前不能办理该步骤',true);return;}
 const row=rawRow(db,'projects',id);
 const jobs=flowRows(db,'jobs',id);
 const note=(label='说明',value='',required=true)=>formPlain('note',label,'textarea',value,required);
 let fields='',initial={};
 switch(action){
  case 'send-next': fields='<p class="full">'+project.tasks.filter(task=>task.status==='queued'&&task.from===currentRole().id).map(task=>h(positionOf(task.to).name+' · '+task.label)).join('<br>')+'</p>';break;
  case 'sample-register': fields=formPlain('title','样品名称')+formPlain('code','样品编号')+formPlain('quantity','预计数量','number')+note('送样说明','',false);break;
  case 'sample-receive': fields=fieldSelect('sample','待收样品',liveSamples(db,project).filter(row=>row.status==='待收样').map(row=>[row.id,row.title]),true)+formPlain('quantity','实收数量','number')+formPlain('location','库位')+note('数量差异说明','',false);break;
  case 'reply': fields=note('补充说明');break;
  case 'intake-save':case 'intake-return':case 'intake-submit':
   fields=flowCheckGroup('checks',FLOW_CHECKS.map(([key,label])=>[key,label,project.checks[key]]))+
    (action==='intake-return'?note('退回原因'):note('备注','',false));
   break;
  case 'assign': {
   const suggestion=currentTier().handoffs?dispatchSuggestion(row,project):null;
   const ids=arg==='batch'?[...selectedJobs]:[];
   if(arg==='batch'&&!ids.length){showToast('请先勾选要调整的工单',true);return;}
   initial={ids};
   const defaultJob=ids.length ? jobs.find(job=>job.id===ids[0]) : null;
   fields=(suggestion?`<p class="drawer-note full">${h(suggestion.text)}</p>`:'')+(ids.length?`<p class="full">已选择 ${ids.length} 条工单。</p>`:flowCheckGroup('lanes',project.lanes.map(lane=>[lane,lane,project.lanes.length===1])))+
    formPlain('owner','工程师或工位','text',defaultJob?.owner||suggestion?.owner||'',false)+staffOwnerField('jobs',defaultJob?._ownerStaff||suggestion?.person,'engineer')+formPlain('start','计划开始','date',defaultJob?._start||suggestion?.start||dateKey())+
    formPlain('due','预计交期','date',defaultJob?.due||row.due)+fieldSelect('equipment','设备',repository.list('equipment').filter(item=>item.status==='可用').map(item=>[item.id,item.title]))+
    fieldSelect('sample','样品',liveSamples(db,project).map(item=>[item.id,item.title+' · '+item.status]),row.mode==='寄样检测');
   break;
  }
  case 'job-update':case 'job-result': {
   const job=jobs.find(item=>item.id===arg);
   if(!job)return;
   initial={job:arg};
   const transitions={'待执行':['测试中','暂停'],'测试中':['暂停','待复测'],'暂停':['测试中'],'待复测':['测试中','暂停']};
   const opts=action==='job-result'?['完成','待复测']:transitions[job.status]||[];
   fields=formOptions('status','目标状态',opts,opts[0])+
    (action==='job-result'?formOptions('result','检测结论',['合格','不合格','需复测'],'',false):'')+note(action==='job-result'?'检测结果':'备注或原因','',action==='job-result');
   break;
  }
  case 'report-draft':case 'report-submit': {
   const report=flowRows(db,'labreports',id).find(item=>item.status==='编制中');
   fields=formPlain('filename','报告文件名','text',report?.filename||'',action==='report-submit')+note('报告摘要',report?.notes||'');
   break;
  }
  case 'report-return': fields=flowCheckGroup('jobs',jobs.filter(job=>job.status==='完成').map(job=>[job.id,job._lane,false]))+note('复测要求');break;
  case 'report-approve':fields=note('复核意见');break;
  case 'cert-prepare':{
   const cert=flowRows(db,'certs',id)[0];
   fields=formPlain('number','证书编号','text',cert?.number||'')+note('制证资料说明',cert?.notes||'');break;
  }
  case 'finance-receipt':fields=formPlain('amount','本次到账金额（元）','number')+formPlain('date','到账日期','date',dateKey())+formPlain('ref','付款凭证编号');break;
  case 'finance-check':fields=note('财务核对说明');break;
  case 'finance-discrepancy':fields=note('金额或凭证异常说明');break;
  case 'finance-resolve':fields=note('核查结论');break;
  case 'exception-ask':fields=formPlain('due','承诺收款日期','date')+note('特殊账期原因');break;
  case 'exception-allow':case 'exception-deny':fields=note('审批意见');break;
  case 'cert-issue':fields=formPlain('date','签发日期','date',dateKey())+formOptions('term','有效周期',['3 年','5 年'],'3 年')+
   '<label class="full"><input type="checkbox" name="confirm" value="yes" required> 我已核查证书与放行条件，确认人工签发。</label>';break;
  case 'archive':fields=formPlain('filename','归档文件名');break;
 }
 const revision=project.revision;
 processForm(FLOW_BUTTONS[action],row.title,fields,values=>{
  applyManagedAction(id,revision,action,{...values,...initial});
  if(action==='assign')selectedJobs.clear();
 });
}
const handoffTabs=['待我处理','我发出的','处理中','已完成','被退回'];
function workflowTasks() {
 return Object.values(db.flows).flatMap(project=>project.tasks.filter(task=>flowTaskAccess(project,task)).map(task=>({project,task})));
}
function filteredTasks() {
 const role=currentRole().id;
 const search=handoffQuery.trim().toLowerCase();
 return workflowTasks().filter(({project,task})=>{
  const byTab={
   '待我处理':task.status==='pending'&&(isExecutive()||role===task.to||isManager()&&positionOf(task.to)?.department===currentRole().department),
   '我发出的':task.from===role || isExecutive() || isManager()&&positionOf(task.from)?.department===currentRole().department,
   '处理中':task.status==='active','已完成':task.status==='done','被退回':task.status==='returned'
  };
  return byTab[handoffTab]&&(!handoffTeam||[task.from,task.to].some(id=>positionOf(id)?.department===handoffTeam))&&
   (!handoffDate||dateKey(new Date(task.at))===handoffDate)&&(!search||(rawRow(db,'projects',project.id).title+' '+task.label).toLowerCase().includes(search));
 }).sort((a,b)=>b.task.at.localeCompare(a.task.at));
}
function taskDirectory() {
 const matches=filteredTasks();
 const active=matches.find(({task})=>task.id===selectedTaskId)||matches[0];
 $('#handoff-results').innerHTML=`<div class="flow-pair">${flowPanel('workflow','交接列表',matches.length?matches.map(({project,task})=>
  btn('handoff-select:'+task.id,`<span class="list-text"><b>${h(task.label)}</b><small>${h(rawRow(db,'projects',project.id).title)} · ${h(positionOf(task.to)?.name)}</small></span>${pill(FLOW_STATUS[task.status])}`,'','list-row',task.id===active?.task.id?'aria-current="true"':'')).join(''):
  blankStage('workflow','暂无匹配交接','项目核对、派工、报告和核款事项会在这里显示。'))}
  ${active?taskDetails(active.project,active.task):flowPanel('workflow','交接详情',blankStage('workflow','请选择交接事项','查看来源、负责岗位和处理记录。'))}</div>`;
}
function handoffCenter() {
 const tabs=handoffTabs.map(tab=>btn('handoff-tab:'+tab,tab,'','btn small',`aria-pressed="${handoffTab===tab}"`)).join('');
 const teams=DEPARTMENTS.map(item=>`<option value="${item.id}" ${handoffTeam===item.id?'selected':''}>${item.name}</option>`).join('');
 return pageHead('协同交接','查看收发事项，接收、退回或继续办理。')+flowPanel('list-checks','交接事项',
  `<div class="flow-body">${actions(tabs)}<div class="handoff-filters">
  <input id="handoff-q" type="search" aria-label="搜索交接" placeholder="搜索项目或交接事项" value="${h(handoffQuery)}">
  <select id="handoff-team" aria-label="部门筛选"><option value="">全部部门</option>${teams}</select>
  <input id="handoff-date" type="date" aria-label="日期筛选" value="${h(handoffDate)}"></div></div>`)+
  '<div id="handoff-results"></div>'+((handoffRows().length)?handoffPanel(4):'');
}
function taskDetails(project,task) {
 const role=currentRole().id,to=task.to===role,from=task.from===role;
 const make=(action)=>btn('workflow-form:'+project.id+':'+action+':'+task.id,FLOW_BUTTONS[action],'arrow-right');
 const open=['pending','active'].includes(task.status);
 const links=(task.status==='pending'&&to?make('task-accept'):'')+(open&&to?make('task-return')+make('task-transfer'):'')+
  (task.status==='active'&&to?make('task-done'):'')+(task.status==='returned'&&from?make('task-submit'):'');
 const row=rawRow(db,'projects',project.id);
 const pages=Object.keys(FLOW_PAGES).filter(key=>key!=='project-view'&&roleAllows(key)&&FLOW_PAGES[key].stages.includes(project.stage));
 return flowPanel('workflow',h(task.label),flowBody(`<b>${h(row.title)}</b><p>${h(positionOf(task.from)?.name)} → ${h(positionOf(task.to)?.name)} · ${h(FLOW_STATUS[task.status])}</p>
 <p>交期 ${h(row.due||'未定')} · 发送于 ${fullDate(task.at)} · 资料 ${Object.values(project.checks).filter(Boolean).length}/${FLOW_CHECKS.length}${['pending','active'].includes(task.status)&&Date.now()-Date.parse(task.at)>=reminderConfig().handoff*3600000?' · 交接已超时':''}</p>
 ${task.note?`<p>${h(task.note)}</p>`:''}${actions(links+pages.map(key=>btn('flow-nav:'+key+':'+project.id,FLOW_PAGES[key].name,FLOW_PAGES[key].icon)).join('')+
  btn('project-open:'+project.id,'项目全景','folders'))}`)+projectEvents(project));
}
function handoffForm(project,action,taskId) {
 const task=project.tasks.find(item=>item.id===taskId);
 if(!task||!flowTaskAccess(project,task))return;
 const transfer={'certifier':'audit-lead','finance-specialist':'finance-lead','engineer':'test-lead','order-coordinator':'sales-lead','test-lead':'engineer',
  'audit-lead':'certifier','finance-lead':'finance-specialist','sales-lead':'order-coordinator'};
 const intro=['task-accept','task-done'].includes(action)?`<p class="full">${h(task.label)}</p>`:formPlain('note','办理说明','textarea');
 const dest=transfer[task.to],extra=action==='task-transfer'?fieldSelect('to','转交岗位',dest?[[dest,positionOf(dest).name]]:[],true):'';
 processForm(FLOW_BUTTONS[action],task.label,intro+extra,values=>applyManagedAction(project.id,project.revision,action,{...values,task:taskId}));
}
function messages() {
 const waiting=workflowTasks().filter(({task})=>task.to===currentRole().id&&['active','pending'].includes(task.status));
 const workflowAlerts=queueRows([...signoffQueue('mine'),...signoffQueue('late'),...homeQueueData('returned')]);
 const due=reminders();
 const approvals=repository.list('approvals').filter(row=>row.status==='待审批');
 const arrears=Object.values(db.flows).filter(project=>canSeeFlow(project)&&['tail','closed'].includes(project.stage)&&
  ['accounting','business'].includes(currentRole().department)&&flowBalance(project).balance>0);
 const group=(title,body)=>`<section class="drawer-section"><h3>${title}</h3>${body||'<p>暂无记录。</p>'}</section>`;
 drawer('messages','消息中心','bell',
  group('待办与交接',workflowAlerts+waiting.map(({project,task})=>btn('flow-nav:'+queueTaskPage(project,task)+':'+project.id,h(task.label),'workflow','list-row')).join(''))+
  group('审批',approvals.slice(0,5).map(row=>recordRow(moduleOf('approvals'),row)).join(''))+
  group('临期及异常',due.slice(0,12).map(reminderRow).join('')+arrears.map(project=>btn('project-open:'+project.id,
   h(rawRow(db,'projects',project.id).title)+' · 特批欠款待催收','wallet','list-row')).join('')));
}
function chooseVisibleColumns(module){
 const all=secondaryFields(moduleOf(module));
 const hidden=columnModes.get(viewKey())||new Set();
 drawer('visible-columns','显示列','sliders-horizontal',
 `<form id="visible-columns"><div class="flow-checks">${all.map(field=>`<label><input type="checkbox" name="column" value="${h(field.key)}" ${!hidden.has(field.key)?'checked':''}>${h(field.label)}</label>`).join('')}</div>${footer('应用显示列')}</form>`,
 '业务字段与完整导出保持不变。','centered');
 $('#visible-columns').onsubmit=event=>{
  event.preventDefault();
  const shown=new FormData(event.currentTarget).getAll('column');
  columnModes.set(viewKey(),new Set(all.filter(field=>!shown.includes(field.key)).map(field=>field.key)));
  saveWorkspacePreferences();
  closeDrawer(true);paintLedger();
 };
}
function copyMissing(id) {
 const project=workflowCase(id);if(!canSeeFlow(project))return;
 const text=FLOW_CHECKS.filter(([key])=>!project.checks[key]).map(([,label])=>'• '+label).join('\n');
 if(!text){showToast('资料已核对齐全');return;}
 drawer('missing','缺失资料清单','clipboard-list',`<textarea class="missing-text" readonly rows="7">${h(text)}</textarea><p>可选中文字复制。</p>`,'','centered');
 $('.missing-text').select();
}
