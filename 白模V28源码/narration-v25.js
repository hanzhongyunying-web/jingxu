/* Narration follows the selected tier. No orders or amounts are implied by the route diagram. */
const scenarioNotes25={
 a:[
  '从询盘建立报价，客户资料可沿用。',
  '客户确认下单后登记一次签约，业务员手动交给跟单客服。',
  '跟单预登记，样品管理员确认实收。现场检测另填地点和依据。',
  '同一订单可拆安规与 EMC 工单，排期后手动交接。',
  '寄样项目实收后才能开测，工程师提交各项记录与报告。',
  '复核不通过可退回重测，通过后交认证与财务办理。',
  '认证专员准备证书，签发前还需核对收款。',
  '默认收齐再发证。已核验老客户可申请特殊账期。',
  '主管核对报告、资料和放行条件，人工确认签发。',
  '先归档证书。分期项目保留待收尾款，收齐核销后结案。'
 ],
 b:[
  '核对可能重复的询盘，保留跟进期限与责任岗位。',
  '可先发起工程核价，客户确认下单后自动派给跟单客服。',
  '资料随单流转。预登记后，样品岗接收实收任务。',
  '参考排期建议分配工单，确认后进入工程师待办。',
  '寄样须实收后开测。检测完成后，报告自动转复核。',
  '退回保留历史版本，通过后自动派给认证与财务。',
  '制证准备与财务核款可同时推进，超时事项进入提醒。',
  '核对实收和余额，遇到差异可交财务主管处理。',
  '收齐款项或取得特批后，稽核主管仍需人工确认。',
  '已归档但仍有余额的项目，自动派发尾款跟进任务。'
 ],
 c:[
  '先登记来源与客户需求，后续各岗位共用同一项目资料。',
  '对比多套报价。客户确认后计入签约，同一笔订单只算一次。',
  '区分寄样和现场。寄样确认实收，现场核查地址和依据。',
  '同一订单分派安规与 EMC 工单，各自记录进度。',
  '两条工单分别记录，全部完成后再提交报告复核。',
  '如命中会签规则，各岗按配置确认。复核仍由测试主管办理。',
  '制证和核款同步准备，未满足放行条件时不能签发。',
  '核对收款差异，老客户分期需财务主管确认。',
  '可按金额或未收余额设置签发前会签，超时可提醒升级。',
  '证书与回款分别跟踪。尾款核销后，再将业务标为结案。'
 ]
};
function scenarioTrack25(tier,index){
 const step=SCENE_STEPS[index],next=SCENE_STEPS[index+1];
 const a=positionOf(step.role).name;
 let b=next?(step.role===next.role?next.name:positionOf(next.role).name):'结案核对';
 const fork=tier.id==='c'&&[3,4,5,6].includes(index);
 const groups={3:['安规','EMC'],4:['记录','复测'],5:['条件会签','主管复核'],6:['制证','核款']};
 const ico=role=>departmentOf(positionOf(role).department).icon;
 if(index===6)b='放行核对';
 const both=fork&&[3,6].includes(index);
 const trace=both?'<path d="M0 25C27 25 21 10 44 10H93C113 10 121 25 140 25"/><path d="M0 25C27 25 21 40 44 40H93C113 40 121 25 140 25"/>':'<path d="M0 25H140"/>';
 const shape=both?groups[index].map((item,i)=>'<i style="--lane:'+i+'">'+item+'</i>').join(''):'<i class="scene-paper25">'+icon(tier.id==='a'?'arrow-right':'file-text',15)+'</i>';
 return `<div class="scene-transfer25 ${both?'has-branch':''}" aria-label="讲解路径，${a}至${b}">
  <span>${icon(ico(step.role),16)}${a}</span>
  <div><svg viewBox="0 0 140 50" preserveAspectRatio="none" aria-hidden="true">${trace}</svg>${shape}</div>
  <span>${icon(next?ico(next.role):'circle-check',16)}${b}</span>
 </div>`;
}
function sceneFrame25(){
 if(!scenario)return;
 const {tier,index,speed,remaining,running,started,manual,review,end}=scenario;
 const playing=running&&!manual&&!review&&!end;
 const elapsed=playing&&scenario.timer!=null?Math.min(remaining,Math.max(0,(performance.now()-started)*speed)):0;
 const fraction=clamp25(1-(remaining-elapsed)/9000);
 scenarioRoot.dataset.transport=playing?'play':'pause';
 const marker=$('.scene-time25>i',scenarioRoot);
 if(!marker)return;
 marker.getAnimations().forEach(m=>m.cancel());
 marker.style.scale=fraction+' 1';
 if(playing&&!reduceMotion.matches)marker.animate([{scale:fraction+' 1'},{scale:'1 1'}],{duration:Math.max(20,remaining-elapsed)/speed,fill:'forwards'});
}

