/* C · the entire illustration is a pull target. Dragging is a preview, never a workflow write. */
function bindObjectPull25(surface){
 const stage=$('.desk-actor25',surface),lamp=!!$('.light-art',stage);
 const layers=workObjectLayers25(''),button=$('.desk-object [data-action="object-open"]');
 surface.insertAdjacentHTML('beforeend','<div class="pull-cards25">'+layers.map((layer,i)=>'<span style="--n:'+i+';--max:'+layers.length+'">'+icon(layer.ico,15)+h(layer.name)+'</span>').join('')+'</div><span class="pull-hint25">'+icon('move-horizontal',13)+' 拖开查看</span>');
 let drag=null,skipClick=false,cooldown=0;
 const decorate=(t=0)=>{
  surface.style.setProperty('--pull',t);
  if(!lamp)return;
  for(const part of $$('.lx-component',stage)){
   const i=Number(part.dataset.part);
   part.style.translate=(((i-2.5)*t*13.3).toFixed(1))+'px '+(((2.5-i)*t*3.4).toFixed(1))+'px';
  }
 };
 const go=()=>{
  if(!surface.isConnected||$('#dialog').open)return;
  button?.focus({preventScroll:true});openObject25('',true);
 };
 surface.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||reduceMotion.matches)return;
  clearTimeout(cooldown);skipClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:0};
 });
 surface.addEventListener('pointermove',e=>{
  const r=surface.getBoundingClientRect();
  if(motionFull25()&&e.pointerType!=='touch'){
   surface.style.setProperty('--ox',(e.clientX-r.left)/r.width*100+'%');surface.style.setProperty('--oy',(e.clientY-r.top)/r.height*100+'%');
  }
  if(!drag||e.pointerId!==drag.id||!e.buttons)return;
  const d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  if(d<6&&!drag.t)return;
  if(!drag.t){surface.setPointerCapture(e.pointerId);surface.classList.add('pulling25')}
  drag.t=clamp25(d/Math.max(47,Math.min(116,r.width*.32)));
  decorate(drag.t);
 });
 const release=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;
  surface.classList.remove('pulling25');decorate();
  if(d.t>0){
   skipClick=true;cooldown=setTimeout(()=>skipClick=false,300);
   if(d.t>=.44&&e.type==='pointerup')go();
  }
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,release);
 surface.addEventListener('click',e=>{e.preventDefault();if(!skipClick)go();skipClick=false});
}
function splitSketch25(which='both'){
 const names=which==='both'?['安规','EMC']:which==='safety'?['安规']:['EMC'];
 return `<section class="lane-schematic25" aria-label="派工路径" aria-live="polite">
 <span>同一订单</span><i class="lane-edge25"></i>
 <div>${names.map((name,i)=>'<b style="--j:'+i+'">'+name+'工单</b>').join('')}</div><i class="lane-edge25 join"></i>
 <span>报告复核</span></section>`;
}
function paymentSketch25(which='full'){
 const parts=which==='terms'?['核验老客户','财务主管特批','签发并归档','待收尾款','收齐核销后结案']:['应收核对','收齐并核销','人工签发','归档结案'];
 return '<ol class="payment-path25" aria-live="polite">'+parts.map((item,i)=>'<li style="--j:'+i+'">'+item+'</li>').join('')+'</ol>';
}
function pathDemo25(layer){
 if(!['money','test','cert'].includes(layer))return '';
 const test=layer==='test';
 const choices=test?[['both','双工单'],['safety','仅安规'],['emc','仅 EMC']]:[['full','全款'],['terms','老客户分期']];
 return `<div class="path-demo25"><div class="path-demo-head25"><b>${test?'检测派工':'收款与放行'}</b><small>流程预览</small></div>
 <div class="path-controls25" role="group" aria-label="切换演示路径">${choices.map(([key,label],i)=>btn((test?'lane-demo:':'payment-demo:')+key,label,'','path-mode25','aria-pressed="'+(i===0)+'"')).join('')}</div>
 <div class="path-sketch25">${test?splitSketch25():paymentSketch25()}</div>
 <p>${test?'检测可分开派工，签约金额只按同一订单统计一次。':'签发还需资料齐全、报告复核通过及稽核主管确认。'}</p></div>`;
}
function changePathDemo25(key,param,button){
 const el=button.closest('.path-demo25');
 if(!el)return;
 for(const b of $$('.path-mode25',el))b.setAttribute('aria-pressed',String(b===button));
 $('.path-sketch25',el).innerHTML=key==='lane-demo'?splitSketch25(param):paymentSketch25(param);
}
function openStackFromCard25(el,expanded){
 const actor=$('.stack-asset',el),from=$('.desk-actor25');
 if(expanded&&!reduceMotion.matches){
  const stack=$('.jx-stack',el);
  if(!stack?.isConnected)return;
  stack.getBoundingClientRect();updateStack25(el,1);
 }
 if(!motionFull25()||!from||!actor||!from.getClientRects().length||innerWidth<790)return;
 const r=from.getBoundingClientRect(),q=actor.getBoundingClientRect();
 if(!q.width||!q.height)return;
 const x=r.left+r.width*.5-q.left-q.width*.5,y=r.top+r.height*.5-q.top-q.height*.5;
 const f=clamp25(Math.min(r.width/q.width,r.height/q.height),.36,1.24);
 actor.animate([{translate:x+'px '+y+'px',scale:String(f),opacity:.65},{translate:'0px -3px',scale:'1.014',opacity:1,offset:.8},{translate:'0px 0px',scale:'1',opacity:1}],{duration:480,easing:'cubic-bezier(.18,.65,.25,1)'});
}
