function pendingRecords() {
 const main = new Set(currentRole().ledgers.slice(0,4));
 return allRecords().filter(({module,record})=>main.has(module.id) && !dueStates.has(record.status) &&
  !['已签约','已成单','有效','在岗','已开票','可用','已核算','已学习','开放学习','可练习','可学习'].includes(record.status));
}
function metricMatches(item,row) {
 if (!item.states.length) return true;
 if (item.states.includes('@due')) {
  const days = remaining(recordDeadline(item.module,row));
  return days !== null && days <= (item.module==='certs'?Number(row.window||30):7) && !dueStates.has(row.status);
 }
 return item.states.includes(row.status);
}
function roleMetrics(role) {
 return `<div class="stats role-metrics">${role.metrics.map((item,index)=>{
  const module = moduleOf(item.module);
  const count = repository.list(item.module).filter(row=>metricMatches(item,row)).length;
  return stat(item.label,count,module.icon,['teal','indigo','amber','violet'][index],'metric:'+index);
 }).join('')}</div>`;
}
function openMetric(index) {
 const item = currentRole().metrics[Number(index)];
 if (!item || !roleAllows(item.module)) return;
 go(item.module,item.states.length===1 && item.states[0]!=='@due'
  ?{statusFilter:item.states[0]}:{metricFilter:item.states.length?item:null});
}
function laneSelector() {
 return `<select id="lane-select" class="pick" aria-label="检测类别">${[['','全部检测类别'],['安规','安规'],['EMC','EMC'],['性能','性能'],['其他','其他']].map(([id,label])=>
  `<option value="${id}" ${laneFilter===id?'selected':''}>${label}</option>`).join('')}</select>`;
}
function recordLane(module,row) {
 return row._lane || (module==='projects' ? row.lane : repository.find('projects',row.project)?.lane);
}
function roleHome(embedded=false) {
 const role=currentRole(),department=departmentOf(role.department);
 const [module,label]=role.shortcut;
 const shortcutAction=canWrite(module) && /^(新建|登记|记录|发起)/.test(label)?'new:':'nav:';
 const queue=pendingRecords().sort((a,b)=>(a.record.due||'9999').localeCompare(b.record.due||'9999')).slice(0,6);
 const level=isManager()?'部门主管看板':'个人工作台';
 const title=page==='supervisor'?'主管看板 · '+department.name:role.title;
 const controls=btn('report','整理工作汇报','file-text','btn')+btn(shortMetricAction(role)||shortcutAction+module,label,moduleOf(module).icon,'btn primary');
 const heading=embedded?`<div class="form-actions dept-office-tools">${controls}</div>`:pageHead(title,`${currentTier().name} · ${department.name} · ${role.name} · ${level}`,controls);
 return `${heading}
 ${roleMetrics(role)}
 ${homeConvenience()}
 ${roleWorkflowShortcuts(role)}
 <div class="home-mid"><section class="panel">${sectionHead('list-checks',isManager()?'部门待办':'我的待办')}${queue.length?queue.map(item=>recordRow(item.module,item.record)).join(''):blankStage('list-checks','暂无待办事项','本岗相关台账中的待处理记录将显示在这里。')}</section>${reminderPanel()}</div>
 ${role.lanes?`<section class="panel spaced">${sectionHead('flask-conical','检测类别')}<div class="setting-body form-actions">${btn('lane:安规','安规工单','shield-check')}${btn('lane:EMC','EMC 工单','activity')}${btn('lane:','全部工单','list-checks')}</div></section>`:''}
 ${isManager()?`<section class="panel spaced">${sectionHead('users-round',role.id==='test-lead'?'工程师负荷':'岗位任务分布',btn('audit','部门操作日志','arrow-right','quiet'))}${peopleWorkload()}</section>`:''}
 ${currentTier().handoffs?`<div class="${currentTier().risks?'home-mid ':''}spaced">${handoffPanel(4)}${currentTier().risks?riskPanel(4):''}</div>`:''}
 <section class="directory"><div class="directory-head"><div><h2>岗位业务入口</h2></div>${btn('nav:settings','工作台设置','settings','btn')}</div>
 <div class="module-grid">${role.ledgers.map(id=>moduleTile(moduleOf(id))).join('')}</div></section>`;
}
function roleWorkflowShortcuts(role) {
 const destinations={ 'order-coordinator':['intake'], 'test-lead':['dispatch','review'],
  engineer:['testing'], certifier:['certification'], 'audit-lead':['certification'],
  'finance-specialist':['settlement'], 'finance-lead':['settlement'], 'sales-rep':['project-view'] };
 const targets=destinations[role.id]||[];
 if(!targets.length)return '';
 return `<section class="panel workflow-home">${sectionHead('workflow','流程工作区')}
  <div class="setting-body form-actions">${targets.map(id=>btn('nav:'+id,
   FLOW_PAGES[id].name+(id==='dispatch'?' · '+projectPairs(id).filter(row=>workflowCase(row.id)?.stage==='dispatch').length+' 待派工':''),FLOW_PAGES[id].icon)).join('')}</div></section>`;
}
function peopleWorkload() {
 const entries=pendingRecords();
 if (!entries.length) return blankStage('users-round','暂无岗位分派','为记录选择接收岗位，分派数量将在这里汇总。');
 const counts=new Map();
 for (const {module,record} of entries) {
  const name=record.owner || assignedRole(module.id,record)?.name || '待分派';
  counts.set(name,(counts.get(name)||0)+1);
 }
 return `<div class="workload">${Array.from(counts,([name,n])=>`<div><span>${h(name)}</span><b>${n} 项</b></div>`).join('')}</div>`;
}
function handoffRows() {
 const current = currentRole();
 return MODULES.flatMap(module=>readRecords(db,module.id)
  .filter(row=>row._sourceModule && assignedRole(module.id,row)?.department !== creatorRole(row)?.department)
  .filter(row=>isExecutive() || row._creator===current.id ||
   (isManager() && creatorRole(row)?.department===current.department) || canReadRecord(module.id,row))
  .map(record=>({module,record})))
  .sort((a,b)=>sortNewest(a.record,b.record));
}
function handoffPanel(limit) {
 const rows=handoffRows().slice(0,limit);
 const content=rows.length?rows.map(({module,record})=>{
  if (canReadRecord(module.id,record)) return recordRow(module,record);
  return `<div class="list-row handoff-summary"><span class="list-text"><b>${module.name}</b><small>已交给 ${h(assignedRole(module.id,record)?.name || '接收岗位')}</small></span>${pill('已交接','teal')}</div>`;
 }).join(''):blankStage('workflow','暂无跨部门交接','在详情发起下一步后，交接记录将显示在这里。');
 return `<section class="panel">${sectionHead('workflow','跨部门交接',limit?btn('nav:handoffs','查看全部','arrow-right','quiet'):'')}${content}</section>`;
}
function handoffPage() {
 return pageHead('协同交接','查看本岗位发出和接收的跨部门事项。')+handoffPanel();
}
function riskPanel(limit) {
 const important=new Set(['projects','jobs','approvals','quality','receivables','payables','certs','watch','alarms']);
 const risks=reminders().filter(item=>important.has(item.module.id)).slice(0,limit);
 return `<section class="panel">${sectionHead('badge-alert','临期及逾期风险',limit && currentTier().risks?btn('nav:risks','打开风险清单','arrow-right','quiet'):'')}
  ${risks.length?risks.map(reminderRow).join(''):blankStage('badge-alert','暂无到期风险','按台账日期与状态提示风险。')}</section>`;
}
function riskPage() {
 return `${pageHead('风险与项目副驾','根据本岗可见的记录整理到期风险。',btn('report','整理工作汇报','file-text','btn'))}
 <div class="home-mid">${riskPanel()}<section class="panel">${sectionHead('sparkles','AI 项目副驾')}${blankStage('sparkles','模型待配置','启用后可查看项目摘要、风险分析和岗位协作建议。',btn('search','先检索本地台账','search'))}</section></div>`;
}
