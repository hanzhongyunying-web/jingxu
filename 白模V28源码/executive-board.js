const EXECUTIVE_JOB_GROUPS=[
 {name:'待派工',key:'unassigned',states:['待派工'],color:'#91a9a2'},
 {name:'待执行',key:'queued',states:['待执行'],color:'#6f9db7'},
 {name:'检测中',key:'running',states:['测试中'],color:'#1b9672'},
 {name:'暂停 / 复测',key:'retest',states:['暂停','待复测'],color:'#c38b45'},
 {name:'已完成',key:'finished',states:['完成'],color:'#a7d8c2'}
];

const BOARD_MARKETS=[
 {id:'china',name:'中国大陆',aliases:/中国|国内|内销|china|cn$/i},
 {id:'eastasia',name:'东亚',aliases:/东亚|日本|韩国|香港|臺灣|台湾|澳门|japan|korea|hong kong|taiwan|\bjp\b|\bkr\b/i},
 {id:'southeast',name:'东南亚',aliases:/东南亚|泰国|越南|新加坡|马来|印尼|印度尼西亚|菲律宾|缅甸|东盟|asean|southeast asia|thailand|vietnam|singapore|malaysia|indonesia|philippines/i},
 {id:'southasia',name:'南亚',aliases:/南亚|印度|巴基斯坦|孟加拉|south asia|india|pakistan|bangladesh/i},
 {id:'europe',name:'欧洲',aliases:/欧盟|欧洲|欧规|英国|英规|法国|德国|意大利|西班牙|荷兰|瑞典|俄罗斯|europe|united kingdom|germany|france|italy|spain|\beu\b|\buk\b/i},
 {id:'northamerica',name:'北美',aliases:/北美|美国|美规|加拿大|墨西哥|north america|united states|canada|mexico|\bus\b|\busa\b/i},
 {id:'southamerica',name:'南美',aliases:/南美|巴西|智利|阿根廷|秘鲁|哥伦比亚|south america|brazil|chile|argentina/i},
 {id:'middleeast',name:'中东',aliases:/中东|海湾|沙特|阿联酋|迪拜|卡塔尔|伊朗|以色列|middle east|saudi|dubai|\buae\b|\bgcc\b/i},
 {id:'africa',name:'非洲',aliases:/非洲|南非|埃及|肯尼亚|尼日利亚|africa|egypt|kenya|nigeria/i},
 {id:'oceania',name:'大洋洲',aliases:/大洋洲|澳新|澳洲|澳大利亚|新西兰|oceania|australia|new zealand|\bau\b|\bnz\b/i}
];

const BOARD_DEPARTMENT_METRICS={
 business:['inquiries','awaiting','待跟进询盘'],
 testing:['jobs','unassigned','待派工工单'],
 certification:['certs','preissue','待制证与签发'],
 assurance:['quality','quality','待处理质量事项'],
 accounting:['receivables','balance','待回款事项'],
 administration:['approvals','pending','待审批事项']
};

function executiveFilter(module,key) {
 if(module==='projects'&&key?.startsWith('flow-'))return row=>workflowCase(row.id)?.stage===key.slice(5);
 const group=module==='jobs'&&EXECUTIVE_JOB_GROUPS.find(item=>item.key===key);
 if(group)return row=>group.states.includes(row.status);
 return {
  signed:row=>row.status==='已签约',
  receipts:row=>row.status!=='已取消',
  balance:row=>row.status!=='已取消'&&boardBalance(row)>0,
  debt:row=>row.status!=='已取消'&&boardBalance(row)>0&&remaining(boardEffectiveDue(row))<0,
  accounted:row=>row.status==='已核算',
  testing:row=>['检测中','暂停','待复核'].includes(row.status),
  delivered:row=>row.status==='已完成',
  overdue:row=>!dueStates.has(row.status)&&remaining(row.due)<0,
  quoted:row=>['已确认','已结案'].includes(row.status),
  awaiting:row=>['待跟进','已报价待跟进','待签核'].includes(row.status),
  received:row=>['已入库','已领用','检测中','已留样','已退回','已处置'].includes(row.status),
  issued:row=>Boolean(row.issued)&&['有效','续证中','已过期'].includes(row.status),
  expiry:row=>{
   const days=remaining(row.due);
   return ['有效','续证中','已过期'].includes(row.status)&&days!==null&&days<=Number(row.window||30);
  },
  preissue:row=>['待制证','待复核','待签发'].includes(row.status),
  pending:row=>row.status==='待审批',
  quality:row=>row.status!=='已结案'
 }[key]||(()=>true);
}

function executiveRead(module,filter) {
 return executiveRows(module).filter(executiveFilter(module,filter));
}

function boardBalance(row) {
 return Math.max(0,Math.round(Number(row.amount||0)*100)-Math.round(Number(row.paid||0)*100))/100;
}

function boardSum(rows,value) {
 return rows.reduce((total,row)=>total+Math.round(Number(value(row)||0)*100),0)/100;
}

function boardMetric(label,module,key,ico,display,caption,trend='') {
 return btn('board-drill:'+module+':'+key,
  `<span class="board-metric-top">${icon(ico,18)}<span>${label}</span>${icon('arrow-up-right',14)}</span>
  <strong>${display}</strong><small>${caption}</small>`,'','board-metric',trend?'title="'+h(trend)+'"':'');
}

function boardDepartmentTiles() {
 return DEPARTMENTS.map(dept=>{
  const [module,key,label]=BOARD_DEPARTMENT_METRICS[dept.id];
  const rows=repository.list(module).filter(row=>boardTeamMatch(module,row,dept.id));
  const display=boardFilter.department&&boardFilter.department!==dept.id?'—':
   rows.length?rows.filter(executiveFilter(module,key)).length:'—';
  return btn('board-team:'+dept.id,
   `<span class="board-dept-icon">${icon(dept.icon,17)}</span><span><b>${dept.name}</b><small>${label}</small></span><strong>${display}</strong>`,
   '','board-dept'+(boardFilter.department===dept.id?' board-dept-selected':''));
 }).join('');
}

function boardFlowStrip() {
 const steps=[
  ['询盘','inquiries','','inbox'],['报价','quotes','quoted','calculator'],
  ['签约','orders','signed','briefcase-business'],['送样','samples','received','package'],
  ['检测','jobs','','flask-conical'],['发证','certs','issued','award'],
  ['结案','projects','delivered','check']
 ];
 return `<section class="board-pane board-process">
  <div class="board-pane-title"><h2>业务全流程</h2>${btn('board-drill:inquiries:','转化明细','arrow-up-right','quiet')}</div>
  <div class="board-flow">${steps.map(([name,module,key,ico])=>{
   const rows=key==='delivered'?boardScope(module).filter(row=>boardDateMatch(boardDeliveredDate(row))):executiveRows(module);
   const count=rows.filter(executiveFilter(module,key)).length;
   return btn('board-drill:'+module+':'+key,`<span class="board-flow-icon">${icon(ico,16)}</span>
    <span>${name}</span><strong>${rows.length?count:'—'}</strong>`,'','board-step');
  }).join('')}</div></section>`;
}

function boardTrend(orders,costs,overview=false) {
 const monthIndex=date=>Number(date.slice(0,4))*12+Number(date.slice(5,7))-1;
 const today=new Date();
 const current=today.getFullYear()*12+today.getMonth();
 const first=boardFilter.start?monthIndex(boardFilter.start):null;
 const end=boardFilter.end?monthIndex(boardFilter.end):Math.max(current,first??current);
 const start=overview?end-5:first??(end-5);
 const step=Math.max(1,Math.ceil((end-start+1)/6));
 const bins=Array.from({length:Math.max(1,Math.ceil((end-start+1)/step))},(_,index)=>({month:start+index*step,sign:0,cost:0}));
 const series=[
  {key:'sign',title:'签约额',rows:orders,date:'signedAt'},
  {key:'cost',title:'入账成本',rows:costs,date:'date'}
 ].map(series=>{
  let recorded=false;
  for(const row of series.rows){
   if(!row[series.date]||(boardFilter.end&&row[series.date]>boardFilter.end))continue;
   const index=Math.floor((monthIndex(row[series.date])-start)/step);
   if(!bins[index])continue;
   recorded=true;
   bins[index][series.key]+=Math.round(Number(row.amount||0)*100);
  }
  return {...series,recorded};
 });
 const active=series.filter(item=>item.recorded);
 const max=Math.max(1,...bins.flatMap(bin=>[bin.sign,bin.cost]));
 const min=Math.min(0,...bins.flatMap(bin=>[bin.sign,bin.cost]));
 const x=index=>bins.length===1?128:22+212*index/(bins.length-1);
 const y=value=>78-62*(value-min)/(max-min);
 const label=month=>Math.floor(month/12)+'年'+(month%12+1)+'月';
 const shortMonth=month=>(month%12+1)+'月';
 return `<section class="board-pane board-trend">
  <div class="board-pane-title"><h2>经营趋势</h2><span>${!overview&&(boardFilter.start||boardFilter.end)?'所选期间':'近六月'}</span></div>
  <div class="board-chart">${!active.length?'<span class="board-chart-empty">暂无带日期的签约或成本记录</span>':''}
  <svg viewBox="0 0 256 104" role="img" aria-label="签约金额和入账成本走势">
  <defs><linearGradient id="board-trend-fill" x2="0" y2="1"><stop stop-color="#65c8a4" stop-opacity=".35"/><stop offset="1" stop-color="#65c8a4" stop-opacity=".04"/></linearGradient></defs>
  <path class="board-chart-grid" d="M12 16H246M12 37H246M12 57H246M12 78H246"/>
  ${active.map(({key,title})=>{
   const points=bins.map((bin,index)=>[x(index),y(bin[key])]);
   return `${key==='sign'&&points.length>1?`<polygon class="board-chart-fill" points="${points[0][0]},${y(0)} ${points.map(p=>p.join(',')).join(' ')} ${points.at(-1)[0]},${y(0)}"/>`:''}
    <polyline class="board-chart-line ${key}" points="${points.map(p=>p.join(',')).join(' ')}"/>
    ${points.map(([px,py],i)=>`<circle class="board-chart-point ${key}" cx="${px}" cy="${py}" r="3">
     <title>${label(bins[i].month)}${step>1?'起':''} · ${title} ${cny(bins[i][key]/100)}</title></circle>`).join('')}`;
  }).join('')}
  ${bins.map((bin,index)=>`<text x="${x(index)}" y="97">${shortMonth(bin.month)}</text>`).join('')}</svg></div>
  <div class="board-chart-legend"><span><i></i>签约额</span><span><i></i>入账成本</span></div>
 </section>`;
}

function boardConversion() {
 const inquiries=executiveRows('inquiries');
 const ids=new Set(inquiries.map(row=>row.id));
 const quotes=repository.list('quotes').filter(row=>ids.has(row.inquiry)&&executiveFilter('quotes','quoted')(row));
 const inquiryByQuote=new Map(quotes.map(row=>[row.id,row.inquiry]));
 const quoted=new Set(inquiryByQuote.values()).size;
 const won=new Set(repository.list('orders').filter(row=>row.status==='已签约')
  .map(row=>inquiryByQuote.get(row.quote)).filter(Boolean)).size;
 const values=[['询盘',inquiries.length],['已确认报价',quoted],['已签约',won]];
 const rate=inquiries.length?Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1}).format(won/inquiries.length):'—';
 return `<section class="board-pane board-conversion">
  <div class="board-pane-title"><h2>询盘转化</h2><span title="按询盘去重，追踪关联报价及订单">同批询盘</span></div>
  <div class="board-funnel">${values.map(([label,count],i)=>`<div>
   <span>${label}</span><i style="--shape:${100-i*16}%;--share:${inquiries.length?count/inquiries.length*100:0}%"><em></em></i><strong>${inquiries.length?count:'—'}</strong>
  </div>`).join('')}</div><div class="board-rate">签约转化率 <strong>${rate}</strong></div>
 </section>`;
}

function boardMarketFor(value) {
 return BOARD_MARKETS.find(market=>market.aliases.test(value))?.id||'other';
}

function executiveLabGauge(jobs) {
 let start=0;
 const groups=EXECUTIVE_JOB_GROUPS.map(group=>({...group,count:jobs.filter(row=>group.states.includes(row.status)).length}));
 const total=jobs.length;
 const segments=groups.filter(group=>group.count).map(group=>{
  const end=start+group.count/total*100;
  const band=group.color+' '+start.toFixed(3)+'% '+end.toFixed(3)+'%';
  start=end;
  return band;
 });
 const ringStyle=segments.length?` style="--board-ring:conic-gradient(${segments.join(',')})"`:'';
 return `<section class="board-pane board-lab">
  <div class="board-pane-title"><h2>实验室负荷</h2>${btn('board-drill:jobs:','工单','arrow-up-right','quiet')}</div>
  <div class="board-lab-body"><div class="board-ring"${ringStyle}><div><strong>${total||'—'}</strong><span>检测工单</span></div></div>
  <div class="board-legend">${groups.map(group=>btn('board-drill:jobs:'+group.key,
   `<i style="--group-color:${group.color}"></i><span>${group.name}</span><b>${total?group.count:'—'}</b>`,'','board-legend-item')).join('')}</div></div>
 </section>`;
}

const BOARD_RISK_ITEMS=[
 ['交付逾期','projects','overdue','alarm-clock'],
 ['回款逾期','receivables','debt','wallet'],
 ['证书临期及过期','certs','expiry','award'],
 ['未结案质量事项','quality','quality','shield-check']
];

function boardRisks(){
 const risks=BOARD_RISK_ITEMS.map(([label,module,key,ico])=>{
  const rows=boardScope(module);
  const matched=rows.filter(executiveFilter(module,key));
  const count=matched.length;
  const overdue=key==="overdue"||key==="debt"||(key==="expiry"&&matched.some(row=>remaining(row.due)<0));
  const severity=overdue?" is-overdue":" is-pending";
  return btn('board-drill:'+module+':'+key,'<span class="board-risk-icon">'+icon(ico,17)+'</span><b>'+label+'</b><strong>'+
   (rows.length?count:'—')+'</strong>','','board-risk-item'+(count?' has-risk'+severity:''));
 });
 const backlog=boardBacklogs();
 const count=new Set(backlog.flatMap(item=>item.rows.map(row=>row.id))).size;
 const overdueReviews=signoffQueue('late');
 risks.push(btn('board-backlog','<span class="board-risk-icon">'+icon('workflow',17)+'</span><b>'+(currentTier().risks?'跨部门积压':'部门积压')+'</b><strong>'+
  (repository.list('projects').length?count:'—')+'</strong>','','board-risk-item'+(count?' has-risk is-pending':'')));
 if(overdueReviews.length)risks.push(btn('board-signoff-late','<span class="board-risk-icon">'+icon('workflow',17)+'</span><b>会签超时</b><strong>'+overdueReviews.length+'</strong>','','board-risk-item has-risk is-overdue'));
 return '<section class="board-pane board-risks"><div class="board-pane-title"><h2>经营风险</h2><span>当前状态</span></div><div class="board-risk-grid">'+risks.join('')+'</div></section>';
}

function executiveView() {
 const orders=executiveRead('orders','signed');
 const cash=boardCash();
 const costs=executiveRead('costs','accounted');
 const projects=boardScope('projects');
 const amount=(rows,key)=>rows.length?cny(boardSum(rows,row=>row[key])):'—';
 const paid=boardPeriod==='all'?amount(cash.rows,'paid'):cash.dated.length?cny(cash.total):'—';
 const paidLabel=boardPeriod==='all'?'台账累计已收':cash.undated.length?'部分到账无日期 · 见明细':'按实际到账日';
 return '<section class="executive-screen">'+
  '<header class="board-hero"><div class="board-heading">'+navigationButton27(true)+
  '<div><div class="board-kicker">'+(scenarioContext()?logo:workspaceIdentityButton(true))+sourceLayerReturn()+'</div><h1 tabindex="-1">'+(currentTier().risks?'企业智能经营大屏':'企业经营大屏')+'</h1></div></div>'+
  '<div class="board-header-actions">'+demoBadge27()+themeButton27()+importButton28('',true)+btn('board-filters',h(boardFilterLabel()),'list-filter','btn small')+
  btn('search','<span>搜索</span>','search','btn small','title="全局搜索  Ctrl+K" aria-label="搜索"')+
  btn('directory','通讯录','contact-round','btn small board-directory-button')+
  btn('board-full',document.fullscreenElement?'退出全屏':'全屏看板','maximize','btn primary small')+'</div></header>'+
  '<div class="board-grid"><section class="board-pane board-overview"><div class="board-pane-title"><h2>经营概览</h2></div><div class="board-metrics">'+
  boardMetric('签约金额','orders','signed','briefcase-business',amount(orders,'amount'),'按签约日',boardMetricRecent('orders','signed','signedAt'))+
  boardMetric('实际回款','receivables','receipts','wallet',paid,paidLabel)+
  boardMetric('应收余额','receivables','balance','arrow-down-to-line',cash.rows.length?cny(boardSum(cash.rows,boardBalance)):'—','当前未收款')+
  boardMetric('项目成本','costs','accounted','coins',amount(costs,'amount'),'按入账日',boardMetricRecent('costs','accounted','date'))+
  boardMetric('在检项目','projects','testing','flask-conical',projects.length?projects.filter(executiveFilter('projects','testing')).length:'—','检测中、暂停和待复核')+
  '</div></section>'+boardMap()+boardRisks()+'</div>'+boardFlowStrip()+
  '<footer class="board-shortcuts">'+btn('board-departments','部门运行','building-2','quiet')+
  btn('board-analysis','经营分析','chart-no-axes-combined','quiet')+btn('nav:project-view','项目全景','folders','quiet')+
  btn('assistant','AI 经营助手','sparkles','quiet')+(currentTier().risks?btn('forecast','经营计划与预测','radar','quiet'):'')+'</footer></section>';
}
