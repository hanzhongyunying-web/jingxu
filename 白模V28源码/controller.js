function showToast(message,error=false){
 const toast=$('#toast');toast.innerHTML=(error?icon('circle-alert',19):brandSuccessMark())+`<span>${h(message)}</span>`;
 toast.className=error?'error-toast':'';toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4600);
}
function svgHeading(name,ico,desc){
 return `<div class="drawer-head"><span class="tileicon indigo">${icon(ico,23)}</span><div><h2 id="dialog-title">${name}</h2>${desc?`<p>${desc}</p>`:''}</div>${btn('close','','x','iconbtn','aria-label="关闭浮层"')}</div>`;
}
const errorBox=()=>'<p id="form-error" class="form-error" role="alert" hidden></p>';
function formError(msg){const targeted=$('#form-error');if(targeted){targeted.textContent=msg;targeted.hidden=false;}else showToast(msg,true);}
function footer(label){
 return `<div class="form-footer">${btn('board-back','取消','','btn')}<button class="btn primary" type="submit">${icon('check',18)} ${label}</button></div>`;
}
function fieldMarkup(field,value='',auto=false){
 const {key,label,type,required,options}=field;
 const name=`name="${h(key)}" id="fld-${h(key)}" ${required?'required':''} ${auto?'data-autofocus':''}`;
 let input='';
 if(type==='textarea'){
  input=`<textarea ${name} rows="${key==='notes'?6:4}" maxlength="25000">${h(value)}</textarea>`;
 }else if(type==='link'||type==='select'){
  const choices=type==='link'?repository.list(options).map(row=>[row.id,row.title]):options.map(opt=>[opt,opt]);
  if(type==='link' && value && !choices.some(([id])=>id===value)) choices.push([value,'已关联记录']);
  input=`<select ${name}><option value="">请选择</option>${choices.map(([val,title])=>`<option value="${h(val)}" ${val===value?'selected':''}>${h(title)}</option>`).join('')}</select>${type==='link'&&!choices.length?`<small>${moduleOf(options).name}暂无记录${required?'，请先在该台账建立记录':''}。</small>`:''}`;
 }else if(type==='file'){
  input=`<input ${name} type="file" accept=".pdf,.xlsx,.xls,.csv,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp,.zip,.dwg"><small>${value?'已登记 '+h(value)+'。':'支持选取本地资料。'}仅保存文件名。</small><input type="hidden" name="${h(key)}_prior" value="${h(value)}">`;
 }else{
  const isNumber=['number','signed','percent'].includes(type);
  const range=type==='percent'?' min="0" max="100"':type==='number'?' min="0"':'';
  input=`<input ${name} type="${isNumber?'number':type}" value="${h(value)}"${isNumber?` step="any"${range}`:' maxlength="2000"'}>`;
 }
 return `<div class="field ${['textarea','file','url'].includes(type)?'full':''}"><label for="fld-${h(key)}">${h(label)}${required?'<span aria-hidden="true"> *</span>':''}</label>${input}</div>`;
}
function editor(module,id='',prefill={},flow=null){
 const def=moduleOf(module),old=id?repository.find(module,id):null;
 if(!def || (id ? !canEditRecord(module,old) : !flow && !canWrite(module))){showToast('当前岗位无法编辑这条记录',true);return;}
 const fields=repository.fields(module);
 const draftKey=userViewKey()+'/'+module+'/'+(id||flow?.id||'new');
 const savedDraft=!scenarioContext()?draftForms.get(draftKey):null;
 const initial={status:def.states[0],...prefill,...old,...savedDraft};
 const positions=flow?[]:assignablePositions(module);
 const defaultPosition=old ? assignedRole(module,old)?.id : assignmentFor(module,false);
 const assignField=positions.length?`<div class="field"><label for="fld-_assignee">接收岗位</label>
  <select id="fld-_assignee" name="_assignee"><option value="">保留默认分派</option>${positions.map(role=>`<option value="${role.id}" ${defaultPosition===role.id?'selected':''}>${role.name}</option>`).join('')}</select></div>`:'';
 const receiver=flow && positionOf(assignmentFor(module,true));
 const display=field=>{
  const canCreate=field.type==='link'&&canWrite(field.options)&&(['clients','inquiries'].includes(field.options)||!repository.list(field.options).length);
  return fieldMarkup(field,initial[field.key]??'',field.key==='title')+(canCreate?`<div class="full inline-create">${btn('create-ref:'+field.options+':'+field.key,'快速创建'+moduleOf(field.options).name,'plus','quiet')}</div>`:'');
 };
 const staffLists=module==='staff'?'<datalist id="staff-departments">'+DEPARTMENTS.map(dept=>'<option value="'+h(dept.name)+'"></option>').join('')+'</datalist>'+
  '<datalist id="staff-positions">'+POSITIONS.map(role=>'<option value="'+h(role.name)+'"></option>').join('')+'</datalist>':'';
 const base=fields.filter(field=>['title','owner','status'].includes(field.key)), rest=fields.filter(field=>!base.includes(field));
 const draftButton=!scenarioContext()?btn('keep-form-draft','暂存草稿','file-text','btn'):'';
 drawer('editor',old?'编辑记录':'新建记录',def.icon,`${receiver?`<p class="drawer-note">保存后交给 ${receiver.name}，并保留来源关联。</p>`:''}
  ${savedDraft?'<p class="drawer-note">已恢复本次页面会话暂存的草稿。</p>':''}
  <form id="record-form"><div class="fields"><h3 class="full">基本信息</h3>${base.map(display).join('')}${assignField}${staffOwnerField(module,initial._ownerStaff)}
  <h3 class="full">业务资料</h3>${rest.map(display).join('')}</div>${errorBox()}${draftButton}${footer('保存记录')}</form>`,def.name);
 drawerData={draftKey,module,id,prefill,flow,dirty:false};
 if(staffLists){
  const form=$('#record-form');form.insertAdjacentHTML('beforeend',staffLists);
  $('#fld-department').setAttribute('list','staff-departments');$('#fld-position').setAttribute('list','staff-positions');
 }
 $('#record-form').oninput=()=>{drawerData.dirty=true;};
 $('#record-form').onsubmit=e=>{
  e.preventDefault();const form=new FormData(e.target);const record={};
  for(const field of fields){const val=form.get(field.key);record[field.key]=field.type==='file'?val?.name||form.get(field.key+'_prior')||'':val??'';}
  try{
   if (flow) record[flow.key]=flow.id;
   record._assignee=form.get('_assignee')||'';
   if(form.has('_ownerStaff'))record._ownerStaff=form.get('_ownerStaff');
   const saved=repository.save(module,record,old,flow);
   draftForms.delete(draftKey);
   drawerData.dirty=false;
   refreshPage();
   if (repository.find(module,saved.id)) showSavedRecord(module,saved.id);
   else closeDrawer(true);
   showToast(flow?'已保存并交接':'记录已保存');
  }catch(err){formError(err.message);}
 };
}
function linkedTo(module,row){
 return allRecords().filter(({module:def,record})=>def.fields.some(field=>field.type==='link'&&field.options===module&&record[field.key]===row.id));
}
function detail(module,id,legacy=false,replace=false){
 const row=repository.find(module,id),def=moduleOf(module);
 if(!row){closeDrawer();showToast('此记录已不存在',true);return;}
 addRecent(module,row);
 if(!legacy && module==='projects'){openProject(row.id);return;}
 if(!legacy && row._case && !['samples','moves'].includes(module)){
  const targets={jobs:isManager()?'dispatch':'testing',labreports:isManager()?'review':'testing',receivables:'settlement',certs:'certification'};
  const target=targets[module];
  if(target&&roleAllows(target))go(target,{projectId:row._case});
  else openProject(row._case);
  return;
 }
 const from=def.flow.filter(([to,,key])=>canStartFlow(module,row,to,key)).map(([to,label,key])=>btn('flow:'+module+':'+id+':'+to+':'+key,h(label),'arrow-up-right','btn small')).join('');
 const related=linkedTo(module,row);
 const fields=repository.fields(module).filter(field=>field.key!=='title'&&field.key!=='status');
 drawer('detail',h(row.title),def.icon,`<div class="record-top">${pill(row.status,typeState(row))}<span>更新于 ${fullDate(row.updated)}</span></div>
 <dl class="detail-fields"><div><dt>接收岗位</dt><dd>${h(assignedRole(module,row)?.name || '待分派')}</dd></div>${fields.map(field=>`<div class="${field.type==='textarea'?'full':''}"><dt>${h(field.label)}</dt><dd>${field.type==='link'&&repository.find(field.options,row[field.key])?btn('detail:'+field.options+':'+row[field.key],h(showField(field,row[field.key])),'arrow-up-right','text-link'):h(showField(field,row[field.key]))}</dd></div>`).join('')}</dl>
 ${officeRecordControls(module,row)}${recordExtraActions(module,row)}
 ${from?`<div class="drawer-section"><h3>发起下一步</h3><div class="form-actions">${from}</div></div>`:''}
 ${related.length?`<div class="drawer-section"><h3>关联记录</h3><div class="related">${related.map(x=>recordRow(x.module,x.record)).join('')}</div></div>`:''}
 <div class="form-footer">${canEditRecord(module,row)?`<button type="button" class="quiet danger" data-action="remove:${h(module)}:${h(id)}">${icon('trash-2',17)} 删除</button>${btn('edit:'+module+':'+id,'编辑记录','pencil','btn primary')}`:btn('board-back','关闭详情','','btn')}</div>`,def.name,'sheet',{replace});
 if (drawerView==='detail') Object.assign(drawerData,{module,id,legacy});
}
function startFlow(from,id,to,key){
 const old=repository.find(from,id),dest=moduleOf(to);
 if(!dest||!canStartFlow(from,old,to,key))return;
 if(from==='inquiries'&&to==='quotes'&&!scenarioContext()){quoteWizard(id);return;}
 if(from==='quotes'&&to==='projects'){quoteToProject(id);return;}
 const data={[key]:id,owner:old.owner||'',_ownerStaff:old._ownerStaff||'',title:old.title+' · '+dest.name};
 for(const field of dest.fields)if(field.key!==key&&old[field.key]&&['client','inquiry','project','quote','vendor','market','product'].includes(field.key))data[field.key]=old[field.key];
 if(to==='quotes'&&old.notes)data.notes=old.notes;
 if(to==='followups')data.title='跟进 '+old.title;
 if(to==='orders'&&old.min&&old.min===old.max)data.amount=old.min;
 editor(to,'',data,{module:from,id,key});
}
function confirmRemove(module,id){
 const row=repository.find(module,id);if(!canEditRecord(module,row))return;
 drawer('remove','删除记录','trash-2',`<p class="drawer-note">删除「${h(row.title)}」后，这条记录将从台账移除。</p>${errorBox()}<div class="form-footer">${btn('board-back','返回','','btn')}${btn('remove-confirm:'+module+':'+id,'确认删除','trash-2','btn critical')}</div>`,moduleOf(module).name,'centered');
 drawerData.existing=row;
}
function columnEditor(module){
 if(!canWrite(module))return;
 const def=moduleOf(module);
 const fields=repository.fields(module);
 drawer('columns','台账字段','sliders-horizontal',`<div class="field-summary">${fields.map(f=>`<span>${h(f.label)}${f.required?' <i>*</i>':''}</span>`).join('')}</div>
 <div class="drawer-section"><h3>新增字段</h3><form id="field-form"><div class="fields">
 <div class="field"><label for="custom-label">字段名称</label><input id="custom-label" name="label" required maxlength="32" data-autofocus></div>
 <div class="field"><label for="custom-type">类型</label><select id="custom-type" name="type"><option value="text">短文本</option><option value="number">数字</option><option value="date">日期</option><option value="textarea">长文本</option></select></div>
 <label class="checkline full"><input type="checkbox" name="required"> 编辑或新增记录时必填</label></div>
 ${errorBox()}${footer('添加字段')}</form></div>`,def.name);
 $('#field-form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);try{repository.addField(module,d.get('label'),d.get('type'),d.has('required'));columnEditor(module);showToast('字段已添加');}catch(err){formError(err.message);}};
}
function chooseField(){
 drawer('choose-field','选择台账','sliders-horizontal',`<div class="search-line">${icon('search',18)}<input id="field-search" data-autofocus aria-label="筛选台账" placeholder="输入台账名称"></div><div id="field-modules"></div>`,'','centered');
 const input=$('#field-search');input.oninput=()=>{
  const needle=input.value.trim();
  $('#field-modules').innerHTML=MODULES.filter(def=>canWrite(def.id)&&def.name.includes(needle)).map(def=>`<button type="button" class="list-row" data-action="columns:${def.id}"><span class="list-text"><b>${def.name}</b><small>${groupOf(def.group)?.name||'经营分析'}</small></span>${icon('chevron-right',15)}</button>`).join('');
 };input.oninput();
}
function findRecords(needle,scope='') {
 const search=needle.trim().toLocaleLowerCase();
 if(!search)return [];
 const keywords=search.split(/\s+/).filter(Boolean);
 return allRecords().filter(({module,record})=>{
  if(scope&&scope!==module.id)return false;
  const text=[module.name,...repository.fields(module.id).map(field=>showField(field,record[field.key]))].join(' ').toLocaleLowerCase();
  return keywords.every(word=>text.includes(word));
 }).slice(0,30);
}
function assistant(){
 drawer('assistant','AI 助手','sparkles',`<p class="drawer-note">离线支持本岗台账检索与汇总。文字模型和自动报价服务待配置。${currentTier().voice?' 语音识别待配置。':''}</p>
 <div class="suggestions">${btn('ai-zero','记录概况','chart-no-axes-combined','btn small')}${btn('alerts','查询到期提醒','calendar-clock','btn small')}${btn('report','整理工作汇报','file-text','btn small')}${currentTier().voice?btn('voice','语音入口','mic','btn small'):''}</div>
 <div id="assistant-results"></div><form id="assistant-form" class="assistant-form"><input type="search" name="q" aria-label="助手检索词" placeholder="例如输入项目名称或证书编号" required><button type="submit" class="btn primary">${icon('search',18)} 检索</button></form>`,'本地工作台');
 $('#assistant-form').onsubmit=e=>{e.preventDefault();const term=new FormData(e.target).get('q');const found=findRecords(term);$('#assistant-results').innerHTML=found.length?found.map(x=>recordRow(x.module,x.record)).join(''):blankStage('search','没有找到相关记录','试试产品名称、负责人或更短的关键词。');};
}
function identity(){openWorkspaceSwitcher();}
function report(){
 drawer('report','整理工作汇报','file-text',`<form id="report-params"><div class="fields">
 ${fieldMarkup(f('period','汇报周期','select',true,['日报','周报','月报']),'日报')}
 ${fieldMarkup(f('date','汇报日期','date',true),dateKey())}
 </div><div class="form-actions">${btn('generate-report','根据台账生成','wand-sparkles','btn')}</div>
 <div id="report-preview"></div></form>`,'汇总本地录入的业务与操作记录，可在保存前编辑。');
 $('#report-params').onsubmit=e=>{e.preventDefault();generateReport();};
}
function buildReport(period,anchor){
 const end=new Date(anchor+'T23:59:59.999'),start=new Date(anchor+'T00:00:00');
 if(period==='周报')start.setDate(start.getDate()-((start.getDay()+6)%7));
 if(period==='月报')start.setDate(1);
 if(!Number.isFinite(+end))return null;
 const entries=activityForRole().filter(x=>x.module!=='worklogs'&&Date.parse(x.at)>=+start&&Date.parse(x.at)<=+end&&['新建','更新','删除'].includes(x.type));
 if(!entries.length)return null;
 const counts=new Map();
 for(const item of entries){
  const name=moduleOf(item.module)?.name||'其他';
  if(!counts.has(name))counts.set(name,{'新建':0,'更新':0,'删除':0});
  counts.get(name)[item.type]++;
 }
 const summary=[period+' · '+dateKey(start)+' 至 '+dateKey(end),'','台账操作汇总',...Array.from(counts,([name,c])=>`${name} · 新建 ${c.新建} 条，更新 ${c.更新} 次，删除 ${c.删除} 条`),'','最近更新事项',...entries.slice(0,15).map(x=>`- ${moduleOf(x.module)?.name||''} · ${x.title}（${x.type}）`)];
 return summary.join('\n');
}
function generateReport(){
 const form=$('#report-params');if(!form.reportValidity())return;
 const data=new FormData(form),period=data.get('period'),date=data.get('date'),body=buildReport(period,date);
 const target=$('#report-preview');
 if(!body){target.innerHTML=blankStage('file-text','所选周期内暂无操作','录入或推进业务后，就可以从该周期整理汇报。');return;}
 drawerData.report={period,date,title:period+' '+date,notes:body};
 target.innerHTML=`<div class="drawer-section"><label class="field"><span>汇报正文</span><textarea id="report-text" rows="12">${h(body)}</textarea></label><div class="form-actions">
 ${btn('copy-report','复制正文','copy','btn')}${btn('download-report','下载正文','download','btn')}${btn('save-report','保存为汇报','check','btn primary')}</div></div>`;
}
function exportFile(content,name,type='text/plain'){
 const objectURL=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 const a=document.createElement('a');a.href=objectURL;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(objectURL),3000);
}
function csvCell(value){
 let raw=String(value??'');
 if(/^[\s]*[=+@-]|^[\t\r\n]/.test(raw))raw="'"+raw;
 return '"'+raw.replaceAll('"','""')+'"';
}
function exportCSV(module){
 if(!visibleItems.length||module!==page)return;
 const fields=repository.fields(module);
 const lines=[fields.map(f=>csvCell(f.label)).join(','),...visibleItems.map(record=>fields.map(f=>csvCell(record[f.key]===''?'':showField(f,record[f.key]))).join(','))];
 exportFile('\ufeff'+lines.join('\r\n'),moduleOf(module).name+'-'+dateKey()+'.csv','text/csv');
 showToast('已导出 '+visibleItems.length+' 条记录');
}
function restoreDialog(){
 drawer('restore','导入本地备份','upload',`<form id="restore-form"><p class="drawer-note">导入会替换此浏览器中的 V2.8 业务记录和字段。支持导入 V1、V2、V2.1、V2.2、V2.3、V2.4、V2.5、V2.6、V2.7 与 V2.8 备份。旧记录按台账归入对应岗位。</p>
 <div class="form-actions">${btn('backup','下载当前备份','download','btn')}</div>
 <div class="field"><label for="backup-file">选择 JSON 备份文件</label><input id="backup-file" type="file" name="file" accept=".json,application/json" required></div>
 <label class="checkline"><input type="checkbox" name="confirm" required> 确认替换当前本地数据</label><p id="restore-status" class="brand-busy" role="status" hidden>${logo}正在读取备份</p>${errorBox()}${footer('导入备份')}</form>`,'','centered');
 $('#restore-form').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const submit=$('[type=submit]',form),busy=$('#restore-status',form);
  if(submit.disabled)return;
  try{
   const file=new FormData(form).get('file');
   if(file.size>7*1024*1024)throw Error('文件超出浏览器本地存储可用范围');
   submit.disabled=true;busy.hidden=false;
   const contents=await file.text();
   if(!form.isConnected||drawerView!=='restore')return;
   repository.restore(contents);closeDrawer(true);showToast('备份已导入');
  }catch(error){
   if(form.isConnected)formError(error.message||'无法读取备份');
  }finally{
   submit.disabled=false;busy.hidden=true;
  }
 };
}
function openAlerts(){
 const items=reminders();
 drawer('alerts','到期提醒','bell',items.length?items.map(reminderRow).join(''):blankStage('calendar-clock','暂无到期事项','按录入的到期日期和证书提醒期限计算。'));
}
function toggleGroup(id){
 if(!roleAllows(groupRoute(id)))return;
 if(openGroups.has(id))openGroups.delete(id);else openGroups.add(id);
 sidebar();$('[data-action="group:'+id+'"]')?.focus({preventScroll:true});
}
function act(el){
 const [key,a,b,c,d]=el.dataset.action.split(':');
 if(key==='smart-import'){openImport28(a);return}
 if(key==='quote-file-intake'){const source=$('#quote-wizard-form');if(drawerView==='quote-wizard'&&source)openImport28('quotes',source);return}
 if(appearanceAction27(key,a,el)||v25Action(key,a,b,c,el)||brandAction(key)||sceneAction(key,a,b))return;
 if(scenarioContext() && ['portal','roles','login','enter','backup','restore','switch-version','identity','local-data','download-report','csv'].includes(key)){
  if(key==='portal')sceneExit();
  else showToast('请退出场景演示后操作此功能');
  return;
 }
 const portalActions={
  portal:()=>unwindDrawerBeforeRoute(()=>setPortalRoute([])),
  roles:()=>tierOf(a)&&unwindDrawerBeforeRoute(()=>setPortalRoute(['roles',a])),
  login:()=>freshLogin(a,b),
  enter:()=>enterWorkspace(a,b),
  close:()=>closeDrawer(), 'board-back':()=>boardBack(),
  'layer-jump':()=>moveDrawerTrail(Number(a)+1),
  'portal-versions':()=>portalVersionSwitcher(tierOf(a))
 };
 if (Object.hasOwn(portalActions,key)) {portalActions[key]();return;}
 if (!inWorkspace()) {
  if(key==='local-data')openLocalData();
  else if(key==='backup')downloadBackup();
  else if(key==='restore')restoreDialog();
  return;
 }
 const handler={
  nav:()=>go(a,null,{native:true}), group:()=>toggleGroup(a), menu:()=>setMenu(!document.body.classList.contains('menu-open')),
  new:()=>editor(a), edit:()=>editor(a,b), detail:()=>detail(a,b), flow:()=>startFlow(a,b,c,d),
  remove:()=>confirmRemove(a,b),
  'remove-confirm':()=>{try{repository.remove(a,drawerData.existing);closeDrawer(true);refreshPage();showToast('记录已删除');}catch(err){formError(err.message);}},
  page:()=>{mainPage+=Number(a);paintLedger();rememberWorkspaceView();},
  'reset-filters':()=>{query='';statusFilter='';metricFilter=null;laneFilter='';mainPage=1;renderMain();},
  'clear-metric':()=>{metricFilter=null;mainPage=1;renderMain();},
  metric:()=>openMetric(a),
  lane:()=>{if(currentRole().lanes)go('jobs',{laneFilter:a});},
  'project-open':()=>openProject(a),'flow-select':()=>selectProject(a),
  'flow-nav':()=>go(a,{projectId:b}),'project-role':()=>openNextRole(a,b),
  'legacy-detail':()=>detail(a,b,true),
  'workflow-form':()=>managedForm(a,b,c),'missing-copy':()=>copyMissing(a),
  'dispatch-mode':()=>{if(['看板','排期','列表'].includes(a)){dispatchMode=a;renderMain();}},
  'handoff-tab':()=>{if(handoffTabs.includes(a)){handoffTab=a;renderMain();}},
  'handoff-select':()=>{selectedTaskId=a;taskDirectory();},
  'quick-create':quickCreate,messages,'visible-columns':()=>chooseVisibleColumns(a),'favorite':()=>setFavorite(a),
  'board-drill':()=>boardDrill(a,b),'board-team':()=>boardTeam(a),'board-market':()=>mapFocusRegion(a),'board-full':boardFull,
  'board-filters':boardFilterSheet,'board-analysis':boardAnalysis,'board-departments':boardDepartmentsSheet,'board-backlog':boardBacklogSheet,
  'board-record':()=>boardRecord(a,b),'board-back':boardBack,'board-bind':()=>boardBindOwner(a,b),
  'board-map-mode':()=>{if(page==='executive'&&Object.hasOwn(BOARD_MAP_MODES,a)){boardMapMode=a;if(a==='risk')boardMapHistoryMonth='';renderMain();document.querySelector('[data-action="board-map-mode:'+a+'"]')?.focus();}},
  'map-shape':()=>mapSetShape(a),'map-history':mapHistory,'map-risk':()=>mapRiskLink(a,b),'map-full':mapFullscreen,
  'map-intro':mapReplayIntro,'map-skip':()=>mountBoardGlobe(false),
  'dept-metric':()=>departmentDrill('metric',a),'dept-bucket':()=>departmentDrill('bucket',a),'dept-alert':()=>departmentDrill('alert',a),'dept-series':()=>departmentDrill('series',a),'dept-point':()=>departmentDrill('series',a,b),
  'dept-related':()=>departmentRelated(a),'dept-position':()=>departmentPosition(a),'dept-workload':departmentWorkload,
  'dept-history':departmentHistory,'dept-object':departmentObject,'dept-ai':departmentInsightsService,
  'dept-full':departmentFullscreen,'dept-top':()=>departmentJump('department-screen'),'dept-office':()=>departmentJump('department-office'),
  'board-map-zoom':()=>boardMapZoom(a),directory:()=>boardDirectory(a),'staff-card':()=>staffCard(a),'staff-copy':()=>copyStaffContact(a,b),
  'staff-favorite':()=>staffFavorite(a),'staff-work':()=>staffWorkSheet(a,b),'staff-candidates':()=>staffCandidates(a),
  'keep-form-draft':()=>storeEditorDraft(),'create-ref':()=>quickCreateReference(a,b),
  search:()=>searchPanel(el.dataset.scope||''), alerts:openAlerts, assistant, identity, close:()=>closeDrawer(),
  columns:()=>columnEditor(a), 'choose-field':chooseField, csv:()=>exportCSV(a), report,
  'generate-report':generateReport, 'save-report':()=>editor('worklogs','',{...drawerData.report,notes:$('#report-text').value}),
  'download-report':()=>exportFile($('#report-text').value,'经续检测-'+drawerData.report.title+'.txt'),
  'copy-report':async()=>{
   const area=$('#report-text');
   try{await navigator.clipboard.writeText(area.value);showToast('正文已复制');}catch{area.focus();area.select();if(document.execCommand('copy'))showToast('正文已复制');else showToast('正文已选中，按 Ctrl+C 复制');}
  },
  'ai-zero':()=>{const n=allRecords().length;$('#assistant-results').innerHTML=n?`<div class="drawer-section"><h3>工作空间有 ${n} 条记录</h3><p>其中 ${reminders().length} 条在提醒范围内。</p></div>`:blankStage('inbox','工作空间暂无记录','录入后可使用本地搜索和台账汇总。');},
  voice:()=>{if(currentTier().voice)voiceWorkspace();},
  audit:()=>drawer('audit','操作日志','history',activityContent(activityForRole()),'按当前岗位范围显示本地操作。'),
  'switch-version':openWorkspaceSwitcher,
  'switch-workspace':openWorkspaceSwitcher,
  'switch-tier':()=>switchWorkspace(a,currentRole().id),
  'switch-role':()=>switchWorkspace(currentTier().id,a),
  'switch-login':()=>switchWorkspace(a,b,true),
  'work-tab':()=>unwindDrawerBeforeRoute(()=>go(a,null,{focusTab:true,native:true})),
  'tab-menu':tabMenu,
  'tab-close':()=>pruneTabs('one',a),
  'tab-prune':()=>pruneTabs(a),
  'nav-back':()=>history.back(),
  'nav-forward':()=>history.forward()
 };
 if(Object.hasOwn(handler,key))handler[key]();
 else runV24Action(key,a,b,c,d,el);
}
function downloadBackup(){
 exportFile(repository.backup(),'经续检测-白模V2.8备份-'+dateKey()+'.json','application/json');
 showToast('已下载本地备份');
}
document.addEventListener('click',event=>{
 const el=event.target.closest('[data-action]');
 if(el&&!el.disabled){act(el);return;}
 if(event.target===$('#dialog')){
  const rect=event.target.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)boardBack();
 }
});
document.addEventListener('input',event=>{
 if(event.target.closest('#workflow-form,#board-bind-form,#report-preview,#visible-columns,#field-form')) drawerData.dirty=true;
 if(event.target.id==='ledger-q'){query=event.target.value;mainPage=1;paintLedger();rememberWorkspaceView();}
 if(event.target.id==='project-flow-search'){
  const position=event.target.selectionStart;
  projectSearch.set(userViewKey()+'/'+page,event.target.value);renderMain();
  const field=$('#project-flow-search');field?.focus({preventScroll:true});field?.setSelectionRange(position,position);
 }
 if(event.target.id==='handoff-q'){handoffQuery=event.target.value;taskDirectory();}
});
document.addEventListener('change',event=>{
 if(event.target.id==='dept-period'){departmentPeriodChange(event.target.value);return;}
 if(event.target.id==='ledger-status'){statusFilter=event.target.value;mainPage=1;paintLedger();rememberWorkspaceView();}
 if(event.target.id==='ledger-sort'){sortOrder=event.target.value;mainPage=1;paintLedger();rememberWorkspaceView();}
 if(event.target.id==='market-select'){marketSelected=event.target.value;renderMain();$('#market-select')?.focus({preventScroll:true});}
 if(event.target.id==='lane-select'){laneFilter=event.target.value;mainPage=1;if(page==='testing')renderMain();else paintLedger();rememberWorkspaceView();}
 if(event.target.id==='handoff-team'){handoffTeam=event.target.value;taskDirectory();}
 if(event.target.id==='handoff-date'){handoffDate=event.target.value;taskDirectory();}
 if(event.target.matches('[data-select-job]')){if(event.target.checked)selectedJobs.add(event.target.dataset.selectJob);else selectedJobs.delete(event.target.dataset.selectJob);}
});
document.addEventListener('keydown',event=>{
 if(handleTabKey(event))return;
 if((event.key==='Enter'||event.key===' ')&&event.target.matches('.dept-series circle[data-action]')){event.preventDefault();act(event.target);return;}
 if(brandIntro.open)return;
 if(event.key==='Escape'&&$('#dialog').open){event.preventDefault();boardBack();return;}
 if(inWorkspace()&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();searchPanel();}
 if(event.key==='Escape'&&document.body.classList.contains('menu-open')){setMenu(false);return}
 goBackFromPage25(event);
});
$('#dialog').addEventListener('cancel',event=>{event.preventDefault();boardBack();});
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY&&!scenarioContext()){db=readLocal();refreshPage();}});
window.addEventListener('beforeunload',event=>{
 if(!scenarioContext()&&dirtyDrawerFrames())event.preventDefault();
});
db=readLocal();
seedDemo27();
readWorkspacePreferences();
syncPortalRoute();
initBrand();
if(storageFault.read)showToast('此浏览器的本地数据无法读取，写入已停止。',true);
