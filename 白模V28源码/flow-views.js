const FLOW_PAGES={
 'project-view':{name:'项目全景',icon:'folders',anchor:'scene-project'},
 intake:{name:'资料核对',icon:'clipboard-list',anchor:'scene-checklist',roles:['order-coordinator'],stages:['intake']},
 dispatch:{name:'派工看板',icon:'list-checks',anchor:'scene-dispatch',roles:['test-lead'],stages:['dispatch','testing']},
 testing:{name:'检测工作区',icon:'flask-conical',anchor:'scene-testing',roles:['engineer'],stages:['testing']},
 review:{name:'报告复核',icon:'file-check-2',anchor:'scene-review',roles:['test-lead'],stages:['testing','release']},
 certification:{name:'认证签发中心',icon:'award',anchor:'scene-certification',roles:['certifier','audit-lead'],stages:['release','issued','tail','closed']},
 'sample-intake':{name:'样品收件',icon:'package',anchor:'scene-sample',roles:['sample-keeper'],stages:['intake','dispatch','testing']},
 settlement:{name:'收款核对',icon:'wallet',anchor:'scene-settlement',roles:['finance-specialist','finance-lead','sales-lead'],stages:['intake','dispatch','testing','release','issued','tail','closed']}
};
const FLOW_HINTS={
 'project-view':'查看项目节点、交期、关联台账和处理记录。',
 intake:'核对客户、样品与检测材料，资料齐全后提交派工。',
 dispatch:'安排人手、设备与预计交期。',
 testing:'按安规或 EMC 执行，保留结果与复测记录。',
 review:'复核报告，按工单退回复测或确认通过。',
 'sample-intake':'确认实际收到的送检样品，差异填写说明。',
 certification:'准备证书，核对放行条件后签发并归档。',
 settlement:'核对应收、到账、未收及特殊账期。'
};
let selectedFlowId='',selectedTaskId='',dispatchMode='看板',handoffTab='待我处理',handoffTeam='',handoffDate='',handoffQuery='';
const selectedJobs=new Set();
const flowPageAllowed=id=>id==='project-view'?allowedModules().includes('projects'):FLOW_PAGES[id]?.roles.includes(currentRole()?.id);
const projectPairs=(key=page)=>repository.list('projects').filter(row=>
 (!FLOW_PAGES[key].stages || FLOW_PAGES[key].stages.includes(workflowCase(row.id)?.stage)) &&
 (key!=='sample-intake'||row.mode==='寄样检测'));
function openProject(id) {
 if(repository.find('projects',id))go('project-view',{projectId:id});
}
function selectProject(id){
 if(!projectPairs().some(row=>row.id===id))return;
 selectedFlowId=id;selectedJobs.clear();rememberWorkspaceView();renderMain();
}
const flowPanel=(iconKey,title,html,anchor='',actions='')=>`<section class="panel flow-section" ${anchor?'id="'+anchor+'"':''}>${sectionHead(iconKey,title,actions)}${html}</section>`;
const flowBody=content=>`<div class="flow-body flow-stack">${content}</div>`;
const actions=content=>`<div class="form-actions">${content}</div>`;
function flowButton(project,action,label='',arg='',primary=false) {
 if(!managedRight(project,action))return '';
 return signoffRequirements(project,action,btn('workflow-form:'+project.id+':'+action+(arg?':'+arg:''),h(label||FLOW_BUTTONS[action]),'arrow-right',primary?'btn primary':'btn'));
}
function flowTimeline(project) {
 const labels=['询盘','报价','资料核对','派工','检测','报告复核','制证与核款','签发','归档/尾款','结案'];
 let active={intake:2,dispatch:3,testing:4,release:6,issued:7,tail:8,closed:9}[project?.stage]??-1;
 if(project?.stage==='testing'&&flowRows(db,'labreports',project.id).some(row=>row.status==='待复核'))active=5;
 return `<ol class="flow-timeline">${labels.map((label,i)=>`<li class="${i===active?'current':active>i?'passed':''}" ${i===active?'aria-current="step"':''}><span></span>${label}</li>`).join('')}</ol>`;
}
function flowPage() {
 const info=FLOW_PAGES[page],list=projectPairs();
 const record=list.find(row=>row.id===selectedFlowId)||list[0];
 const project=record&&workflowCase(record.id);
 const search=projectSearch.get(userViewKey()+'/'+page)||'';
 const filtered=list.filter(row=>!search||[row.title,row.status,row.owner,row.due].join(' ').toLocaleLowerCase().includes(search.toLocaleLowerCase()));
 const rail=list.length?flowPanel('folders',page==='testing'?'我的工单 · 按项目':'项目',
  '<label class="field flow-project-filter">搜索项目<input id="project-flow-search" type="search" value="'+h(search)+'"></label>'+filtered.map(row=>btn('flow-select:'+row.id,`<span class="list-text"><b>${h(row.title)}</b><small>${h(flowStageName(workflowCase(row.id)?.stage)||row.status)} · ${h(row.due||'未定交期')}</small></span>`,
   'folders','list-row',row===record?'aria-current="true"':'')).join('')+(filtered.length?'':'<p class="flow-body">没有匹配项目。</p>')):'';
 let html;
 if(!record)html=blankFlowPage(info);
 else if(!project)html=flowPanel('folders','项目基本信息',flowBody(`<b>${h(record.title)}</b><p>${h(record.status)} · ${h(record.due||'未定交期')}</p>
 <p>${h(record.notes||'暂无说明')}</p>${actions(btn('legacy-detail:projects:'+record.id,'打开台账详情','arrow-right'))}`),info.anchor);
 else {
  const task=project.tasks.find(item=>['pending','active'].includes(item.status)&&item.to!==currentRole().id);
  const roleLink=task&&!scenarioContext()?btn('project-role:'+project.id+':'+task.to,'体验下一岗位 · '+positionOf(task.to)?.name,'arrow-right','quiet'):'';
  const due=remaining(record.due);
  html=`<section class="panel flow-heading"><div><h2>${h(record.title)}</h2><div class="flow-summary-line">
   ${pill(flowStageName(project.stage),'teal')} ${h(record.owner||'待分派')} · 预计交期 ${h(record.due||'未定')}
   ${!['closed','tail'].includes(project.stage)&&due!==null&&due<=7?pill(due<0?'已逾期':'临期',due<0?'red':'amber'):''}</div></div>${actions(flowButton(project,'send-next',undefined,'',true)+roleLink)}</section>`;
  const renderers={'project-view':projectOverview,intake:intakeContent,dispatch:dispatchContent,testing:testingContent,review:reviewContent,settlement:settlementContent,certification:certificateContent,'sample-intake':sampleIntakeContent};
  html+=renderers[page](record,project);
 }
 return pageHead(info.name,FLOW_HINTS[page],page==='project-view'?((currentTier().immersive?btn('object-open'+(project?':'+record.id:''),project?'展开项目分层':'拆开一笔业务','layers','btn primary'):'')+btn('nav:projects','打开检测项目','folders')):'')+
  `<div class="flow-layout ${rail?'has-rail':''}">${rail}<div class="flow-content">${html}${page==='project-view'&&record?staffProjectPeople(record):''}</div></div>`;
}
function blankFlowPage(info) {
 const preview={
  'project-view':()=>flowTimeline(),intake:()=>checklist(),dispatch:()=>dispatchSwitcher()+dispatchBoard([]),
  testing:()=>flowBody(['待执行','测试中','待复测','完成'].map(status=>pill(status)).join(' ')),
  review:()=>'', 'sample-intake':()=>'',settlement:()=>financeValues(),certification:()=>releaseChecklist()
 }[page]();
 return flowPanel(info.icon,info.name,preview+blankStage(info.icon,'暂无可办理项目',FLOW_HINTS[page]),info.anchor);
}
function projectOverview(record,project) {
 const quote=repository.find('quotes',project.quote);
 const client=roleAllows('clients')?repository.find('clients',record.client):null;
 const certificationStage=['release','issued','tail','closed'].includes(project.stage);
 const funds=roleAllows('receivables')&&certificationStage?
  `<p>收款核对　${flowFinanceReady(project)?'已放行':'待放行'} · 未收 ${flowAmount(flowBalance(project).balance)} 元</p>`:
  certificationStage?`<p>收款核对　${flowFinanceReady(project)?'已放行':'待放行'}</p>`:'';

 const pages=Object.keys(FLOW_PAGES).filter(id=>id!=='project-view'&&roleAllows(id));
 return flowPanel('workflow','项目进度',flowTimeline(project),'scene-project')+
  `<div class="flow-pair">${flowPanel('folders','项目资料',flowBody(`<div>检测类别　${h(project.lanes.join('、'))}</div>
  ${client?`<div>客户　${h(client.title)}</div>`:''}
  ${record.mode?`<div>检测方式　${h(record.mode)}${record.site?' · '+h(record.site)+' · '+h(record.basis):''}</div>`:''}
   ${quote?`<div>型号　${h(quote.product||'待填写')} · 目标市场　${h(quote.market||'待填写')}</div>`:''}
  <p>已核对资料　${Object.values(project.checks).filter(Boolean).length} / ${FLOW_CHECKS.length}</p>
  <p>${h(record.notes||'暂无项目说明')}</p>${project.returnReason?`<div class="flow-alert">待补资料 · ${h(project.returnReason)}</div>`:''}`))}
  ${flowPanel('list-checks','下一步',flowBody(actions(flowButton(project,'reply',undefined,'',true)+flowButton(project,'exception-ask')+
   pages.map(id=>btn('flow-nav:'+id+':'+project.id,FLOW_PAGES[id].name,FLOW_PAGES[id].icon)).join(''))+
   `<p>当前由 ${h(record.owner||'相关岗位')} 办理。</p>`+funds))}</div>`+
  projectSections(record,project)+flowPanel('history','项目时间轴',projectEvents(project));
}
function projectEvents(project) {
 const role=currentRole();
 const finance=isExecutive()||['business','accounting','certification'].includes(role.department);
 const technical=isExecutive()||['testing','certification','assurance'].includes(role.department);
 return `<ol class="flow-events">${project.events.map(event=>{
  const dept=positionOf(event.actor)?.department;
  const notes=(dept!=='accounting'||finance)&&(dept!=='testing'||technical);
  return `<li><b>${h(event.label)}</b><small>${h(positionOf(event.actor)?.name||'岗位')} · ${fullDate(event.at)}</small>
  ${notes&&event.note?`<p>${h(event.note)}</p>`:''}</li>`;
 }).join('')}</ol>`;
}
function checklist(project) {
 return `<ul class="check-preview">${FLOW_CHECKS.map(([key,label])=>{
  const checked=project?.checks[key];
  return `<li>${icon(checked?'check':'circle-dot',17)} ${label} ${pill(checked?'已核对':'待核对',checked?'teal':'neutral')}</li>`;
 }).join('')}</ul>`;
}
function intakeContent(record,project) {
 return flowPanel('clipboard-list','送检资料清单',checklist(project)+flowBody(
  (project.returnReason?`<div class="flow-alert">已退回 · ${h(project.returnReason)}</div>`:'')+
  (currentTier().handoffs?intakeSuggestions(record,project):'')+
  actions(flowButton(project,'sample-register')+flowButton(project,'intake-save','编辑核对清单')+flowButton(project,'intake-return')+
   flowButton(project,'intake-submit',undefined,'',true)+btn('missing-copy:'+project.id,'复制缺失清单','copy'))),'scene-checklist');
}
function dispatchSwitcher() {
 return flowBody(actions(['看板','排期','列表'].map(mode=>btn('dispatch-mode:'+mode,mode,'','btn small',`aria-pressed="${mode===dispatchMode}"`)).join('')));
}
function dispatchContent(record,project) {
 const jobs=flowRows(db,'jobs',project.id);
 const due=jobs.filter(job=>activeJob(job)&&remaining(job.due)!==null&&remaining(job.due)<=2).length;
 const counts=new Map();
 readRecords(db,'jobs').filter(job=>activeJob(job)&&job._assignee==='engineer').forEach(job=>counts.set(job.owner,(counts.get(job.owner)||0)+1));
 return flowPanel('list-checks','检测派工',dispatchSwitcher()+flowBody(`<div class="flow-summary-line">${pill('临期或逾期 '+due,due?'amber':'neutral')}
 ${pill('暂停 '+jobs.filter(job=>job.status==='暂停').length)}${pill('保存时校验设备冲突')}</div>`)+dispatchBoard(jobs,project)+
 flowBody(`<h3>工程师负荷</h3><p>${counts.size?Array.from(counts,([person,count])=>h(person||'未填写负责人')+' '+count+' 项').join(' · '):'暂无执行中的工单'}</p>`),
 'scene-dispatch',flowButton(project,'assign',undefined,'',true));
}
function dispatchBoard(jobs,project) {
 const statuses=['待派工','待执行','测试中','暂停','待复测','完成'];
 if(dispatchMode==='看板')return `<div class="dispatch-board">${statuses.map(status=>{
  const rows=jobs.filter(job=>job.status===status);
  return `<div class="dispatch-lane"><h3>${status} <small>${rows.length}</small></h3>${rows.map(job=>`<div class="dispatch-item"><b>${h(job._lane)}</b><small>${h(job.owner||'待分派')} · ${h(job.due||'未定交期')}</small></div>`).join('')}</div>`;
 }).join('')}</div>`;
 const rows=dispatchMode==='排期'?[...jobs].sort((a,b)=>String(a._start||'').localeCompare(b._start||'')):jobs;
 const selection=dispatchMode==='列表'&&project;
 return flowBody(rows.length?rows.map(job=>`<div class="dispatch-list-row">${selection?`<label><input type="checkbox" data-select-job="${h(job.id)}" ${selectedJobs.has(job.id)?'checked':''} aria-label="选择 ${h(job._lane)}" ${['待派工','待执行','暂停'].includes(job.status)?'':'disabled'}>${h(job._lane)}</label>`:`<b>${h(job._lane)}</b>`}
 <span>${h(job.owner||'未分派')}</span><span>${h(job._start||'待排期')} 至 ${h(job.due||'待排期')}</span>
 <span>${h(repository.find('equipment',job.equipment)?.title||'未安排设备')}</span>${pill(job.status,typeState(job))}</div>`).join('')+
 (selection?flowButton(project,'assign','调整所选工单','batch'):''):'<p>暂无已分派工单。</p>');
}
function testingContent(record,project) {
 const jobs=flowRows(db,'jobs',project.id).filter(job=>job._assignee===currentRole().id && (!laneFilter||job._lane===laneFilter));
 const cards=jobs.map(job=>`<div class="test-card"><div class="flow-summary-line"><b>${h(job._lane)}</b>${pill(job.status,typeState(job))}${h(job.owner)} · ${h(job.due)}</div>
 <p>样品　${h(repository.find('samples',job.sample)?.title||'待关联')}　设备　${h(repository.find('equipment',job.equipment)?.title||'待安排')}</p>
 <p>检测要求　${h(record.notes||'查看项目资料与岗位技术标准')}</p>${job.notes?`<p>最近结果　${h(job.notes)}</p>`:''}
 ${actions((job.status==='完成'?'':flowButton(project,'job-update',job.status==='待执行'?'开始检测':'暂停、恢复或复测',job.id))+
 (job.status==='测试中'?flowButton(project,'job-result','登记结果',job.id,true):''))}</div>`).join('');
 const task=flowPanel('flask-conical','我的检测工单',flowBody(cards||'<p>当前检测类别暂无工单。</p>'),'scene-testing',laneSelector());
 const report=flowPanel('file-text','检测报告',flowBody('<p>完成全部检测工单后提交复核。</p>'+
  actions(flowButton(project,'report-draft')+flowButton(project,'report-submit',undefined,'',true))));
 const reference=flowPanel('book-open','相关资料',flowBody(actions(btn('project-open:'+project.id,'项目全景','folders')+
  btn('nav:standards','标准库','book-open')+btn('nav:samples','样品台账','package')+btn('nav:equipment','设备台账','activity'))));
 return `<div class="testing-layout"><div>${task}${report}</div><div>${reference}</div></div>`+
 flowPanel('history','检测与复测记录',projectEvents(project));
}
function reviewContent(record,project) {
 const reports=flowRows(db,'labreports',project.id);
 return flowPanel('file-check-2','报告版本与复核',flowBody(
  (reports.length?reports.map(report=>`<div class="test-card"><div class="flow-summary-line"><b>版本 ${h(report.version||'—')}</b>${pill(report.status,typeState(report))}${h(report.filename||'未登记文件名')}</div><p>${h(report.notes||'')}</p></div>`).join(''):'<p>暂无报告提交。</p>')+
  (reports.some(row=>row.status==='待复核')?actions(flowButton(project,'report-return')+flowButton(project,'report-approve',undefined,'',true)):'')),'scene-review')+
  flowPanel('history','复核留痕',projectEvents(project));
}
function financeValues(project) {
 const amounts=project&&flowBalance(project);
 return `<div class="flow-numbers">${[['应收',project?.amount],['实收',amounts?.paid],['未收',amounts?.balance]].map(([label,cents])=>`<div><span>${label}</span><strong>${cents==null?'—':flowAmount(cents)}</strong></div>`).join('')}</div>`;
}
function settlementContent(record,project) {
 const e=project.exception;
 const order=flowRows(db,'orders',project.id)[0];
 const invoice=repository.list('invoices').filter(row=>row.order===order?.id);
 const ready=flowFinanceReady(project),balance=flowBalance(project).balance;
 const details=`<div>关联订单　${h(order?.title||'暂无')}　开票　${h(invoice.length?invoice.map(item=>item.status).join('、'):'未登记')}</div>
 ${balance>0?`<div class="flow-alert">仍有未收款。收齐或获得有效账期审批，并经财务核对后可签发。${e?.due?' · 承诺收款日 '+h(e.due):''}</div>`:''}
 ${project.discrepancy?`<div class="flow-alert">账款异常 · ${project.discrepancy.status==='pending'?'等待主管核查':'已核查，等待财务重新确认'}<p>${h(project.discrepancy.note)}${project.discrepancy.opinion?' · '+h(project.discrepancy.opinion):''}</p></div>`:''}
 ${e?`<div class="test-card"><b>账期申请 · ${{pending:'待审批',approved:'已批准',denied:'已驳回'}[e.status]}</b><p>${h(e.reason)} · 申请时未收 ${flowAmount(e.balance)} 元</p>
 ${e.opinion?`<p>${h(positionOf(e.reviewer)?.name)} · ${h(e.opinion)}</p>`:''}</div>`:''}`;
 return flowPanel('wallet','收款与放行',financeValues(project)+flowBody(details+
  actions((order&&canWrite('invoices')?btn('invoice-from-order:'+order.id,'登记开票','receipt','btn small'):'')+
  (order&&['sales-rep','sales-lead'].includes(currentRole().id)?btn('invoice-request:'+order.id,'申请开票','receipt','btn small'):'')+
  (balance>0?flowButton(project,'finance-receipt'):'')+flowButton(project,'finance-check',project.stage==='tail'&&balance===0?'核对尾款并结案':undefined,'',true)+
  flowButton(project,'finance-discrepancy')+flowButton(project,'finance-resolve')+
  (balance>0&&!ready&&e?.status!=='pending'?flowButton(project,'exception-ask'):'')+
  (e?.status==='pending'?flowButton(project,'exception-allow')+flowButton(project,'exception-deny'):''))),
  'scene-settlement',pill(ready?'已放行':project.financeConfirmed?'未放行':'待财务核对',ready?'teal':'amber'))+
  flowPanel('receipt','到账凭证与分次核销',flowBody(project.receipts.length?project.receipts.map(item=>
   `<div class="dispatch-list-row"><b>${h(item.ref)}</b><span>${h(item.date)}</span><span>${flowAmount(item.cents)} 元</span></div>`).join(''):'<p>暂无到账凭证。</p>'))+
  flowPanel('history','财务操作记录',projectEvents(project));
}
function releaseChecklist(project) {
 const cert=project&&flowRows(db,'certs',project.id)[0];
 const checks=[
  ['资料齐全',project&&FLOW_CHECKS.every(([key])=>project.checks[key])],
  ['检测及报告复核',project&&allManagedJobsReady(db,project)&&rawRow(db,'labreports',cert?.report)?.status==='已签发'],
  ['检测结论满足签发',project&&certificationResultPass(db,project)],['证书资料',cert?.number],['财务放行',project&&flowFinanceReady(project)]
 ];
 return `<ul class="check-preview release-list">${checks.map(([label,ok])=>`<li>${icon(ok?'check':'circle-dot',17)} ${label} ${pill(ok?'已确认':'待确认',ok?'teal':'neutral')}</li>`).join('')}</ul>`;
}
function certificateContent(record,project) {
 const cert=flowRows(db,'certs',project.id)[0],ready=cert?.status==='待签发'&&flowFinanceReady(project)&&certificationResultPass(db,project);
 return flowPanel('award','制证、签发与归档',releaseChecklist(project)+flowBody(
  (cert?.number?`<div>证书编号　${h(cert.number)} ${cert.due?'· 到期 '+h(cert.due):''}</div>`:'')+
  (cert?.status==='待签发'&&!ready?'<div class="flow-alert">签发等待财务放行。</div>':'')+
  actions(flowButton(project,'cert-prepare')+(ready?flowButton(project,'cert-issue',undefined,'',true):'')+
  flowButton(project,'archive',undefined,'',true)+btn('project-open:'+project.id,'查看项目进度','folders'))),'scene-certification',
  cert?pill(cert.status,typeState(cert)):'')+flowPanel('history','签发与归档记录',projectEvents(project));
}
