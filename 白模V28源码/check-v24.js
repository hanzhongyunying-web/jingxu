
const FLOW_CHECK_FEATURES=[
 ['confirm-order','确认客户下单','a',['sales-rep','sales-lead'],'客户档案、已人工确认的报价','唯一订单、应收及检测项目','跟单客服','title confirmed amount mode site basis due payDue'],
 ['send-next','手动交给下一岗','a',['sales-rep','order-coordinator','test-lead','engineer','audit-lead','finance-specialist'],'已完成前一节点并有待交接事项','交接记录和待办','指定接收岗位','note'],
 ['intake','资料核对、退回与补充','a',['order-coordinator','sales-rep'],'客户确认下单','资料核对清单和补资料原因','测试主管或业务员','checks note'],
 ['sample-register','预登记送样','a',['order-coordinator'],'寄样检测项目','待收样品及样品编号','样品管理员','title code quantity note'],
 ['sample-receive','确认实收与差异','a',['sample-keeper'],'待收样品','实际数量、库位和入库记录','测试主管','sample quantity location note'],
 ['dispatch','检测派工与排期','a',['test-lead'],'已核对项目','安规、EMC 工单及交期','测试工程师','lanes owner equipment sample start due'],
 ['testing','开始检测、暂停和结果登记','a',['engineer'],'已分派工单；寄样已实收或现场资料齐全','检测状态、结论、原始记录','测试主管','status result note'],
 ['review','报告复核或退回复测','a',['engineer','test-lead'],'项目测试完成、报告已提交','报告版本及复核结果','认证专员、财务专员','filename jobs note'],
 ['import-clients','客户 CSV 导入与去重','a',['sales-rep','sales-lead'],'UTF-8 CSV 与客户名称','导入确认、重复跳过与错误说明','业务员','file note'],
 ['invoice','分次开票与累计核对','a',['sales-rep','sales-lead','finance-specialist'],'已确认订单及开票金额','开票申请、发票与作废记录','财务专员','amount number date note'],
 ['stock','样品批次与耗材核对','a',['sample-keeper','quality-lead','admin-buyer'],'库存记录或已实收样品','领用、留样、退回、销毁与库存变动','质量部','quantity location note'],
 ['supervisor','部门主管看板及下钻','a',POSITIONS.filter(r=>r.scope==='department').map(r=>r.id),'部门可见台账','部门指标、异常和人员负荷','部门主管','start end'],
 ['executive','老板经营驾驶舱、地图和通讯录','b',['executive'],'已登记订单、应收、项目及员工联系方式','市场分布、异常明细、联系方式','管理层','start end'],
 ['geo-batch','多渠道排期','b',['geo-operator','sales-lead'],'选题及人工核对后的正文','多个渠道的审核待办','GEO 运营','title date channels note'],
 ['receipt','登记到账和核销','a',['finance-specialist'],'已确认订单及项目应收','分次到账、凭证和未收余额','认证稽核','amount date ref note'],
 ['installments','特殊账期申请与审批','a',['sales-lead','finance-lead'],'老客户已核验，存在未收款','审批意见和承诺收款日','稽核主管','due note'],
 ['issue','证书签发条件核对','a',['certifier','audit-lead'],'完成资料核对、报告复核与财务放行','证书编号、签发日期和到期日','稽核主管','number date term confirm note'],
 ['close','证书归档和结案','a',['audit-lead','finance-specialist'],'已签发；结案须收齐并核对款项','证书归档、待收尾款或结案','业务员','filename note'],
 ['office','申请、退回和签核记录','a',POSITIONS.map(role=>role.id),'申请类型及对应的资料','办理意见、签核记录','指定主管','title kind start end amount note'],
 ['handoffs','自动派发和催办','b',POSITIONS.map(role=>role.id),'从可办理的业务节点提交','自动派发、办理时限和催办列表','指定接收岗位','hours note'],
 ['voice','语音助手','b',POSITIONS.map(role=>role.id),'音频文件或手工文字','人工转写、检索及汇报','本岗位','file note'],
 ['records-control','复杂流程条件与会签','c',POSITIONS.filter(r=>r.scope==='department').map(r=>r.id).concat('executive'),'已配置条件、至少两个会签岗位','条件路径、并行确认、超时升级','原审批岗位复核','condition roles hours note'],
 ['version-impact','资质换版对照及续证候选','b',['quality-specialist','quality-lead','audit-lead','sales-lead'],'官方监测记录、技术标准或项目引用','版本对照、关联项目及 C 档续证候选','质量或认证稽核','date note'],
 ['prospects','客户价值与商机估算','c',['sales-lead','executive'],'客户档案、订单及待转化询盘','历史签约、待办商机及人工预测记录','业务主管','amount note'],
 ['copilot','项目副驾与风险整理','c',['sales-lead','test-lead','finance-lead','audit-lead','executive'],'已关联项目和可见台账','项目摘要、风险和人工确认','项目负责人','note']
];
const CHECK_FIELD_LABELS={
 title:['事项名称','text'],confirmed:['确认日期','date'],amount:['金额（元）','number'],mode:['检测方式','select',['寄样检测','现场检测']],
 site:['现场地点','text'],basis:['现场检测依据','textarea'],due:['预计交期或截止时间','date'],payDue:['预计收款日','date'],
 note:['说明或复核意见','textarea'],checks:['资料核对','checks',FLOW_CHECKS.map(([,label])=>label)],code:['样品编号','text'],
 quantity:['数量','number'],sample:['关联待收样品','link'],location:['库位','text'],lanes:['检测类别','checks',['安规','EMC','性能','其他']],
 owner:['工程师或工位','text'],equipment:['关联设备','link'],start:['开始日期','date'],end:['结束日期','date'],
 status:['目标状态','select',['测试中','暂停','待复测','完成']],result:['检测结论','select',['合格','不合格','需复测']],
 filename:['本地文件','file'],jobs:['选择待复测工单','link'],date:['办理日期','date'],ref:['收付款凭证号','text'],
 number:['证书编号','text'],term:['有效周期','select',['3 年','5 年']],confirm:['人工核对后确认','checks',['我已核对相关资料和审批条件']],
 kind:['申请类型','select',['请假','出差','报销','采购','用印','其他']],hours:['超时提醒小时数','number'],file:['本地音频','file'],
 channels:['发布渠道（逐行）','textarea'],condition:['匹配条件','text'],roles:['会签岗位','checks',DEPARTMENTS.map(dept=>dept.name+'主管')]
};
function featureDepartments(roles){
 return [...new Set(roles.map(id=>positionOf(id)?.department||'company'))];
}
function featureList(){
 const rows=[];
 function push(item){rows.push({...item,depts:featureDepartments(item.roles)});}
 for(const def of MODULES){
  const roles=POSITIONS.filter(role=>role.ledgers.includes(def.id)||OFFICE_MODULES.includes(def.id)).map(role=>role.id).concat('executive');
  push({id:'ledger/'+def.id,name:def.name,tier:'a',roles,kind:'可手动办理',before:'有录入权限；关联单据可查',
   output:'台账记录、筛选及导出',next:'相关业务岗位',fields:baseFields(def)});
 }
 for(const [id,name,tier,roles,before,output,next,fields] of FLOW_CHECK_FEATURES){
  const kind=['voice','copilot'].includes(id)?'服务待配置 · 可手工继续':id==='records-control'?'规则可配置、可预览':'可手动办理';
  push({id:'flow/'+id,name,tier,roles,before,output,next,kind,labels:fields.split(' ')});
 }
 for(const [id,def] of Object.entries(CASE_ACTIONS)){
  push({id:'case/'+id,name:def.name,tier:def.tier||'a',roles:[...new Set([...def.owners,def.reviewer])],
   before:'可查看关联'+moduleOf(def.module).name,output:'办理单、结论与操作记录',next:positionOf(def.reviewer)?.name,
   kind:'可手动办理',serviceFields:def.fields,reference:def.module});
 }
 for(const [id,def] of Object.entries(SERVICE_RECORDS)){
  push({id:'service/'+id,name:def.title,tier:'a',roles:def.allowed,before:'已录入所需来源与资料',
   output:'人工编辑及核对结果',next:'内部确认与复核',kind:'服务待配置 · 可手工继续',serviceFields:def.fields});
 }
 push({id:'service/quote',name:'智能报价 · 资料和人工确认',tier:'a',roles:['sales-rep','sales-lead'],
  before:'待报价询盘、客户资料或文件',output:'缺口清单、内部报价草稿',next:'人工确认报价、客户确认下单',
  kind:'服务待配置 · 可手工继续',serviceFields:[['filename','图像、PDF、表格或 BOM','file',false],['product','产品型号'],['power','功率与电压'],
   ['market','目标市场'],['gaps','资料缺口','textarea'],['scope','检测范围','textarea'],['amount','参考价格','number'],['notes','人工确认意见','textarea']]});
 push({id:'service/quote-compare',name:'多方案报价及利润测算',tier:'c',roles:['sales-rep','sales-lead'],
  before:'已有产品和检测范围',output:'多个方案的毛利、交期及风险对比',next:'业务人工选方案',
  kind:'可手动办理',serviceFields:[['price','报价（元）','number'],['cost','成本（元）','number'],['days','工期','number'],['risk','交付风险','textarea']]});
 push({id:'service/exam',name:'分级测验及提交作答',tier:'a',roles:['new-hire','training-specialist','admin-lead'],
  before:'培训岗发布课程和测验题',output:'作答、人工评语及分数',next:'人事培训点评',kind:'服务待配置 · 可手工继续',
  serviceFields:[['level','难度','select',['入门','进阶','实战']],['answer','作答说明','textarea']]});
 push({id:'service/forecast',name:'经营预测与项目建议',tier:'c',roles:['executive','sales-lead','finance-lead'],
  before:'按实际记录统计的经营指标',output:'人工调整的预测假设和业务建议',next:'管理层复核',kind:'服务待配置 · 可手工继续',
  serviceFields:[['month','计划月份','month'],['amount','目标金额','number'],['suggestions','假设与建议','textarea']]});
 return rows;
}

function featureCheck(){
 const data=featureList();
 const headers=Object.entries({a:'A 标准版',b:'B 协同版',c:'C 旗舰版'});
 const versionAllows=(entry,id,scope)=>availableTier(id,entry.tier)&&!(id==='a'&&scope==='executive');
 drawer('feature-check','内部功能检查表','list-checks',
  '<div class="fields feature-filters">'+fieldSelect('checkTier','版本',headers)+
  fieldSelect('checkDept','部门',[...DEPARTMENTS.map(dept=>[dept.id,dept.name]),['company','公司管理']])+
  fieldSelect('checkRole','岗位',[...POSITIONS,EXECUTIVE_POSITION].map(role=>[role.id,role.name]))+
  formPlain('checkSearch','搜索功能、岗位或条件','search','',false)+'</div>'+
  '<div id="feature-count" role="status"></div><div class="table-wrap"><table class="jx-feature-table"><thead><tr>'+
  '<th>功能</th><th>A</th><th>B</th><th>C</th><th>当前状态</th><th>检查</th></tr></thead><tbody id="feature-rows"></tbody></table></div>',
  '可预览各版本的空白表单和办理条件。预览不写入业务台账。','wide');
 const root=$('#dialog'),tier=$('#fld-checkTier',root),dept=$('#fld-checkDept',root),role=$('#fld-checkRole',root),search=$('#fld-checkSearch',root);
 for(const select of [tier,dept,role])select.options[0].textContent='全部';
 const redraw=()=>{
  const q=search.value.trim().toLowerCase();
  const rows=data.filter(row=>(!tier.value||versionAllows(row,tier.value,role.value||dept.value==='company'&&'executive'))&&
   (!dept.value||row.depts.includes(dept.value))&&(!role.value||row.roles.includes(role.value))&&
   (!q||[row.name,row.kind,row.before,row.next,...row.roles.map(id=>positionOf(id)?.name)].join(' ').toLowerCase().includes(q)));
  $('#feature-count',root).textContent='共 '+rows.length+' 项';
  $('#feature-rows',root).innerHTML=rows.map(row=>'<tr><td><b>'+h(row.name)+'</b><small>'+h(row.depts.map(id=>departmentOf(id)?.name||'公司管理').join('、'))+
   '</small></td>'+headers.map(([id])=>'<td>'+h(versionAllows(row,id,role.value||dept.value==='company'&&'executive')?'开放':'—')+'</td>').join('')+
   '<td>'+h(row.kind)+'</td><td>'+btn('feature-preview:'+row.id+':'+(tier.value||((role.value==='executive'||dept.value==='company')&&row.tier==='a'?'b':row.tier)),'打开','arrow-right','btn small',
    'aria-label="'+h('打开 '+row.name)+'"')+'</td></tr>').join('')||'<tr><td colspan="6">没有匹配功能。</td></tr>';
 };
 for(const select of [tier,dept,role])select.onchange=()=>{
  if(select===dept){
   const previous=role.value;
   role.replaceChildren(new Option('全部',''),...[...POSITIONS,EXECUTIVE_POSITION]
    .filter(item=>!dept.value||(item.department||'company')===dept.value).map(item=>new Option(item.name,item.id)));
   if([...role.options].some(option=>option.value===previous))role.value=previous;
  }
  redraw();
 };
 search.oninput=redraw;
 redraw();
}

function previewFeature(id,tier){
 const row=featureList().find(item=>item.id===id);
 if(!row||!tierOf(tier)||!availableTier(tier,row.tier))return;
 const labels=row.labels?.map(key=>{
  const [name,type,options]=CHECK_FIELD_LABELS[key];
  if(type==='checks')return '<fieldset class="full"><legend>'+h(name)+'</legend>'+flowCheckGroup(key,options.map((label,i)=>[i,label,false]))+'</fieldset>';
  return type==='link'?fieldSelect('preview-'+key,name,[]):type==='select'?formOptions('preview-'+key,name,options,'',false):
   fieldMarkup(f('preview-'+key,name,type),'');
 });
 const schemaFields=row.fields?.map(field=>field.type==='link'?fieldSelect('preview-'+field.key,field.label,[]):
  fieldMarkup({...field,key:'preview-'+field.key},''));
 const serviceFields=row.serviceFields?.map(field=>field[2]==='link'?fieldSelect('preview-'+field[0],field[1],[]):
  serviceField(['preview-'+field[0],...field.slice(1)],''));
 const form=(labels||schemaFields||(row.reference?[fieldSelect('preview-reference',moduleOf(row.reference).name,[])]:[]).concat(serviceFields||[])).join('');
 drawer('feature-preview',h(row.name),'list-checks','<dl class="detail-fields jx-feature-detail"><div><dt>适用岗位</dt><dd>'+
  h(row.roles.filter(id=>id!=='executive'||tier!=='a').map(id=>positionOf(id)?.name).join('、'))+'</dd></div><div><dt>可用版本</dt><dd>'+h(tierOf(tier).name)+'</dd></div>'+
  '<div><dt>前置条件</dt><dd>'+h(row.before)+'</dd></div><div><dt>输出</dt><dd>'+h(row.output)+'</dd></div>'+
  '<div><dt>接收者或下一步</dt><dd>'+h(row.next)+'</dd></div></dl>'+
  '<div class="drawer-section"><h3>空白办理表单</h3><fieldset class="jx-preview-fields fields">'+form+'</fieldset></div>'+
  '<div class="form-actions">'+btn('board-back','返回检查表','arrow-left')+'</div>',row.kind);
}
