const DEPT_PERIODS={month:'本月',quarter:'本季度',year:'今年',all:'全部日期'};
const departmentPeriods=new Map();
const departmentPeriodKey=()=> (scenarioContext()?'scene/':'')+userViewKey();
const departmentBoardPeriod=()=> departmentPeriods.get(departmentPeriodKey())||'month';
function restoreDepartmentBoardPeriod(value){
 if(value&&Object.hasOwn(DEPT_PERIODS,value))departmentPeriods.set(departmentPeriodKey(),value);
}
let departmentHistoryMonth='';
const departmentPresentation=()=>Boolean(isManager()&&currentTier().departmentExtras);
function departmentRange(){
 const key=departmentPeriods.get(departmentPeriodKey())||'month';
 if(departmentHistoryMonth){
  const [year,month]=departmentHistoryMonth.split('-').map(Number);
  return {start:departmentHistoryMonth+'-01',end:dateKey(new Date(year,month,0)),label:departmentHistoryMonth};
 }
 return {...boardPeriodBounds(key),label:DEPT_PERIODS[key]};
}
function inDepartmentPeriod(date,range){
 const day=String(date||'').slice(0,10);
 return Boolean(day)&&(!range.start||day>=range.start)&&(!range.end||day<=range.end);
}
const deptStatus=(...states)=>row=>states.includes(row.status);
const deptOpen=row=>!dueStates.has(row.status);
const deptOverdue=row=>deptOpen(row)&&remaining(row.due)<0;
function deptGroup(label,module,accept=()=>true,options={}){
 return {label,module,accept,...options};
}
const DEPT_CONFIGURATION={
 business:{
  color:'#16765c', object:'销售漏斗', primary:'业绩趋势', kind:'funnel', secondary:'销售漏斗',
  metrics:[deptGroup('新增询盘','inquiries',null,{date:'created'}),deptGroup('签约金额','orders',deptStatus('已签约'),{date:'signedAt',field:'amount',format:'money'}),deptGroup('报价数量','quotes',row=>row.status!=='已作废',{date:'created'}),deptGroup('签约转化率','inquiries',null,{conversion:true})],
  series:[deptGroup('签约金额','orders',deptStatus('已签约'),{date:'signedAt',field:'amount',format:'money'})],
  breakdown:[deptGroup('新增询盘','inquiries',null,{date:'created'}),deptGroup('已报价询盘','inquiries',null,{conversion:'quoted'}),deptGroup('已签约询盘','inquiries',null,{conversion:'signed'})],
  alerts:[deptGroup('逾期跟进','inquiries',supervisorInquiryLate),deptGroup('待审报价','quotes',deptStatus('待人工确认')),deptGroup('逾期欠款','receivables',row=>boardBalance(row)>0&&row.status!=='已取消'&&remaining(boardEffectiveDue(row))<0)]
 },
 testing:{
  color:'#2b689a', object:'检测示波器', primary:'检测任务趋势', kind:'gauge', secondary:'工单负荷',
  metrics:[deptGroup('待派工','jobs',deptStatus('待派工')),deptGroup('检测中','jobs',deptStatus('测试中')),deptGroup('待复核','labreports',deptStatus('待复核')),deptGroup('延期项目','projects',deptOverdue)],
  series:[deptGroup('新建工单','jobs',null,{date:'created'})],
  breakdown:['待派工','待执行','测试中','暂停','待复测','完成'].map(status=>deptGroup(status,'jobs',deptStatus(status))),
  alerts:[deptGroup('设备异常','alarms',deptOpen),deptGroup('等待复测','jobs',deptStatus('待复测')),deptGroup('工单逾期','jobs',deptOverdue),deptGroup('退回补资料','projects',row=>workflowCase(row.id)?.tasks.some(task=>task.status==='returned'&&positionOf(task.to)?.department==='testing')&&deptOpen(row))]
 },
 certification:{
  color:'#6558a0', object:'证书叠层', primary:'证书签发趋势', kind:'ring', secondary:'证书状态',
  metrics:[deptGroup('待制证','certs',deptStatus('待制证')),deptGroup('待复核','certs',deptStatus('待复核')),deptGroup('待签发','certs',deptStatus('待签发')),deptGroup('临期证书','certs',row=>executiveFilter('certs','expiry')(row)&&remaining(row.due)>=0)],
  series:[deptGroup('签发证书','certs',row=>row.status!=='已注销',{date:'issued'})],
  breakdown:['待制证','待复核','待签发','有效','续证中','已过期','已注销'].map(status=>deptGroup(status,'certs',deptStatus(status))),
  alerts:[deptGroup('到期未续','certs',row=>executiveFilter('certs','expiry')(row)&&remaining(row.due)<0),deptGroup('待归档','archives',deptStatus('待归档')),deptGroup('待签发','certs',deptStatus('待签发'))]
 },
 assurance:{
  color:'#087d81', object:'样品扫描台', primary:'质量异常趋势', kind:'ring', secondary:'整改进度',
  metrics:[deptGroup('质量异常','quality',row=>row.status!=='已结案'),deptGroup('待整改','quality',deptStatus('待受理','调查中','整改中')),deptGroup('待验证','quality',deptStatus('待验证')),deptGroup('资质变更','watch',deptStatus('检测到变更'))],
  series:[deptGroup('新增异常','quality',null,{date:'created'})],
  breakdown:['待受理','调查中','整改中','待验证','已结案'].map(status=>deptGroup(status,'quality',deptStatus(status))),
  alerts:[deptGroup('整改逾期','quality',deptOverdue),deptGroup('样品逾期','samples',deptOverdue),deptGroup('资质变更','watch',deptStatus('检测到变更'))]
 },
 accounting:{
  color:'#946418', object:'资金流向', primary:'收付款趋势', kind:'bar', secondary:'应收账龄',
  metrics:[deptGroup('回款','receivables',row=>row.status!=='已取消',{date:'date',cash:true,format:'money'}),deptGroup('应收余额','receivables',row=>row.status!=='已取消',{balance:true,format:'money'}),deptGroup('应付余额','payables',row=>row.status!=='已取消',{balance:true,format:'money'}),deptGroup('项目成本','costs',deptStatus('已核算'),{date:'date',field:'amount',format:'money'})],
  series:[deptGroup('已到账','receivables',row=>row.status!=='已取消',{date:'date',cash:true,format:'money'}),deptGroup('已付款（有日期）','payables',row=>row.status!=='已取消',{date:'paidAt',payout:true,format:'money'})],
  breakdown:[['未逾期',-Infinity,0],['1–30 天',0,30],['31–60 天',30,60],['61–90 天',60,90],['90 天以上',90,Infinity]].map(([label,min,max])=>deptGroup(label,'receivables',row=>{
   const days=remaining(boardEffectiveDue(row));
   return days!==null&&-days>min&&-days<=max&&row.status!=='已取消'&&boardBalance(row)>0;
  },{balance:true,format:'money'})).concat(deptGroup('未登记到期日','receivables',row=>!boardEffectiveDue(row)&&row.status!=='已取消'&&boardBalance(row)>0,{balance:true,format:'money'})),
  alerts:[deptGroup('回款逾期','receivables',row=>row.status!=='已取消'&&boardBalance(row)>0&&remaining(boardEffectiveDue(row))<0),deptGroup('付款逾期','payables',row=>row.status!=='已取消'&&boardBalance(row)>0&&remaining(row.due)<0),deptGroup('待核算成本','costs',deptStatus('待核算'))]
 },
 administration:{
  color:'#ae5830', object:'组织结构', primary:'人员结构', kind:'gauge', secondary:'培训进度',
  metrics:[deptGroup('在岗人数','staff',deptStatus('在岗')),deptGroup('待审批','approvals',deptStatus('待审批')),deptGroup('培训完成率','progress',null,{completion:true}),deptGroup('待采购','purchase',deptStatus('待审批','已通过'))],
  series:[],
  history:[deptGroup('入职人数','staff',null,{date:'joined'}),deptGroup('新登记培训','progress',null,{date:'created'})],
  breakdown:['未开始','学习中','待考核','已完成'].map(status=>deptGroup(status,'progress',deptStatus(status))),
  alerts:[deptGroup('审批逾期','approvals',deptOverdue),deptGroup('采购逾期','purchase',deptOverdue),deptGroup('待培训考核','progress',deptStatus('待考核'))]
 }
};

function departmentRows(module){
 const department=currentRole().department;
 const rows=repository.list(module);
 if(module==='staff')return rows.filter(person=>staffDepartment(person)===department);
 if(department==='business'&&['orders','receivables'].includes(module)){
  return rows.filter(row=>{
   if(assignedRole(module,row)?.department===department||creatorRole(row)?.department===department)return true;
   const order=module==='orders'?row:repository.find('orders',row.order);
   const project=repository.find('projects',row.project||order?.project);
   const quote=repository.find('quotes',order?.quote||project?.quote);
   return Boolean(quote&&[assignedRole('quotes',quote)?.department,creatorRole(quote)?.department].includes(department));
  });
 }
 if(department==='administration'&&module==='progress')return rows;
 if(department==='certification'&&module==='certs')return rows;
 return rows.filter(row=>assignedRole(module,row)?.department===department||creatorRole(row)?.department===department);
}

function departmentConversion(range){
 const rows=departmentRows('inquiries').filter(row=>inDepartmentPeriod(row.created,range));
 const ids=new Set(rows.map(row=>row.id));
 const quotes=departmentRows('quotes').filter(row=>row.status!=='已作废'&&row.status!=='草稿'&&ids.has(row.inquiry));
 const quoteToInquiry=new Map(quotes.map(row=>[row.id,row.inquiry]));
 // 转化按同批询盘去重，签约必须有报价关联。
 const quoted=new Set(quoteToInquiry.values());
 const signed=new Set(departmentRows('orders').filter(row=>row.status==='已签约'&&(!range.end||row.signedAt&&row.signedAt<=range.end))
  .map(row=>quoteToInquiry.get(row.quote)).filter(Boolean));
 return {rows,quoted,signed};
}

function departmentStat(group,range){
 let base=departmentRows(group.module);
 let rows=group.accept?base.filter(group.accept):base;
 if(group.conversion){
  const funnel=departmentConversion(range);
  const selected=group.conversion==='quoted'?funnel.quoted:funnel.signed;
  return {rows:funnel.rows.filter(row=>selected.has(row.id)),value:group.conversion===true?
   (funnel.rows.length?Math.round(funnel.signed.size/funnel.rows.length*100):null):(funnel.rows.length?selected.size:null),percent:group.conversion===true};
 }
 if(group.completion)return {rows:rows.filter(row=>row.status==='已完成'),value:rows.length?Math.round(rows.filter(row=>row.status==='已完成').length/rows.length*100):null,percent:true};
 if(group.cash){
  const payments=rows.flatMap(row=>(row._case?workflowCase(row._case)?.receipts||[]:[]).filter(item=>inDepartmentPeriod(item.date,range)).map(item=>({row,item})));
  return {rows:[...new Map(payments.map(({row})=>[row.id,row])).values()],value:payments.length?payments.reduce((sum,p)=>sum+p.item.cents,0)/100:null};
 }
 if(group.payout){
  const events=rows.flatMap(row=>payableHistory(row).filter(item=>inDepartmentPeriod(item.date,range)).map(item=>({row,item})));
  return {rows:[...new Map(events.map(({row})=>[row.id,row])).values()],value:events.length?events.reduce((sum,p)=>sum+p.item.cents,0)/100:null};
 }
 if(group.date)rows=rows.filter(row=>inDepartmentPeriod(row[group.date],range));
 const value=group.balance?boardSum(rows,boardBalance):group.field?boardSum(rows,row=>row[group.field]):rows.length;
 return {rows,value:base.length?value:null};
}
function departmentFormat(group,result){
 if(result.value===null)return '—';
 if(group.format==='money')return cny(result.value);
 return result.value+(result.percent?'%':'');
}
function departmentButton(group,result,action,kind){
 const format=departmentFormat(group,result);
 const field=group.date && baseFields(moduleOf(group.module)).find(item=>item.key===group.date);
 const basis=group.cash?'按实际回款日期统计':group.payout?'按实际付款日期统计':
  group.conversion?'按同批询盘计算转化':group.date?'按'+(field?.label||'业务日期')+'统计':'按当前台账状态统计';
 const issue=kind==='alert'&&Number(result.value)>0?
  (/逾期|延期|异常|超期|失败|风险/.test(group.label)?' is-overdue':' is-pending'):'';
 const attrs=kind==='kpi'?'data-hint="'+h(basis)+'" aria-description="'+h(basis)+'"':'title="'+h(basis)+'"';
 return btn(action,'<span>'+h(group.label)+'</span><strong>'+h(format)+'</strong>','','dept-'+kind+(result.value===null?' is-empty':'')+issue,attrs);
}

function departmentMonthSlices(range){
 const end=new Date((range.end||dateKey())+'T12:00:00');
 const start=range.start?new Date(range.start+'T12:00:00'):new Date(end.getFullYear(),end.getMonth()-5,1);
 const spans=(end.getFullYear()-start.getFullYear())*12+end.getMonth()-start.getMonth()+1;
 if(spans===1){
  const first=start.getDate(),limit=end.getDate();
  const size=Math.max(1,Math.ceil((limit-first+1)/6));
  return Array.from({length:Math.ceil((limit-first+1)/size)},(_,i)=>{
   const day=first+i*size;
   return {start:dateKey(new Date(end.getFullYear(),end.getMonth(),day)),end:dateKey(new Date(end.getFullYear(),end.getMonth(),Math.min(limit,day+size-1))),label:day+'日'};
  });
 }
 const size=Math.max(1,Math.ceil(spans/6));
 return Array.from({length:Math.ceil(spans/size)},(_,i)=>{
  const first=new Date(start.getFullYear(),start.getMonth()+i*size,1);
  const last=dateKey(new Date(start.getFullYear(),start.getMonth()+(i+1)*size,0));
  return {start:dateKey(first)>dateKey(start)?dateKey(first):dateKey(start),end:last<dateKey(end)?last:dateKey(end),label:(first.getMonth()+1)+'月'};
 });
}

function departmentTrend(config,range){
 if(!config.series.length){
  const rows=departmentRows('staff').filter(row=>row.status==='在岗');
  const positions=new Map();
  rows.forEach(row=>positions.set(row.position||'未登记岗位',(positions.get(row.position||'未登记岗位')||0)+1));
  const max=Math.max(1,...positions.values());
  return positions.size?'<div class="dept-structure">'+[...positions].map(([label,n],i)=>btn('dept-position:'+i,
   '<span>'+h(label)+'</span><i><b style="width:'+n/max*100+'%"></b></i><strong>'+n+'</strong>','','dept-structure-row')).join('')+'</div>':
   departmentEmpty26('staff','暂无人员结构数据');
 }
 const bins=departmentMonthSlices(range);
 const series=config.series.map(group=>bins.map(bin=>departmentStat(group,bin)));
 const values=series.flat().map(point=>point.value).filter(Number.isFinite);
 if(!values.length)return departmentEmpty26(config.series[0].module);
 const max=Math.max(1,...values),min=Math.min(0,...values);
 const x=i=>bins.length===1?280:35+i*480/(bins.length-1);
 const y=value=>140-113*(value-min)/(max-min);
 const interactive=currentTier().id!=='a';
 return '<div class="dept-chart-scroll'+(interactive?' trend-scrub26':'')+'"><svg viewBox="0 0 550 181" class="dept-trend" role="group" aria-label="'+h(config.primary)+'">'+
  '<path class="dept-chart-grid" d="M28 27H524M28 65H524M28 102H524M28 140H524"/>'+
  (interactive?'<line class="trend-marker26" x1="0" x2="0" y1="18" y2="141" visibility="hidden" aria-hidden="true"/>':'')+
  series.map((points,k)=>{
   const actual=points.map((point,i)=>({i,value:point.value})).filter(point=>Number.isFinite(point.value));
   const segments=[[]];
   points.forEach((point,i)=>{
    if(Number.isFinite(point.value))segments.at(-1).push(x(i)+','+y(point.value));
    else if(segments.at(-1).length)segments.push([]);
   });
   return '<g class="dept-series series-'+k+'">'+segments.filter(run=>run.length>1).map(run=>'<polyline points="'+run.join(' ')+'"/>').join('')+
    actual.map(point=>{
     const group=config.series[k];
     const {now,previous,dates}=departmentPointSummary26(points,bins,point.i,group);
     const label=group.label+' · '+dates+' · '+now+(interactive?' · '+previous:'');
     return '<circle cx="'+x(point.i)+'" cy="'+y(point.value)+'" r="5" tabindex="0" role="button" data-action="dept-point:'+k+':'+point.i+
      '" data-period="'+h(dates)+'" data-metric="'+h(group.label)+'" data-now="'+h(now)+'" data-previous="'+h(previous)+'" aria-label="'+h(label)+'">'+
      (interactive?'':'<title>'+h(label)+'</title>')+'</circle>';
    }).join('')+'</g>';
  }).join('')+bins.map((bin,i)=>'<text x="'+x(i)+'" y="165">'+h(bin.label)+'</text>').join('')+
  '</svg>'+(interactive?'<div class="trend-readout26" aria-hidden="true" hidden><span></span><strong></strong><span></span></div>':'')+'</div>'+
  '<div class="dept-legend">'+config.series.map((group,k)=>btn('dept-series:'+k,h(group.label),'arrow-up-right','quiet')).join('')+'</div>';
}

function departmentComposition(config,range){
 const groups=config.breakdown.map(group=>({group,result:departmentStat(group,range)}));
 if(groups.every(({result})=>result.value===null))return departmentEmpty26(groups[0]?.group.module);
 const total=groups.reduce((sum,item)=>sum+(item.result.value||0),0);
 const max=Math.max(1,...groups.map(item=>item.result.value||0));
 const colors=['#035e52','#4a8378','#5f7183','#8b7657','#786f7d','#789197','#a1a8ae'];
 let at=0;
 const stops=groups.flatMap(({result},i)=>{
  if(!result.value||!total)return [];
  const start=at;at+=result.value/total*360;
  return [colors[i]+' '+start+'deg '+at+'deg'];
 });
 const active=config===DEPT_CONFIGURATION.testing?groups.slice(0,5).reduce((n,o)=>n+(o.result.value||0),0):groups.at(-1)?.result.value||0;
 const visual=config.kind==='ring'?
  '<div class="dept-ring" style="--segments:'+(stops.length?'conic-gradient('+stops.join(',')+')':'#e4ece9')+'"><b>'+(total||'—')+'</b></div>':
  config.kind==='gauge'?'<div class="dept-gauge" style="--percent:'+(total?Math.round(active/total*100):0)+'%"><span></span><b>'+(total?Math.round(active/total*100)+'%':'—')+'</b></div>':'';
 return '<div class="dept-composition '+config.kind+'">'+visual+'<div class="dept-buckets">'+groups.map(({group,result},i)=>
  btn('dept-bucket:'+i,'<i style="background:'+colors[i]+'"></i><span>'+h(group.label)+'</span>'+
   (config.kind==='bar'||config.kind==='funnel'?'<em><b style="width:'+Math.max(0,(result.value||0)/max*100)+'%"></b></em>':'')+
   '<strong>'+h(departmentFormat(group,result))+'</strong>','','dept-bucket')).join('')+'</div></div>';
}

function departmentBoard(){
 const role=currentRole(),dept=departmentOf(role.department),config=DEPT_CONFIGURATION[dept.id],range=departmentRange();
 const upgraded=departmentPresentation(), premium=currentTier().immersive;
 const accent='#035E52';
 const period=departmentPeriods.get(departmentPeriodKey())||'month';
 return '<section class="dept-screen '+(upgraded?'dept-animated':'')+'" id="department-screen" style="--dept-accent:'+accent+'">'+
  '<header class="dept-header"><div><span>东莞经续检测 · '+h(currentTier().name)+'</span><h1 tabindex="-1">主管看板 · '+h(dept.name)+'</h1></div>'+
  '<div class="dept-tools"><div class="dept-period"><span id="dept-period-label">统计期间</span><select id="dept-period" aria-labelledby="dept-period-label">'+Object.entries(DEPT_PERIODS).map(([id,label])=>
   '<option value="'+id+'" '+(period===id?'selected':'')+'>'+label+'</option>').join('')+'</select>'+
   '<div class="period26" hidden><button type="button" id="dept-period-trigger" class="btn" aria-expanded="false" aria-controls="dept-period-choices" aria-label="统计期间 · '+h(DEPT_PERIODS[period])+'">'+h(DEPT_PERIODS[period])+icon('chevron-down',15)+'</button>'+
   '<div id="dept-period-choices" class="period-choices26 period-menu27" role="group" aria-label="统计期间" hidden><p class="period-heading27">统计期间</p><div class="period-options27"><i aria-hidden="true" class="period-highlight26"></i>'+periodOptions27.filter(option=>option.id!=='custom').map(option=>periodRow27(option,option.id===period)).join('')+'</div>'+'</div></div></div>'+
   (upgraded?btn('directory','部门通讯录','contact-round','btn small')+btn('dept-full','早会全屏','maximize','btn primary small'):'')+'</div></header>'+
  '<div class="dept-kpis dept-kpis26">'+config.metrics.map((group,i)=>departmentButton(group,departmentStat(group,range),'dept-metric:'+i,'kpi')).join('')+'<div id="dept-metric-hint" role="tooltip" hidden></div></div>'+
  '<div class="dept-charts"><section class="dept-panel"><header><h2>'+h(config.primary)+'</h2><span>'+h(config.series.length?range.label:'当前在岗')+'</span></header>'+departmentTrend(config,range)+'</section>'+
  '<section class="dept-panel"><header><h2>'+h(config.secondary)+'</h2><span>'+h(config.kind==='funnel'?'同批询盘':'')+'</span></header>'+departmentComposition(config,range)+
  (premium?'<div class="dept-preview"><div class="dept-object-view"><canvas id="dept-preview-canvas"></canvas><div class="dept-object-fallback">'+icon(dept.icon,42)+'</div></div>'+btn('dept-object',h(config.object),'layers-3','quiet')+'</div>':'')+'</section></div>'+
  '<section class="dept-alerts"><h2>异常提醒</h2>'+config.alerts.map((group,i)=>departmentButton(group,departmentStat(group,range),'dept-alert:'+i,'alert')).join('')+btn('dept-office','进入办公区','chevron-down','btn primary small dept-office-button')+'</section>'+
  '<footer class="dept-footer">'+(role.id==='sales-lead'?btn('sales-loss','丢单原因','chart-line','quiet')+(premium?btn('customer-prospects','客户价值与商机','radar','quiet'):''):'')+(upgraded&&['quality-lead','audit-lead'].includes(role.id)?btn('version-impact','版本与续证','scan-line','quiet'):'')+btn('dept-workload','人员工作量','users-round','quiet')+
   (premium?btn('dept-object',h(config.object),'layers-3','quiet')+btn('dept-history','历史回放','history','quiet')+btn('dept-ai','部门智能助手','sparkles','quiet'):'')+
   '</footer></section>';
}

function departmentPeriodChange(value){
 if(!isManager()||!Object.hasOwn(DEPT_PERIODS,value))return;
 departmentPeriods.set(departmentPeriodKey(),value);
 departmentHistoryMonth='';
 renderMain();($('#dept-period-trigger')||$('#dept-period'))?.focus({preventScroll:true});
}
function departmentJump(target){
 if(!isManager())return;
 const section=$('#'+target);
 section?.scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth',block:'start'});
 section?.querySelector('h1,h2')?.focus({preventScroll:true});
}

function departmentDrill(type,index,point){
 if(!isManager())return;
 const config=DEPT_CONFIGURATION[currentRole().department];
 const set={metric:config.metrics,bucket:config.breakdown,alert:config.alerts,series:config.series};
 if(!Object.hasOwn(set,type)||!set[type][Number(index)])return;
 const group=set[type][Number(index)];
 const currentRange=departmentRange();
 const seriesRange=point!==undefined?departmentMonthSlices(currentRange)[Number(point)]:null;
 const result=departmentStat(group,seriesRange||currentRange);
 const entries=result.rows.map(row=>({module:group.module,row}));
 boardSheet('board-dept-drill',h(group.label),moduleOf(group.module).icon,
  '<p class="drawer-note">'+h(departmentFormat(group,result))+(group.date?' · '+h(seriesRange?seriesRange.start+' 至 '+seriesRange.end:currentRange.label):' · 当前状态')+'</p>'+
  departmentResultRows(entries)+(departmentPresentation()?departmentDutyLinks(group.module):''));
}

function departmentDutyLinks(module){
 const special={jobs:'dispatch',projects:'dispatch',labreports:'review',certs:'certification',receivables:'settlement'};
 const target=roleAllows(special[module]||'')?special[module]:module;
 return roleAllows(target)?btn('nav:'+target,'打开'+(FLOW_PAGES[target]?.name||moduleOf(module).name),'arrow-up-right','btn'):'';
}

function departmentResultRows(entries){
 if(!entries.length)return blankStage('folders','暂无对应记录','业务录入后会在此汇总。');
 const canContact=departmentPresentation();
 const people=canContact?contactScope():[];
 return entries.map(({module,row})=>{
  const possible=canContact?rowContacts(module,row,people):[];
  const contact=possible.length?possible.map(person=>btn('staff-card:'+person.id,h(staffLabel(person)),'phone','quiet')).join(''):
   (canContact&&row.owner?'<small>未关联本部门在岗员工</small>':'');
  const targets={jobs:'dispatch',projects:'dispatch',labreports:'review',certs:'certification',receivables:'settlement'};
  const dest=targets[module],projectId=module==='projects'?row.id:row.project||row._case;
  const shortcut=canContact&&dest&&projectId&&roleAllows(dest)&&workflowCase(projectId)?
   btn('flow-nav:'+dest+':'+projectId,h(FLOW_PAGES[dest].name),'arrow-up-right','quiet'):'';
  return '<div class="dept-result">'+recordRow(module,row)+((contact||shortcut)?'<div class="dept-result-people">'+contact+shortcut+'</div>':'')+'</div>';
 }).join('');
}

function departmentWorkload(){
 if(!isManager())return;
 const rows=currentRole().ledgers.flatMap(module=>departmentRows(module)
  .filter(row=>deptOpen(row)&&row.status!=='有效'&&row.status!=='在岗').map(row=>({module,row})));
 const groups=new Map();
 for(const entry of rows){
  const key=entry.row._ownerStaff||entry.row.owner||assignedRole(entry.module,entry.row)?.name||'未分派';
  const person=departmentPresentation()?contactScope().find(item=>item.id===key):null;
  if(!groups.has(key))groups.set(key,{label:person?.title||entry.row.owner||resolvedDepartmentRole(entry),rows:[],person});
  groups.get(key).rows.push(entry);
 }
 const people=[...groups.values()].sort((a,b)=>b.rows.length-a.rows.length);
 const content=people.map(({label,rows,person},i)=>'<details class="dept-person-work"><summary>'+
  h(label)+' · '+rows.length+' 项 · 逾期 '+rows.filter(entry=>deptOverdue(entry.row)).length+'</summary>'+
  (person?btn('staff-card:'+person.id,'联系员工','phone','quiet'):'')+departmentResultRows(rows)+'</details>').join('');
 boardSheet('board-dept-workload','部门人员工作量','users-round',content||blankStage('users-round','暂无人员待办','登记责任人和任务后显示。'));
}
function resolvedDepartmentRole(entry){return assignedRole(entry.module,entry.row)?.name||'未分派';}
function departmentPosition(index){
 if(!isManager()||currentRole().department!=='administration')return;
 const rows=departmentRows('staff').filter(row=>row.status==='在岗');
 const name=[...new Set(rows.map(row=>row.position||'未登记岗位'))][Number(index)];
 if(name)boardSheet('board-dept-position',h(name),'users-round',departmentResultRows(rows.filter(row=>(row.position||'未登记岗位')===name).map(row=>({module:'staff',row}))));
}
function departmentFullscreen(){
 if(!departmentPresentation())return;
 toggleBoardFullscreen($('#main'),'dept-only');
}
function departmentBoardSetup(){
 mountDepartmentPeriod26();mountDepartmentHints26();mountDepartmentTrend26();
 const canvas=$('#dept-preview-canvas');
 if(canvas&&currentTier().immersive){
  const config=DEPT_CONFIGURATION[currentRole().department];
  JXVisual.mountDepartment(canvas,currentRole().department,config.color,reduceMotion.matches,true);
 }
 if(departmentPresentation()&&!reduceMotion.matches){
  for(const value of $$('.dept-kpi strong')){
   const number=Number(value.textContent.replace(/[^\d.-]/g,''));
   if(!Number.isFinite(number)||number<=0)continue;
   const end=value.textContent,format=new Intl.NumberFormat('zh-CN');
   const prefix=end.startsWith('¥')?'¥':'',suffix=end.endsWith('%')?'%':'';
   const start=performance.now();
   const animate=now=>{
    if(!value.isConnected)return;
    const progress=Math.min(1,(now-start)/520);
    value.textContent=progress>=1?end:prefix+format.format(Math.floor(number*(1-(1-progress)**3)))+suffix;
    if(progress<1)requestAnimationFrame(animate);
   };
   requestAnimationFrame(animate);
  }
 }
}
function departmentInsightsService(){
 if(!departmentPresentation()||!currentTier().immersive)return;
 boardSheet('board-dept-ai','部门智能助手','sparkles',['部门简报','异常原因分析','人员调度建议','业务风险预测'].map(label=>
  '<section class="dept-service"><b>'+label+'</b><span>待配置</span></section>').join(''),'当前可查询已登记的部门台账。');
}
function departmentHistory(){
 if(!departmentPresentation()||!currentTier().immersive)return;
 const config=DEPT_CONFIGURATION[currentRole().department];
 const months=archivedMonths((config.history||config.series).flatMap(group=>departmentRows(group.module).flatMap(row=>{
  if(group.cash)return (workflowCase(row._case)?.receipts||[]).map(item=>item.date);
  if(group.payout)return payableHistory(row).map(item=>item.date);
  return [row[group.date]];
 })));
 openHistoryPlayer('部门历史回放',months,(key)=>{
  departmentHistoryMonth=key;
  renderMain();
 },()=>{departmentHistoryMonth='';renderMain();},'按登记日期回放期间指标。状态图和风险保持当前台账口径。');
}

function departmentObject(){
 if(!departmentPresentation()||!currentTier().immersive)return;
 const dept=currentRole().department,config=DEPT_CONFIGURATION[dept],range=departmentRange();
 const links=config.breakdown.map((group,i)=>departmentButton(group,departmentStat(group,range),'dept-bucket:'+i,'alert')).join('');
 const related={
  testing:[['equipment','设备状态'],['jobs','检测工单']],
  assurance:[['samples','样品追溯'],['quality','质量整改']],
  accounting:[['receivables','应收与收款'],['costs','项目成本']],
  administration:[['staff','人员档案'],['progress','新人培训']]
 }[dept]||[];
 boardSheet('board-dept-object',h(config.object),'layers-3','<div class="dept-object-view" aria-label="'+h(config.object)+'"><canvas id="dept-object-canvas"></canvas><div class="dept-object-fallback">'+icon(departmentOf(dept).icon,74)+'</div></div>'+
  '<div class="dept-object-actions">'+links+related.map(([module,label])=>btn('dept-related:'+module,h(label),'arrow-up-right','btn small')).join('')+'</div>');
 if(typeof JXVisual!=='undefined')JXVisual.mountDepartment($('#dept-object-canvas'),dept,config.color,reduceMotion.matches);
}
function departmentRelated(module){
 if(!isManager()||!roleAllows(module)||!moduleOf(module))return;
 boardSheet('board-dept-related',h(moduleOf(module).name),moduleOf(module).icon,departmentResultRows(departmentRows(module).map(row=>({module,row})))+departmentDutyLinks(module));
}
