const $=(query,root=document)=>root.querySelector(query);
const $$=(query,root=document)=>Array.from(root.querySelectorAll(query));
const h=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const extraIcons={'more-horizontal':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'};
const icon=(key,size=20)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]||extraIcons[key]||ICONS['circle-dot']}</svg>`;
const btn=(action,label,ico='',cls='btn',extra='')=>`<button type="button" class="${cls}" data-action="${h(action)}" ${extra}>${ico?icon(ico,17):''}${label}</button>`;
const pill=(label,color='neutral')=>`<span class="pill ${color}">${h(label)}</span>`;
const cny=value=>'¥'+Number(value||0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const fullDate=ts=>new Date(ts).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
let page='home',openGroups=new Set(),drawerView='',visibleItems=[],query='',statusFilter='',metricFilter=null,sortOrder='recent',drawerData={},closingTimer,toastTimer,lastFocus,mainPage=1,marketSelected='',laneFilter='';
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const jxMotionKey='jingxu.motion.v28';
let motionSetting='full';
try{const pref=localStorage.getItem(jxMotionKey);if(['full','daily','reduce'].includes(pref))motionSetting=pref;}catch{}
const reduceMotion = {get matches(){return systemMotion.matches || motionSetting==='reduce'},addEventListener:(type,fn)=>systemMotion.addEventListener(type,fn)};
const motionLevel=()=>reduceMotion.matches?'reduce':motionSetting;
document.documentElement.dataset.motion=motionLevel();
const route = ()=>SPECIAL[page]||FLOW_PAGES[page]||moduleOf(page)||routeGroup(page)||SPECIAL.home;
const moduleURL=id=> 'nav:'+id;
const memberName=()=>currentRole()?.name || '';
function typeState(record){
 if(dueStates.has(record.status)||['已签约','在岗','可用','有效','已确认','已立项','可合作','可学习'].includes(record.status))return 'green';
 if(['退回','暂停','停机','已过期'].includes(record.status))return 'red';
 if(record.status.startsWith('待')||record.status==='草稿')return 'amber';
 return 'indigo';
}
function sidebar(){
 const tier=currentTier();
 const visibleGroups=GROUPS.filter(group=>roleAllows(groupRoute(group.id)));
 function sidebarButton(id,obj,cls=''){return btn(moduleURL(id),`<span>${obj.name}</span>`,obj.icon,`nav-item ${cls} ${page===id?'active':''}`,page===id?'aria-current="page"':'');}
 $('#sidebar').innerHTML=`<div class="side-top"><button type="button" class="brand" data-action="nav:home" aria-label="经续检测工作台" title="经续检测工作台">${logo}<span><b>经续检测</b><small>JINGXU TESTING</small></span></button>${btn('nav-close','','x','iconbtn nav-close27','aria-label="关闭导航"')}</div>
 <div class="side-scroll"><nav>
 <div class="nav-title">工作空间</div>${[isExecutive()?'executive':isManager()?'supervisor':'home',...Object.keys(FLOW_PAGES),'insights','markets','handoffs','risks','office','worklogs'].filter(roleAllows).map(id=>{
  const item=SPECIAL[id]||FLOW_PAGES[id]||moduleOf(id);
  return sidebarButton(id,item);
 }).join('')}
 <div class="nav-title">业务模块</div>
 ${visibleGroups.map(group=>{const open=openGroups.has(group.id),mod=moduleOf(page);return `<div class="sidegroup">
 <button type="button" class="nav-item group-nav ${page===groupRoute(group.id)||mod?.group===group.id?'in-group':''}" data-action="group:${group.id}" aria-expanded="${open}">${icon(group.icon,18)}<span>${group.name}</span>${icon(open?'chevron-down':'chevron-right',14)}</button>
 ${open?`<div class="subnav">${sidebarButton(groupRoute(group.id),{name:'模块概览',icon:'layout-grid'},'sub')}${MODULES.filter(mod=>mod.group===group.id && roleAllows(mod.id)).map(mod=>sidebarButton(mod.id,mod,'sub')).join('')}</div>`:''}</div>`}).join('')}
 ${isExecutive()?btn('quick-create','<span>新建业务记录</span>','plus','nav-item'):''}<div class="nav-title">平台管理</div>${sidebarButton('settings',SPECIAL.settings)}${motionButton25(true)}
 </nav></div>
 <div class="side-bottom"><button type="button" data-action="identity" class="identity"><span class="avatar">${h(memberName().slice(0,1))}</span><span><b>${h(memberName())}</b><small>${tier.name} · 切换</small></span>${icon('chevrons-up-down',16)}</button></div>`;
 sidebarTitles27();
}
function topbar(){
 const group=groupOf(moduleOf(page)?.group);
 $('#topbar').innerHTML=`${navigationButton27(true)}${navigationButton27()}
 ${scenarioContext()?'':workspaceIdentityButton()} <div class="crumb">${sourceLayerReturn()}${group?`<button type="button" data-action="nav:${groupRoute(group.id)}">${group.name}</button>${icon('chevron-right',14)}`:''}<b>${route().name}</b></div>
 <div class="toolbar">${demoBadge27()}${themeButton27()}${importButton28('',true)}${btn('search',`<span>搜索功能和记录</span><kbd>Ctrl K</kbd>`,'search','top-search','aria-label="全局搜索"')}
 ${isExecutive()?btn('directory','通讯录','contact-round','btn board-directory-button'):''}
 ${btn('quick-create','','plus','iconbtn','aria-label="快捷新建" title="快捷新建"')}
 ${btn('messages','','bell','iconbtn','aria-label="消息中心" title="消息中心"')}
 ${btn('assistant','<span>AI 助手</span>','sparkles','btn ai-btn','aria-label="AI 助手"')}</div>`;
}
function setMenu(open) {
 const wasOpen=document.body.classList.contains('menu-open');
 const shouldRestore=wasOpen&&!open&&$('#sidebar').contains(document.activeElement);
 document.body.classList.toggle('menu-open',open);
 $('#scrim').hidden=!open;
 const toggles=$$('button[data-action="menu"]:not(.scrim)');
 for(const button of toggles)button.setAttribute('aria-expanded',String(open));
 if(open)requestAnimationFrame(()=>{
  if(document.body.classList.contains('menu-open'))$('#sidebar .nav-close27')?.focus({preventScroll:true});
 });
 if(shouldRestore)toggles.find(button=>button.getClientRects().length)?.focus({preventScroll:true});
}
function go(id,view=null,options={}) {
 if(!roleAllows(id))id='home';
 if(id==='home')id=workspaceHomePage();
 if(scenarioContext()){
  sceneManual();showWorkspacePage(id,view);window.scrollTo(0,0);focusWorkHeading();return;
 }
 if(!options.forgetSource)rememberWorkspaceView();
 const fromLayer=currentDrawerFrame();
 const saved=workTabState(id);
 const next=view?{...(saved||{}),...view,scroll:view.scroll||0}:saved;
 if(page!==id || view || fromLayer){
  const tier=currentTier(),role=currentRole();
  const focus=()=>options.focusTab?$('.work-tab.is-current')?.focus({preventScroll:true}):focusWorkHeading();
  const change=()=>{
   if(currentTier()!==tier||currentRole()!==role)return;
   setPortalRoute(['work',tier.id,role.id,id],next,{fromLayer});
   focus();
  };
  if(options.native&&!fromLayer&&startWorkTransition(id,change))return;
  change();
 }
 if(options.focusTab) $('.work-tab.is-current')?.focus({preventScroll:true});
 else focusWorkHeading();
}
function showWorkspacePage(id,state=null) {
 page=id==='home'?(isExecutive()?'executive':isManager()?'supervisor':'home'):id;
 query=state?.query||'';statusFilter=state?.statusFilter||'';metricFilter=state?.metricFilter||null;
 sortOrder=state?.sortOrder||'recent';mainPage=state?.mainPage||1;laneFilter=state?.laneFilter||'';
 selectedFlowId=state?.projectId||'';visibleItems=[];
 if(!scenarioContext()){
  applyWorkspaceView(state);
  selectedJobs.clear();
  for(const id of state?.selectedJobs||[])if(repository.find('jobs',id))selectedJobs.add(id);
  noteWorkTab(page);
 }
 const group=moduleOf(id)?.group||routeGroup(id)?.id;
 if(group&&group!=='insight')openGroups.add(group);
 refreshPage();
 document.title=route().name+' · '+memberName()+' · 经续检测';
}
function refreshPage() { if(inWorkspace()){sidebar(); topbar(); renderMain(); renderWorkTabs();} }
function renderMain(){
 document.documentElement.dataset.tier=currentTier()?.id||'';
 document.documentElement.dataset.work=page;
 const activeFullscreen=document.fullscreenElement=== $('#main');
 if(activeFullscreen&& !['executive','supervisor'].includes(page))document.exitFullscreen().catch(()=>{});
 if(page==='executive'&&boardMapShape==='globe'&&!pendingBoardCamera)pendingBoardCamera=boardMapCameraSnapshot();
 stopBoardMap();
 const def=moduleOf(page);
 let content;
 if(page==='home')content=scenarioContext()?roleHome():personalWorkHome();
 else if(page==='supervisor')content=departmentBoard()+'<section id="department-office"><header class="dept-office-heading"><h2 tabindex="-1">主管办公区</h2>'+btn('dept-top','返回大屏','arrow-up','btn small')+'</header>'+roleHome(true)+'</section>';
 else if(page==='executive')content=executiveView();
 else if(page==='insights')content=insights(false);
 else if(page==='markets')content=marketsPage();
 else if(page==='settings')content=settings();
 else if(page==='office')content=officeWorkspace(selectedOffice);
 else if(page==='handoffs')content=handoffCenter();
 else if(page==='risks')content=riskPage();
 else if(Object.hasOwn(FLOW_PAGES,page))content=flowPage();
 else if(def)content=ledger(def);
 else content=groupPage(routeGroup(page));
 $('#main').innerHTML=content;
 if(page==='executive')boardMapSetup();
 if(page==='supervisor')departmentBoardSetup();
 if(def)paintLedger();
 if(page==='handoffs')taskDirectory();
 mountWork25();
}
function pageHead(title,desc,actions=''){
 return `<div class="page-head"><div><h1 tabindex="-1">${title}</h1>${desc?`<p>${desc}</p>`:''}</div>${actions?`<div class="head-actions">${actions}</div>`:' '}</div>`;
}
function sectionHead(iconKey,title,right=''){
 return `<div class="section-head"><div class="section-title">${icon(iconKey,18)}<h2>${title}</h2></div>${right}</div>`;
}
function moduleTile(def){
 const count=repository.list(def.id).length;
 return `<button class="module-tile detail-tile" data-action="nav:${def.id}" type="button"><div class="module-top"><span class="tileicon ${groupOf(def.group)?.tint||'indigo'}">${icon(def.icon,21)}</span>${icon('arrow-up-right',16)}</div><b>${def.name}</b><small>${def.states.slice(0,4).join(' / ')}${def.states.length>4?' …':''}</small><span class="module-foot">${count} 条记录</span></button>`;
}
function blankStage(key,title,description,actions='',large=false){
 return `<div class="empty ${large?'large':''}"><div class="empty-art"><div class="empty-layer one"></div><div class="empty-layer two">${icon(key,27)}</div><i></i></div>
 <h3>${title}</h3><p>${description}</p>${actions?`<div class="empty-actions">${actions}</div>`:''}</div>`;
}
function stat(label,value,ico,color,pointer,help){
 return `<button type="button" class="stat" data-action="${pointer}"><span class="stat-top"><span class="tileicon ${color}">${icon(ico,19)}</span>${icon('arrow-up-right',15)}</span><span class="stat-value">${value}</span><span class="stat-caption">${label}${help?`<small>${help}</small>`:''}</span></button>`;
}
function reminderPanel(){
 const list=reminders().slice(0,3);
 return `<section class="panel reminder">${sectionHead('bell','到期提醒',btn('alerts','全部提醒','arrow-right','quiet'))}
 ${list.length?`<div class="reminders">${list.map(reminderRow).join('')}</div>`:blankStage('calendar-clock','暂无到期事项','录入证书、项目或任务后，临期事项会显示在这里。')}</section>`;
}
function reminderRow({module,record,days}){
 return `<button type="button" class="list-row" data-action="detail:${module.id}:${h(record.id)}"><span class="tileicon ${days<0?'rose':'amber'}">${icon(module.icon,17)}</span><span class="list-text"><b>${h(record.title)}</b><small>${module.name} · ${h(record.due)}</small></span>${pill(days===0?'今日到期':days<0?'逾期 '+Math.abs(days)+' 天':days+' 天后',days<0?'red':'amber')}</button>`;
}
function groupPage(group){
 if(!group) return roleHome();
 return `${pageHead(group.name,group.short)}<div class="module-grid">${MODULES.filter(mod=>mod.group===group.id && roleAllows(mod.id)).map(moduleTile).join('')}</div>
 ${group.id==='machines'?readingChart():group.id==='geo'?geoSummary():group.id==='stock'?stockPanel():''}`;
}
function secondaryFields(def){
 const contextual={
 jobs:['project','due','equipment'], certs:['number','project','due'],
 projects:['lane','due','client'], labreports:['project','version','due'],
 receivables:['project','amount','paid','due'],quotes:['product','market','due'],
 inquiries:['client','market','due']
 }[def.id];
 if(contextual)return contextual.map(key=>def.fields.find(field=>field.key===key)).filter(Boolean);
 return def.fields.filter(x=>['text','select','link','date','number','signed'].includes(x.type)&&x.key!=='due').slice(0,2);
}
function ledger(def){
 const count=repository.list(def.id).length;
 const note=notesFor[def.id]||`管理${def.name}，维护负责人、状态和关联记录。`;
 const extras=def.id==='worklogs'?btn('report','按记录生成','wand-sparkles','btn'):def.id==='quotes'?btn('search','查找历史报价','search','btn','data-scope="quotes"')+(canWrite('quotes')?btn('quote-wizard','快速报价','calculator','btn primary'):''):
  def.id==='invoices'&&canWrite('invoices')?btn('invoice-request','查看开票申请','receipt'):
  def.id==='watch'&&canWrite('watch')?btn('text-service:watch','记录官网核查','scan-line')+
    (currentTier().handoffs?btn('version-impact','版本对照与影响','arrow-right'):''):
  def.id==='content'&&currentTier().handoffs&&canWrite('content')?btn('geo-batch','多渠道排期','calendar-range'):'';
 const favorite=!scenarioContext()?btn('favorite:'+def.id,getRoleItems(favorites).includes(def.id)?'取消固定':'固定到工作台','star','btn'):'';
 return `${pageHead(def.name,note,favorite+extras+(canWrite(def.id)?importButton28(def.id):'')+(canWrite(def.id)?btn('new:'+def.id,'新建记录','plus','btn primary') : ''))}
 <section class="panel ledger">
 <div class="ledger-bar"><div class="field-search">${icon('search',17)}<input id="ledger-q" aria-label="搜索该台账" placeholder="搜索标题、负责人或字段" value="${h(query)}"></div>
 <select id="ledger-status" class="pick" aria-label="按状态筛选"><option value="">全部状态</option>${def.states.map(s=>`<option ${statusFilter===s?'selected':''}>${s}</option>`).join('')}</select>
 <select id="ledger-sort" class="pick" aria-label="排序"><option value="recent" ${sortOrder==='recent'?'selected':''}>最近更新</option><option value="due" ${sortOrder==='due'?'selected':''}>到期在前</option></select>
 ${currentRole().lanes && ['projects','jobs','labreports'].includes(def.id) ? laneSelector() : ''}
 <div class="ledger-end">${btn('visible-columns:'+def.id,'显示列','sliders-horizontal','btn small')}${canWrite(def.id)?btn('columns:'+def.id,'字段','settings','btn small'):''}${btn('csv:'+def.id,'导出','download','btn small',count?'':'disabled')}</div></div>
 ${metricFilter?`<div class="ledger-metric-filter">${pill(metricFilter.label,'green')}${btn('clear-metric','清除快捷筛选','x','quiet')}</div>`:''}
 <div id="ledger-results"></div></section>${def.id==='readings'?readingChart():''}`;
}
function showField(field,value){
 if(value==null||value==='') return '—';
 if(field.type==='link')return repository.find(field.options,value)?.title||'—';
 return String(value);
}
function paintLedger(){
 const def=moduleOf(page);
 if(!def||!$('#ledger-results'))return;
 const cols=secondaryFields(def).filter(field=>!columnModes.get(viewKey())?.has(field.key)),all=repository.list(page);
 const normalized=query.trim().toLocaleLowerCase();
 const lane=currentRole().lanes && ['projects','jobs','labreports'].includes(page)?laneFilter:'';
 visibleItems=all.filter(row=>(!statusFilter||row.status===statusFilter) &&
  (!metricFilter || metricMatches(metricFilter,row)) && (!lane || recordLane(page,row)===lane) &&
  (!normalized||repository.fields(page).some(field=>showField(field,row[field.key]).toLocaleLowerCase().includes(normalized))));
 if(sortOrder==='due') visibleItems.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const numPages=Math.max(1,Math.ceil(visibleItems.length/15));
 mainPage=Math.min(numPages,mainPage);
 const slice=visibleItems.slice((mainPage-1)*15,mainPage*15);
 const table=`<div class="table-wrap"><table><thead><tr><th>${def.title}</th>${cols.map(field=>`<th>${field.label}</th>`).join('')}<th>负责人</th><th>状态</th><th>更新日期</th><th><span class="sr">操作</span></th></tr></thead><tbody>
 ${slice.map(row=>`<tr><td>${btn('detail:'+def.id+':'+row.id,h(row.title),'','table-title')}</td>${cols.map(field=>`<td>${h(showField(field,row[field.key]))}</td>`).join('')}<td>${h(row.owner||'—')}</td><td>${pill(row.status,typeState(row))}</td><td class="nowrap">${fullDate(row.updated).split(' ')[0]}</td><td>${btn('detail:'+def.id+':'+row.id,'','chevron-right','iconbtn','aria-label="打开记录"')}</td></tr>`).join('')}</tbody></table></div>`;
 const cards=`<div class="ledger-cards">${slice.map(row=>`<article><div>${btn('detail:'+def.id+':'+row.id,h(row.title),'','table-title')}${pill(row.status,typeState(row))}</div>
  <dl>${cols.map(field=>`<div><dt>${h(field.label)}</dt><dd>${h(showField(field,row[field.key]))}</dd></div>`).join('')}
  <div><dt>负责人</dt><dd>${h(row.owner||'—')}</dd></div></dl></article>`).join('')}</div>`;
 const emptyContent=blankStage(def.icon,all.length?'没有符合条件的记录':'还没有'+def.name+'记录',all.length?'可调整搜索词或状态筛选。':canWrite(def.id)?'创建记录后即可编辑、关联或导出。':'相关岗位登记并关联后，记录会在这里显示。',all.length?btn('reset-filters','清空筛选','rotate-ccw','btn'):canWrite(def.id)?btn('new:'+def.id,'新建第一条记录','plus','btn primary'):'',true);
 $('#ledger-results').innerHTML=table+cards+(!slice.length?emptyContent:'')+`<div class="table-foot"><span>${all.length?'当前筛选 '+visibleItems.length+' 条 · 共 '+all.length+' 条':'共 0 条记录'}</span>${numPages>1?`<div class="pagination">${btn('page:-1','','chevron-left','iconbtn',mainPage===1?'aria-label="上一页" disabled':'aria-label="上一页"')}<span>${mainPage} / ${numPages}</span>${btn('page:1','','chevron-right','iconbtn',mainPage===numPages?'aria-label="下一页" disabled':'aria-label="下一页"')}</div>`:''}</div>`;
 const exp=$('[data-action="csv:'+page+'"]');if(exp)exp.disabled=!visibleItems.length;
}
function recordRow(module,record){
 return `<button type="button" class="list-row" data-action="detail:${module.id}:${h(record.id)}"><span class="tileicon ${groupOf(module.group)?.tint||'indigo'}">${icon(module.icon,17)}</span><span class="list-text"><b>${h(record.title)}</b><small>${module.name}${record.owner?' · '+h(record.owner):''}</small></span>${pill(record.status,typeState(record))}</button>`;
}
function activityContent(items){
 return items.length?`<div class="activity-list">${items.map(x=>`<div class="list-row"><span class="tileicon indigo">${icon('history',17)}</span><span class="list-text"><b>${h(x.type)} · ${h(x.title)}</b><small>${h(moduleOf(x.module)?.name||'平台设置')} · ${fullDate(x.at)}</small></span></div>`).join('')}</div>`:blankStage('history','暂无操作记录','新增、更新或删除台账记录后，这里会保留操作痕迹。');
}
function insights(executive){
 const signed=repository.list('orders').filter(x=>x.status==='已签约');
 const revenue=signed.reduce((n,r)=>n+Number(r.amount||0),0);
 const received=totalMoney('receivables','paid'),cost=totalMoney('costs','amount',r=>r.status==='已核算'),entered=allRecords().length;
 const bars=DEPARTMENTS.map(department=>[department.name,allRecords().filter(({module,record})=>assignedRole(module.id,record)?.department===department.id).length]);
 const max=Math.max(1,...bars.map(x=>x[1]));
 const hasCost=repository.list('costs').some(row=>row.status==='已核算');
 const info=executive?'公司经营概览 · '+currentTier().name:'按本岗位可见的订单与财务台账汇总。';
 return `${pageHead(executive?'老板驾驶舱':'经营分析',info,btn('nav:worklogs','工作汇报','file-chart-line','btn'))}
 <div class="stats">${stat('已签订单金额',signed.length?cny(revenue):'—','briefcase-business','indigo','nav:orders')}${stat('已收款',repository.list('receivables').length?cny(received):'—','wallet','teal','nav:receivables')}${stat('已核算成本',hasCost?cny(cost):'—','coins','amber','nav:costs')}${stat('签约额 − 已核算成本',signed.length||hasCost?cny(revenue-cost):'—','chart-line','violet','nav:costs','经营参考差额')}</div>
 <div class="analytics-grid"><section class="panel">${sectionHead('chart-no-axes-combined',executive?'各部门业务记录':'当前可见业务记录')}${entered?`<div class="flat-bars">${bars.map(([name,n])=>`<div><span>${name}</span><i><b style="width:${n/max*100}%"></b></i><strong>${n}</strong></div>`).join('')}</div>`:blankStage('chart-no-axes-combined','暂无可分析数据','录入订单或业务记录后，系统会据实生成指标。')}</section>
 ${executive?`<section class="panel">${sectionHead('earth','目标市场',btn('nav:markets','查看分布','arrow-right','quiet'))}${marketContent()}</section>`:reminderPanel()}</div>
 ${executive?`<div class="home-mid spaced">${handoffPanel(4)}${riskPanel(4)}</div>`:''}`;
}
function marketCounts(){
 const counts=new Map();
 for(const r of repository.list('inquiries'))if(r.market)counts.set(r.market,(counts.get(r.market)||0)+1);
 return Array.from(counts).sort((a,b)=>b[1]-a[1]);
}
function marketContent(){
 const sorted=marketCounts();
 if(!sorted.length)return blankStage('earth','暂无市场数据','在询盘中填写目标市场后，系统会按实际记录分组。');
 const max=sorted[0][1];
 return `<div class="flat-bars">${sorted.slice(0,15).map(([name,n])=>`<div><span>${h(name)}</span><i><b style="width:${n/max*100}%"></b></i><strong>${n}</strong></div>`).join('')}</div>`;
}
function marketsPage(){
 const counts=marketCounts();
 const selected=marketSelected;
 const def=moduleOf('inquiries');
 const match=repository.list('inquiries').filter(r=>r.market&&(!selected||selected===r.market));
 return pageHead('市场分布','根据询盘中登记的目标市场统计，选择地区可查看对应记录。',btn('nav:home','返回工作台','arrow-left','btn'))+
 `<div class="analytics-grid"><section class="panel">${sectionHead('earth','按目标市场汇总')}${marketContent()}</section>
 <section class="panel">${sectionHead('list-filter','询盘明细',counts.length?`<select id="market-select" class="pick" aria-label="目标市场"><option value="">全部市场</option>${counts.map(([name])=>`<option value="${h(name)}" ${selected===name?'selected':''}>${h(name)}</option>`).join('')}</select>`:'')}
 ${match.length?match.slice(0,25).map(r=>recordRow(def,r)).join(''):blankStage('inbox','暂无市场询盘','填写询盘中的目标市场后，会显示相应记录。')}</section></div>`;
}
function readingChart(){
 const raw=repository.list('readings').filter(x=>x.status==='已核对'&&x.at&&x.value!=='');
 const keys=new Map();
 for(const row of raw){
  const key=[row.equipment,row.title,row.unit].join('\t');if(!keys.has(key))keys.set(key,[]);keys.get(key).push(row);
 }
 const values=[...keys.values()].sort((a,b)=>b[0].updated.localeCompare(a[0].updated))[0]||[];
 const selected=values.sort((a,b)=>a.at.localeCompare(b.at)).slice(-24);
 if(!selected.length)return `<section class="panel spaced">${sectionHead('activity','测点趋势')}${blankStage('activity','暂无已核对读数','登记测量时间，并将该读数标为已核对。')}</section>`;
 const min=Math.min(...selected.map(x=>+x.value)),max=Math.max(...selected.map(x=>+x.value));
 const coords=selected.map((x,i)=>[24+i*670/Math.max(selected.length-1,1),162-(+x.value-min)/Math.max(max-min,0.00001)*122]);
 return `<section class="panel spaced">${sectionHead('activity','最近测点趋势')}<div class="lineplot"><b>${h(repository.find('equipment',selected[0].equipment)?.title||'')} · ${h(selected[0].title)} ${h(selected[0].unit)}</b><svg viewBox="0 0 720 190" role="img" aria-label="测点趋势"><path d="M24 40H694M24 100H694M24 162H694" stroke="#ebedf5" fill="none"/><polyline fill="none" stroke="#564dc3" stroke-width="3" points="${coords.map(p=>p.join(',')).join(' ')}"/>${coords.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#564dc3"><title>${h(selected[i].at)} · ${h(selected[i].value)} ${h(selected[0].unit)}</title></circle>`).join('')}</svg><span>${h(selected[0].at.replace('T',' '))}</span><span>${h(selected.at(-1).at.replace('T',' '))}</span></div></section>`;
}
function geoSummary(){
 const list=repository.list('mentions').filter(r=>r.status!=='待测量');
 const queries=list.reduce((n,r)=>n+Number(r.queries||0),0),mentions=list.reduce((n,r)=>n+Number(r.mentions||0),0);
 return `<section class="panel spaced">${sectionHead('radar','AI 提及概况')}${queries?`<div class="summary-text"><b>${(mentions/queries*100).toFixed(1)}%</b><span>${mentions} 次提及 / ${queries} 次查询</span></div>`:blankStage('radar','暂无监测结果','登记搜索平台、查询次数和实际提及次数后，系统会计算提及率。')}</section>`;
}
function stockPanel(){
 const items=repository.list('materials');
 return `<section class="panel spaced">${sectionHead('warehouse','当前耗材库存')}${items.length?items.map(r=>`<button type="button" class="list-row" data-action="detail:materials:${h(r.id)}"><span class="tileicon cyan">${icon('package',17)}</span><span class="list-text"><b>${h(r.title)}</b><small>${h(r.location||'未填写库位')}</small></span>${pill(stockCount(r.id)+' '+(r.unit||''),r.threshold&&stockCount(r.id)<=Number(r.threshold)?'amber':'green')}</button>`).join(''):blankStage('package','暂无库存数据','录入耗材并核对出入库与盘点记录后，会计算实际库存。')}</section>`;
}
function settings(){
 return `${pageHead('工作台设置','管理当前岗位的演示入口和台账字段。')}
 <div class="settings-grid">
 <section class="panel">${sectionHead('sliders-horizontal','界面与身份')}<div class="setting-body"><p>当前使用 ${currentTier().name} · ${h(memberName())}。</p>${motionButton25()} ${btn('identity','切换身份和版本','chevrons-up-down','btn')}</div></section>
 <section class="panel">${sectionHead('panels-top-left','台账扩展')}<div class="setting-body"><p>可以补充文本、数字、日期和长文本字段。新增字段会立即出现在对应表单和导出中。</p>${btn('choose-field','选择台账','plus','btn')}</div></section>
 <section class="panel">${sectionHead('list-checks','功能与流程')}<div class="setting-body form-actions">${btn('feature-check','内部功能检查表','list-checks')}${currentTier().handoffs&&isManager()?btn('handoff-settings','派发与催办设置','calendar-clock'):''}${canConfigureRules()?btn('routing-rules','流程规则配置','workflow'):''}</div></section>
 <section class="panel">${sectionHead('shield-check','演示环境')}<div class="setting-body"><p>台账保存在当前浏览器。岗位范围供离线预览，正式身份验证由部署版实现。</p>${btn('audit','查看操作日志','history','btn')}</div></section></div>`;
}
