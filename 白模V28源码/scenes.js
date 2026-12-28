const SCENE_STEPS = [
 {name:'询盘',role:'sales-rep',page:'inquiries',target:'new:inquiries',caption:'统一登记客户需求和跟进截止日。'},
 {name:'报价',role:'sales-rep',page:'quotes',target:'new:quotes',caption:'整理检测范围与报价，交由业务人工确认。'},
 {name:'核对资料',role:'order-coordinator',page:'intake',target:'scene-checklist',caption:'跟单逐项核对技术资料和样品，缺项退回补充。'},
 {name:'派工',role:'test-lead',page:'dispatch',target:'scene-dispatch',caption:'查看负荷和交期，分派检测工单。'},
 {name:'检测',role:'engineer',page:'testing',target:'scene-testing',caption:'执行检测，记录结果，复测保留历史。'},
 {name:'报告复核',role:'test-lead',page:'review',target:'scene-review',caption:'主管复核报告，异常退回，确认后交接。'},
 {name:'制证准备',role:'certifier',page:'certification',target:'scene-certification',caption:'认证专员准备制证资料，财务可同时核款。'},
 {name:'收款核对',role:'finance-specialist',page:'settlement',target:'scene-settlement',caption:'核对应收、到账与余额，确认是否满足放行条件。'},
 {name:'签发',role:'audit-lead',page:'certification',target:'scene-certification',caption:'报告、资料与核款均通过后，主管人工确认签发。'},
 {name:'归档结案',role:'sales-rep',page:'project-view',target:'scene-project',caption:'证书归档，收齐尾款并核销后结案。'}
];
const scenarioRoot = document.getElementById('scenario-controls');
let scenario=null;
function sceneTierNote(tier,step) {return scenarioNotes25[tier.id][step];}
function scenarioContext() {return Boolean(scenario);}
function scenarioStepLabel(index) {return (index+1)+' / '+SCENE_STEPS.length;}
function scenarioHero() {
 return `<section class="scenario-hero" aria-labelledby="scenario-title">
 <div class="scenario-copy"><span>业务场景演示</span><h2 id="scenario-title">一盏投光灯，如何从询盘走到结案？</h2>
 <p>跟着一笔检测业务，看看各岗位如何接力。</p><div class="form-actions">
 ${btn('scene-choose:0','开始场景演示','play','btn primary')}${btn('scene-overview','查看流程','workflow','btn')}</div></div>
 <div class="scenario-image"><img src="${FLOODLIGHT_IMAGE}" alt="100W 户外 LED 投光灯的玻璃、透镜、灯板、背壳与驱动电源分解图"></div>
 <div class="scenario-stops" aria-label="演示节点">${SCENE_STEPS.map((step,index)=>btn('scene-choose:'+index,
  `<span aria-hidden="true"></span>${step.name}`,'','scene-stop')).join('')}</div></section>`;
}
function sceneOverview() {
 drawer('scenario-overview','从询盘到结案','workflow',`<ol class="scene-outline">${SCENE_STEPS.map((step,i)=>
  `<li>${btn('scene-choose:'+i,`<b>${step.name}</b><small>${positionOf(step.role).name} · ${step.caption}</small>`,'arrow-right','list-row')}</li>`).join('')}</ol>`,'可从任意节点开始。');
}
function sceneChoose(index) {
 drawer('scenario-tier','选择演示版本','play',`<div class="scene-tier-grid">${TIERS.map(tier=>
  btn('scene-start:'+tier.id+':'+index,`<strong>${tier.name}</strong><small>${tier.title}</small>`,'arrow-right','scene-tier-card')).join('')}</div>`,
 '本场使用所选版本，台账从空白开始。','centered');
}
function startScenario(tierId,index) {
 const tier=tierOf(tierId);
 if(!tier || scenario) return;
 const returnTo=inWorkspace()?{parts:location.hash.slice(2).split('/'),tier:currentTier(),role:currentRole(),view:captureWorkspaceView()}:null;
 if(returnTo)rememberWorkspaceView();
 scenario={tier,index:0,running:false,manual:false,end:false,speed:1,captions:true,timer:null,remaining:9000,started:0,db:cleanState(),
  returnTo,priorUI:{boardFilter,boardPeriod,boardMapMode,boardMapTransform,boardMapShape,boardMapHistoryMonth,boardMapRegion,boardMapIntroShown,departmentHistoryMonth,dispatchMode,handoffTab,handoffTeam,handoffDate,handoffQuery}};
 boardFilter={start:'',end:'',department:''};boardPeriod='all';
 boardMapMode='order';boardMapTransform={x:0,y:0,scale:1};boardMapShape='flat';boardMapHistoryMonth='';boardMapRegion='';boardMapIntroShown=false;departmentHistoryMonth='';
 dispatchMode='看板';handoffTab='待我处理';handoffTeam='';handoffDate='';handoffQuery='';
 db=scenario.db;
 document.body.classList.add('scenario-on');
 setPortalRoute(['scene',tier.id,String(Math.max(0,Math.min(SCENE_STEPS.length-1,Number(index)||0)))]);
 if(!reduceMotion.matches)workspaceRoot.animate([{opacity:.65,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
  {duration:500,easing:'cubic-bezier(.2,.8,.3,1)'});
 scenePlay();
}
function handleSceneRoute(tier,index) {
 if (!scenario || scenario.tier!==tier) return false;
 if(Number.isInteger(index) && SCENE_STEPS[index]) loadSceneStep(index);
 return true;
}
function loadSceneStep(index) {
 scenePause(false);
 const step=SCENE_STEPS[index];
 Object.assign(scenario,{index,end:false,remaining:9000,manual:false,review:false});
 workspace={tier:scenario.tier,role:positionOf(step.role)};
 portalRoot.hidden=true;
 workspaceRoot.hidden=false;
 closeDrawerForRoute();
 setMenu(false);
 ledgerNamespaceReset();
 showWorkspacePage(step.page);
 sceneRender();
 window.scrollTo(0,0);
 if (!reduceMotion.matches && $('#main')?.animate) $('#main').animate([{opacity:.78,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'});
 sceneFocus();
}
function stageScene(index,keepPlaying=scenario?.running) {
 if (!scenario || !SCENE_STEPS[index]) return;
 history.replaceState(null,'','#/scene/'+scenario.tier.id+'/'+index);
 loadSceneStep(index);
 if(keepPlaying)scenePlay();
}
function renderSceneCaption() {
 const step=SCENE_STEPS[scenario.index];
 const panel=$('#scenario-caption',scenarioRoot);
 if (!panel) return;
 panel.hidden=!scenario.captions || scenario.manual || scenario.review;
 panel.innerHTML=`<div class="scene-script25"><span>${positionOf(step.role).name} · ${step.name}</span><strong>${step.caption}</strong><small>${sceneTierNote(scenario.tier,scenario.index)}</small></div>${scenarioTrack25(scenario.tier,scenario.index)}<span class="scene-time25" aria-hidden="true"><i></i></span>`;
}
function sceneFocus() {
 $$('.scene-highlight').forEach(el=>el.classList.remove('scene-highlight'));
 if(!scenario || scenario.manual || scenario.end || scenario.review)return;
 const target=SCENE_STEPS[scenario.index].target;
 const element=target.startsWith('scene-')?document.getElementById(target):$$('[data-action="'+target+'"]').find(el=>el.getClientRects().length);
 if(element) {
  element.classList.add('scene-highlight');
  const rect=element.getBoundingClientRect();
  const controls=scenarioRoot.getBoundingClientRect();
  if(rect.bottom>controls.top-14 || rect.top<65) element.scrollIntoView({block:'center',behavior:reduceMotion.matches?'instant':'smooth'});
 }
}
function sceneRender() {
 if(!scenario) {scenarioRoot.hidden=true;scenarioRoot.replaceChildren();return;}
 const s=scenario;
 const step=SCENE_STEPS[s.index];
 const focus=scenarioRoot.contains(document.activeElement)?document.activeElement:null;
 const focusAction=focus?.dataset.action,focusId=focus?.id;
 const priorProgress=Number(s.paintedIndex??s.index);
 s.paintedIndex=s.index;
 scenarioRoot.hidden=false;
 scenarioRoot.innerHTML=`<div class="scene-status"><b>${s.tier.name} · 场景演示</b>
 <span>${scenarioStepLabel(s.index)} · ${s.end?'演示完成':s.review?'管理回看':s.manual?'自主体验':step.name}</span>
 ${btn('scene-exit','退出演示','x','btn small')}</div>
 ${s.end?`<div class="scene-finish"><strong>从询盘到结案</strong><span>可回看任意流程节点。</span>${btn('scene-review',s.tier.executive?'回看老板驾驶舱':'回看主管看板','gauge','btn primary')}${btn('scene-jump:0','重新播放','play','btn')}</div>`:'<div id="scenario-caption" aria-live="polite"></div>'}
 <div class="scene-progress"><label class="sr" for="scene-range">跳转流程节点</label>
 <div class="scene-progress-fill" aria-hidden="true"><span style="--prior:${100*priorProgress/9}%;--next:${100*s.index/9}%"></span></div>
 <input type="range" id="scene-range" min="0" max="${SCENE_STEPS.length-1}" step="1" value="${s.index}" aria-valuetext="${step.name}">
 <div class="scene-ticks">${SCENE_STEPS.map((node,i)=>btn('scene-jump:'+i,node.name,'','scene-tick',s.index===i?'aria-current="step"':'')).join('')}</div></div>
 <div class="scene-toolbar">
 ${btn('scene-prev','上一步','chevron-left','btn small',s.index===0?'disabled':'')}
 ${btn('scene-toggle',s.running?'暂停':s.end?'再看本节点':'继续演示',s.running?'pause':'play','btn primary small')}
 ${btn('scene-next','下一步','chevron-right','btn small',s.end?'disabled':'')}
 <label class="scene-rate"><span class="sr">播放倍速</span><select id="scene-speed" aria-label="播放倍速">${[.75,1,1.5,2].map(rate=>`<option value="${rate}" ${rate===s.speed?'selected':''}>${rate}×</option>`).join('')}</select></label>
 ${btn('scene-caption',s.captions?'隐藏字幕':'显示字幕','','btn small')}
 ${btn('scene-manual',s.manual?'返回讲解':'自主体验','hand','btn small')}
 ${btn('scene-full',document.fullscreenElement?'退出全屏':'全屏','maximize','btn small')}
 </div>`;
 renderSceneCaption();sceneFrame25();
 document.body.style.setProperty('--scene-controls-size',(scenarioRoot.offsetHeight+25)+'px');
 if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
 else if(focusAction)Array.from(scenarioRoot.querySelectorAll('button')).find(el=>el.dataset.action===focusAction&&!el.disabled)?.focus({preventScroll:true});
}
function sceneSchedule() {
 const s=scenario;
 if(!s?.running)return;
 s.started=performance.now();
 s.timer=setTimeout(()=>{
  if(scenario!==s || !s.running)return;
  if(s.index===SCENE_STEPS.length-1) {
   scenePause(false);s.end=true;sceneRender();sceneFocus();
  }else stageScene(s.index+1,true);
 },s.remaining/s.speed);sceneFrame25();
}
function scenePause(render=true) {
 const s=scenario;
 if(!s)return;
 clearTimeout(s.timer);s.timer=null;
 if(s.running)s.remaining=Math.max(25,s.remaining-(performance.now()-s.started)*s.speed);
 s.running=false;
 if(render)sceneRender();
}
function scenePlay() {
 if(!scenario || scenario.running)return;
 if(scenario.review || scenario.manual || scenario.end) {
  const remaining=scenario.remaining;
  stageScene(scenario.index,false);
  scenario.remaining=remaining<=30?9000:remaining;
 }
 scenario.running=true;sceneRender();sceneFocus();sceneSchedule();
}
function sceneManual(render=true) {
 if(!scenario || scenario.manual)return;
 scenePause(false);
 scenario.manual=true;sceneFocus();
 if(render)sceneRender();
}
function sceneReview() {
 if(!scenario)return;
 const s=scenario;scenePause(false);
 Object.assign(s,{end:false,manual:true,review:true});
 workspace={tier:s.tier,role:positionOf(s.tier.executive?'executive':'test-lead')};
 showWorkspacePage(s.tier.executive?'executive':'supervisor');
 sceneRender();sceneFocus();
}
function releaseScenario() {
 if(!scenario)return;
 scenePause(false);
 ({boardFilter,boardPeriod,boardMapMode,boardMapTransform,boardMapShape,boardMapHistoryMonth,boardMapRegion,boardMapIntroShown,departmentHistoryMonth,dispatchMode,handoffTab,handoffTeam,handoffDate,handoffQuery}=scenario.priorUI);
 scenario=null;
 for(const key of columnModes.keys())if(key.startsWith('scene/'))columnModes.delete(key);
 for(const key of departmentPeriods.keys())if(key.startsWith('scene/'))departmentPeriods.delete(key);
 document.body.style.removeProperty('--scene-controls-size');
 db=readLocal();
 document.body.classList.remove('scenario-on');
 sceneFocus();sceneRender();
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
}
function sceneExit() {
 const context=scenario?.returnTo;
 releaseScenario();
 if(!context){setPortalRoute([]);return;}
 activateWorkspace(context.tier,context.role);
 setPortalRoute(context.parts,context.view);
}
function sceneFullscreen() {
 const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 action?.catch(()=>showToast('当前浏览器无法开启全屏'));
 if(!action)showToast('当前浏览器无法开启全屏');
}
function sceneAction(key,a,b) {
 switch(key) {
  case 'scene-overview': sceneOverview();return true;
  case 'scene-choose': sceneChoose(Number(a)||0);return true;
  case 'scene-start': unwindDrawerBeforeRoute(()=>startScenario(a,b));return true;
 }
 if(!scenario || !key.startsWith('scene-'))return false;
 const handlers={
  'scene-exit':sceneExit,'scene-toggle':()=>scenario.running?scenePause():scenePlay(),
  'scene-prev':()=>stageScene(scenario.index-1),'scene-next':()=>scenario.index===9?
   (scenePause(false),scenario.end=true,sceneFocus(),sceneRender()):stageScene(scenario.index+1),
  'scene-jump':()=>stageScene(Number(a),scenario.end || scenario.running),
  'scene-manual':()=>scenario.manual?stageScene(scenario.index,false):sceneManual(),
  'scene-caption':()=>{scenario.captions=!scenario.captions;sceneRender();},
  'scene-review':sceneReview,'scene-full':sceneFullscreen
 };
 if(Object.hasOwn(handlers,key)) handlers[key]();
 return true;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden && scenario?.running)scenePause();});
document.addEventListener('fullscreenchange',()=>{if(scenario)sceneRender();});
window.addEventListener('resize',()=>{
 if(scenario)document.body.style.setProperty('--scene-controls-size',(scenarioRoot.offsetHeight+25)+'px');
});
document.addEventListener('change',event=>{
 if(!scenario)return;
 if(event.target.id==='scene-range')stageScene(Number(event.target.value));
 if(event.target.id==='scene-speed'){
  const playing=scenario.running;scenePause(false);
  scenario.speed=Number(event.target.value);
  if(playing)scenePlay();else sceneRender();
 }
});
document.addEventListener('pointerdown',event=>{
 if(scenario?.running && !scenarioRoot.contains(event.target) && !event.target.closest('#toast'))sceneManual();
},true);
document.addEventListener('keydown',event=>{
 if(!scenario || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
    event.target.closest('input,textarea,select,button,[contenteditable]') || $('#dialog').open)return;
 if(event.key===' '){event.preventDefault();scenario.running?scenePause():scenePlay();}
 if(event.key==='ArrowLeft' || event.key==='ArrowRight'){
  event.preventDefault();stageScene(scenario.index+(event.key==='ArrowLeft'?-1:1));
 }
});
