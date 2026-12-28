
const CASE_STATE = {draft:'草稿',pending:'待办理',returned:'已退回',done:'已完成'};
const caseField = (key,label,type='text',options=true)=>[key,label,type,options];
const noteField = (label='说明及依据')=>caseField('notes',label,'textarea');
const CASE_ACTIONS = {
 'sales-help':{name:'主管协助',module:'inquiries',owners:['sales-rep','order-coordinator'],reviewer:'sales-lead',fields:[noteField('需要协助的问题')]},
 'sales-engineering':{name:'工程核价',tier:'b',module:'quotes',owners:['sales-rep','sales-lead'],reviewer:'test-lead',fields:[caseField('due','希望回复日期','date'),noteField('需要核查的检测范围和报价依据')]},
 'sales-transfer':{name:'客户移交',tier:'b',module:'clients',owners:['sales-lead'],reviewer:'sales-rep',fields:[caseField('person','新负责人或工号'),noteField('交接范围与未结事项')]},
 'sales-revise':{name:'报价变更',module:'quotes',owners:['sales-rep','sales-lead'],reviewer:'sales-lead',fields:[caseField('version','目标版本'),caseField('amount','新报价（元）','number'),noteField('变更原因')]},
 'test-raw':{name:'原始检测记录',module:'jobs',owners:['engineer'],reviewer:'test-lead',fields:[caseField('method','方法或条款'),caseField('value','测量值及单位'),caseField('result','结果','select',['合格','不合格','需复测']),caseField('file','本地原始文件','file',false),noteField('测试条件及记录')]},
 'test-pause':{name:'检测暂停与恢复',module:'projects',owners:['test-lead','order-coordinator'],reviewer:'test-lead',fields:[caseField('change','办理类型','select',['暂停','恢复']),caseField('scope','范围','select',['整案','仅安规','仅 EMC']),noteField('原因和影响范围')]},
 'test-emc':{name:'EMC 客户对账',tier:'b',module:'projects',owners:['test-lead','sales-rep'],reviewer:'finance-specialist',fields:[caseField('amount','确认金额（元）','number'),caseField('file','对账依据文件','file',false),noteField('测试项目、折扣及确认说明')]},
 'equipment-check':{name:'设备点检',module:'equipment',owners:['equipment-keeper'],reviewer:'equipment-keeper',fields:[caseField('at','点检日期','date'),caseField('result','点检结论','select',['正常','需维护','停机']),noteField('点检项与测量情况')]},
 'equipment-cal':{name:'校准登记',module:'equipment',owners:['equipment-keeper'],reviewer:'equipment-keeper',fields:[caseField('at','校准日期','date'),caseField('due','下次校准日期','date'),caseField('file','校准文件','file',false),noteField('校准结论和执行人')]},
 'equipment-reserve':{name:'设备预约',tier:'b',module:'equipment',owners:['engineer','test-lead'],reviewer:'equipment-keeper',fields:[caseField('start','开始日','date'),caseField('due','结束日','date'),noteField('用途及项目')]},
 'cert-renew':{name:'证书续期申请',module:'certs',owners:['certifier','audit-lead'],reviewer:'audit-lead',fields:[caseField('issued','新签发日期','date'),caseField('term','周期','select',['3 年','5 年']),caseField('number','新证书编号'),noteField('续证依据')]},
 'cert-correct':{name:'证书更正或撤销',module:'certs',owners:['certifier','audit-lead'],reviewer:'audit-lead',fields:[caseField('change','办理方式','select',['更正','撤销']),caseField('number','新证书编号','text',false),noteField('更正或撤销依据')]},
 'cert-archive':{name:'补交项目档案',module:'projects',owners:['certifier','audit-lead'],reviewer:'audit-lead',fields:[caseField('kind','资料类型','select',['报告','证书','照片','其他']),caseField('file','归档文件','file',true),caseField('version','版本'),noteField('归档路径及备注')]},
 'qa-verify':{name:'整改验证',module:'quality',owners:['quality-specialist','quality-lead'],reviewer:'quality-lead',fields:[caseField('result','验证结果','select',['通过','退回整改']),caseField('at','验证日期','date'),noteField('纠正措施与验证证据')]},
 'qa-standard':{name:'标准换版及影响检查',tier:'b',module:'watch',owners:['quality-specialist','quality-lead'],reviewer:'quality-lead',fields:[caseField('before','旧版'),caseField('after','新版'),caseField('at','生效日期','date'),noteField('受影响报价、项目与过渡期')]},
 'fin-plan':{name:'收款计划',module:'orders',owners:['finance-specialist','sales-rep','sales-lead'],reviewer:'finance-specialist',fields:[caseField('amount','本期金额','number'),caseField('due','计划到账日','date'),caseField('kind','款项类别','select',['全额','定金','尾款','分期']),noteField('约定说明')]},
 'fin-refund':{name:'退款申请',tier:'b',module:'receivables',owners:['finance-specialist','sales-lead'],reviewer:'finance-lead',fields:[caseField('amount','退款金额（元）','number'),caseField('refNo','原到账凭证号'),noteField('退款原因及退款依据')]},
 'fin-cost':{name:'成本变更',tier:'b',module:'costs',owners:['finance-specialist','finance-lead'],reviewer:'finance-lead',fields:[caseField('amount','调整后金额（元）','number'),caseField('at','入账日期','date'),noteField('调整原因与供应商依据')]},
 'fin-fx':{name:'双币种与汇率核对',tier:'b',module:'orders',owners:['finance-specialist','finance-lead'],reviewer:'finance-lead',fields:[caseField('currency','币种','select',['USD','EUR','GBP','AUD','CAD','HKD','JPY','CNY']),caseField('amount','原币金额','number'),caseField('rate','人民币换算率','number'),caseField('at','汇率日期','date'),noteField('汇率来源及锁定说明')]},
 'office-assets':{name:'资产领用与归还',module:'materials',owners:['admin-buyer','admin-lead'],reviewer:'admin-lead',fields:[caseField('change','办理动作','select',['领用','归还']),caseField('person','领用人或归还人'),caseField('count','数量','number'),caseField('at','办理日期','date'),noteField('资产码与用途')]},
 'hr-employee':{name:'人员入职、转正与交接',module:'staff',owners:['training-specialist','admin-lead'],reviewer:'admin-lead',fields:[caseField('change','办理类型','select',['办理入职','试用转正','调岗','离职交接']),caseField('at','生效日期','date'),caseField('department','新部门','text',false),caseField('position','新岗位','text',false),noteField('交接事项和办理意见')]},
 'training-answer':{name:'测验作答',module:'courses',owners:['new-hire','training-specialist','admin-lead'],reviewer:'training-specialist',noRef:true,fields:[noteField('学员作答')]},
 'training-practice':{name:'对练点评',module:'practice',owners:['new-hire'],reviewer:'training-specialist',fields:[noteField('练习记录')]},
 'geo-insight':{name:'渠道效果复盘',tier:'b',module:'mentions',owners:['geo-operator','sales-lead'],reviewer:'sales-lead',fields:[caseField('channel','渠道与监测平台'),caseField('at','复盘日期','date'),noteField('实际提及、内容表现与行动')]},
 'geo-attribution':{name:'GEO 线索与成交归因',tier:'c',module:'inquiries',noRef:true,owners:['geo-operator','sales-lead'],reviewer:'sales-lead',fields:[caseField('source','来源渠道与页面链接'),caseField('topic','相关选题或内容'),caseField('basis','可核对的成交依据'),noteField('归因说明与改进建议')]},
 'training-path':{name:'岗位学习路径评估',tier:'c',module:'progress',owners:['training-specialist','admin-lead'],reviewer:'admin-lead',fields:[caseField('skill','能力项'),caseField('level','分级','select',['入门','进阶','实战']),noteField('评估依据与后续学习计划')]}
};

function availableTier(current,needed='a'){
 return 'abc'.indexOf(current)>='abc'.indexOf(needed);
}
function permittedCase(type,role=currentRole().id,tier=currentTier().id){
 const action=CASE_ACTIONS[type];
 return Boolean(action&&availableTier(tier,action.tier)&&action.owners.includes(role));
}
function caseQueue(mode){
 const role=currentRole().id;
 return (db.work.cases||[]).filter(row=>CASE_ACTIONS[row.type]&&({
  mine:row.reviewer===role&&row.status==='pending'||row.owner===role&&row.status==='draft',
  waiting:row.owner===role&&row.reviewer!==role&&row.status==='pending',
  returned:row.owner===role&&row.status==='returned'
 })[mode]);
}
function caseForm(type,ref='',id=''){
 const def=CASE_ACTIONS[type];
 if(!permittedCase(type))return;
 const previous=id?(db.work.cases||[]).find(row=>row.id===id&&row.type===type&&row.owner===currentRole().id&&['draft','returned'].includes(row.status)):null;
 if(id&&!previous)return;
 const values=previous?.values||{};
 const candidates=caseCandidates(def,type);
 const initial=ref||values.ref||'';
 const useRef=fieldSelect('ref','关联'+moduleOf(def.module).name,candidates.map(row=>[row.id,row.title]),!def.noRef)
  .replace('value="'+h(initial)+'"','value="'+h(initial)+'" selected')+
  (candidates.length||def.noRef?'':'<p class="full drawer-note">暂无可关联记录。'+btn('nav:'+def.module,'查看'+moduleOf(def.module).name,'folders','btn small')+'</p>');
 processForm(def.name,'可保存草稿，也可提交给'+positionOf(def.reviewer).name+'办理。',
  formPlain('title','事项标题','text',previous?.title||'',true)+useRef+
  def.fields.map(field=>serviceField(field,values[field[0]]||'')).join('')+
  formOptions('action','保存方式',['提交办理','保存草稿'],'提交办理'),
  form=>createCase(type,form,form.action==='保存草稿'?'draft':'pending',previous));
}
function caseCandidates(def,type){
 if(type==='geo-attribution'&&currentRole().id==='geo-operator')return [];
 return repository.list(def.module);
}
function createCase(type,values,status,previous){
 const config=CASE_ACTIONS[type];
 requireFlow(permittedCase(type),'当前版本或岗位未开放此操作');
 const title=flowText(values.title,'事项标题',200);
 const provided=values.ref?repository.find(config.module,values.ref):null;
 if(!config.noRef&&type!=='training-practice') requireFlow(provided,'请先选择可查看的关联记录');
 if(values.ref&&type!=='training-practice')requireFlow(provided,'关联记录已变化，请重新选择');
 const fields=Object.fromEntries(config.fields.map(([key])=>[key,String(values[key]||'')]));
 transaction(data=>{
  const cases=data.work.cases||=[];
  const original=previous && cases.find(row=>row.id===previous.id);
  if(previous)requireFlow(original?.updated===previous.updated,'办理单已变化，请重新打开');
  const record={id:original?.id||uid(),type,owner:currentRole().id,reviewer:config.reviewer,
   title,values:{...fields,ref:values.ref||''},status,updated:nowISO(),events:[...(original?.events||[])]};
  record.events.push({role:currentRole().id,at:record.updated,note:status==='draft'?'保存草稿':'提交办理'});
  if(original)cases[cases.indexOf(original)]=record;else cases.unshift(record);
 });
}
function createReviewForPractice(id){
 if(currentRole().id!=='new-hire')return;
 const item=repository.find('practice',id);
 if(item) createCase('training-practice',{title:item.title,ref:id,notes:item.notes},'pending');
}
function canSeeCase(row){return Boolean(row&&(isExecutive()||[row.owner,row.reviewer].includes(currentRole().id)));}
function caseRecord(id,replace=false){
 const row=(db.work.cases||[]).find(item=>item.id===id);
 if(!canSeeCase(row))return;
 const def=CASE_ACTIONS[row.type];
 if(!def)return;
 const actions=row.status==='pending'&&row.reviewer===currentRole().id?btn('case-review:'+id+':yes','确认办理','check','btn primary')+
  btn('case-review:'+id+':no','退回补充','rotate-ccw'):['draft','returned'].includes(row.status)&&row.owner===currentRole().id?btn('case-edit:'+row.type+':'+row.id,'继续办理','pencil'):'';
 const ref=repository.find(def.module,row.values.ref);
 drawer('case-record',h(row.title),'folders',
  pill(CASE_STATE[row.status])+'<dl class="detail-fields">'+def.fields.map(([key,label])=>'<div><dt>'+h(label)+'</dt><dd>'+h(row.values[key]||'—')+'</dd></div>').join('')+
  '</dl>'+(ref?btn('detail:'+def.module+':'+ref.id,h(ref.title),'arrow-up-right','btn small'):'')+
  '<div class="drawer-section"><h3>办理记录</h3>'+row.events.map(event=>'<p>'+h(fullDate(event.at)+' · '+positionOf(event.role)?.name+' · '+event.note)+'</p>').join('')+
  '<div class="form-actions">'+actions+'</div></div>',def.name,'sheet',{replace});
}
function caseList(type=''){
 const byType=Object.entries(CASE_ACTIONS).filter(([key,def])=>
  availableTier(currentTier().id,def.tier)&&(permittedCase(key)||def.reviewer===currentRole().id));
 const rows=(db.work.cases||[]).filter(row=>canSeeCase(row)&&(!type||row.type===type));
 drawer('case-list','专项办理','folders','<div class="form-actions">'+byType.filter(([key])=>permittedCase(key)).map(([key,def])=>
  btn('case-action:'+key,h(def.name),'plus','btn small')).join('')+'</div>'+
  '<div class="drawer-section">'+(rows.length?rows.map(row=>btn('case-record:'+row.id,
   '<span class="list-text"><b>'+h(row.title)+'</b><small>'+h(CASE_ACTIONS[row.type]?.name||'')+'</small></span>'+pill(CASE_STATE[row.status]),
   'folders','list-row')).join(''):'<p>暂无办理记录。</p>')+'</div>');
}
function reviewCase(id,accept){
 const row=(db.work.cases||[]).find(item=>item.id===id);
 if(!row||row.status!=='pending'||row.reviewer!==currentRole().id)return;
 const rating=row.type==='training-answer'||row.type==='training-practice'?formPlain('score','评分（0–100）','number','',false):'';
 processForm(accept?'确认办理':'退回补充',row.title,rating+formPlain('note','办理结论或退回原因','textarea'),values=>{
  transaction(data=>{
   const item=data.work.cases?.find(entry=>entry.id===id);
   requireFlow(item&&item.updated===row.updated&&item.status==='pending','办理单已更新，请重新打开');
   const note=flowText(values.note,'办理结论');
   const score=values.score;
   if(score)requireFlow(Number(score)>=0&&Number(score)<=100,'评分必须在 0–100 之间');
   if(accept) finalizeCase(data,item,note);
   item.status=accept?'done':'returned';
   item.updated=nowISO();
   item.events.push({role:currentRole().id,at:item.updated,note:(accept?'已完成 · ':'已退回 · ')+note+(score?' · 得分 '+score:'')});
  });
 },()=>caseRecord(id,true));
}

function finalizeCase(data,item,note){
 const v=item.values,mode=item.type,config=CASE_ACTIONS[mode];
 const row=rawRow(data,config.module,v.ref);
 if(mode==='training-answer'||mode==='sales-help'||mode==='sales-engineering'||mode==='test-raw'||mode==='test-emc'||mode==='fin-fx'||mode.startsWith('geo-')||mode==='training-path')return;
 requireFlow(row,'关联记录已经移除，请联系发起人');
 if(mode==='equipment-check'&&v.result!=='正常')flowPatch(data,'equipment',row,{status:v.result==='停机'?'停机':'维护中'});
 if(mode==='equipment-cal'){
  requireFlow(v.at<=dateKey()&&v.due>=v.at,'请核对校准及到期日期');
  flowPatch(data,'equipment',row,{due:v.due});
 }
 if(mode==='equipment-reserve'){
  requireFlow(v.start<=v.due&&row.status==='可用','请选择可用设备和有效预约日期');
  const conflict=(data.work.cases||[]).some(item=>item.type===mode&&item.status==='done'&&item.values.ref===v.ref&&item.values.start<=v.due&&item.values.due>=v.start);
  requireFlow(!conflict,'该设备在所选日期已有已确认预约');
 }
 if(mode==='qa-verify')flowPatch(data,'quality',row,{status:v.result==='通过'?'已结案':'整改中'});
 if(mode==='qa-standard')flowPatch(data,'watch',row,{current:v.after,status:'已处理'});
 if(mode==='cert-correct'){
  if(v.change==='更正'){
   requireFlow(v.number&&!readRecords(data,'certs').some(cert=>cert.id!==row.id&&cert.number===v.number),'请填写未被使用的新证书编号');
   flowPatch(data,'certs',row,{number:v.number});
  }else flowPatch(data,'certs',row,{status:'已注销'});
 }
 if(mode==='cert-renew'){
  requireFlow(row.status!=='已注销'&&v.issued<=dateKey(),'已注销证书或未来签发日期不可续证');
  requireFlow(!readRecords(data,'certs').some(cert=>cert.number===v.number),'新证书编号已登记');
  const newCert={...row,id:uid(),_case:'',title:row.title+' · 续证',number:v.number,issued:v.issued,
   due:scheduledDate(v.issued,{years:parseInt(v.term,10)}),term:v.term,status:'有效',created:nowISO(),updated:nowISO(),_sourceId:row.id,_sourceModule:'certs'};
  checkRecord(data,'certs',newCert);
  (data.records.certs||=[]).unshift(newCert);
  flowPatch(data,'certs',row,{status:'已注销'});
 }
 if(mode==='cert-archive'){
  const flow=workflowCase(row.id,data);
  const archive={project:row.id,title:item.title,kind:v.kind==='照片'?'现场照片':v.kind,filename:v.file,version:v.version,notes:v.notes,
   archivedAt:dateKey(),status:'已归档',_assignee:'certifier'};
  if(flow)flowRow(data,'archives',flow,archive);
  else(data.records.archives||=[]).unshift({...archive,id:uid(),created:nowISO(),updated:nowISO(),_creator:currentRole().id});
 }
 if(mode==='hr-employee'){
  const states={'办理入职':'在岗','试用转正':'在岗','离职交接':'离职'};
  if(v.change==='调岗')requireFlow(v.department&&v.position,'请填写调岗后的部门和岗位');
  flowPatch(data,'staff',row,{status:states[v.change]||row.status,
   department:v.department||row.department,position:v.position||row.position,
   ...(v.change==='试用转正'||v.change==='离职交接'?{due:''}:{})});
 }
 if(mode==='sales-transfer'){
  const person=readRecords(data,'staff').find(employee=>employee.status==='在岗'&&employee.position==='业务员'&&[employee.title,employee.employeeNo].includes(v.person));
  requireFlow(person,'请填写在岗业务员姓名或工号');
  flowPatch(data,'clients',row,{_ownerStaff:person.id,owner:person.title,_assignee:'sales-rep'});
 }
 if(mode==='sales-revise'){
  requireFlow(!Object.values(data.flows).some(flow=>flow.quote===row.id),'已签约报价请保留原单，在此登记变更与履约影响');
  const next={...row,title:row.title+' · '+v.version,version:v.version,min:v.amount,max:v.amount,status:'草稿',id:uid(),
   created:nowISO(),updated:nowISO(),_sourceModule:'quotes',_sourceId:row.id};
  checkRecord(data,'quotes',next);
  data.records.quotes.unshift(next);
 }
 if(mode==='fin-cost')flowPatch(data,'costs',row,{amount:v.amount,date:v.at});
 if(mode==='fin-plan'){
  const ar=readRecords(data,'receivables').find(rec=>rec.order===row.id&&rec.status!=='已取消');
  requireFlow(ar&&Number(v.amount)>0&&Number(v.amount)<=Number(ar.amount)-Number(ar.paid||0),'收款计划金额必须在未收余额范围内');
  flowPatch(data,'receivables',ar,{due:v.due});
 }
 if(mode==='fin-refund'){
  const process=workflowCase(row._case||row.project,data);
  const value=moneyCents(v.amount);
  requireFlow(value>0&&value<=moneyCents(row.paid||'0'),'退款金额不能超过实际到账');
  if(process){
   requireFlow(!['issued','tail','closed'].includes(process.stage),'已签发或结案项目请先完成证书更正或撤销流程');
   const receipt=process.receipts.find(receipt=>receipt.ref===v.refNo);
   requireFlow(receipt&&receipt.cents>=value,'退款不能超过该到账凭证金额');
   receipt.cents-=value;
   process.receipts=process.receipts.filter(receipt=>receipt.cents>0);
   process.financeConfirmed=false;
   flowEvent(data,process,'退款登记',v.amount+' 元 · '+v.refNo+' · '+note);
  }
  const paid=moneyCents(row.paid||'0')-value;
  flowPatch(data,'receivables',row,{paid:flowAmount(paid),status:paid?'部分收款':'待收款'});
 }
 if(mode==='office-assets'){
  const quantity=Number(v.count);
  requireFlow(Number.isSafeInteger(quantity)&&quantity>0,'请输入领用或归还的数量');
  const move={id:uid(),title:item.title,material:row.id,kind:v.change,quantity:String(quantity),date:v.at,owner:v.person,notes:v.notes,
   status:'已核对',_creator:currentRole().id,_assignee:'sample-keeper',created:nowISO(),updated:nowISO()};
  validateBusinessLedger(data,'moves',move,null);
  (data.records.moves||=[]).unshift(move);
 }
 if(mode==='test-pause'){
  const process=workflowCase(row.id,data);
  requireFlow(process&&['dispatch','testing'].includes(process.stage),'只有在检或待派工项目可以暂停或恢复');
  const lanes={'仅安规':'安规','仅 EMC':'EMC'},lane=lanes[v.scope];
  const jobs=flowRows(data,'jobs',row.id).filter(job=>!lane||job._lane===lane);
  const paused=v.change==='暂停';
  const affected=jobs.filter(job=>paused?!['完成','暂停'].includes(job.status):job.status==='暂停');
  requireFlow(affected.length,'没有可调整状态的工单');
  for(const job of affected)flowPatch(data,'jobs',job,paused?{status:'暂停',_resumeBefore:job.status}:{status:job._resumeBefore||'待执行',_resumeBefore:''});
  const allPaused=flowRows(data,'jobs',row.id).filter(job=>job.status!=='完成').every(job=>job.status==='暂停');
  flowPatch(data,'projects',row,{status:allPaused?'暂停':'检测中'});
  flowEvent(data,process,v.change+'检测',v.scope+' · '+v.notes);
 }
 if(mode==='training-practice')flowPatch(data,'practice',row,{feedback:note,status:'已完成'});
}
function sampleMove(id,kind){
 const row=repository.find('samples',id);
 if(!row||currentRole().id!=='sample-keeper'||!SAMPLE_MOVES[kind]?.from.includes(row.status))return;
 processForm(kind+'样品',row.title,formPlain('location','目标库位','text',row.location||'',!['退回','销毁'].includes(kind))+
  formPlain('notes','说明及凭证','textarea','',['退回','销毁'].includes(kind)),values=>
  repository.save('moves',{...values,title:kind+' · '+row.title,sample:id,kind,date:dateKey(),quantity:row.quantity,status:'已核对'}));
}
function recordExtraActions(module,row){
 const linked=Object.entries(CASE_ACTIONS).filter(([type,def])=>def.module===module&&permittedCase(type));
 const main=[];
 if(module==='inquiries'&&canWrite('quotes'))main.push(btn('quote-wizard:'+row.id,'快速报价','calculator','btn small primary'));
 if(module==='quotes'&&canEditRecord('quotes',row)&&!Object.values(db.flows).some(project=>project.quote===row.id))main.push(btn('quote-edit:'+row.id,'编辑内部报价','pencil','btn small'));
 if(module==='watch'&&canEditRecord('watch',row))main.push(btn('text-service:watch:'+row.id,'记录本次核查','scan-line','btn small'));
 if(module==='samples'&&currentRole().id==='sample-keeper'){
  for(const [move,step] of Object.entries(SAMPLE_MOVES))if(move!=='入库'&&step.from.includes(row.status))
   main.push(btn('sample-move:'+row.id+':'+move,move,'package','btn small'));
 }
 if(module==='orders'&&row.status==='已签约'&&['sales-rep','sales-lead'].includes(currentRole().id))main.push(btn('invoice-request:'+row.id,'发起开票申请','receipt','btn small'));
 if(module==='orders'&&canWrite('invoices')&&row.status==='已签约')main.push(btn('flow:orders:'+row.id+':invoices:order','登记部分或全额开票','receipt','btn small'));
 if(module==='content'&&canEditRecord(module,row)){
  const progress={草稿:'待审核',待审核:'待排期',待排期:'已登记发布'};
  if(progress[row.status])main.push(btn('geo-transition:'+row.id+':'+progress[row.status],progress[row.status]==='待审核'?'提交内容审核':progress[row.status]==='待排期'?'审核通过并排期':'登记渠道发布结果','arrow-right','btn small'));
 }
 const cases=linked.map(([type,def])=>btn('case-action:'+type+':'+row.id,h(def.name),'workflow','btn small')).join('');
 return main.length||cases?'<div class="drawer-section"><h3>办理操作</h3><div class="form-actions">'+main.join('')+cases+'</div></div>':'';
}

function advanceGeo(id,status){
 const row=repository.find('content',id);
 const then={草稿:'待审核',待审核:'待排期',待排期:'已登记发布'};
 if(!row||!canEditRecord('content',row)||then[row.status]!==status)return;
 const fields=status==='待排期'?formPlain('due','计划发布日期','date',row.due||''):
  status==='已登记发布'?formPlain('url','已发布页面网址','url',row.url||''):formPlain('notes','待审核内容','textarea',row.notes||'');
 processForm(status,row.title,fields,values=>repository.save('content',{...row,...values,status},row));
}
