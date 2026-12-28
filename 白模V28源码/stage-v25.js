/* Stateful, interruption-safe role stage. Mesh motion updates only while in use. */
let activeStage25=null,activeFlight25=null,jxFlightCamera25=null;
const partNames25=[['钢化玻璃','面板固定'],['密封圈','外壳防护'],['阵列透镜','光学结构'],['灯板','温升'],['导热垫','热传递'],['散热背壳','散热结构'],['驱动电源','电气安全']];
const focus25ByRole=new Map();
const clamp25=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease25=v=>{const k=clamp25(v);return k*k*(3-2*k)};
function roleArt25(role,draft=false){
 if(role.id==='sales-rep')return lightArt25(draft?'draft':'compact');
 if(role.scope==='company')return globeArt25();
 const scene=role.scene||departmentOf(role.department).scene;
 const id='tool'+ ++artSeq25;
 const m=draft?'#f5faf8':'url(#'+id+')',g=draft?'#f4faf8':'#0e6559',k=draft?'#bddbd3':'#73bba9',p='#f9fcfb',s='#31645b';
 const R=(x,y,w,h,r=4,fill=m)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
 let body='';
 if(scene==='test')body=`${R(38,33,219,138,12,g)}${R(29,42,220,141,12)}${R(45,56,142,108,5,g)}<rect x="50" y="61" width="132" height="98" fill="url(#grid${id})" stroke="none"/><path d="M46 114q14-53 28 0t28 0t28 0t28 0t27 0" stroke="${draft?s:'#85fdd1'}" stroke-width="2.4" fill="none"/>
  ${repeat25(2,i=>`<circle cx="${207+i*24}" cy="74" r="9" fill="${p}"/>`)}${repeat25(9,i=>R(199+i%3*14,96+Math.floor(i/3)*14,9,6,2,p))}${R(199,144,39,11,3,k)}`;
 else if(scene==='qa')body=`${R(39,152,209,22,5,g)}${R(56,46,11,110)}${R(220,46,11,110)}${R(48,34,191,21,6,g)}${R(93,90,101,61,5)}${R(86,82,114,15,4,k)}${repeat25(16,i=>R(116+i*3.6,112,1+(i%2),18,0,g))}<path d="M61 58H225L202 92H75Z" fill="#86efd968" stroke="#519c88"/>`;
 else{
  body=`<g transform="rotate(-12 140 100)">${R(72,18,136,177,10,g)}</g><g transform="rotate(-5 140 100)">${R(79,19,140,177,9,k)}</g><g transform="rotate(6 140 100)">${R(86,13,143,177,9,draft?p:m)}
  ${R(100,30,39,5,2,g)}${R(100,44,105,3,1,k)}
  ${repeat25(5,i=>R(100,68+i*14,56+(i%3)*20,3,1,i%2?k:g))}
  ${scene==='office'?`<circle cx="190" cy="70" r="15" fill="${k}"/>${R(168,89,44,19,9,k)}`:''}
  <circle cx="187" cy="153" r="19" fill="${draft?p:scene==='money'?'#f0db98':k}"/><circle cx="187" cy="153" r="15" fill="none"/>
  ${scene==='money'?'<text x="187" y="161" text-anchor="middle" font-size="20" fill="#375953" stroke="none">¥</text>':'<path d="M179 153l6 6 10-13" stroke="#27675b" stroke-width="3" fill="none"/>'}</g>`;
 }
 return `<svg class="role-art" viewBox="0 0 286 212" aria-hidden="true"><defs><linearGradient id="${id}" x2=".7" y2="1"><stop stop-color="#fff"/><stop offset=".6" stop-color="#eaf3f2"/><stop offset="1" stop-color="#c1d5d1"/></linearGradient><pattern id="grid${id}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" stroke="#84bfb6" fill="none" opacity=".5"/></pattern></defs><g stroke="${s}" stroke-width="1.2">${body}</g><g stroke="#63968b" stroke-width=".9" fill="none"><path d="M14 65V15h40m176 0h40v50M14 152v45h40m176 0h40v-45"/><path opacity=".4" stroke-dasharray="2 4" d="M0 105h286M143 0v212"/></g></svg>`;
}
function sceneMarkup25(tier,role,department,preview=false){
 const kind=role.scene||department.scene,expr=LOGIN_SCENES[kind],lamp=role.id==='sales-rep',exec=role.scope==='company';
 const rich=tier.id==='c',wire=tier.id==='a',globe=rich&&exec;
 const topics=roleLabels25(role,kind),labels=lamp?partNames25.map(x=>x[0]):topics;
 const picks=lamp?[0,1,2,3,4,5,6]:[0,1,2];
 const model=`<div class="stage-actor" data-kind="${kind}">
 <div class="stage-media">${exec&&!rich?`<svg class="scene-atlas" viewBox="0 0 2048 1024" aria-hidden="true"><path fill="#70b09d" stroke="#165b4d" stroke-width="1.2" d="${JX_EARTH_LAND}"/></svg>`:roleArt25(role,wire)}</div>
 ${!wire&&(!exec||globe)?`<canvas class="model25" tabindex="0" aria-label="${h(role.subject)}，${globe?'方向键旋转，Home 复位':rich?'左右方向键旋转，按部件按钮查看详情':'自动拆解演示'}"></canvas>`:''}
 <div class="login-labels25"></div><i class="model-sweep"></i><div class="model-target25" aria-hidden="true" hidden><svg width="1" height="1"><path/></svg><i></i><span class="focus-caption25"></span></div></div>`;
 const options=!wire&&!exec?`<div class="stage-play">${btn('stage-play','','play','iconbtn','aria-label="播放或暂停" title="播放或暂停"')}<input id="part-progress" type="range" min="0" max="100" value="0" aria-label="拆解进度"><span class="stage-pct">0%</span>${btn('stage-reset','复位','rotate-ccw','quiet')}</div>`:'';
 return `<section class="login-scene jx-stage stage-${kind} ${globe?'stage-world':''}" data-grade="${tier.id}" data-scene="${kind}" data-position="${role.id}" data-preview="${preview}">
 <div class="scene-heading"><div class="scene-id"><span></span>${tier.id==='a'?'结构线稿':globe?'全球经营':exec?'目标市场':tier.id==='b'?'分层演示':'三维交互'}</div><h2>${h(role.subject)}</h2></div>
 <div class="stage-bench">${ringArt25(3)}${globe?'<div class="jade-bench" aria-hidden="true">'+JX_BRAND_SVG+'</div>':''}${model}</div>
 <div class="stage-foot">
 <div class="scene-info" aria-live="polite">${globe?'拖动地球调整视角，进入大屏后保留当前位置':exec?'查看全球业务分布、回款与风险':wire?h(role.action):rich?'拖动旋转，选择部件查看关注点':'拖动进度查看各层结构'}</div>
 ${rich&&!globe?`<div class="part-picks">${picks.map(i=>btn('lamp-part:'+i,labels[i],'','part-choice','aria-pressed="false"')).join('')}</div>`:!globe?`<div class="scene-steps">${topics.map(name=>'<span>'+name+'</span>').join('')}</div>`:''}
 ${options}${globe?btn('home-globe','定位东莞总部','locate-fixed','btn small home25'):''}
 </div></section>`;
}
function unmountStage25(){
 if(!activeStage25)return;
 activeStage25.destroy();activeStage25=null;
}
function mountStage25(el,tier,role){
 unmountStage25();if(!el)return;
 const kind=el.dataset.scene,grade=tier.id,exec=kind==='executive',lamp=role.id==='sales-rep',rich=grade==='c';
 const actor=$('.stage-actor',el),canvas=$('canvas.model25',el),labels=$('.login-labels25',el),info=$('.scene-info',el);
 const pick=$('.part-picks',el),slider=$('#part-progress',el),play=$('[data-action="stage-play"]',el),dot=$('.model-target25',el);
 const instr=globeText25(),caption=roleLabels25(role,kind);
 if(pick){for(const b of $$('.part-choice',pick))b.setAttribute('aria-pressed','false')}
 info.textContent=instr;actor.classList.remove('turning','stage-fallback');
 if(canvas){canvas.hidden=false;$('.scene-id',el).innerHTML='<span></span>'+(exec?'全球经营':rich?'三维交互':'分层演示')}
 function globeText25(){return exec?info.textContent:grade==='a'?role.action:rich?'拖动旋转，选择部件查看关注点':'拖动进度查看各层结构'}
 let model=null,globe=null,dead=false,selected=-1,hover=-1,v=0,lift=0,frame=0,yaw=0,elv=0,drag=null,progress=0,playing=false,listener,observer;
 const playControl=()=>{
  if(!play)return;
  const action=motionFull25()?(playing?'暂停拆解':progress>0&&progress<6000?'继续播放':'播放拆解'):(v>.5?'合拢部件':'展开部件');
  if(play.title===action)return;
  play.title=action;play.setAttribute('aria-label',action);
  play.innerHTML=icon(motionFull25()?(playing?'pause':'play'):(v>.5?'minimize':'layers'),16);
 };
 const finish=()=>{cancelAnimationFrame(frame);playing=false;actor.classList.remove('scanning');playControl()};
 const draw=(flash=0)=>{
  if(dead)return;
  const hit=hover>=0?hover:selected;
  if(model)model.draw(v,lift,flash,hit,yaw,elv);
  if(!model&&!exec&&!canvas?.hidden)actor.style.setProperty('--spread',v);
  if(slider){playControl();slider.value=Math.round(v*100);$('.stage-pct',el).textContent=slider.value+'%'}
  if(dot&&!(hit>=0&&v>.19))dot.hidden=true;
  if(!model&&canvas&&!exec){
   actor.style.setProperty('--spread',v);actor.style.setProperty('--turn',yaw+'rad');
   actor.style.setProperty('--lift',lift);actor.style.setProperty('--rise',elv+'rad');
   $$('.lx-component',actor).forEach(item=>{const c=+item.dataset.part;item.classList.toggle('part-lit',hit===c);item.setAttribute('transform','translate('+([ -134,-78,-28,22,61,102,165][c]*v+(c-3)*3*(1-v))+' '+([32,19,7,-5,-15,-25,-87][c]*v+(3-c)*1.5*(1-v))+')')});
  }
  if(dot&&hit>=0&&v>.19){
   const point=model?model.at(hit):fallbackPart25(actor,hit);
   pointerLabel25(actor,dot,lamp?partNames25[hit]:[caption[hit]],point);
  }
 };
 const showInfo=(i,save=false)=>{
  if(!Number.isInteger(i)||i<0){info.textContent=instr;return}
  const pair=lamp?partNames25[i]:[caption[i],role.subject];
  if(!pair)return;
  info.textContent=pair[0]+' · '+pair[1]+(lamp?'　检测关注点':'');
  if(save)focus25ByRole.set(role.id,{title:pair[0],detail:pair[1],part:i});
 };
 const tween=(to,ms=520)=>{
  finish();const orig=v,fromLift=lift,at=performance.now();
  if(!motionFull25()){v=to;lift=to;draw();return}
  const run=now=>{const t=clamp25((now-at)/ms);v=orig+(to-orig)*ease25(t);lift=fromLift+(to-fromLift)*ease25(t);draw();if(t<1)frame=requestAnimationFrame(run)};
  frame=requestAnimationFrame(run);
 };
 const mark=(i,save=true)=>{
  if(i<0||i>=(lamp?7:3))return;
  progress=0;finish();selected=i;hover=-1;
  showInfo(i,save);$$('.part-choice',el).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  if(v<.8)tween(1,450);else draw();
 };
 function reset(){
  finish();yaw=elv=0;selected=hover=-1;progress=0;
  focus25ByRole.delete(role.id);
  showInfo(-1);$$('.part-choice',el).forEach(b=>b.setAttribute('aria-pressed','false'));
  tween(reduceMotion.matches?1:0);
 }
 function playDemo(){
  if(playing){finish();return}
  if(!motionFull25()){if(v>.5){selected=hover=-1;focus25ByRole.delete(role.id);showInfo(-1);$$('.part-choice',el).forEach(b=>b.setAttribute('aria-pressed','false'))}tween(v>.5?0:1);return}
  if(progress>=6000||progress===0){progress=0;focus25ByRole.delete(role.id);selected=-1;hover=-1;yaw=elv=0;$$('.part-choice',el).forEach(b=>b.setAttribute('aria-pressed','false'))}
  cancelAnimationFrame(frame);const zero=performance.now()-progress;
  playing=true;playControl();let cue=-99;
  const loop=now=>{
   if(dead)return;
   progress=Math.min(6000,now-zero);const time=progress/1000;
   v=time<1?0:time<3?ease25((time-1)/2):time<4.5?1:1-ease25((time-4.5)/1.38);
   lift=ease25(time)*(1-ease25((time-4.65)/1.35));
   const index=time<3||time>=4.55?-1:Math.min(2,Math.floor((time-3)/.51));
   if(index!==cue){cue=index;hover=index<0?-1:(lamp?[1,3,6][index]:index);showInfo(hover)}
   actor.classList.toggle('scanning',time>3&&time<4.51);
   draw(Math.max(0,1-Math.abs(time-5.85)/.15));
   if(time<6)frame=requestAnimationFrame(loop);else{finish();hover=-1;showInfo(-1);draw()}
  };
  frame=requestAnimationFrame(loop);
 }
 const fallback=()=>{
  if(!canvas)return;canvas.hidden=true;actor.classList.remove('live-model');
  if(exec)paintPlanets25(el);else $('.stage-media',actor).innerHTML=lamp?lightArt25('exploded',{driver:true}):paperFallback25(role,caption);
  actor.classList.add('stage-fallback');
  if(exec)info.textContent='当前设备使用轻量地球，进入后可查看浮雕地图';
  else $('.scene-id',el).innerHTML='<span></span>分层图解 · 轻量模式';
 };
 const cleanup=()=>{
  if(dead)return;dead=true;finish();observer?.disconnect();listener?.abort();globe?.dispose();model?.dispose();globe=model=null;
 };
 activeStage25={el,role,actor,reset,playDemo,mark,finish,draw,dispose:cleanup,destroy:cleanup,view:()=>globe?.view(),get model(){return model},get globe(){return globe},get v(){return v},get lift(){return lift},get yaw(){return yaw},get elv(){return elv}};
 if(!canvas){paintPlanets25(el);return}
 if(!exec)focus25ByRole.delete(role.id);
 try{
  if(exec){
   globe=JXVisual.mountGlobe(canvas,labels,[],{embedded:true,brand:JX_BRAND_SVG,intro:motionFull25(),motion:motionFull25(),loss:fallback});
  }else model=lamp?JXVisual.mountLamp(canvas):JXVisual.mountStudio(canvas,role.id,kind,caption,role.subject);
  if(globe||model)actor.classList.add('live-model');else fallback();
 }catch(error){fallback()}
 if(exec)return;
 listener=new AbortController();const signal=listener.signal;
 const listen=(target,event,fn)=>target.addEventListener(event,fn,{signal});
 listen(canvas,'webglcontextlost',e=>{e.preventDefault();model?.dispose();model=null;fallback();draw()});
 if(slider)listen(slider,'input',()=>{
  finish();hover=-1;v=Number(slider.value)/100;progress=0;lift=v;draw();showInfo(selected);
 });
 if(rich){
  listen(actor,'pointerdown',e=>{
   if(e.button!==0||e.target.closest('button'))return;
   finish();drag={id:e.pointerId,x:e.clientX,y:e.clientY,az:yaw,el:elv,moved:false,part:e.target.closest('[data-part]')?.dataset.part};
   actor.setPointerCapture(e.pointerId);actor.classList.add('turning')
  });
  listen(actor,'pointermove',e=>{
   if(drag&&drag.id===e.pointerId){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)<4)return;
    drag.moved=true;hover=-1;yaw=drag.az+dx*.009;elv=clamp25(drag.el+dy*.005,-.75,.65);draw();
   }else if(!playing&&model&&e.pointerType!=='touch'){
    const part=model.hit(e.clientX,e.clientY);
    if(part!==hover){hover=part;showInfo(part>=0?part:selected);draw()}
   }
  });
  listen(actor,'pointerup',e=>{
   if(drag&&!drag.moved){
    const i=model?model.hit(e.clientX,e.clientY):drag.part;
    if(i!=null&&i>=0)mark(+i);else if(!model)tween(v>.5?0:1);
   }
  });
  listen(actor,'lostpointercapture',()=>{drag=null;actor.classList.remove('turning')});
  listen(actor,'pointerleave',()=>{if(!drag&&!playing){hover=-1;draw();showInfo(selected)}});
  listen(canvas,'keydown',e=>{if(e.key==='Home'){e.preventDefault();reset();return}if(!e.key.startsWith('Arrow'))return;e.preventDefault();finish();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.25:.25;else elv=clamp25(elv+(e.key==='ArrowUp'?-.17:.17),-.75,.65);draw()});
 }
 observer=new ResizeObserver(()=>draw());observer.observe(actor);
 if(motionFull25())playDemo();else{v=lift=1;draw()}
}
function stageAction25(key,a){
 if(key==='lamp-part'){activeStage25?.mark(Number(a));return true}
 if(key==='stage-play'){activeStage25?.playDemo();return true}
 if(key==='stage-reset'){activeStage25?.reset();return true}
 return false;
}

function stopFlight25(){
 const f=activeFlight25;if(!f)return;
 activeFlight25=null;
 f.guard.abort();cancelAnimationFrame(f.pack);clearTimeout(f.end);f.ghost?.remove();
 if(f.dest)f.dest.style.removeProperty('visibility');
 f.effects.forEach(a=>a.cancel());f.stage.destroy();jxFlightCamera25=null;
}
function prepareFlight25(tier,role){
 stopFlight25();const s=activeStage25;
 if(!s||!s.el.isConnected||s.role.id!==role.id||!motionFull25()){unmountStage25();return null}
 s.finish();activeStage25=null;
 const f={stage:s,tier,role,from:s.actor.getBoundingClientRect(),effects:[],guard:new AbortController()};
 if(role.scope==='company'&&s.globe)jxFlightCamera25=s.view();
 if(tier.id!=='a'){
  const ghost=document.createElement('div');ghost.className='jx-continuity stage-'+s.el.dataset.scene;
  Object.assign(ghost.style,{width:f.from.width+'px',height:f.from.height+'px',left:f.from.x+'px',top:f.from.y+'px'});
  s.actor.querySelectorAll('.model-target25,.login-labels25,.model-sweep').forEach(n=>n.style.display='none');
  for(const b of $$('button,canvas',s.actor))b.tabIndex=-1;
  ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.append(s.actor);document.body.append(ghost);f.ghost=ghost;
 }
 activeFlight25=f;
 return f;
}
function finishFlight25(f,tier,role){
 if(!f||activeFlight25!==f)return;
 const grade=tier.id,exec=role.scope==='company',boss3=exec&&grade==='c';
 const duration=grade==='c'?1490:grade==='b'?650:350;
 const home=page===workspaceHomePage(role);
 const dest=home&&(exec?$(boss3&&boardMapChart?'#map-globe-canvas':'.board-map-stage'):isManager()?$('.dept-actor25')||$('.dept-board-title')||$('#main h1'):$('.desk-actor25'));
 const use=!!(dest&&dest.getBoundingClientRect().width&&f.ghost);
 const attach=(node,frames,ms,delay=0,easing='cubic-bezier(.22,.73,.22,1)')=>{
  if(!node)return;
  const a=node.animate(frames,{duration:ms,delay,fill:'backwards',easing});f.effects.push(a);return a
 };
 routeAnimation?.cancel();
 if(use){
  const r=dest.getBoundingClientRect(),dx=r.left+r.width/2-f.from.x-f.from.width/2,dy=r.top+r.height/2-f.from.y-f.from.height/2;
  const scale=boss3?Math.min(r.width,r.height)/Math.min(f.from.width,f.from.height):Math.min(r.width/f.from.width,r.height/f.from.height);
  const fly=duration*(grade==='c'?.87:.85);
  f.dest=dest;dest.style.visibility='hidden';
  const final='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
  const a=attach(f.ghost,[
   {transform:'none',opacity:1},
   {transform:'translate3d(0,-7px,0) scale(1.038)',offset:.18,opacity:1},
   {transform:'translate3d('+(dx*.61)+'px,'+(dy*.59-30)+'px,0) scale('+(1+(scale-1)*.52)+')',offset:.57,opacity:1},
   {transform:final,offset:.89,opacity:1},{transform:final,opacity:0}
  ],fly,0,'cubic-bezier(.32,.07,.21,1)');
  a.onfinish=()=>{if(activeFlight25===f){f.ghost.style.opacity=0;dest.style.removeProperty('visibility')}};
  const at=performance.now(),model=f.stage.model;
  if(model){
   const shrink=now=>{
    if(f!==activeFlight25)return;
    const t=1-ease25((now-at)/(fly*.68));model.draw(t*f.stage.v,t*f.stage.lift,0,-1,t*f.stage.yaw,t*f.stage.elv);
    if(t>0)f.pack=requestAnimationFrame(shrink);
   };f.pack=requestAnimationFrame(shrink);
  }
  setTimeout(()=>{if(f===activeFlight25){dest.style.removeProperty('visibility');attach(dest,[{opacity:0},{opacity:1}],130)}},fly*.79);
 }else if(f.ghost){f.ghost.style.display='none'}
 const elements=exec?$$('.board-overview,.board-risks,.board-hero,.board-flow,.board-shortcuts'):isManager()?$$('.dept-kpis,.dept-charts,.dept-header,.dept-alerts'):$$('.desk25 .page-head,.desk25 .jx-queue,.desk25 .jx-work-layout>.panel,.desk25 .jx-work-layout>div>.panel,.desk25>.panel');
 const step=grade==='c'?50:grade==='b'?40:20;
 for(const [i,el] of elements.entries()){
  const delay=(grade==='c'&&use?600:grade==='b'?90:0)+Math.min(6,i)*step;
  const distance=grade==='c'?23:grade==='b'?15:6;
  attach(el,[{opacity:0,transform:exec?'translateX('+(i%2?distance:-distance)+'px)':'translateY('+distance+'px)'},{opacity:1,transform:'none'}],grade==='c'?470:grade==='b'?310:215,delay);
 }
 if(grade==='c'&&home)attach($(exec?'.jade-bench':'.desk-ornament'),[{opacity:0,transform:'scale(.91)'},{opacity:1,transform:'scale(1)'}],780,100);
 f.end=setTimeout(stopFlight25,duration+40);
 for(const type of ['pointerdown','keydown','wheel','resize','popstate'])window.addEventListener(type,stopFlight25,{once:true,capture:true,signal:f.guard.signal});
 jxFlightCamera25=null;
}
