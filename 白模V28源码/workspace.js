const portalRoot = document.getElementById('portal');
const workspaceRoot = document.querySelector('.app');
let workspace = null;
const groupRoute = id => 'group-' + id;
const routeGroup = id => id.startsWith('group-') ? groupOf(id.slice(6)) : null;
const currentTier = () => workspace?.tier;
const currentRole = () => workspace?.role;
const inWorkspace = () => Boolean(workspace && !workspaceRoot.hidden);
const isManager = () => currentRole()?.scope === 'department';
const isExecutive = () => currentRole()?.scope === 'company';

function allowedModules() {
 const role = currentRole();
 if (!role) return [];
 return [...new Set([...role.ledgers,...OFFICE_MODULES])];
}
function roleAllows(id) {
 if (!currentRole()) return false;
 if(Object.hasOwn(FLOW_PAGES,id))return flowPageAllowed(id);
 switch (id) {
  case 'home': case 'settings': case 'office': return true;
  case 'supervisor': return isManager();
  case 'executive': return isExecutive() && currentTier().executive;
  case 'insights': return Boolean(currentRole().insights);
  case 'markets': return Boolean(currentRole().markets);
  case 'handoffs': return currentTier().handoffs;
  case 'risks': return currentTier().risks;
  default: {
   const group = routeGroup(id);
   return group ? MODULES.some(def => def.group === group.id && allowedModules().includes(def.id)) : allowedModules().includes(id);
  }
 }
}
const canWrite = id => roleAllows(id) && Boolean(moduleOf(id)) && !currentRole().readOnly?.includes(id) &&
 (!['notices','knowledge'].includes(id)||['training-specialist','admin-lead'].includes(currentRole().id));
const defaultAssignee = module => DEFAULT_ASSIGNMENTS[module];
const assignedRole = (module, row) => positionOf(row._assignee || defaultAssignee(module));
const creatorRole = row => positionOf(row._creator);
const sharedReferenceModules = new Set(['equipment','standards','materials','vendors','products']);
const publishedLearning = {knowledge:'可学习',courses:'开放学习',questions:'可练习',notices:'已发布'};

function canReadRecord(module, row) {
 if (!roleAllows(module) || !row) return false;
 const office=officeVisible(module,row);
 if(office!==null)return office;
 if (isExecutive()) return true;
 if ((row._case||(['samples','orders','receivables'].includes(module)&&row.project)) && canSeeManagedRow(module,row)) return true;
 const role = currentRole();
 const assignee = assignedRole(module,row);
 const creator = creatorRole(row);
 if (role.id === 'new-hire' && Object.hasOwn(publishedLearning,module)) {
  return row.status === publishedLearning[module];
 }
 if (module==='samples' && row.project && canSeeManagedRow(module,row)) return true;
 if (assignee?.id === role.id || creator?.id === role.id) return true;
 if (isManager() && (assignee?.department === role.department || creator?.department === role.department)) return true;
 if (sharedReferenceModules.has(module)) return true;
 // 准许查看与本岗或本部门业务直接关联的上游记录。
 return relatedToPosition(module,row.id,role);
}
function relatedToPosition(module,id,role) {
 return MODULES.some(def => {
  if (!role.ledgers.includes(def.id) || def.id === module) return false;
  const links = def.fields.filter(field => field.type === 'link' && field.options === module);
  if (!links.length) return false;
  return readRecords(db,def.id).some(entry => {
   const assignee = assignedRole(def.id,entry);
   const creator = creatorRole(entry);
   const belongs = role.scope === 'department'
    ? [assignee?.department,creator?.department].includes(role.department)
    : [assignee?.id,creator?.id].includes(role.id);
   return belongs && links.some(field => entry[field.key] === id);
  });
 });
}
function canEditRecord(module,row) {
 if(!row||row._case)return false;
 const office=officeCanEdit(module,row);
 if(office!==null)return office;
 if (!canWrite(module) || !row || isExecutive()) return Boolean(isExecutive() && canWrite(module) && row);
 const role = currentRole();
 const assignee = assignedRole(module,row);
 const creator = creatorRole(row);
 return role.scope === 'department'
  ? [assignee?.department,creator?.department].includes(role.department)
  : [assignee?.id,creator?.id].includes(role.id);
}
function activityForRole() {
 return db.activity.filter(item => {
  if (!roleAllows(item.module)) return false;
  if (isExecutive()) return true;
  if (item.actor === currentRole().id) return true;
  return isManager() && positionOf(item.actor)?.department === currentRole().department;
 });
}
function canStartFlow(from,row,to,key) {
 if(row?._case || (from==='inquiries' && to==='projects') ||
  (from==='quotes' && to==='projects' && row?.status!=='已确认')) return false;
 return Boolean(row && canReadRecord(from,row) && (canWrite(from) || canWrite(to)) &&
  moduleOf(from)?.flow.some(([next,,field]) => next === to && field === key));
}
function assignmentFor(module,handoff) {
 const role = currentRole();
 if (handoff) return defaultAssignee(module) || role.id;
 const fallback = positionOf(defaultAssignee(module));
 return role.scope === 'department' && fallback?.department === role.department ? fallback.id : role.id;
}
function assignablePositions(module) {
 if (!isManager() && !isExecutive()) return [];
 return POSITIONS.filter(role => role.scope === 'personal' &&
  (isExecutive() || role.department === currentRole().department) &&
  (module === 'worklogs' || (role.ledgers.includes(module) && !role.readOnly?.includes(module))));
}

let routeSequence=0;
function setPortalRoute(parts,view=null,{fromLayer}={}) {
 const hash='#/'+parts.join('/');
 const same=location.hash===hash&&!fromLayer;
 const state={path:hash,jxRoute:same?(history.state?.jxRoute||++routeSequence):++routeSequence,workView:view};
 const origin=activeDrawerTrail.at(-1);
 if(fromLayer&&origin)state.fromLayer=origin;
 if(same)history.replaceState(state,'',hash);
 else history.pushState(state,'',hash);
 syncPortalRoute();
}
function normalizeRoute(parts) {
 history.replaceState(null,'','#/' + parts.join('/'));
 return parts;
}
function syncPortalRoute() {
 let [,stage,tierId,roleId,target,extra] = location.hash.split('/');
 const tier = tierOf(tierId);
 const role = positionOf(roleId);
 document.documentElement.dataset.tier=tier?.id||'';
 if(stage==='scene' && handleSceneRoute(tier,Number(roleId))){currentRouteKey=portalRouteKey();return;}
 if(scenarioContext())releaseScenario();
 if(stage==='scene')normalizeRoute([]);
 if (!tier || !['roles','login','work'].includes(stage)) stage = '';
 else if (['login','work'].includes(stage) && (!role || (role === EXECUTIVE_POSITION && !tier.executive))) {
  [stage] = normalizeRoute(['roles',tier.id]);
 } else if (stage === 'work' && (workspace?.tier !== tier || workspace?.role !== role)) {
  if(history.state?.jxRoute&&history.state.path===location.hash&&workspacesVisited.has(tier.id+'/'+role.id))activateWorkspace(tier,role);
  else [stage] = normalizeRoute(['login',tier.id,role.id]);
 }
 if (stage === 'work' && extra !== undefined) {
  normalizeRoute(['work',tier.id,role.id,'home']);
  target = 'home';
 }
 closeDrawerForRoute();
 setMenu(false);
 if (stage === 'work') {
  portalRoot.hidden = true;
  workspaceRoot.hidden = false;
  if (!roleAllows(target || 'home')) {
   target = 'home';
   normalizeRoute(['work',tier.id,role.id,target]);
  }
  const routeId=target||'home';
  const savedView=restoreWorkspaceView()||workTabState(routeId==='home'?workspaceHomePage():routeId);
  const previous=page;
  showWorkspacePage(routeId,savedView);
  window.scrollTo(0,savedView?.scroll||0);
  $('#ledger-results .table-wrap')?.scrollTo(savedView?.tableLeft||0,savedView?.tableScroll||0);
  if($('.side-scroll'))$('.side-scroll').scrollTop=savedView?.sidebarScroll||0;
  focusWorkHeading();
  playWorkspaceTransition(pendingRouteAnimation||200,routeId==='home'&&previous!==page);
 } else {
  stopBoardMap();
  document.documentElement.dataset.work="";
  if(document.fullscreenElement===$('#main'))document.exitFullscreen().catch(()=>{});
  workspace = null;
  workspaceRoot.hidden = true;
  visibleItems = [];
  $('#sidebar').replaceChildren();
  $('#topbar').replaceChildren();
  $('#work-tabs').hidden=true;
  $('#work-tabs').replaceChildren();
  $('#main').replaceChildren();
  portalRoot.hidden = false;
  portalRoot.innerHTML = stage === 'roles' ? rolePicker(tier) : stage === 'login' ? roleLogin(tier,role) : tierPicker();
  initPortal25(stage,tier,role);
  document.title = stage === 'login' ? role.name + ' · 经续检测' : '经续检测 · 智能平台白模';
  window.scrollTo(0,0);
  $('#portal h1')?.focus({preventScroll:true});
  routeAnimation?.cancel();
  routeAnimation=animateNavigation($('.portal-content'),[{opacity:.82,transform:'translateY(4px)'},{opacity:1,transform:'none'}],200);
 }
 pendingRouteAnimation=0;
 currentRouteKey=portalRouteKey();
}
function enterWorkspace(tierId,roleId) {
 const tier = tierOf(tierId);
 const role = positionOf(roleId);
 if (!tier || !role || (role === EXECUTIVE_POSITION && !tier.executive)) return;
 const flight=prepareFlight25(tier,role);
 const entry=activateWorkspace(tier,role);
 const pending=pendingProjectId;
 const taskPage=pendingTaskPage;
 pendingProjectId='';pendingTaskPage='';
 if(pending && canSeeFlow(workflowCase(pending)) && roleAllows('project-view')){
  setPortalRoute(['work',tier.id,role.id,taskPage&&roleAllows(taskPage)?taskPage:'project-view'],{projectId:pending});
 }else {
  const target=entry.preview&&entry.page&&roleAllows(entry.page)?entry.page:'home';
  entry.preview=false;
  setPortalRoute(['work',tier.id,role.id,target===workspaceHomePage()?'home':target],target==='home'?null:entry.view);
 }
 finishFlight25(flight,tier,role);
}
function freshLogin(tierId,roleId,preview=false) {
 const tier = tierOf(tierId);
 if (!tier) return;
 const role = positionOf(roleId);
 if(preview&&role&&workspacesVisited.has(tierId+'/'+roleId))workspacesVisited.get(tierId+'/'+roleId).preview=true;
 setPortalRoute(role && (role !== EXECUTIVE_POSITION || tier.executive) ? ['login',tierId,roleId] : ['roles',tierId]);
}
function portalRouteKey(){return location.hash+'|'+(history.state?.jxRoute||0);}
function handleHistoryNavigation(){
 cancelWorkTransition();
 if(handleDrawerHistory() || protectDrawerOnRouteEvent())return;
 if(currentRouteKey===portalRouteKey())return;
 syncPortalRoute();
 restoreDrawerAfterRoute();
}
window.addEventListener('popstate',handleHistoryNavigation);
window.addEventListener('hashchange',handleHistoryNavigation);

if('scrollRestoration' in history)history.scrollRestoration='manual';
let viewScrollTimer=0;
window.addEventListener('scroll',event=>{
 if(!inWorkspace()||scenarioContext()||$('#dialog').open)return;
 if(event.target!==document&&!event.target.matches?.('.table-wrap,.side-scroll'))return;
 clearTimeout(viewScrollTimer);
 const key=currentRouteKey;
 viewScrollTimer=setTimeout(()=>{
  if(key===currentRouteKey&&!$('#dialog').open)rememberWorkspaceView();
 },140);
},{capture:true,passive:true});
