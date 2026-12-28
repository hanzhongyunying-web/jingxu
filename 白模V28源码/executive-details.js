let boardPeriod='month';
const boardToday=()=>dateKey();
function boardPeriodBounds(period){
 const today=new Date();
 const first=new Date(today.getFullYear(),today.getMonth(),1);
 if(period==='quarter')first.setMonth(Math.floor(today.getMonth()/3)*3);
 if(period==='year')first.setMonth(0);
 return period==='all'?{start:'',end:''}:{start:dateKey(first),end:boardToday()};
}

function boardDateMatch(date){
 const value=String(date||'').slice(0,10);
 return (!boardFilter.start||Boolean(value)&&value>=boardFilter.start)&&(!boardFilter.end||Boolean(value)&&value<=boardFilter.end);
}

function boardTeamMatch(module,row,department=boardFilter.department){
 return !department||assignedRole(module,row)?.department===department;
}

function boardScope(module){
 return repository.list(module).filter(row=>boardTeamMatch(module,row));
}

function boardCash(){
 const rows=boardScope('receivables').filter(executiveFilter('receivables','receipts'));
 const dated=[], undated=[];
 for(const row of rows){
  const flow=workflowCase(row._case||row.project);
  const receipts=row._case?flow?.receipts||[]:directReceiptHistory(row);
  for(const item of receipts){
   if(item.date&&boardDateMatch(item.date))dated.push({row,item});
  }
  const recorded=receipts.filter(item=>item.date).reduce((sum,item)=>sum+item.cents,0);
  const outstanding=Math.max(0,Math.round(Number(row.paid||0)*100)-recorded);
  if(outstanding)undated.push({row,cents:outstanding});
 }
 return {rows,dated,undated,total:dated.reduce((sum,{item})=>sum+item.cents,0)/100};
}

function directReceiptHistory(row){
 if(row._receiptHistory){try{const items=JSON.parse(row._receiptHistory);if(Array.isArray(items))return items.filter(item=>item&&typeof item.date==='string'&&Number.isSafeInteger(item.cents));}catch{}}
 return row.paidAt&&Number(row.paid)>0?[{date:row.paidAt,cents:Math.round(Number(row.paid)*100)}]:[];
}

function boardEffectiveDue(row){
 const exception=workflowCase(row._case||row.project)?.exception;
 return exception?.status==='approved'&&exception.due?exception.due:row.due;
}

function boardFilterSheet(){
 if(!isExecutive())return;
 boardSheet('board-filters-sheet','经营筛选','list-filter',
  '<form id="board-filter-form"><div class="fields">'+
  fieldMarkup(select('period','统计期间','month|quarter|year|all|custom'),boardPeriod).replace(
   />(month|quarter|year|all|custom)<\/option>/g,(_,key)=>'>'+({month:'本月',quarter:'本季度',year:'今年',all:'全部日期',custom:'自定义'}[key])+'</option>')+
  '<div class="field"><label for="board-filter-dept">部门</label><select id="board-filter-dept" name="department"><option value="">全公司</option>'+
  DEPARTMENTS.map(dept=>'<option value="'+dept.id+'" '+(boardFilter.department===dept.id?'selected':'')+'>'+dept.name+'</option>').join('')+'</select></div>'+
  fieldMarkup(f('periodStart','开始日期','date'),boardFilter.start)+fieldMarkup(f('periodEnd','结束日期','date'),boardFilter.end)+'</div>'+
  '<p class="drawer-note">期间影响签约、到账、成本及业务流量。应收余额、在检项目与风险按当前状态统计。</p>'+errorBox()+footer('应用筛选')+'</form>');
 boardPeriodCards27();
 const form=$('#board-filter-form');
 const update=()=>{
  const custom=form.elements.period.value==='custom';
  for(const key of ['periodStart','periodEnd']){
   const date=form.elements[key];
   date.closest('.field').hidden=!custom;
   date.disabled=!custom;
  }
 };
 form.elements.period.onchange=update;
 update();
 form.onsubmit=event=>{
  event.preventDefault();
  const data=new FormData(form),period=data.get('period');
  const bounds=period==='custom'?{start:data.get('periodStart'),end:data.get('periodEnd')}:boardPeriodBounds(period);
  if(bounds.start&&bounds.end&&bounds.start>bounds.end){formError('开始日期须早于或等于结束日期');return;}
  boardPeriod=period;
  boardFilter={...bounds,department:data.get('department')};
  closeDrawer(true);renderMain();$('[data-action="board-filters"]')?.focus();
 };
}

function boardFilterLabel(){
 const labels={month:'本月',quarter:'本季度',year:'今年',all:'全部日期',custom:'自定义日期'};
 return labels[boardPeriod]+(boardFilter.department?' · '+departmentOf(boardFilter.department)?.name:'');
}

function boardSheet(view,title,ico,body,description='',replace=false){
 if(!isExecutive()&&!(isManager()&&(view.startsWith('board-dept-')||departmentPresentation()&&['board-directory','board-contact','board-staff-work','board-history'].includes(view))))return;
 drawer(view,title,ico,body,description,'sheet board-sheet',{replace});
}

function boardRows(entries,empty='当前范围暂无记录'){
 if(!entries.length)return blankStage('folders',empty,'可调整筛选或查看相应台账。');
 return entries.map(({module,row,description})=>btn('board-record:'+module+':'+row.id,
  '<span class="tileicon">'+icon(moduleOf(module).icon,17)+'</span><span class="list-text"><b>'+h(row.title)+'</b><small>'+
  h(description||moduleOf(module).name)+(row._ownerStaff||row.owner?' · '+h(rowContacts(module,row).length===1?rowContacts(module,row)[0].title:row.owner||'待核对人员'):'')+
  '</small></span>'+pill(row.status,typeState(row)),'','list-row')).join('');
}

function boardRecord(module,id,replace=false){
 if(!isExecutive()||!roleAllows(module))return;
 const row=repository.find(module,id);
 if(!row)return;
 const definition=moduleOf(module), attached=module==='projects'?row:repository.find('projects',row.project||row._case);
 const fields=repository.fields(module).filter(field=>!['title','status','owner'].includes(field.key)&&row[field.key]!==''&&row[field.key]!=null);
 const late=module==='receivables'&&boardEffectiveDue(row)!==row.due?
  '<p class="drawer-note">已批准特殊账期，承诺收款日为 '+h(boardEffectiveDue(row))+'。</p>':'';
 const notes=attached&&module!=='projects'?
  '<div class="board-contact-actions">'+btn('board-record:projects:'+attached.id,'打开关联项目','folders','btn')+'</div>':'';
 const flow=attached&&workflowCase(attached.id);
 const payments=flow?.receipts?.length?'<h3 class="board-section-title">分次到账</h3><div class="board-details-summary">'+
  flow.receipts.map(item=>'<span>'+h(item.date)+' <b>'+cny(item.cents/100)+'</b></span>').join('')+'</div>':'';
 const list=attached?staffProjectPeople(attached):
  '<section class="board-project-people"><h3>联系人</h3>'+staffStageDisplay('当前责任人',module,row,assignedRole(module,row)?.id)+'</section>';
 const bind=BOARD_PEOPLE_MODULES.has(module)?btn('board-bind:'+module+':'+row.id,'设置联系责任人','contact-round','quiet'):'';
 const links=module==='projects'?linkedTo(module,row).filter(item=>['orders','certs','jobs','receivables','labreports'].includes(item.module.id)):[];
 boardSheet('board-record',h(row.title),definition.icon,
  '<div class="record-top">'+pill(row.status,typeState(row))+'<span>'+h(definition.name)+'</span></div>'+late+
  '<dl class="detail-fields">'+fields.map(field=>'<div class="'+(field.type==='textarea'?'full':'')+'"><dt>'+h(field.label)+'</dt><dd>'+
   (field.type==='link'&&repository.find(field.options,row[field.key])?
    btn('board-record:'+field.options+':'+row[field.key],h(showField(field,row[field.key])),'arrow-up-right','text-link'):h(showField(field,row[field.key])))+'</dd></div>').join('')+'</dl>'+
  notes+(['projects','receivables','orders'].includes(module)?payments:'')+list+bind+(currentTier().immersive&&['projects','receivables','certs','quality'].includes(module)?btn('map-risk:'+module+':'+id,'在风险地图定位','map-pin','btn small'):'')+(links.length?'<h3 class="board-section-title">关联业务记录</h3>'+boardRows(links.map(item=>({module:item.module.id,row:item.record}))):''),'',replace);
}

function boardBindOwner(module,id){
 if(!isExecutive()||!BOARD_PEOPLE_MODULES.has(module))return;
 const row=repository.find(module,id);
 if(!row)return;
 const field=staffOwnerField(module,row._ownerStaff);
 if(!field){showToast('请先在人事台账登记在岗员工');return;}
 boardSheet('board-bind','设置联系责任人','contact-round','<form id="board-bind-form">'+field+
  '<p class="drawer-note">用于联系人查询。岗位权限和流程分派按原设置执行。</p>'+errorBox()+footer('保存关联')+'</form>');
 $('#board-bind-form').onsubmit=event=>{
  event.preventDefault();
  const idStaff=new FormData(event.currentTarget).get('_ownerStaff');
  try{
   transaction(next=>{
    const target=rawRow(next,module,id);
    if(!target||target.updated!==row.updated)throw Error('记录已更新，请重新打开详情。');
    if(idStaff&&!activeStaff(next).some(person=>person.id===idStaff))throw Error('请选择在岗员工。');
    target._ownerStaff=idStaff;
    target.updated=nowISO();
    appendActivity(next,'更新',module,'设置联系责任人 · '+target.title,id);
   });
   drawerData.dirty=false;
   boardBack(()=>boardRecord(module,id,true));
   showToast('联系责任人已保存');
  }catch(error){formError(error.message);}
 };
}

function boardBacklogs(){
 const cutoff=Date.now()-48*60*60*1000;
 const projects=repository.list('projects');
 return DEPARTMENTS.filter(dept=>!boardFilter.department||dept.id===boardFilter.department).map(dept=>{
  const rows=projects.filter(row=>workflowCase(row.id)?.tasks.some(task=>
   ['pending','active'].includes(task.status)&&Date.parse(task.at)<=cutoff&&positionOf(task.to)?.department===dept.id));
  return {dept,rows};
 });
}

function boardBacklogSheet(){
 if(!isExecutive())return;
 const groups=boardBacklogs();
 boardSheet('board-backlog','跨部门积压','workflow',groups.some(group=>group.rows.length)?
  groups.filter(group=>group.rows.length).map(({dept,rows})=>'<h3 class="board-section-title">'+dept.name+' · '+rows.length+'</h3>'+
   boardRows(rows.map(row=>({module:'projects',row})))).join(''):blankStage('workflow','暂无超过 48 小时的待处理交接','以当前待接收和处理中的任务为准。'),
  '同一部门内按项目去重。');
}

function boardDepartmentsSheet(){
 if(!isExecutive())return;
 boardSheet('board-departments-sheet','六部门运行','building-2',
  '<div class="board-dept-grid">'+boardDepartmentTiles()+'</div>');
}

function boardDepartmentSheet(id){
 const dept=departmentOf(id);
 if(!isExecutive()||!dept)return;
 const [module,key,label]=BOARD_DEPARTMENT_METRICS[id];
 const rows=repository.list(module).filter(row=>boardTeamMatch(module,row,id)&&executiveFilter(module,key)(row));
 boardSheet('board-department-sheet',dept.name,dept.icon,
  '<h3 class="board-section-title">'+h(label)+'</h3>'+boardRows(rows.map(row=>({module,row})))+
  '<h3 class="board-section-title">部门成员</h3>'+btn('directory:'+id,'打开部门通讯录','contact-round','btn')+
  activeStaff().filter(person=>staffDepartment(person)===id).sort(contactDepartmentSort).slice(0,6).map(contactListRow).join(''));
}

function boardMetricRecent(module,key,dateField){
 const end=new Date((boardFilter.end||dateKey())+'T12:00:00');
 const rows=boardScope(module).filter(executiveFilter(module,key));
 const periods=Array.from({length:3},(_,index)=>{
  const month=new Date(end.getFullYear(),end.getMonth()-2+index,1);
  const prefix=dateKey(month).slice(0,7);
  const entries=rows.filter(row=>row[dateField]?.startsWith(prefix)&&row[dateField]<=dateKey(end));
  return (month.getMonth()+1)+'月 '+(entries.length?cny(boardSum(entries,row=>row.amount)):'—');
 });
 return '近三个月 · '+periods.join(' / ');
}

function boardAnalysis(){
 if(!isExecutive())return;
 const cash=boardCash();
 boardSheet('board-analysis','经营分析','chart-no-axes-combined',boardTrend(boardScope('orders').filter(executiveFilter('orders','signed')),boardScope('costs').filter(executiveFilter('costs','accounted')),true)+
  '<h3 class="board-section-title">到账与应收</h3><div class="board-details-summary"><span>已登记日期的到账 <b>'+cny(cash.total)+'</b></span>'+
  '<span>未分配到期间的累计回款 <b>'+cny(cash.undated.reduce((sum,item)=>sum+item.cents,0)/100)+'</b></span></div>'+
  btn('board-drill:receivables:receipts','查看回款明细','arrow-up-right','btn')+
  btn('nav:insights','打开完整经营分析','arrow-up-right','quiet'));
}
