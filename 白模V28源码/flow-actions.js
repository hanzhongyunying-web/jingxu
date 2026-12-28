const requireFlow = (test,message) => {if(!test)throw Error(message);};
const currentFlowRole = (...ids) => ids.includes(currentRole()?.id);
const activeJob = job => job && !['完成','暂停'].includes(job.status);
const flowStageName = stage => FLOW_STAGES.find(([key])=>key===stage)?.[1] || '';
function managedRight(project,action,data=db) {
 const role=currentRole()?.id;
 if (!canSeeFlow(project,data)) return false;
 const stage=project.stage;
 const record=rawRow(data,'projects',project.id);
 if(action==='send-next')return project.tasks.some(task=>task.from===role&&task.status==='queued');
 if(project.tasks.some(task=>task.to===role&&task.status==='queued')&&!project.tasks.some(task=>task.to===role&&['pending','active'].includes(task.status)))return false;
 switch(action) {
  case 'sample-register': return ['intake','dispatch','testing'].includes(stage)&&role==='order-coordinator'&&record?.mode==='寄样检测';
  case 'sample-receive': return ['intake','dispatch','testing'].includes(stage)&&role==='sample-keeper'&&record?.mode==='寄样检测'&&liveSamples(data,project).some(row=>row.status==='待收样');
  case 'reply': return stage==='intake' && Boolean(project.returnReason) && currentFlowRole(project.sales,'sales-lead');
  case 'intake-save': case 'intake-return': case 'intake-submit':
   return stage==='intake' && !project.returnReason && role==='order-coordinator';
  case 'assign': return ['dispatch','testing'].includes(stage) && role==='test-lead';
  case 'job-update': case 'job-result': case 'report-draft': case 'report-submit':
   return stage==='testing' && role==='engineer';
  case 'report-return': case 'report-approve': return stage==='testing' && role==='test-lead';
  case 'cert-prepare': return stage==='release' && role==='certifier';
  case 'finance-receipt': case 'finance-check': return ['intake','dispatch','testing','release','issued','tail'].includes(stage) && role==='finance-specialist';
  case 'finance-discrepancy': return ['intake','dispatch','testing','release','issued','tail'].includes(stage) && role==='finance-specialist' && project.discrepancy?.status!=='pending';
  case 'finance-resolve': return ['intake','dispatch','testing','release','issued','tail'].includes(stage) && role==='finance-lead' && project.discrepancy?.status==='pending';
  case 'exception-ask': return stage==='release' && role==='sales-lead';
  case 'exception-allow': case 'exception-deny': return stage==='release' && role==='finance-lead';
  case 'cert-issue': return stage==='release' && role==='audit-lead';
  case 'archive': return stage==='issued' && role==='audit-lead';
  default: return false;
 }
}
const FLOW_BUTTONS={
 reply:'补充并重新提交','intake-save':'保存资料核对','intake-return':'退回补资料','intake-submit':'确认资料并提交',
 'sample-register':'预登记送样','sample-receive':'确认实收','send-next':'交给下一岗',
 assign:'分派检测工单','job-update':'更新检测状态','job-result':'登记检测结果','report-draft':'保存报告草稿',
 'report-submit':'提交报告复核','report-return':'退回复测','report-approve':'报告通过并交接',
 'cert-prepare':'保存制证资料','finance-receipt':'登记分次到账','finance-check':'确认收款核对',
 'finance-discrepancy':'申请账款异常核查','finance-resolve':'确认异常已核查',
 'exception-ask':'申请特殊账期','exception-allow':'批准特殊账期','exception-deny':'驳回特殊账期',
 'cert-issue':'人工确认签发','archive':'确认归档','task-accept':'接收交接','task-return':'退回交接',
 'task-submit':'补充并重交','task-transfer':'转交','task-done':'确认交接完成'
};
function applyManagedAction(id,expected,action,values={}) {
 transaction(next=>{
  const project=workflowCase(id,next);
  const record=rawRow(next,'projects',id);
  requireFlow(project && record && project.revision===expected,'项目状态已变化，请重新打开');
  if(action.startsWith('task-')){
   applyTaskAction(project,action,values,next);
   return;
  }
  requireFlow(managedRight(project,action,next),'当前岗位或项目状态无法办理此步骤');
  requireFlow(ruleCheckpoints(next,project,record,action).every(item=>item.record?.status==='done'),'请先完成项目配置的并行会签');
  let note='';
  switch(action){
   case 'send-next': {
    const tasks=project.tasks.filter(task=>task.from===currentRole().id&&task.status==='queued');
    tasks.forEach(task=>Object.assign(task,{status:'pending',at:nowISO()}));
    note=tasks.map(task=>positionOf(task.to).name+' · '+task.label).join('、');
    break;
   }
   case 'sample-register': case 'sample-receive':
    note=applySampleIntake(next,project,record,action,values);
    break;
   case 'reply':
    note=flowText(values.note,'补充说明');
    project.returnReason='';
    endFlowTask(project,[project.sales]);
    flowTask(project,currentRole().id,'order-coordinator','重新核对资料');
    break;
   case 'intake-save': case 'intake-submit': case 'intake-return':
    project.checks=Object.fromEntries(FLOW_CHECKS.map(([key])=>[key,values.checks?.includes(key)||false]));
    if(action==='intake-submit'){
     requireFlow(FLOW_CHECKS.every(([key])=>project.checks[key]),'请核对所有必需资料后提交');
     if(record.mode==='寄样检测')requireFlow(liveSamples(next,project).length,'请先预登记本项目的送检样品');
     project.stage='dispatch';
     endFlowTask(project,['order-coordinator']);
     flowTask(project,'order-coordinator','test-lead','接收项目并派工');
     flowPatch(next,'projects',record,{status:'已立项',owner:'测试主管',_assignee:'test-lead'});
    } else if(action==='intake-return'){
     note=flowText(values.note,'退回原因');
     project.returnReason=note;
     endFlowTask(project,['order-coordinator'],'returned',note);
     flowTask(project,'order-coordinator',project.sales,'补充送检资料');
    }
    break;
   case 'assign':
    note=assignManagedJobs(next,project,record,values);
    break;
   case 'job-update': case 'job-result':
    note=updateManagedJob(next,project,values,action);
    break;
   case 'report-draft': case 'report-submit':
    note=writeManagedReport(next,project,record,values,action);
    break;
   case 'report-return': case 'report-approve':
    note=reviewManagedReport(next,project,record,values,action);
    break;
   case 'cert-prepare': {
    const draft=flowRows(next,'certs',id)[0];
    const fields={number:flowText(values.number,'证书编号',200),notes:flowText(values.note,'制证资料说明')};
    flowPatch(next,'certs',draft,{...fields,status:'待签发'});
    endFlowTask(project,['certifier']);
    note=fields.notes;
    break;
   }
   case 'finance-receipt': {
    const ar=flowRows(next,'receivables',id)[0];
    requireFlow(ar,'应收记录尚未建立');
    const cents=moneyCents(values.amount);
    const balance=flowBalance(project).balance;
    requireFlow(cents>0 && cents<=balance,'到账金额须大于零且不能超过未收金额');
    const date=flowDate(values.date);
    requireFlow(date<=dateKey(),'到账日期不能晚于今天');
    const ref=flowText(values.ref,'付款凭证编号',200);
    requireFlow(!project.receipts.some(item=>item.ref===ref),'付款凭证已登记，请核对后重试');
    project.receipts.unshift({id:uid(),cents,date,ref,actor:currentRole().id});
    const paid=flowBalance(project).paid;
    flowPatch(next,'receivables',ar,{paid:flowAmount(paid),status:paid===project.amount?'已收款':'部分收款'});
    project.financeConfirmed=false;
    note='到账 '+flowAmount(cents)+' 元 · '+ref;
    break;
   }
   case 'finance-check': {
    requireFlow(flowRows(next,'receivables',id).length===1,'找不到待核对应收');
    note=flowText(values.note,'核对说明');
    requireFlow(project.discrepancy?.status!=='pending','请由财务主管先核查异常');
    project.financeConfirmed=true;
    if(project.stage==='tail'&&flowBalance(project).balance===0){closeManagedProject(next,project,record);break;}
    if(flowFinanceReady(project))endFlowTask(project,['finance-specialist']);
    if(project.stage==='release'&&flowBalance(project).balance>0 && !flowFinanceReady(project) &&
       !assignedFlowTask(project,'sales-lead') && project.exception?.status!=='pending'){
     flowTask(project,'finance-specialist','sales-lead','跟进未收款或申请账期');
    }
    break;
   }
   case 'finance-discrepancy':
    note=flowText(values.note,'金额或凭证异常说明');
    project.discrepancy={status:'pending',note,actor:currentRole().id,at:nowISO()};
    project.financeConfirmed=false;
    flowTask(project,'finance-specialist','finance-lead','核查账款异常');
    break;
   case 'finance-resolve':
    note=flowText(values.note,'核查结论');
    Object.assign(project.discrepancy,{status:'resolved',opinion:note,reviewer:currentRole().id,reviewedAt:nowISO()});
    endFlowTask(project,['finance-lead']);
    break;
   case 'exception-ask':
    requireFlow(flowBalance(project).balance>0 && project.exception?.status!=='pending' && !flowFinanceReady(project),'当前无需或已有待审批的特殊账期');
    requireFlow(customerAllowsInstallments(next,record),'仅限已核验的老客户，请先补充客户档案与合作资格');
    note=flowText(values.note,'特殊账期原因');
    project.exception={status:'pending',reason:note,due:flowDate(values.due),balance:flowBalance(project).balance,
     actor:currentRole().id,at:nowISO(),opinion:''};
    requireFlow(project.exception.due>=dateKey(),'承诺收款日不能早于今天');
    endFlowTask(project,['sales-lead']);
    flowTask(project,'sales-lead','finance-lead','审批特殊账期');
    break;
   case 'exception-allow': case 'exception-deny':
    requireFlow(project.exception?.status==='pending','暂无待审批的特殊账期');
    requireFlow(action==='exception-deny'||project.exception.due>=dateKey(),'收款承诺已过期，请退回重提');
    note=flowText(values.note,'审批意见');
    Object.assign(project.exception,{status:action==='exception-allow'?'approved':'denied',opinion:note,
     reviewer:currentRole().id,reviewedAt:nowISO()});
    endFlowTask(project,['finance-lead'],action==='exception-allow'?'done':'returned',note);
    if(action==='exception-deny')flowTask(project,'finance-lead','sales-lead','重新核对账期申请');
    else if(flowFinanceReady(project))endFlowTask(project,['finance-specialist']);
    break;
   case 'cert-issue': {
    const cert=flowRows(next,'certs',id)[0];
    const report=rawRow(next,'labreports',cert?.report);
    requireFlow(cert?.status==='待签发' && cert.number && report?.status==='已签发','请先完成报告复核和制证准备');
    requireFlow(FLOW_CHECKS.every(([key])=>project.checks[key]) && allManagedJobsReady(next,project),'存在未完成的资料核对或检测工单');
    requireFlow(certificationResultPass(next,project),'存在不合格检测结论，请先处理整改与复测');
    requireFlow(flowFinanceReady(project),'财务尚未放行，不能签发');
    requireFlow(values.confirm==='yes','请人工确认签发');
    const issued=flowDate(values.date);
    requireFlow(issued<=dateKey(),'签发日期不能晚于今天');
    requireFlow(!readRecords(next,'certs').some(row=>row.id!==cert.id&&row.number===cert.number),'证书编号已被使用');
    const term=values.term;
    requireFlow(['3 年','5 年'].includes(term),'请选择证书有效周期');
    flowPatch(next,'certs',cert,{status:'有效',issued,term,due:scheduledDate(issued,{years:Number.parseInt(term,10)})});
    project.stage='issued';
    endFlowTask(project,['audit-lead']);
    flowTask(project,'audit-lead','audit-lead','证书归档');
    note='证书 '+cert.number+' · 到期 '+cert.due;
    break;
   }
   case 'archive': {
    const cert=flowRows(next,'certs',id)[0];
    requireFlow(cert?.status==='有效','请先完成证书签发');
    const filename=flowText(values.filename,'归档文件名',200);
    flowRow(next,'archives',project,{title:record.title+' · 证书归档',project:id,report:cert.report,kind:'证书',
     filename,status:'已归档',archivedAt:dateKey(),_assignee:'certifier'});
    endFlowTask(project,['audit-lead']);
    if(flowBalance(project).balance===0 && project.financeConfirmed){
     closeManagedProject(next,project,record);
    }else{
     project.stage='tail';
     const due=project.exception?.due||flowRows(next,'receivables',id)[0]?.due;
     flowPatch(next,'projects',record,{status:'待收尾款',owner:'财务专员',_assignee:'finance-specialist'});
     if(!assignedFlowTask(project,'finance-specialist'))flowTask(project,'audit-lead','finance-specialist','登记并核对尾款');
     flowTask(project,'audit-lead',project.sales,'跟进尾款 · '+(due||'待定'));
    }
    note=filename;
    break;
   }
  }
  flowEvent(next,project,FLOW_BUTTONS[action],note);
 });
}

function assignManagedJobs(data,project,record,values) {
 const lanes=[...new Set(values.lanes||[])];
 const due=flowDate(values.due);
 const employee=values._ownerStaff&&eligibleStaff(data,'engineer').find(person=>person.id===values._ownerStaff);
 if(values._ownerStaff&&!employee)throw Error('请选择在岗检测工程师');
 const owner=employee?.title||flowText(values.owner,'工程师姓名或工位',100);
 if(!values.ids?.length)requireFlow(lanes.length && lanes.every(item=>project.lanes.includes(item)),'请选择项目内的检测类别');
 const sample=values.sample||'',equipment=values.equipment||'';
 if(sample)requireFlow(sampleForWork(data,project,sample),'请选择本项目的可见样品');
 if(equipment){
  const instrument=rawRow(data,'equipment',equipment);
  requireFlow(instrument?.status==='可用','请选择可用设备');
  requireFlow(!instrument.due||instrument.due>=due,'设备校准有效期不足，请更换设备或调整交期');
 }
 const list=flowRows(data,'jobs',project.id);
 const updates=values.ids?.length?list.filter(job=>values.ids.includes(job.id)):[];
 if(values.ids?.length)requireFlow(updates.length===values.ids.length && updates.every(job=>['待派工','待执行','暂停'].includes(job.status)),'只有待派工、待执行或暂停的工单可调整派工');
 else requireFlow(!list.some(job=>lanes.includes(job._lane)),'已有该检测类别的工单，请在列表中勾选调整');
 if(values.start)flowDate(values.start);
 const start=values.start||dateKey();
 requireFlow(due>=start,'截止日不能早于开始日期');
 if(equipment){
  const conflict=readRecords(data,'jobs').some(job=>job.equipment===equipment && job.due && activeJob(job) &&
   !updates.includes(job) && (job._start||dateKey())<=due && job.due>=start);
  requireFlow(!conflict && (updates.length||lanes.length)===1,'设备排期冲突，请调整日期或分别派工');
 }
 const common={project:project.id,owner,_ownerStaff:employee?.id||'',due,_start:start,_assignee:'engineer',status:'待执行',sample,equipment};
 if(updates.length)updates.forEach(job=>flowPatch(data,'jobs',job,common));
 else lanes.forEach(lane=>flowRow(data,'jobs',project,{...common,_lane:lane,title:record.title+' · '+lane}));
 project.stage='testing';
 flowPatch(data,'projects',record,{status:'检测中',_assignee:'test-lead',owner:'测试工程部'});
 endFlowTask(project,['test-lead']);
 if(!assignedFlowTask(project,'engineer'))flowTask(project,'test-lead','engineer','执行检测及登记结果');
 return owner+' · 截止 '+due;
}
function allManagedJobsReady(data,project) {
 const jobs=flowRows(data,'jobs',project.id);
 return project.lanes.every(lane=>jobs.some(job=>job._lane===lane && job.status==='完成')) &&
  jobs.length>0 && jobs.every(job=>job.status==='完成');
}
function updateManagedJob(data,project,values,action) {
 const job=rawRow(data,'jobs',values.job);
 requireFlow(job?._case===project.id && job._assignee===currentRole().id,'该工单未分派给当前岗位');
 const allowed={
  '待执行':['测试中','暂停'],'测试中':['暂停','待复测'],'暂停':['测试中'],'待复测':['测试中','暂停']
 };
 if(action==='job-update'){
  requireFlow((allowed[job.status]||[]).includes(values.status),'工单当前状态不能进行此操作');
  if(values.status==='测试中')verifyStartTesting(data,project,job);
  const info=['暂停','待复测'].includes(values.status)?flowText(values.note,'原因'):String(values.note||'');
  flowPatch(data,'jobs',job,{status:values.status});
  return job._lane+' · '+values.status+(info?' · '+info:'');
 }
 requireFlow(job.status==='测试中','请先开始检测');
 const result=flowText(values.note,'检测结果');
 requireFlow(['完成','待复测'].includes(values.status),'请选择检测结果处理方式');
 const conclusion=values.status==='待复测'?'需复测':values.result;
 requireFlow(['合格','不合格','需复测'].includes(conclusion),'请选择检测结论');
 flowPatch(data,'jobs',job,{status:values.status,notes:result,result:conclusion});
 return job._lane+' · '+values.status+' · '+result;
}
function writeManagedReport(data,project,record,values,action) {
 const submit=action==='report-submit';
 requireFlow(!submit || allManagedJobsReady(data,project),'请先完成全部检测工单');
 const reports=flowRows(data,'labreports',project.id);
 requireFlow(!reports.some(report=>report.status==='待复核'),'已有报告待复核');
 const notes=flowText(values.note,'报告摘要');
 const draft=reports.find(report=>report.status==='编制中');
 const filename=String(values.filename||'').trim();
 if(submit)requireFlow(filename.length>0,'请登记报告文件名');
 const fields={notes,filename,status:submit?'待复核':'编制中',due:record.due};
 if(draft)flowPatch(data,'labreports',draft,fields);
 else flowRow(data,'labreports',project,{...fields,title:record.title+' · 检测报告',project:project.id,
  _assignee:'engineer',version:String(reports.length+1)});
 if(submit){
  endFlowTask(project,['engineer']);
  flowTask(project,'engineer','test-lead','复核检测报告');
  flowPatch(data,'projects',record,{status:'待复核'});
 }
 return notes;
}
function reviewManagedReport(data,project,record,values,action) {
 const report=flowRows(data,'labreports',project.id).find(row=>row.status==='待复核');
 requireFlow(report,'暂无待复核报告');
 const note=flowText(values.note,'复核意见');
 if(action==='report-return'){
  const jobs=flowRows(data,'jobs',project.id).filter(job=>job.status==='完成' && values.jobs?.includes(job.id));
  requireFlow(jobs.length>0,'请选择需要复测的工单');
  jobs.forEach(job=>flowPatch(data,'jobs',job,{status:'待复测'}));
  flowPatch(data,'labreports',report,{status:'待复测'});
  flowPatch(data,'projects',record,{status:'检测中'});
  endFlowTask(project,['test-lead'],'returned',note);
  flowTask(project,'test-lead','engineer','按复核意见复测');
  return note;
 }
 requireFlow(allManagedJobsReady(data,project),'检测还未完成');
 flowPatch(data,'labreports',report,{status:'已签发'});
 project.stage='release';
 endFlowTask(project,['test-lead']);
 if(!flowRows(data,'orders',project.id).length)prepareConfirmedOrder(data,project,record,dateKey());
 if(!flowRows(data,'receivables',project.id).length){
  const order=flowRows(data,'orders',project.id)[0];
  flowRow(data,'receivables',project,{title:record.title+' · 项目应收',project:project.id,order:order.id,client:record.client,
    amount:flowAmount(project.amount),paid:'0.00',status:'待收款',due:record.due,_assignee:'finance-specialist'});
 }
 flowRow(data,'certs',project,{title:record.title+' · 证书',project:project.id,report:report.id,client:record.client,
  status:'待制证',_assignee:'certifier'});
 flowTask(project,'test-lead','certifier','准备证书');
 flowTask(project,'test-lead','finance-specialist','核对项目收款');
 flowTask(project,'test-lead','audit-lead','复核证书及签发条件');
 return note;
}
function applyTaskAction(project,action,values,data) {
 const task=project.tasks.find(item=>item.id===values.task);
 requireFlow(task && flowTaskAccess(project,task),'当前岗位无法办理该交接');
 const to=task.to===currentRole().id, from=task.from===currentRole().id;
 let note='';
 if(action==='task-accept') {
  requireFlow(to && task.status==='pending','只能接收分派给自己的待接事项');
  task.status='active';
 } else if(action==='task-done'){
  requireFlow(to && task.status==='active','请先接收交接事项');
  task.status='done';task.ended=nowISO();
 } else if(action==='task-return'){
  requireFlow(to && ['pending','active'].includes(task.status),'当前交接不能退回');
  note=flowText(values.note,'退回原因');
  task.status='returned';task.ended=nowISO();task.note=note;
 } else if(action==='task-submit'){
  requireFlow(from && task.status==='returned','仅发出岗位可以重新提交退回事项');
  note=flowText(values.note,'补充说明');
  task.status='pending';task.at=nowISO();task.note=note;task.ended='';
 } else if(action==='task-transfer'){
  const dest={ 'certifier':'audit-lead','finance-specialist':'finance-lead','engineer':'test-lead',
   'order-coordinator':'sales-lead','test-lead':'engineer','audit-lead':'certifier','finance-lead':'finance-specialist','sales-lead':'order-coordinator'}[task.to];
  requireFlow(to && ['pending','active'].includes(task.status) && dest===values.to,'请选择可交接的同部门岗位');
  note=flowText(values.note,'转交说明');
  task.status='done';task.ended=nowISO();task.note=note;
  flowTask(project,task.to,dest,task.label);
 }
 flowEvent(data,project,FLOW_BUTTONS[action],note,task.id);
}
