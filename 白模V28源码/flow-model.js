const FLOW_STAGES = [
 ['intake','资料核对'],['dispatch','测试派工'],['testing','检测与报告'],
 ['release','制证与核款'],['issued','待归档'],['tail','待收尾款'],['closed','结案']
];
const FLOW_CHECKS = [
 ['customer','客户基本资料'],['product','产品型号、铭牌与规格书'],
 ['bom','BOM 与技术文件'],['sample','样品及送样记录'],
 ['standard','目标市场与检测要求'],['terms','报价和付款条件']
];
const FLOW_STATUS = {queued:'待交接',pending:'待接收',active:'处理中',done:'已完成',returned:'已退回'};
const workflowCase = (id,data=db) => Object.hasOwn(data.flows,id) ? data.flows[id] : null;
const rawRow = (data,module,id) => readRecords(data,module).find(row=>row.id===id);
const flowRows = (data,module,id) => readRecords(data,module).filter(row=>row._case===id);
const moneyCents = value => {
 const text=String(value??'').trim();
 if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) throw Error('金额最多保留两位小数');
 const [whole,decimals='']=text.split('.');
 return Number(whole)*100+Number(decimals.padEnd(2,'0'));
};
const flowAmount = value => (value/100).toFixed(2);
function flowDate(value) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || scheduledDate(value,{})!==value) throw Error('请选择有效日期');
 return value;
}
function flowText(value,label,max=8000) {
 const cleaned=String(value??'').trim();
 if (!cleaned || cleaned.length>max) throw Error('请填写'+label);
 return cleaned;
}
function canSeeFlow(project,data=db) {
 const role=currentRole();
 if (!role || !project) return false;
 if (isExecutive() || project.sales===role.id || role.id==='sales-lead' || role.id==='order-coordinator') return true;
 if (role.id==='test-lead') return project.stage!=='intake';
 if (role.id==='sample-keeper') return rawRow(data,'projects',project.id)?.mode==='寄样检测';
 if (role.id==='finance-specialist'||role.id==='finance-lead') return flowRows(data,'receivables',project.id).length>0;
 if (role.id==='engineer') return flowRows(data,'jobs',project.id).some(job=>job._assignee===role.id);
 return ['certifier','audit-lead','finance-specialist','finance-lead'].includes(role.id) &&
   ['release','issued','tail','closed'].includes(project.stage);
}
function canSeeManagedRow(module,row) {
 const project=workflowCase(row._case || row.project);
 if (!canSeeFlow(project)) return false;
 if (module==='jobs' && currentRole().id==='engineer') return row._assignee===currentRole().id;
 return true;
}
function flowEvent(data,project,label,note='',rowId=project.id) {
 const actor=currentRole().id;
 project.events.unshift({id:uid(),at:nowISO(),actor,label,note,rowId});
 project.updated=nowISO();
 project.revision++;
 appendActivity(data,'更新','projects',label+' · '+rawRow(data,'projects',project.id).title,project.id);
}
function flowPatch(data,module,row,changes) {
 if((changes._assignee&&changes._assignee!==row._assignee)||(module==='projects'&&changes.status==='已完成'))row._ownerStaff='';
 Object.assign(row,changes,{updated:nowISO()});
 checkRecord(data,module,row,true);
 return row;
}
function flowRow(data,module,project,changes) {
 const target={...changes,id:uid(),_case:project.id,_creator:currentRole().id,
  created:nowISO(),updated:nowISO()};
 checkRecord(data,module,target,true);
 (data.records[module] ||= []).unshift(target);
 return target;
}
function flowTask(project,from,to,label) {
 const task={id:uid(),from,to,label,status:project.delivery==='manual'&&from!==to?'queued':'pending',at:nowISO(),note:''};
 project.tasks.unshift(task);
 return task;
}
function endFlowTask(project,positions,status='done',note='') {
 for (const task of project.tasks) {
  if (positions.includes(task.to) && ['queued','pending','active'].includes(task.status)) {
   Object.assign(task,{status,note,ended:nowISO()});
  }
 }
}
function assignedFlowTask(project,roleId= currentRole()?.id) {
 return project.tasks.find(task=>task.to===roleId && ['pending','active'].includes(task.status));
}
function flowTaskAccess(project,task) {
 return canSeeFlow(project) && (isExecutive() || [task.from,task.to].includes(currentRole().id) ||
   (isManager() && [task.from,task.to].some(id=>positionOf(id)?.department===currentRole().department)));
}
function startManagedProject(quoteId,values) {
 let projectId;
 transaction(next=>{
  const role=currentRole().id;
  const quote=rawRow(next,'quotes',quoteId);
  if (!canEditRecord('quotes',quote) || quote?.status!=='已确认') throw Error('请先人工确认关联报价');
  if (readRecords(next,'projects').some(row=>row.quote===quoteId && row._case)) throw Error('该报价已发起项目，请打开已关联的项目');
  const lanes=values.lanes.filter(lane=>['安规','EMC','性能','其他'].includes(lane));
  if (!lanes.length) throw Error('请选择检测类别');
  projectId=uid();
  const title=flowText(values.title,'项目名称',200);
  const due=flowDate(values.due);
  const amount=moneyCents(values.amount);
  if (amount<=0) throw Error('项目应收金额须大于零');
  const confirmed=flowDate(values.confirmed);
  requireFlow(confirmed<=dateKey(),'客户确认日期不能晚于今天');
  requireFlow(['寄样检测','现场检测'].includes(values.mode),'请选择检测方式');
  const site=values.mode==='现场检测'?flowText(values.site,'现场检测地点',200):'';
  const basis=values.mode==='现场检测'?flowText(values.basis,'现场检测依据',800):'';
  const customer=rawRow(next,'clients',quote.client||rawRow(next,'inquiries',quote.inquiry)?.client);
  requireFlow(customer&&customer.status!=='停用','请从报价或询盘关联有效客户');
  const project={id:projectId,quote:quoteId,sales:role,stage:'intake',amount,policyTier:currentTier().id,delivery:currentTier().id==='a'?'manual':'auto',
   lanes:[...new Set(lanes)],checks:{},tasks:[],events:[],receipts:[],exception:null,
   revision:0,updated:nowISO(),returnReason:'',financeConfirmed:false};
  next.flows[projectId]=project;
  const record={id:projectId,_case:projectId,title,owner:'跟单客服',status:'待受理',quote:quoteId,
   client:customer.id,inquiry:quote.inquiry||'',lane:lanes[0],due,notes:values.notes||'',mode:values.mode,site,basis,
   _assignee:'order-coordinator',_creator:role,_sourceModule:'quotes',_sourceId:quoteId,created:nowISO(),updated:nowISO()};
  checkRecord(next,'projects',record,true);
  (next.records.projects ||= []).unshift(record);
  const order=prepareConfirmedOrder(next,project,record,confirmed);
  flowRow(next,'receivables',project,{title:title+' · 项目应收',project:project.id,order:order.id,client:record.client,
   amount:flowAmount(amount),paid:'0.00',status:'待收款',due:values.payDue?flowDate(values.payDue):due,_assignee:'finance-specialist'});
  flowTask(project,role,'order-coordinator','核对送检资料');
  const inquiry=rawRow(next,'inquiries',quote.inquiry);
  if (inquiry && inquiry.status!=='已关闭') flowPatch(next,'inquiries',inquiry,{status:'已开案'});
  flowEvent(next,project,'确认客户下单',confirmed+' · '+flowAmount(amount)+' 元');
 });
 return projectId;
}

function flowBalance(project) {
 const paid=project.receipts.reduce((total,item)=>total+item.cents,0);
 return {paid,balance:project.amount-paid};
}
function flowFinanceReady(project) {
 const {balance}=flowBalance(project);
 if (!project.financeConfirmed || project.discrepancy?.status==='pending') return false;
 if (balance===0) return true;
 const grant=project.exception;
 return Boolean(grant?.status==='approved' && grant.due>=dateKey() && balance<=grant.balance);
}
function parseFlowState(data,records) {
 if (!data || typeof data!=='object' || Array.isArray(data)) throw Error('项目流程结构无效');
 for (const [id,flow] of Object.entries(data)) {
  if (flow?.id!==id || !FLOW_STAGES.some(([stage])=>stage===flow.stage) ||
      !Array.isArray(flow.tasks) || !Array.isArray(flow.events) || !Array.isArray(flow.lanes) ||
      typeof flow.checks!=='object' || flow.checks===null || !Number.isSafeInteger(flow.amount) ||
      !Number.isSafeInteger(flow.revision) || !Array.isArray(flow.receipts) ||
      !records.projects?.some(row=>row.id===id&&row._case===id) ||
      !records.quotes?.some(row=>row.id===flow.quote) ||
      flow.receipts.some(row=>!Number.isSafeInteger(row?.cents) || row.cents<=0 || typeof row.ref!=='string') ||
      flow.tasks.some(task=>!task || typeof task.id!=='string'||!Object.hasOwn(FLOW_STATUS,task.status) ||
        !positionOf(task.from) || !positionOf(task.to) || !Number.isFinite(Date.parse(task.at))) ||
      flow.events.some(event=>!event||typeof event.label!=='string'||!Number.isFinite(Date.parse(event.at)))) {
   throw Error('项目流程备份无法识别');
  }
 }
 return data;
}
