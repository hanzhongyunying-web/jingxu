// One native dialog. Detached layers retain form values, handlers and focus.
const drawerFrames = new Map();
let activeDrawerTrail = [];
let drawerHistoryMove = null;
let drawerSequence = 0;
let drawerMotion = null;

function drawerScope() {
 return scenarioContext() ? 'scene/' + userViewKey() :
  inWorkspace() ? userViewKey() : 'portal';
}

function animateNavigation(element, frames, duration) {
 if (reduceMotion.matches || !element?.animate) return null;
 return element.animate(frames,{duration:motionLevel()==='daily'?Math.min(duration,145):duration,easing:'cubic-bezier(.2,.72,.22,1)'});
}

function currentDrawerFrame() {
 return drawerFrames.get(activeDrawerTrail.at(-1));
}

function storeDrawerFrame() {
 const frame = currentDrawerFrame();
 const dialog = $('#dialog');
 if (!frame || !dialog.open) return;
 frame.data = drawerData;
 frame.focus = dialog.contains(document.activeElement) ? document.activeElement : frame.focus;
 frame.nodes = [...dialog.childNodes];
 frame.scroll = dialog.scrollTop;
 frame.panelScroll = $('.drawer-content',dialog)?.scrollTop || 0;
}

function drawerTrailsEqual(a,b) {
 return a.length === b.length && a.every((id,index) => id === b[index]);
}

function drawerState(trail) {
 const state = {...history.state};
 if (trail.length) {
  state.jxLayers = trail;
  state.jxLayersPath = location.hash;
 } else {
  delete state.jxLayers;
  delete state.jxLayersPath;
 }
 return state;
}

function historyDrawerTrail() {
 return history.state?.jxLayersPath === location.hash && Array.isArray(history.state.jxLayers)
  ? history.state.jxLayers : [];
}

function dirtyDrawerFrames(retained = []) {
 storeDrawerFrame();
 return activeDrawerTrail.some(id =>
  !retained.includes(id) && drawerFrames.get(id)?.data?.dirty
 );
}

function allowLeavingDrawer(retained = []) {
 if(scenarioContext()||!dirtyDrawerFrames(retained))return true;
 if(!window.confirm('还有未保存的内容。确定放弃这些更改？'))return false;
 for(const id of activeDrawerTrail){
  const frame=drawerFrames.get(id);
  if(!frame?.data?.dirty||retained.includes(id))continue;
  for(const node of frame.nodes){
   for(const form of node.querySelectorAll?.('form')||[])form.reset();
  }
  frame.data.dirty=false;
 }
 return true;
}

function drawerHomeLabel() {
 if (currentRole()?.scope === 'company' && page === 'executive' ||
     currentRole()?.scope === 'department' && page === 'supervisor' &&
     ($('#department-office')?.getBoundingClientRect().top ?? 0) > 180) return '回到大屏';
 return inWorkspace() ? '回到工作页' : '关闭';
}

function drawerChrome() {
 const dialog = $('#dialog');
 const head = $('.drawer-head',dialog);
 const frame = currentDrawerFrame();
 if (!head || !frame) return;
 const older = activeDrawerTrail.slice(0,-1).map(id => drawerFrames.get(id)).filter(Boolean);
 $('.detail-backbar',dialog)?.remove();
 $('.layer-path',dialog)?.remove();
 const close = $('[data-action="close"]',head);
 const closeLabel = drawerHomeLabel();
 close?.setAttribute('aria-label',closeLabel);
 if (close) close.innerHTML = '<span>' + closeLabel + '</span>' + icon('x',17);
 if (!older.length) return;
 const parent = older.at(-1);
 head.insertAdjacentHTML('beforebegin','<div class="detail-backbar"></div>');
 $('.detail-backbar',dialog).innerHTML=btn('board-back','<span>返回 ' + h(parent.title) + '</span>',
  'arrow-left','btn small detail-back','aria-label="返回上一级 · '+h(parent.title)+'"');
 head.insertAdjacentHTML('afterend','<nav class="layer-path" aria-label="详情路径">' +
  older.map((item,index)=>btn('layer-jump:'+index,h(item.title),'','layer-link') + icon('chevron-right',13)).join('') +
  '<span aria-current="page">' + h(frame.title) + '</span></nav>');
}

function drawer(view,name,ico,body,description='',layout='sheet',options={}) {
 const dialog = $('#dialog');
 if (drawerHistoryMove) return;
 cancelWorkTransition();
 clearTimeout(closingTimer);
 drawerMotion?.cancel();
 const wasOpen = dialog.open && activeDrawerTrail.length > 0;
 if (!wasOpen) {
  rememberWorkspaceView();
  lastFocus = document.activeElement;
 } else storeDrawerFrame();
 const sourceControl=document.activeElement;
 const title = document.createElement('span');
 title.innerHTML = name;
 const id = ++drawerSequence;
 const frame = {view,title:title.textContent,layout,path:location.hash,routeKey:portalRouteKey(),scope:drawerScope(),
  rootFocus:lastFocus,data:{},scroll:0,panelScroll:0,nodes:[]};
 const replace = wasOpen && options.replace;
 if (replace) activeDrawerTrail.pop();
 activeDrawerTrail.push(id);
 drawerFrames.set(id,frame);
 if(drawerFrames.size>128){
  for(const oldId of drawerFrames.keys()){
   if(!activeDrawerTrail.includes(oldId))drawerFrames.delete(oldId);
   if(drawerFrames.size<=128)break;
  }
 }
 if (!scenarioContext()) {
  if (replace) history.replaceState(drawerState(activeDrawerTrail),'',location.href);
  else history.pushState(drawerState(activeDrawerTrail),'',location.href);
 }
 drawerView = view;
 drawerData = frame.data;
 dialog.className = layout;
 dialog.innerHTML = svgHeading(name,ico,description) + '<div class="drawer-content">' + body + '</div>';
 drawerChrome();
 if (!dialog.open) dialog.showModal();
 linkDrawer25(dialog,sourceControl,frame);
 if (wasOpen) drawerMotion = animateNavigation($('.drawer-content',dialog),
  [{opacity:0,transform:'translateX(12px)'},{opacity:1,transform:'none'}],240);
 dialog.scrollTop = 0;
 $('.drawer-content',dialog).scrollTop = 0;
 requestAnimationFrame(() => {
  if (currentDrawerFrame() !== frame || !dialog.open) return;
  const target = $('[data-autofocus]',dialog) || $('.detail-back',dialog) || $('.drawer-head [data-action="close"]',dialog);
  target?.focus({preventScroll:true});
 });
}

function hideDrawer(restoreFocus = true, animate = false) {
 const dialog = $('#dialog');
 const focus = lastFocus;
 clearTimeout(closingTimer);
 drawerMotion?.cancel();
 activeDrawerTrail = [];
 drawerView = '';
 drawerData = {};
 if (!dialog.open) return;
 const finish = () => {
  dialog.close();
  dialog.replaceChildren();
  const trigger=restoreFocus?restoreTrigger25(focus):null;
  if (trigger){trigger.focus({preventScroll:true});if(animate)reaffirm25(trigger)}
  else if (restoreFocus) $(inWorkspace()?'#main h1':'#portal h1')?.focus({preventScroll:true});
 };
 if (!animate || reduceMotion.matches) finish();
 else {
  dialog.classList.add('closing');
  closingTimer = setTimeout(finish,220);
 }
}

function showDrawerTrail(next) {
 const frame = drawerFrames.get(next.at(-1));
 if (!frame?.nodes.length) return false;
 const dialog = $('#dialog');
 const retreating = activeDrawerTrail.length > next.length;
 const wasOpen = dialog.open;
 clearTimeout(closingTimer);
 drawerMotion?.cancel();
 storeDrawerFrame();
 activeDrawerTrail = [...next];
 drawerView = frame.view;
 drawerData = frame.data;
 lastFocus = restoreTrigger25(frame.rootFocus)||frame.rootFocus;
 dialog.className = frame.layout;
 dialog.replaceChildren(...frame.nodes);
 drawerChrome();
 if (!wasOpen) dialog.showModal();
 dialog.scrollTop = frame.scroll;
 $('.drawer-content',dialog).scrollTop = frame.panelScroll;
 const focus = frame.focus?.isConnected ? frame.focus : $('[data-autofocus],.detail-back,.drawer-head [data-action="close"]',dialog);
 focus?.focus({preventScroll:true});
 if(retreating)reaffirm25(focus);
 drawerMotion = animateNavigation($('.drawer-content',dialog),
  [{opacity:.65,transform:'translateX('+(retreating?'-10':'10')+'px)'},{opacity:1,transform:'none'}],retreating?220:240);
 return true;
}

function moveDrawerTrail(depth, {force=false, after} = {}) {
 if (drawerHistoryMove) return false;
 const count = activeDrawerTrail.length;
 if (!count) {
  after?.();
  return true;
 }
 const next = activeDrawerTrail.slice(0,depth);
 if (!force && !allowLeavingDrawer(next)) return false;
 storeDrawerFrame();
 if (!scenarioContext() && drawerTrailsEqual(historyDrawerTrail(),activeDrawerTrail)) {
  drawerHistoryMove = {trail:next,path:location.hash,after,force};
  history.go(depth-count);
 } else {
  if (depth) showDrawerTrail(next);
  else hideDrawer(!after,!force);
  after?.();
 }
 return true;
}

function closeDrawer(immediate = false) {
 return moveDrawerTrail(0,{force:immediate});
}

function boardBack(after) {
 if (!activeDrawerTrail.length) return;
 moveDrawerTrail(activeDrawerTrail.length-1,{after});
}

function unwindDrawerBeforeRoute(action) {
 return moveDrawerTrail(0,{after:action});
}

function handleDrawerHistory() {
 const next = historyDrawerTrail();
 const pending = drawerHistoryMove;
 if(pending)drawerHistoryMove=null;
 if (pending && pending.path === location.hash && drawerTrailsEqual(pending.trail,next)) {
  if (next.length) showDrawerTrail(next);
  else hideDrawer(!pending.after,!pending.after&&!pending.force);
  pending.after?.();
  return true;
 }
 const frame = currentDrawerFrame();
 const destination = drawerFrames.get(next.at(-1));
 if (frame && frame.routeKey === portalRouteKey() && frame.scope === drawerScope()) {
  if (drawerTrailsEqual(activeDrawerTrail,next)) return true;
  if (!allowLeavingDrawer(next)) {
   drawerHistoryMove = {trail:[...activeDrawerTrail],path:location.hash};
   history.go(activeDrawerTrail.length-next.length);
   return true;
  }
  if (next.length && destination?.scope === frame.scope) return showDrawerTrail(next);
  hideDrawer(true,true);
  return true;
 }
 if (!frame && next.length && currentRouteKey===portalRouteKey() && destination?.scope === drawerScope() &&
     destination.routeKey === portalRouteKey() && destination.nodes.length) {
  return showDrawerTrail(next);
 }
 return false;
}

function restoreDrawerAfterRoute() {
 const trail = historyDrawerTrail();
 const frame = drawerFrames.get(trail.at(-1));
 if (frame?.scope === drawerScope()) showDrawerTrail(trail);
 else if (trail.length) history.replaceState(drawerState([]),'',location.href);
}

function closeDrawerForRoute() {
 storeDrawerFrame();
 hideDrawer(false);
}

function protectDrawerOnRouteEvent() {
 const current = currentDrawerFrame();
 if (!current || current.routeKey === portalRouteKey() || allowLeavingDrawer()) return false;
 history.forward();
 return true;
}
