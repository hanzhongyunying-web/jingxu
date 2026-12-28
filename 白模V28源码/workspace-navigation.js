const workspacesVisited = new Map();
const workspaceTabs = new Map();
const workspaceSnapshots = new Map();
const workspacePageHistory = new Map();
let routeAnimation = null;
let currentRouteKey = null;
let pendingRouteAnimation = 0;
let workViewTransition = null;
let routeTransitionToken = 0;

function workspaceHomePage(role = currentRole()) {
 return role?.scope === 'company' ? 'executive' : role?.scope === 'department' ? 'supervisor' : 'home';
}

function pageName(id) {
 return (SPECIAL[id] || FLOW_PAGES[id] || moduleOf(id) || routeGroup(id))?.name || '工作台';
}

function registerWorkspaceVisit(tier,role) {
 const key = tier.id + '/' + role.id;
 const entry = workspacesVisited.get(key) || {tier,role};
 workspacesVisited.delete(key);
 workspacesVisited.set(key,entry);
 return entry;
}

function workspaceContextView(view) {
 if (page==='executive') return {...view,board:{
  period:boardPeriod,filter:{...boardFilter},mode:boardMapMode,shape:boardMapShape,
  region:boardMapRegion,transform:{...boardMapTransform},introShown:boardMapIntroShown,
  month:boardMapHistoryMonth,camera:boardMapCameraSnapshot()
 }};
 if (page==='supervisor') return {...view,department:{
  period:departmentBoardPeriod(),month:departmentHistoryMonth
 }};
 return view;
}

function applyWorkspaceView(state) {
 marketSelected = state?.marketSelected || '';
 selectedTaskId = state?.taskId || '';
 dispatchMode = state?.dispatchMode || '看板';
 handoffTab = state?.handoffTab || '待我处理';
 handoffTeam = state?.handoffTeam || '';
 handoffDate = state?.handoffDate || '';
 handoffQuery = state?.handoffQuery || '';
 if (state?.branches) openGroups = new Set(state.branches);
 if (page === 'executive') {
  const board = state?.board;
  boardPeriod = board?.period || 'month';
  boardFilter = board?.filter ? {...board.filter} : {...boardPeriodBounds('month'),department:''};
  boardMapMode = board?.mode || 'order';
  boardMapShape = currentTier().immersive && board?.shape === 'globe' ? 'globe' : 'flat';
  boardMapRegion = board?.region || '';
  boardMapTransform = board?.transform ? {...board.transform} : {x:0,y:0,scale:1};
  boardMapIntroShown = Boolean(board?.introShown);
  boardMapHistoryMonth = currentTier().immersive ? board?.month || '' : '';
  pendingBoardCamera = currentTier().immersive ? board?.camera || null : null;
 }
 if (page === 'supervisor') {
  restoreDepartmentBoardPeriod(state?.department?.period);
  departmentHistoryMonth = currentTier().immersive ? state?.department?.month || '' : '';
 }
}

function tabsForScope() {
 const key = userViewKey();
 if (!workspaceTabs.has(key)) workspaceTabs.set(key,new Map());
 return workspaceTabs.get(key);
}

function recentWorkspacePages(){return (workspacePageHistory.get(userViewKey())||[]).filter(id=>id!==page&&roleAllows(id));}

function noteWorkTab(id) {
 if (!inWorkspace() || scenarioContext()) return;
 const key=userViewKey();
 const recent=workspacePageHistory.get(key)||[];
 workspacePageHistory.set(key,[id,...recent.filter(item=>item!==id)].slice(0,18));
 if(isExecutive())return;
 const tabs = tabsForScope();
 if (!tabs.has(id)) tabs.set(id,null);
}

function rememberOpenPage(view) {
 if (scenarioContext()) return;
 const entry = workspacesVisited.get(userViewKey());
 if (entry) Object.assign(entry,{page,view});
 if (isExecutive()) {
  workspaceSnapshots.set(userViewKey()+'/'+page,view);
  return;
 }
 noteWorkTab(page);
 tabsForScope().set(page,view);
}

function workTabState(id) {
 if (!inWorkspace() || scenarioContext()) return null;
 if (isExecutive()) {
  return workspaceSnapshots.get(userViewKey()+'/'+id)||null;
 }
 return tabsForScope().get(id) || null;
}

function workTabItems() {
 if (!inWorkspace() || scenarioContext() || isExecutive()) return [];
 return [...tabsForScope().keys()].filter(roleAllows);
}

function workspaceIdentityButton(inBoard = false) {
 const markup = (inBoard ? logo : '<span class="mobile-brand">'+logo+'</span>') +
  '<span class="switch-caption"><small>'+h(currentTier().name)+'</small><b>'+h(memberName())+'</b></span>' +
  icon('chevrons-up-down',14);
 return btn('switch-workspace',markup,'','workspace-switch',
  'aria-label="切换工作台 · '+h(currentTier().name+' · '+memberName())+'" aria-haspopup="dialog"');
}

function portalVersionSwitcher(tier) {
 drawer('portal-versions','切换版本','layout-grid','<div class="version-switch">'+TIERS.map(item=>
  btn('roles:'+item.id,'<span class="list-text"><b>'+h(item.name)+'</b><small>'+h(item.title)+'</small></span>',
   'arrow-right','list-row',item===tier?'disabled':'')
 ).join('')+'</div>','六个部门均可体验。','centered');
}

function openWorkspaceSwitcher() {
 if (scenarioContext()) return;
 const tier = currentTier(), role = currentRole();
 if (!tier || !role || drawerView==='work-switch') return;
 const tiers = TIERS.map(item=>btn('switch-tier:'+item.id,
  '<b>'+h(item.name)+'</b><small>'+h(role.scope==='company'&&!item.executive?'前往部门选择':item.title)+'</small>',
  item===tier?'check':'','switch-tier','aria-pressed="'+(tier===item)+'" '+(tier===item?'disabled':'')
 )).join('');
 drawer('work-switch','切换工作台','panels-top-left',
  '<div class="switch-current">'+logo+'<div><b>'+h(role.name)+'</b><small>'+h(tier.name+' · '+(departmentOf(role.department)?.name || '公司管理'))+'</small></div></div>'+
  '<div class="switch-versions" aria-label="选择版本">'+tiers+'</div>'+
  '<label class="search-line switch-search">'+icon('search',18)+'<input id="switch-role-search" aria-label="搜索部门或岗位" type="search" placeholder="搜索部门或岗位" data-autofocus></label>'+
  '<div id="switch-roles" class="switch-roles"></div>'+
  '<div class="switch-footer">'+btn('switch-login:'+tier.id+':'+role.id,'查看登录动画','play','btn small')+
  btn('roles:'+tier.id,'部门选择','layout-grid','btn small')+btn('scene-choose:0','流程演示','workflow','btn small')+
  btn('portal','平台首页','home','btn small')+'</div>',
  '','sheet work-switch-sheet');
 const input = $('#switch-role-search');
 const result = $('#switch-roles');
 const item = position => btn('switch-role:'+position.id,h(position.name),
  position === role ? 'check' : '', 'switch-position'+(position.scope==='department'?' lead':''),
  position===role?'aria-current="true" disabled':'');
 function paint() {
  const term = input.value.trim().toLocaleLowerCase();
  const recent = [...workspacesVisited.values()].reverse()
   .filter(entry=>entry.tier===tier && entry.role!==role).slice(0,4).map(entry=>item(entry.role));
  const executive = tier.executive && (!term || '老板驾驶舱 公司管理 经营'.includes(term))
   ? '<section class="switch-executive">'+item(EXECUTIVE_POSITION)+'</section>' : '';
  const departments = DEPARTMENTS.map(department=>{
   const matching = POSITIONS.filter(position=>position.department===department.id &&
    (!term || (department.name+' '+position.name+' '+position.title).toLocaleLowerCase().includes(term)));
   return matching.length ? '<section class="switch-department"><h3>'+icon(department.icon,17)+h(department.name)+'</h3>'+
    '<div>'+matching.map(item).join('')+'</div></section>' : '';
  }).join('');
  result.innerHTML = (!term&&recent.length?'<section class="switch-recent"><h3>最近使用</h3><div>'+recent.join('')+'</div></section>':'') +
   executive + (departments?'<div class="switch-departments">'+departments+'</div>':'') +
   (!departments&&!executive?'<p class="switch-empty" role="status">没有找到匹配岗位</p>':'');
 }
 input.oninput = paint;
 paint();
}

function activateWorkspace(tier,role) {
 stopBoardMap();
 workspace = {tier,role};
 const entry = registerWorkspaceVisit(tier,role);
 departmentHistoryMonth = '';
 boardMapHistoryMonth = '';
 boardMapShape = 'flat';
 boardMapRegion = '';
 boardMapIntroShown = false;
 openGroups.clear();
 const homeGroup=moduleOf(role.shortcut?.[0])?.group;
 if(homeGroup&&homeGroup!=='insight')openGroups.add(homeGroup);
 ledgerNamespaceReset();
 return entry;
}

function retainedWorkspacePage(target, state) {
 const next = roleAllows(target) ? target : 'home';
 const view = next===target && state
  ? {...state,selectedJobs:(state.selectedJobs||[]).filter(id=>repository.find('jobs',id))}
  : null;
 if (view?.projectId && !repository.find('projects',view.projectId)) view.projectId='';
 return {next,view};
}

function switchWorkspace(tierId,roleId,showLogin = false) {
 if (scenarioContext() || !inWorkspace()) return;
 const tier = tierOf(tierId);
 const role = positionOf(roleId);
 if (!tier || !role) return;
 const sameRole = currentRole()===role;
 const sourceTier = currentTier();
 const sameTier = sourceTier===tier;
 if (sameTier && sameRole && !showLogin) return;
 rememberWorkspaceView();
 const prior = captureWorkspaceView();
 const previousPage = page;
 unwindDrawerBeforeRoute(()=>{
  if (role===EXECUTIVE_POSITION && !tier.executive) {
   setPortalRoute(['roles',tier.id]);
   return;
  }
  if (showLogin) freshLogin(tier.id,role.id,true);
  else {
   const target = activateWorkspace(tier,role);
   const destinationPage = sameRole ? previousPage : target.page || 'home';
   let state = sameRole ? prior : target.view;
   if(sameRole&&previousPage==='executive'&&sourceTier!==tier){
    const destinationMap=workspaceSnapshots.get(tier.id+'/'+role.id+'/executive')?.board;
    state={...state,board:{...state.board,
     introShown:Boolean(destinationMap?.introShown),shape:destinationMap?.shape||'flat',
     camera:destinationMap?.camera||null,month:tier.immersive?destinationMap?.month||'':''
    }};
   }
   const {next,view} = retainedWorkspacePage(destinationPage,state);
   const routeName = next===workspaceHomePage(role) ? 'home' : next;
   pendingRouteAnimation = sameRole ? 350 : 380;
   setPortalRoute(['work',tier.id,role.id,routeName],view);
   if (next!==destinationPage) showToast('此版本没有「'+pageName(destinationPage)+'」，已返回工作台');
  }
 });
}

function renderWorkTabs() {
 const root = $('#work-tabs');
 const tabs = workTabItems();
 const previous=$('.work-tab-shell.active',root)?.getBoundingClientRect();
 const previousLeft=$('.work-tab-list',root)?.scrollLeft||0;
 root.hidden = tabs.length < 2 || Boolean(document.fullscreenElement);
 if (root.hidden) {root.replaceChildren();return;}
 const visible = tabs.slice(0,5);
 if (!visible.includes(page)) visible[4]=page;
 const item = id => '<div class="work-tab-shell'+(id===page?' active':'')+'">'+
  btn('work-tab:'+id,h(pageName(id)),'','work-tab'+(id===page?' is-current':''),
   'role="tab" aria-selected="'+(id===page)+'" aria-controls="main" tabindex="'+(id===page?0:-1)+'"')+
  btn('tab-close:'+id,'','x','tab-close','aria-label="关闭 '+h(pageName(id))+'"')+'</div>';
 root.innerHTML = '<div class="work-history" aria-label="页面历史">'+btn('nav-back','','arrow-left','iconbtn','aria-label="后退"')+
  btn('nav-forward','','arrow-right','iconbtn','aria-label="前进"')+'</div>'+
  '<div class="work-tab-list" role="tablist" aria-label="已打开的页面">'+visible.map(item).join('')+'</div>'+
  btn('tab-menu',tabs.length>5?'<span>+'+(tabs.length-5)+'</span>':'','more-horizontal','btn small work-tab-more',
   'aria-label="更多标签操作" aria-haspopup="dialog"');
 const active = $('.work-tab.is-current',root);
 if (active) {
  const row=$('.work-tab-list',root);
  row.scrollLeft=previousLeft;
  const bounds=row.getBoundingClientRect(),itemBounds=active.getBoundingClientRect();
  if(itemBounds.left<bounds.left)row.scrollLeft-=bounds.left-itemBounds.left+7;
  if (itemBounds.right>bounds.right) row.scrollLeft += itemBounds.right-bounds.right+18;
  const current=active.closest('.work-tab-shell').getBoundingClientRect();
  if(previous&&!reduceMotion.matches&&Math.abs(previous.left-current.left)>2){
   const marker=document.createElement('span');
   marker.className='tab-motion-indicator';
   marker.setAttribute('aria-hidden','true');
   marker.style.cssText='left:'+(current.left-root.getBoundingClientRect().left)+'px;width:'+current.width+'px';
   root.append(marker);
   const motion=animateNavigation(marker,[{transform:'translateX('+(previous.left-current.left)+'px) scaleX('+(previous.width/current.width)+')'},{transform:'none'}],180);
   if(motion)motion.onfinish=()=>marker.remove();else marker.remove();
  }
 }
}

function tabMenu() {
 const tabs = workTabItems();
 const overflow = tabs.filter(id=>!$('#work-tabs [data-action="work-tab:'+id+'"]'));
 drawer('tab-menu','已打开的页面','layers-3',
  '<div class="tab-menu-list">'+[...overflow,...tabs.filter(id=>!overflow.includes(id))].map(id=>
   btn('work-tab:'+id,'<span class="list-text"><b>'+h(pageName(id))+'</b></span>',id===page?'check':'arrow-up-right',
    'list-row',id===page?'disabled':'')).join('')+'</div>'+
  '<div class="form-actions">'+btn('tab-close:'+page,'关闭当前页','x','btn small')+
  btn('tab-prune:others','关闭其他页','layers-3','btn small')+
  btn('tab-prune:right','关闭右侧页面','arrow-right','btn small',tabs.at(-1)===page?'disabled':'')+'</div>',
  '','centered');
}

function pruneTabs(mode,id = page) {
 const tabs = workTabItems();
 if (!tabs.includes(id)) return;
 const at = tabs.indexOf(id);
 const remove = mode==='others' ? tabs.filter(item=>item!==id) :
  mode==='right' ? tabs.slice(at+1) : [id];
 const wasActive = remove.includes(page);
 const survivors = tabs.filter(item=>!remove.includes(item));
 const next = survivors[Math.max(0,at-1)] || survivors.at(-1) || workspaceHomePage();
 const nextState = workTabState(next);
 unwindDrawerBeforeRoute(()=>{
  if (wasActive && next!==page) go(next,nextState,{forgetSource:true});
  for (const id of remove) tabsForScope().delete(id);
  noteWorkTab(page);
  renderWorkTabs();
  $('.work-tab.is-current')?.focus({preventScroll:true});
 });
}

function handleTabKey(event) {
 const tab = event.target.closest('[role="tab"]');
 if (!tab || !tab.closest('#work-tabs')) return false;
 const tabs = $$('#work-tabs [role="tab"]');
 const index = tabs.indexOf(tab);
 const destination = {ArrowLeft:tabs[(index+tabs.length-1)%tabs.length],
  ArrowRight:tabs[(index+1)%tabs.length],Home:tabs[0],End:tabs.at(-1)}[event.key];
 if (!destination) return false;
 event.preventDefault();
 go(destination.dataset.action.split(':')[1],null,{focusTab:true});
 return true;
}

function focusWorkHeading() {
 $('#main h1')?.focus({preventScroll:true});
}

function playWorkspaceTransition(duration = 200, reverse = false) {
 if(duration===200)duration=({a:200,b:260,c:320})[currentTier()?.id]||200;
 if (!inWorkspace() || reduceMotion.matches || document.documentElement.classList.contains('native-page-move')) return;
 routeAnimation?.cancel();
 routeAnimation = animateNavigation($('#main'),
  [{opacity:.75,transform:'translateY('+(reverse?'-3':'4')+'px)'},{opacity:1,transform:'none'}],duration);
}

function sourceLayerReturn() {
 const source=returnSource25();
 if(!source)return '';
 return btn('nav-back','<span>返回'+h(source.title)+'</span>','arrow-left','iconbtn source-return',
  'title="返回 '+h(source.title)+'" aria-label="返回 '+h(source.title)+'"');
}

document.addEventListener('fullscreenchange',renderWorkTabs);


function cancelWorkTransition(){
 if(!workViewTransition)return;
 ++routeTransitionToken;
 workViewTransition.skipTransition();
 workViewTransition=null;
 document.documentElement.classList.remove('native-page-move');
}

function startWorkTransition(destination,change){
 if(!document.startViewTransition || reduceMotion.matches || document.fullscreenElement ||
    [page,destination].some(id=>['executive','supervisor'].includes(id)))return false;
 cancelWorkTransition();
 const token=++routeTransitionToken;
 document.documentElement.classList.add('native-page-move');
 routeAnimation?.cancel();
 const transition=document.startViewTransition(()=>{
  if(token===routeTransitionToken)change();
 });
 workViewTransition=transition;
 transition.finished.catch(()=>{}).finally(()=>{
  if(workViewTransition!==transition)return;
  workViewTransition=null;
  document.documentElement.classList.remove('native-page-move');
 });
 return true;
}
