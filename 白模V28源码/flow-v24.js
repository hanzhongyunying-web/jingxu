
function validateInquiryDuplicate(data,row){
 if(!row.client||!row.title)return;
 const key=row.title.trim().normalize('NFKC').toLowerCase();
 const duplicate=readRecords(data,'inquiries').some(item=>item.client===row.client&&item.id!==row.id&&
  item.title.trim().normalize('NFKC').toLowerCase()===key&&!['已关闭','已成单'].includes(item.status));
 requireFlow(!duplicate,'同一客户已有同名进行中询盘，请搜索并继续跟进原记录');
}
function certificationResultPass(data,project){
 return flowRows(data,'jobs',project.id).every(job=>!job.result||job.result==='合格');
}
function intakeSuggestions(record,project){
 const quote=rawRow(db,'quotes',project.quote);
 const missing=[
  [record.client,'客户档案'],[quote?.product,'产品型号'],[quote?.filename,'规格书或 BOM 文件名'],[quote?.standard,'适用标准版本']
 ].filter(([found])=>!found).map(([,label])=>label);
 if(record.mode==='寄样检测'&&!liveSamples(db,project).length)missing.push('样品预登记');
 if(record.mode==='现场检测'&&(!record.site||!record.basis))missing.push('现场地点及依据');
 return '<div class="jx-service-note drawer-note"><b>根据台账检查</b><p>'+h(missing.length?'待核对 · '+missing.join('、'):'基础字段已填，仍需逐项人工核对。')+'</p></div>';
}
function dispatchSuggestion(record,project){
 const engineers=eligibleStaff(db,'engineer');
 const jobs=readRecords(db,'jobs').filter(job=>!['完成','暂停'].includes(job.status));
 const due=record.due||'9999-12-31';
 const loads=engineers.map(person=>({person,load:jobs.filter(job=>job._ownerStaff===person.id&&
  (!currentTier().risks||job.due>=dateKey()&&(job._start||dateKey())<=due)).length}));
 loads.sort((a,b)=>a.load-b.load);
 const leading=loads[0];
 const instruments=repository.list('equipment').filter(device=>device.status==='可用'&&(!device.due||device.due>=due));
 if(!leading)return {text:'暂无在岗检测工程师档案，可手动填写工位。'};
 const {person,load}=leading;
 const equipment=currentTier().risks?' · '+instruments.length+' 台设备在预计交期内校准有效':'';
 return {person:person.id,owner:person.title,start:dateKey(),text:'排期建议 · '+person.title+'（'+load+' 项'+
  (currentTier().risks?'同期间':'在办')+'工单）'+equipment+'。请核对人员能力、设备与交期。'};
}

function supervisorInquiryLate(row){
 if(!['待跟进','已报价待跟进','待签核'].includes(row.status))return false;
 if(row.due)return remaining(row.due)<0;
 const days=currentTier().handoffs?reminderConfig().escalation:3;
 const anchor=dateKey(new Date(row._followedAt||row._quotedAt||row.created));
 const remainingDays=remaining(scheduledDate(anchor,{days}));
 return remainingDays!==null&&remainingDays<=0;
}

function lostInquiryAnalysis(){
 if(currentRole().id!=='sales-lead'&&!isExecutive())return;
 const rows=repository.list('inquiries').filter(row=>row.status==='已关闭');
 const groups=new Map();
 for(const row of rows){
  const reason=row.reason?.trim()||'未登记原因';
  if(!groups.has(reason))groups.set(reason,[]);
  groups.get(reason).push(row);
 }
 const groupsByCount=[...groups].sort((a,b)=>b[1].length-a[1].length);
 drawer('sales-loss','丢单原因','chart-line',groupsByCount.length?groupsByCount.map(([reason,items])=>
  '<section class="drawer-section"><h3>'+h(reason)+' · '+items.length+' 笔</h3>'+items.map(item=>recordRow(moduleOf('inquiries'),item)).join('')+'</section>').join(''):
  blankStage('chart-line','暂无关闭询盘','填写关闭原因后在这里汇总。'));
}

function recordDeadline(module, row) {
 if (module === 'receivables') return boardEffectiveDue(row);
 if (row.due) return row.due;
 if (module !== 'inquiries' || !['待跟进','已报价待跟进','待签核'].includes(row.status)) return '';
 const anchor = row._followedAt || row._quotedAt || row.created;
 return scheduledDate(dateKey(new Date(anchor)),{days:currentTier()?.handoffs?reminderConfig().followup:2});
}

function customerAllowsInstallments(data, record) {
 const customer = rawRow(data,'clients',record.client);
 return customer?.status === '合作中' && customer.history === '老客户已核验';
}

function prepareConfirmedOrder(data, project, record, date) {
 const matches = readRecords(data,'orders').filter(row=>row.quote===project.quote && row.status!=='已取消');
 requireFlow(matches.length<=1,'这份报价已有多张历史订单，请先合并或取消重复订单');
 const existing = matches[0];
 requireFlow(!existing?.project || existing.project===record.id,'该订单已关联其他项目');
 requireFlow(!existing?.amount || Number(existing.amount)===project.amount/100,'历史订单金额与确认金额不同，请先核对');
 const fields = {title:record.title+' · 检测订单',quote:project.quote,client:record.client,project:record.id,
  amount:flowAmount(project.amount),status:'已签约',due:record.due,signedAt:date,
  _sourceModule:'quotes',_sourceId:project.quote,_assignee:'finance-specialist'};
 return existing ? flowPatch(data,'orders',existing,{...fields,_case:project.id}) : flowRow(data,'orders',project,fields);
}

function closeManagedProject(data, project, record) {
 requireFlow(flowBalance(project).balance===0 && project.financeConfirmed,'收齐并核对款项后才能结案');
 flowPatch(data,'projects',record,{status:'已完成',owner:'已结案'});
 const quote=rawRow(data,'quotes',project.quote);
 if(quote) flowPatch(data,'quotes',quote,{status:'已结案'});
 const inquiry=rawRow(data,'inquiries',record.inquiry);
 if(inquiry) {
  flowPatch(data,'inquiries',inquiry,{status:'已成单'});
  readRecords(data,'followups').filter(row=>row.inquiry===inquiry.id && row.status==='待回复')
   .forEach(row=>flowPatch(data,'followups',row,{status:'跟进完成'}));
 }
 project.stage='closed';
 endFlowTask(project,project.tasks.map(task=>task.to));
}

function upgradeV23Balances(data) {
 for (const project of Object.values(data.flows)) {
  if (project.stage!=='closed' || flowBalance(project).balance<=0) continue;
  const record=rawRow(data,'projects',project.id);
  if (!record) continue;
  project.stage='tail';
  record.status='待收尾款';
  record.owner='财务专员';
  record._assignee='finance-specialist';
  const quote=rawRow(data,'quotes',project.quote);
  if(quote)quote.status='已确认';
  flowTask(project,project.sales,'finance-specialist','登记并核对尾款');
  flowTask(project,'finance-specialist',project.sales,'跟进尾款');
 }
}

function sampleForWork(data, project, id) {
 const row=rawRow(data,'samples',id);
 return row?.project===project.id ? row : null;
}

function liveSamples(data, project) {
 return readRecords(data,'samples').filter(row=>row.project===project.id);
}

function applySampleIntake(data, project, record, action, values) {
 requireFlow(record.mode==='寄样检测','该项目没有寄样环节');
 if (action==='sample-register') {
  const title=flowText(values.title,'样品名称',200);
  const code=flowText(values.code,'样品编号',90);
  const quantity=Number(values.quantity);
  requireFlow(Number.isSafeInteger(quantity)&&quantity>0,'请填写正整数数量');
  requireFlow(!readRecords(data,'samples').some(row=>row.code===code),'样品编号已登记');
  flowRow(data,'samples',project,{title,code,quantity:String(quantity),project:record.id,
   status:'待收样',notes:String(values.note||''),_assignee:'sample-keeper'});
  if(!project.tasks.some(task=>task.to==='sample-keeper'&&['queued','pending','active'].includes(task.status))) {
   flowTask(project,'order-coordinator','sample-keeper','确认样品实收');
  }
  return title+' · '+code;
 }
 const sample=sampleForWork(data,project,values.sample);
 requireFlow(sample&&sample.status==='待收样','请先选择待收样品');
 const received=Number(values.quantity), location=flowText(values.location,'存放库位',150);
 requireFlow(Number.isSafeInteger(received)&&received>0,'请填写实际收到的正整数数量');
 const note=Number(sample.quantity)===received ? String(values.note||'') : flowText(values.note,'数量差异说明');
 flowPatch(data,'samples',sample,{status:'已入库',quantity:String(received),location,notes:note||sample.notes});
 flowRow(data,'moves',project,{sample:sample.id,title:sample.title+' · 实收入库',
  kind:'入库',quantity:String(received),location,date:dateKey(),status:'已核对',_assignee:'sample-keeper'});
 if(liveSamples(data,project).every(row=>row.status!=='待收样'))endFlowTask(project,['sample-keeper']);
 return sample.title+' · 实收 '+received+(note?' · '+note:'');
}

function verifyStartTesting(data,project,job) {
 const record=rawRow(data,'projects',project.id);
 if (record.mode==='现场检测') {
  requireFlow(record.site&&record.basis,'请先补齐现场地点与检测依据');
  return;
 }
 if (record.mode!=='寄样检测') return; // 早期白模项目无检测方式字段
 const sample=sampleForWork(data,project,job.sample);
 requireFlow(sample && ['已入库','已领用','检测中','已留样'].includes(sample.status),'请先确认样品实收并在工单关联对应样品');
}

function usableInventory(data, material, exclude, replacement) {
 const base=rawRow(data,'materials',material);
 const moves=readRecords(data,'moves').filter(r=>r.material===material && r.status==='已核对' && r.id!==exclude);
 if(replacement) moves.push(replacement);
 let current=Number(base?.quantity||0),minimum=current;
 const byDate=(a,b)=>(a.date||a.created).localeCompare(b.date||b.created)||a.created.localeCompare(b.created);
 for(const move of moves.sort(byDate)){
  const quantity=Number(move.quantity);
  if(move.kind==='盘点')current=quantity;
  else current+=['出库','领用','销毁'].includes(move.kind)?-quantity:quantity;
  minimum=Math.min(minimum,current);
 }
 return {current,minimum};
}

function normalizeInvoice(data,row,old) {
 if (row.status!=='已开票') return;
 requireFlow(row.number&&row.issued&&Number(row.amount)>0,'请填写发票号码、开票日期和开票金额');
 requireFlow(row.order,'请关联已确认的业务订单');
 const order=rawRow(data,'orders',row.order);
 requireFlow(order?.status==='已签约','请选择已签约的订单');
 const other=readRecords(data,'invoices').filter(invoice=>invoice.id!==old?.id&&invoice.status==='已开票');
 requireFlow(!other.some(invoice=>invoice.number===row.number),'发票号码已登记');
 const before=other.filter(invoice=>invoice.order===row.order).reduce((sum,invoice)=>sum+moneyCents(invoice.amount),0);
 requireFlow(before+moneyCents(row.amount)<=moneyCents(order.amount),'累计开票金额不能超过订单金额');
}

function validateBusinessLedger(data,module,row,old) {
 if (['receivables','payables'].includes(module) && row.status!=='已取消') {
  const amount=moneyCents(row.amount||'0'),paid=moneyCents(row.paid||'0');
  requireFlow(paid<=amount,'已结算金额不能超过登记金额');
  const unpaid=module==='receivables'?'待收款':'待付款';
  row.status=paid===0?unpaid:module==='receivables'?(paid===amount?'已收款':'部分收款'):(paid===amount?'已付款':'部分付款');
  if(row.paidAt) requireFlow(row.paidAt<=dateKey(),'收付款日期不能晚于今天');
  if(module==='receivables'&&!row._case){
   const previous=moneyCents(old?.paid||'0');
   const dates=directReceiptHistory(old||{});
   if(row.paidAt&&paid!==previous)dates.push({date:row.paidAt,cents:paid-previous});
   else if(row.paidAt&&paid>0&&!dates.length)dates.push({date:row.paidAt,cents:paid});
   row._receiptHistory=JSON.stringify(dates);
  }
 }
 if(module==='invoices')normalizeInvoice(data,row,old);
 if(module==='certs'){
  if(row.number) requireFlow(!readRecords(data,'certs').some(item=>item.id!==row.id&&item.number===row.number),'证书编号已登记，请打开原证书办理更正或续证');
  if(!row._case && ['有效','续证中','已过期'].includes(row.status))requireFlow(row.number,'请填写证书编号');
 }
 if(module==='moves' && row.status==='已核对'){
  requireFlow(Number(row.quantity)>0 || row.kind==='盘点','流转数量须大于零');
  if(row.material)requireFlow(usableInventory(data,row.material,row.id,row).minimum>=0,'库存不足，不能确认本次出库');
  if(row.sample) validateSampleMove(data,row,old);
 }
 if(module==='inquiries'&&!old&&currentTier()?.handoffs)validateInquiryDuplicate(data,row);
 if(module==='inquiries'&&row.status==='已关闭')requireFlow(row.reason,'请填写关闭或丢单原因');
 if(module==='content'&&row.status==='已登记发布')requireFlow(row.url&&row.channel,'请填写发布渠道和已发布页面网址');
 if(module==='orders'&&row.quote&&!old?._case){
  requireFlow(!readRecords(data,'orders').some(item=>item.id!==row.id&&item.quote===row.quote&&item.status!=='已取消'),'报价已有订单，请使用原订单');
  if(row.status==='已签约')throw Error('请从报价详情执行「确认客户下单」，同时建立项目和唯一订单');
 }
}
const SAMPLE_MOVES = {
 入库:{from:['待收样'],to:'已入库'},领用:{from:['已入库','已留样'],to:'已领用'},
 归还:{from:['已领用','检测中'],to:'已入库'},留样:{from:['已入库','已领用','检测中'],to:'已留样'},
 退回:{from:['已入库','已留样','已领用','检测中'],to:'已退回'},销毁:{from:['已入库','已留样'],to:'已处置'}
};
function validateSampleMove(data,row,old){
 const sample=rawRow(data,'samples',row.sample), step=SAMPLE_MOVES[row.kind];
 requireFlow(sample&&step,'请选择收样、领用、归还、留样、退回或销毁');
 if(old?.status==='已核对'){
  requireFlow(row.sample===old.sample&&row.kind===old.kind&&row.quantity===old.quantity,'已核对的样品流转需要另开新的操作记录');
 }else{
  requireFlow(step.from.includes(sample.status),'样品当前状态不能办理该操作');
 }
 requireFlow(!sample.quantity||Number(row.quantity)===Number(sample.quantity),'按单个样品批次办理，流转数量须与该批次一致');
}
function afterLedgerSave(data,module,row,old){
 if(module==='inquiries'&&['待跟进','待签核'].includes(row.status)&&!row.channel)row.channel='人工录入';
 if(module==='moves'&&row.sample&&row.status==='已核对'&&old?.status!=='已核对'){
  const sample=rawRow(data,'samples',row.sample);
  flowPatch(data,'samples',sample,{status:SAMPLE_MOVES[row.kind].to,location:row.location||sample.location});
 }
 if(module==='quotes'&&row.status==='已确认'&&old?.status!=='已确认'){
  const inquiry=rawRow(data,'inquiries',row.inquiry);
  if(inquiry&&['待跟进','已报价待跟进','待签核'].includes(inquiry.status)){
   flowPatch(data,'inquiries',inquiry,{status:'已报价待跟进',_quotedAt:nowISO()});
  }
 }
 if(module==='followups'&&row.inquiry){
  const inquiry=rawRow(data,'inquiries',row.inquiry);
  if(inquiry)flowPatch(data,'inquiries',inquiry,{_followedAt:nowISO(),due:row.due||''});
 }
}
function showSavedRecord(module,id){
 const parent=drawerFrames.get(activeDrawerTrail.at(-2));
 if(parent?.view==='detail'&&parent.data?.module===module&&parent.data?.id===id){
  boardBack(()=>detail(module,id,parent.data.legacy,true));
 }else detail(module,id,false,true);
}
