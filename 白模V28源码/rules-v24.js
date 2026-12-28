
const REVIEW_TRIGGERS = {
 'intake-submit':'资料核对后提交派工',
 'report-approve':'报告复核通过',
 'cert-issue':'签发证书前'
};
const RULE_FIELDS = {
 amount:{label:'订单金额（元）',ops:['至少','大于','等于'],options:null},
 balance:{label:'未收金额（元）',ops:['至少','大于','等于'],options:null},
 mode:{label:'检测方式',ops:['等于'],options:['寄样检测','现场检测']},
 lane:{label:'检测类别',ops:['包含'],options:['安规','EMC','性能','其他']}
};
const ruleRoleNames=ids=>ids.map(id=>positionOf(id)?.name||id).join('、');
const reminderDefaults=()=>({followup:2,escalation:3,handoff:48,renew:30});
function validateReminders(input){
 const result=reminderDefaults();
 for(const [prop,defaultValue] of Object.entries(result)){
  const value=Number(input[prop]??defaultValue);
  requireFlow(Number.isSafeInteger(value)&&value>=1&&value<=365,'提醒与催办期限应为 1 至 365 的整数');
  result[prop]=value;
 }
 requireFlow(result.escalation>=result.followup,'主管升级天数不得早于跟进提醒');
 return result;
}
function reminderConfig(){return {...reminderDefaults(),...db.work.alerts};}
function reminderSettings(){
 if(!currentTier().handoffs||!isManager())return;
 const alerts=reminderConfig();
 processForm('派发与催办设置','按当前日期在工作台显示催办。自动派发沿用各业务的责任岗位。',
  formPlain('followup','报价未跟进提醒（天）','number',String(alerts.followup))+
  formPlain('escalation','主管升级（天）','number',String(alerts.escalation))+
  formPlain('handoff','交接超时（小时）','number',String(alerts.handoff))+
  formPlain('renew','默认证书提醒（天）','number',String(alerts.renew)),
  values=>transaction(data=>{data.work.alerts=validateReminders(values);}));
}
function validateRuleSet(input){
 requireFlow(Array.isArray(input)&&input.length<=50,'流程规则最多支持 50 条');
 const used=new Set();
 return input.map(item=>{
  const valid=item&&typeof item==='object'&&!Array.isArray(item);
  requireFlow(valid,'流程规则结构无效');
  const name=flowText(item.name,'规则名称',100);
  requireFlow(typeof item.id==='string'&&!used.has(item.id),'规则编号重复或不完整');
  used.add(item.id);
  requireFlow(Object.hasOwn(REVIEW_TRIGGERS,item.trigger),'请选择业务节点');
  const field=Object.hasOwn(RULE_FIELDS,item.field)?RULE_FIELDS[item.field]:null;
  requireFlow(field?.ops.includes(item.op),'请选择条件及比较方式');
  const val=String(item.value||'').trim();
  const validValue=field.options?field.options.includes(val):val!==''&&Number.isFinite(Number(val))&&Number(val)>=0;
  requireFlow(validValue,'请输入与所选条件相符的值');
  const roles=Array.isArray(item.roles)?Array.from(new Set(item.roles)):[];
  requireFlow(roles.length>=2&&roles.every(id=>positionOf(id)?.scope==='department'),'并行会签至少选择两个主管岗位');
  const hours=Number(item.hours);
  requireFlow(Number.isInteger(hours)&&hours>=1&&hours<=720,'超时升级须为 1 至 720 小时');
  requireFlow(['exec','department'].includes(item.escalate),'请选择超时接收人');
  requireFlow(typeof item.enabled==='boolean','请选择规则状态');
  const sequence=item.sequence||'parallel';
  requireFlow(['parallel','serial'].includes(sequence),'请选择审批层级方式');
  const onReturn=item.onReturn||'explain';
  requireFlow(['explain','restart'].includes(onReturn),'请选择退回后重新提交要求');
  return {id:item.id,name,trigger:item.trigger,field:item.field,op:item.op,value:val,roles,hours,sequence,onReturn,escalate:item.escalate,enabled:item.enabled};
 });
}
function matchesWorkflowRule(rule,input){
 if(rule.field==='lane')return input.lanes.includes(rule.value);
 if(rule.field==='mode')return input.mode===rule.value;
 const real=Number(input[rule.field]), target=Number(rule.value);
 return rule.op==='至少'?real>=target:rule.op==='大于'?real>target:real===target;
}
function ruleProjectValue(project,record){
 return {amount:project.amount/100,balance:flowBalance(project).balance/100,mode:record.mode||'',lanes:project.lanes};
}
function canConfigureRules(){
 return currentTier().risks&&(isManager()||isExecutive())&&!scenarioContext();
}
function routingRules(replace=false){
 if(!canConfigureRules())return;
 const rows=db.work.rules||[];
 drawer('routing-rules','流程规则配置','workflow',
  '<div class="form-actions">'+btn('rule-editor','新建规则','plus','btn primary')+btn('rule-demo','预览流程走向','workflow')+'</div>'+
  '<div class="drawer-section">'+(rows.length?rows.map(rule=>btn('rule-editor:'+rule.id,'<span class="list-text"><b>'+h(rule.name)+
   '</b><small>'+h(REVIEW_TRIGGERS[rule.trigger]+' · '+ruleRoleNames(rule.roles))+'</small></span>'+pill(rule.enabled?'已启用':'停用'),
    'workflow','list-row')).join(''):'<p>暂无会签规则。新建后可预览命中与未命中分支。</p>')+'</div>',
  '会签通过后，原岗位继续人工确认。收款、签发和归档校验始终保留。','sheet',{replace});
}
function ruleEditor(id=''){
 if(!canConfigureRules())return;
 const row=(db.work.rules||[]).find(rule=>rule.id===id);
 if(id&&!row)return;
 const current=row||{name:'',trigger:'cert-issue',field:'amount',op:'至少',value:'',roles:[],hours:24,sequence:'parallel',onReturn:'explain',escalate:'exec',enabled:false};
 const fieldOptions=Object.entries(RULE_FIELDS).map(([key,def])=>[key,def.label]);
 const names=POSITIONS.filter(role=>role.scope==='department');
 drawer('rule-editor',row?'编辑流程规则':'新建流程规则','workflow',
  '<form id="jx-rule-form"><div class="fields">'+formPlain('name','规则名称','text',current.name)+
  fieldSelect('trigger','触发节点',Object.entries(REVIEW_TRIGGERS),true)+fieldSelect('field','满足条件时',fieldOptions,true)+
  '<div id="rule-op"></div><div id="rule-value"></div>'+
  fieldSelect('sequence','审批层级',[['parallel','并行会签'],['serial','按岗位顺序审批']],true)+
  '<div class="full"><b>参与岗位</b>'+flowCheckGroup('roles',names.map(role=>[role.id,role.name,current.roles.includes(role.id)]))+'</div>'+
  formPlain('hours','超时小时数','number',String(current.hours))+fieldSelect('escalate','超时后提醒',
   [['exec','老板驾驶舱'],['department','办理部门主管']],true)+
  fieldSelect('onReturn','退回后重新提交',[['explain','补充说明后重新会签'],['restart','重开会签']],true)+
  '<label class="full"><input type="checkbox" name="enabled" '+(current.enabled?'checked':'')+'> 确认后启用规则</label></div>'+
  errorBox()+'<div class="form-actions"><button class="btn primary" type="submit">保存规则</button>'+
  (row?btn('rule-disable:'+row.id,'停用此规则','x','btn'):'')+'</div></form>',
  '启用的规则适用于 C 档项目选定节点。');
 const form=$('#jx-rule-form');
 form.elements.trigger.value=current.trigger;
 form.elements.field.value=current.field;
 form.elements.escalate.value=current.escalate;
 form.elements.sequence.value=current.sequence||'parallel';
 form.elements.onReturn.value=current.onReturn||'explain';
 const render=(op,val)=>{
  const field=RULE_FIELDS[form.elements.field.value];
  $('#rule-op',form).innerHTML=formOptions('op','比较方式',field.ops,op||field.ops[0]);
  $('#rule-value',form).innerHTML=field.options?formOptions('value','匹配值',field.options,val):
   formPlain('value','金额（元）','number',val);
 };
 render(current.op,current.value);
 form.elements.field.onchange=()=>render('','');
 form.oninput=()=>{drawerData.dirty=true;};
 form.onsubmit=e=>{
  e.preventDefault();
  const values=new FormData(form),candidate={...Object.fromEntries(values),id:row?.id||uid(),roles:values.getAll('roles'),enabled:values.has('enabled')};
  try{
   transaction(data=>{
    const others=(data.work.rules||[]).filter(rule=>rule.id!==candidate.id);
    data.work.rules=validateRuleSet([...others,candidate]);
   });
   drawerData.dirty=false;
   boardBack(()=>routingRules(true));
   showToast('流程规则已保存');
  }catch(err){formError(err.message);}
 };
}
function disableWorkflowRule(id){
 if(!canConfigureRules())return;
 transaction(data=>{const row=data.work.rules?.find(rule=>rule.id===id);if(row)row.enabled=false;});
 drawerData.dirty=false;
 boardBack(()=>routingRules(true));
 showToast('已停用流程规则');
}
function ruleDemo(){
 if(!canConfigureRules())return;
 const configured=db.work.rules||[];
 drawer('rule-demo','预览条件与会签走向','workflow',
  '<form id="jx-rule-demo"><div class="fields">'+fieldSelect('trigger','流程节点',Object.entries(REVIEW_TRIGGERS),true)+
  formPlain('amount','订单金额（元）','number')+formPlain('balance','未收金额（元）','number')+
  formOptions('mode','检测方式',['寄样检测','现场检测'],'')+
  '<div class="full">'+flowCheckGroup('lanes',['安规','EMC','性能','其他'].map(lane=>[lane,lane,false]))+'</div>'+
  '</div><div class="form-actions"><button type="submit" class="btn primary">预览走向</button></div></form>'+
  '<div id="jx-rule-out" role="status"></div>','预览记录只保留在此面板。启用及停用的规则均展示判断结果。');
 $('#jx-rule-demo').onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(e.currentTarget),input={...Object.fromEntries(data),lanes:data.getAll('lanes')};
  const rows=configured.filter(rule=>rule.trigger===input.trigger);
  $('#jx-rule-out').innerHTML='<div class="drawer-section"><h3>本次条件结果</h3>'+
   (rows.length?rows.map(rule=>{
    const match=matchesWorkflowRule(rule,input);
    return '<p><b>'+h(rule.name)+'</b> · '+h(rule.enabled?'已启用':'停用')+' · '+(match?
     h('命中，交 '+ruleRoleNames(rule.roles)+(rule.sequence==='serial'?' 依次确认。':' 并行确认。')+rule.hours+' 小时后提示升级至'+(rule.escalate==='exec'?'老板驾驶舱':'部门主管')+'。'):
     '未命中，继续原节点。')+'</p>';
   }).join(''):'<p>该节点没有已保存规则，继续原节点。</p>')+'<p>最后由原业务岗位进行人工确认。</p></div>';
 };
}

function ruleCheckpoints(data,project,record,action){
 if(project.policyTier!=='c'||!Object.hasOwn(REVIEW_TRIGGERS,action))return [];
 return (data.work.rules||[]).filter(rule=>rule.enabled&&rule.trigger===action&&matchesWorkflowRule(rule,ruleProjectValue(project,record))).map(rule=>{
  const key=[rule.id,rule.trigger,rule.field,rule.op,rule.value,rule.roles.join(','),rule.sequence,project.stage,
   action==='cert-issue'?[flowRows(data,'certs',project.id)[0]?.number,JSON.stringify(project.receipts),JSON.stringify(project.exception)].join('/'):
    action==='report-approve'?flowRows(data,'labreports',project.id).find(row=>row.status==='待复核')?.id:JSON.stringify(project.checks)].join('~');
  const record=project.signoffs?.find(checkpoint=>checkpoint.key===key);
  return {key,rule,record};
 });
}
function startFlowSignoff(id,trigger,retryNote=''){
 const flow=workflowCase(id),record=repository.find('projects',id);
 if(!flow||!record||currentTier().id!=='c'||!managedRight(flow,trigger))return;
 const needsNote=ruleCheckpoints(db,flow,record,trigger).some(item=>item.record?.status==='returned'&&item.rule.onReturn==='explain');
 if(needsNote&&!retryNote){
  processForm('补充说明后重新送审',record.title,formPlain('note','补充内容','textarea'),values=>startFlowSignoff(id,trigger,flowText(values.note,'补充内容')));
  return;
 }
 transaction(data=>{
  const project=workflowCase(id,data);
  const waiting=ruleCheckpoints(data,project,rawRow(data,'projects',id),trigger).filter(item=>!item.record||item.record.status==='returned');
  requireFlow(waiting.length,'没有尚未发起的并行会签');
  project.signoffs||=[];
  for(const {key,rule} of waiting){
   const prev=project.signoffs.find(item=>item.key===key);
   if(prev)project.signoffs.splice(project.signoffs.indexOf(prev),1);
   project.signoffs.push({id:uid(),key,name:rule.name,roles:rule.roles,done:{},status:'pending',at:nowISO(),
    origin:currentRole().id,hours:rule.hours,escalate:rule.escalate,sequence:rule.sequence});
  }
  flowEvent(data,project,retryNote?'补充后重新会签':'发起会签',waiting.map(item=>item.rule.name).join('、')+(retryNote?' · '+retryNote:''));
 });
 refreshPage();showToast('并行会签已派发');
}
function signoffRequirements(project,action,body){
 if(project.policyTier!=='c'||currentTier().id!=='c'||!Object.hasOwn(REVIEW_TRIGGERS,action))return body;
 const required=ruleCheckpoints(db,project,rawRow(db,'projects',project.id),action);
 const incomplete=required.filter(item=>item.record?.status!=='done');
 if(!incomplete.length)return body;
 const unsent=incomplete.some(item=>!item.record||item.record.status==='returned');
 return unsent?btn('signoff-start:'+project.id+':'+action,'发起并行会签','workflow','btn primary'):
  btn('signoff-list:'+project.id,'查看会签进度','workflow','btn');
}
function signoffOverdue(checkpoint,role){
 if(checkpoint.status!=='pending'||Date.now()-Date.parse(checkpoint.at)<checkpoint.hours*3600000)return false;
 return checkpoint.escalate==='exec'?role.scope==='company':
  role.scope==='department'&&role.department===positionOf(checkpoint.origin)?.department;
}
function signoffQueue(mode){
 if(currentTier().id!=='c')return [];
 const role=currentRole(),rows=[];
 for(const project of Object.values(db.flows))for(const review of project.signoffs||[]){
  const own=signoffCanApprove(review,role.id);
  const wait=review.origin===role.id&&review.status==='pending';
  const returned=review.origin===role.id&&review.status==='returned';
  const late=signoffOverdue(review,role);
  if(!(mode==='mine'?own:mode==='waiting'?wait:mode==='returned'?returned:late))continue;
  rows.push({key:review.id,title:review.name,meta:(mode==='late'?'会签超时 · ':'并行会签 · ')+rawRow(db,'projects',project.id).title,
   action:'signoff-open:'+project.id+':'+review.id,at:review.at,icon:'workflow'});
 }
 return rows;
}
function signoffOverview(projectId){
 const project=workflowCase(projectId);
 if(!project||!canSeeFlow(project)||currentTier().id!=='c')return;
 drawer('signoff-list','并行会签','workflow',(project.signoffs||[]).map(review=>
  '<div class="jx-compare-result"><b>'+h(review.name)+'</b><p>'+h(review.roles.map(role=>positionOf(role).name+' '+(review.done[role]?'已确认':'待确认')).join('、'))+
  '</p>'+pill({pending:'进行中',done:'通过',returned:'退回'}[review.status])+'</div>').join('')||'<p>暂无会签。</p>');
}
function signoffCanApprove(review,role){
 return review.status==='pending'&&review.roles.includes(role)&&!Object.hasOwn(review.done,role)&&
  (review.sequence!=='serial'||review.roles.find(id=>!Object.hasOwn(review.done,id))===role);
}
function openSignoff(id,key){
 const project=workflowCase(id),review=project?.signoffs?.find(item=>item.id===key);
 const role=currentRole();
 if(!review||currentTier().id!=='c')return;
 const canAct=signoffCanApprove(review,role.id);
 const scope=canAct||canSeeFlow(project)||signoffOverdue(review,role);
 if(!scope)return;
 const content='<p>'+h(rawRow(db,'projects',id).title)+' · '+h(review.name)+'</p><ul>'+review.roles.map(id=>
  '<li>'+h(positionOf(id).name+' · '+(review.done[id]?.note||'待确认'))+'</li>').join('')+'</ul>';
 if(!canAct)return drawer('signoff','会签详情','workflow',content);
 processForm('办理并行会签',review.name,content+formOptions('decision','会签结论',['同意','退回'],'同意')+formPlain('note','会签意见','textarea'),values=>{
  transaction(data=>{
   const flow=workflowCase(id,data),fresh=flow?.signoffs?.find(item=>item.id===key);
   requireFlow(fresh&&signoffCanApprove(fresh,role.id),'会签已更新或尚未轮到当前岗位');
   fresh.done[role.id]={note:flowText(values.note,'会签意见'),at:nowISO()};
   if(values.decision==='退回')fresh.status='returned';
   else if(fresh.roles.every(id=>Object.hasOwn(fresh.done,id)))fresh.status='done';
   flowEvent(data,flow,values.decision==='同意'?'同意会签':'退回会签',values.note);
  });
 });
}
function handoffOverdue(){
 if(!currentTier().handoffs)return [];
 const hour=reminderConfig().handoff;
 return workflowTasks().filter(({task})=>['pending','active'].includes(task.status)&&Date.now()-Date.parse(task.at)>=hour*3600000&&
  (task.to===currentRole().id||isManager()&&positionOf(task.to)?.department===currentRole().department));
}
function runRulesAction(key,a,b){
 if(key==='board-signoff-late'){
  if(isExecutive()&&currentTier().risks)drawer('signoff-late','会签超时','workflow',queueRows(signoffQueue('late'))||'<p>暂无超时会签。</p>');
  return true;
 }
 if(key==='rule-editor'){ruleEditor(a);return true;}
 if(key==='rule-demo'){ruleDemo();return true;}
 if(key==='rule-disable'){disableWorkflowRule(a);return true;}
 if(key==='signoff-start'){try{startFlowSignoff(a,b);}catch(err){showToast(err.message,true);}return true;}
 if(key==='signoff-list'){signoffOverview(a);return true;}
 if(key==='signoff-open'){openSignoff(a,b);return true;}
 return false;
}
