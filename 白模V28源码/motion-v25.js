/* Brand, motion preferences and the three instrument cards. */
const motionModes25={
 full:['完整体验','首次打开播放品牌开场，保留物件拆解与空间转场。','play'],
 daily:['日常办公','缩短页面切换，直接进入岗位，保留必要反馈。','briefcase-business'],
 reduce:['减少动态效果','静态展示物件与资料，关闭视差、惯性和大幅移动。','pause']
};
const motionButton25=(nav=false)=>btn('motion-settings','<span>'+(nav?'动效设置':'动效')+'</span>','sliders-horizontal',nav?'nav-item motion-entry':'btn js-motion-entry','title="动效设置" aria-label="动效设置"');
function motionSettings25(){
 drawer('motion-settings','动效设置','sliders-horizontal',
  '<div class="motion-choices">'+Object.entries(motionModes25).map(([id,[name,desc,ico]])=>btn('set-motion:'+id,
  '<span><b>'+name+'</b><small>'+desc+'</small></span>'+(id===motionSetting?icon('check',19):''),ico,'motion-choice','aria-pressed="'+(id===motionSetting)+'"')).join('')+
  '</div><p class="motion-hint">'+(systemMotion.matches?'系统已开启减少动态效果，当前以系统设置为准。':'偏好保存在当前浏览器，适用于三个版本。')+'</p>','','centered');
}
function setMotion25(value,manual=true){
 if(!Object.hasOwn(motionModes25,value))return;
 motionSetting=value;
 if(manual)try{localStorage.setItem(jxMotionKey,value)}catch{}
 document.documentElement.dataset.motion=motionLevel();
 if(reduceMotion.matches){
  document.getAnimations().forEach(a=>{if(a.playState==='running')try{a.finish()}catch{a.cancel()}});
  stopFlight25();brandDismiss();
 }
 if(manual)closeDrawer(true);
 const scene=$('#portal:not([hidden]) .jx-stage');
 if(scene)mountStage25(scene,tierOf(scene.dataset.grade),positionOf(scene.dataset.position));
 if(inWorkspace()&&page==='executive')boardMapSetup25();
 if(inWorkspace()&&page==='supervisor'&&reduceMotion.matches){stopBoardMap();departmentBoardSetup();}
 if(manual)showToast('已切换至'+motionModes25[motionLevel()][0]);
}
systemMotion.addEventListener('change',()=>setMotion25(motionSetting,false));
function versionHome25(){
 const captions=[
  ['STANDARD','日常业务办理','六部门业务台账','资料自动带入，人工交接','文字助手与主管看板'],
  ['COLLABORATIVE','跨部门协同','自动派发与跨岗催办','工程核价与排期建议','语音助手与老板驾驶舱'],
  ['FLAGSHIP','智能经营决策','条件分支与并行会签','方案对比与项目副驾','三维经营大屏与历史回放']
 ];
 return portalHeader(null,btn('brand-replay','<span>重播开场</span>','play','btn brand-replay','aria-label="重播品牌开场"')+
  btn('local-data','<span>本地数据</span>','database','btn data-entry','aria-label="本地数据管理"'))+
 `<div class="portal-content tier-picker v25-landing">
 <div class="landing-title"><div><h1 tabindex="-1">经续检测智能平台</h1><p>选择版本，进入部门与岗位工作台</p></div>
 <span class="offline-stamp"><i></i> ${isDemoData27()?'离线演示 · 模拟数据':'离线白模'} <b>V2.8</b></span></div>
 <div class="tier-grid">${TIERS.map((t,i)=>{
  const [en,tag,...features]=captions[i];
  return `<article class="tier-card tier-${t.id} jx-grade" data-grade="${t.id}" style="--order:${i}">
   <div class="tier-art" aria-hidden="true">${ringArt25()}<span class="grade-code"><b>${t.id.toUpperCase()}</b>${en}</span>
    <div class="art-float">${i===2?globeArt25():lightArt25(i?'exploded':'draft')}</div>
    <div class="reg-cross">+</div><i class="grade-reflection"></i>
   </div>
   <div class="grade-body"><div class="grade-title"><h2>${t.name.slice(2)}</h2><span>${tag}</span></div>
   <ul>${features.map(feature=>'<li>'+icon('check',16)+feature+'</li>').join('')}</ul>
   ${btn('roles:'+t.id,`<span>进入体验<span class="visually-hidden">${t.name}</span></span>`,'arrow-right','btn tier-enter magnetic25','aria-label="进入体验 '+t.name+'"')}
   </div></article>`;
  }).join('')}</div>
  <section class="scenario-hero experience25" aria-labelledby="scenario-title">
   <div class="scenario-copy"><div class="experience-kicker">${icon('workflow',15)}业务场景演示</div>
   <h2 id="scenario-title">一盏投光灯，如何从询盘走到结案？</h2>
   <div class="form-actions">${btn('scene-choose:0','开始场景演示','play','btn primary magnetic25')}${btn('scene-overview','查看流程','arrow-right','btn experience-list')}</div></div>
   <div class="specimen25" aria-hidden="true">${ringArt25()}<div class="spec-plate">${lightArt25('compact')}</div><div class="spec-id">100W LED<span>户外投光灯</span></div></div>
   <div class="scenario-stops" aria-label="演示节点">${SCENE_STEPS.map((step,i)=>btn('scene-choose:'+i,`<span aria-hidden="true"></span>${step.name}`,'','scene-stop')).join('')}</div>
  </section></div>`;
}
let activeCard25=null;
const motionFull25=()=>motionLevel()==='full';
function rotatePreview25(card,hot){
 const canvas=$('.jade-planet',card);if(!canvas||!motionFull25())return;
 cancelAnimationFrame(canvas._turn);
 const from=canvas._lon??91,to=hot?114:91,at=performance.now();
 const step=now=>{
  if(!canvas.isConnected||!motionFull25())return;
  const t=Math.min(1,(now-at)/480);
  canvas._lon=from+(to-from)*(1-(1-t)**3);
  if(canvas.width>300)canvas.width=canvas.height=288;
  paintPlanet25(canvas,canvas._lon,21);
  if(t<1)canvas._turn=requestAnimationFrame(step);
 };
 canvas._turn=requestAnimationFrame(step);
}
function initPortal25(stage,tier,role){
 stopFlight25();unmountStage25();
 const landing=stage===''||!stage;
 document.documentElement.dataset.screen=stage||'landing';
 if(landing){
  for(const card of $$('.jx-grade',portalRoot)){
   const canvas=$('.jade-planet',card);if(canvas){canvas.width=canvas.height=342;paintPlanet25(canvas,91,21);canvas.dataset.drawn='yes'}
   card.onpointerenter=()=>rotatePreview25(card,true);
   card.onpointerleave=()=>{rotatePreview25(card,false);card.style.setProperty('--dx','0px');card.style.setProperty('--dy','0px')};
   card.onpointermove=e=>{if(!motionFull25()||e.pointerType==='touch')return;
    const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    card.style.setProperty('--dx',((x-.5)*11)+'px');card.style.setProperty('--dy',((y-.5)*8)+'px');card.style.setProperty('--glint',x*100+'%')};
   card.onclick=e=>{if(!e.target.closest('button')&&!getSelection()?.toString())$('.tier-enter',card).click()};
  }
 }else if(stage==='login')mountStage25($('.jx-stage',portalRoot),tier,role);
 else if(stage==='roles'){
  const art=$('.executive-art',portalRoot);
  if(art){
   art.innerHTML=tier.immersive?ringArt25()+globeArt25():`<svg class="role-map" viewBox="0 0 2048 1024" aria-hidden="true"><path d="${JX_EARTH_LAND}" fill="#8ed8bd" stroke="#e3fff5" stroke-width="2"/></svg>`;
   paintPlanets25(art);
  }
 }
}
function v25Action(key,a,b,c,element){
 if(key==='motion-settings'){motionSettings25();return true}
 if(key==='set-motion'){setMotion25(a);return true}
 if(key==='home-globe'){if(activeStage25?.globe){activeStage25.globe.focus('dongguan',1);return true}boardMapZoom('reset');if(boardMapChart?.focus)boardMapChart.focus('dongguan',1);return true}
 if(stageAction25(key,a,element))return true;
 if(workAction25(key,a,b,c,element))return true;
 return false;
}
document.addEventListener('pointermove',e=>{
 if(!motionFull25()||e.pointerType==='touch')return;
 const hit=e.target.closest('.magnetic25,html[data-tier="c"] .btn.primary');
 if(hit!==activeCard25){
  activeCard25?.style.removeProperty('--mx');activeCard25?.style.removeProperty('--my');activeCard25=hit;
 }
 if(!hit)return;
 const q=hit.getBoundingClientRect();hit.style.setProperty('--mx',((e.clientX-q.left)/q.width-.5)*6+'px');
 hit.style.setProperty('--my',((e.clientY-q.top)/q.height-.5)*5+'px');
},{passive:true});
function introParts25(){
 const paths=new DOMParser().parseFromString(JX_BRAND_SVG,'image/svg+xml');
 return ['outer','middle','inner'].map((ring,i)=>{
  const d=paths.querySelector('.ring-'+ring).getAttribute('d'),id='jx-jade-'+i;
  return `<span class="calibration-ring" style="--j:${i};--off:${[76,126,166][i]}px;--az:${[-32,36,-54][i]}deg"><svg viewBox="0 0 1280 1280">
   <defs><linearGradient id="${id}" x1="0" y1=".1" x2=".78" y2=".92">
   <stop stop-color="#073b32"/><stop offset=".18" stop-color="#38b79c"/><stop offset=".35" stop-color="#04775f"/><stop offset=".62" stop-color="#034c45"/><stop offset=".83" stop-color="#118370"/><stop offset="1" stop-color="#003b34"/></linearGradient></defs>
   ${repeat25(7,k=>`<path fill="${k===0?'#012c2a':'#03483c'}" transform="translate(0 ${(7-k)*3.2})" d="${d}"/>`)}
   <path d="${d}" fill="url(#${id})" stroke="#6dd7b2" stroke-width="2"/></svg></span>`;
 }).join('');
}
function landingReveal25(){
 if(!motionFull25())return;
 for(const [i,el] of $$('.jx-grade').entries()){
  el.animate([{transform:'translate3d(0,29px,0) scale(.973)',opacity:0},{opacity:1,transform:'translate3d(0,-2px,0) scale(1)',offset:.8},{opacity:1,transform:'none'}],{duration:490,delay:105+i*52,fill:'backwards',easing:'cubic-bezier(.2,.74,.24,1)'})
 }
 $('.experience25')?.animate([{opacity:0,transform:'translateY(17px)'},{opacity:1,transform:'none'}],{duration:420,delay:305,fill:'backwards',easing:'ease-out'});
}
