/* Shared queues, different task surfaces. The practice object is deliberately never persisted. */
const officePath25={
 'sales-rep':['登记询盘','确认报价','跟单核对'], 'order-coordinator':['资料核对','预登记','交接派工'],
 'geo-operator':['选题','内容审核','渠道分发'],engineer:['接收工单','检测记录','报告复核'],
 'equipment-keeper':['设备点检','校准','维护'],certifier:['资料核对','制证','签发复核'],
 'sample-keeper':['预登记','接收样品','领用退回'],'quality-specialist':['监测','复核','整改验证'],
 'finance-specialist':['确认应收','核对到账','核销放行'],'admin-buyer':['申请','采购','入库'],
 'training-specialist':['安排课程','发布测验','考核反馈'],'new-hire':['学习','练习','考核']
};
function objectEntry25(role){
 const isProject=roleAllows('project-view');
 const chosen=focus25ByRole.get(role.id);
 const label=isProject?'拆开一笔业务':'展开岗位任务';
 const hint=chosen?chosen.title+' · '+chosen.detail:(isProject?'资料、检测、收款、证书':officePath25[role.id]?.join(' · ')||role.action);
 return `<section class="desk-object"><div class="desk-object-copy"><span class="desk-kicker">${icon('layers',15)}${isProject?'业务流程体验':'岗位操作指南'}</span>
 <h2>${label}</h2><p>${h(hint)}</p>
 ${btn('object-open',isProject?'展开项目':'查看任务','arrow-up-right','btn primary small magnetic25')}</div>
 <div class="desk-object-visual" aria-hidden="true"><div class="desk-ornament">${ringArt25(2)}</div><div class="desk-actor25">${roleArt25(role)}</div></div></section>`;
}
function buildDesk25(role,active,data,short,utilities,saved){
 const t=currentTier().id,options=Object.entries(WORK_QUEUE);
 const shortcuts=short.map(([action,name,ico])=>btn(action,`<span>${h(name)}</span>`,ico,'desk-fast')).join('');
 const office=utilities.map(([action,name,ico])=>btn(action,`<span>${h(name)}</span>`,ico,'desk-utility')).join('')+btn('case-list','<span>专项办理</span>','folders','desk-utility');
 const tabs=`<div class="jx-queue-tabs" role="group" aria-label="待办分类">${options.map(([id,name],index)=>btn('work-queue:'+id,
  `<span>${icon(['inbox','clock','rotate-ccw','bell'][index],17)}${name}</span><strong>${data[id].length}</strong>`,'',id===active?'jx-queue active':'jx-queue','aria-pressed="'+(id===active)+'"')).join('')}</div>`;
 const list=data[active].length?queueRows(data[active].slice(0,12))+(data[active].length>12?btn('v24:queue:'+active,'查看全部','arrow-right','quiet'):''):
  `<div class="desk-empty"><span class="inbox25" aria-hidden="true">${icon('inbox',33)}<i></i></span>
   <h3>暂无${WORK_QUEUE[active]}事项</h3><p>任务和申请将按当前状态显示在这里。</p></div>`;
 const inbox=`<section class="panel desk-inbox">${sectionHead('list-checks',WORK_QUEUE[active],btn('v24:queue:'+active,'查看全部','arrow-right','quiet'))}${list}</section>`;
 const actionsPanel=`<section class="panel desk-quick">${sectionHead('bolt','岗位常用操作')}<div class="desk-fast-grid">${shortcuts}</div></section>`;
 const common=`<section class="panel desk-commons">${sectionHead('briefcase-business','日常办公')}<div class="desk-utilities">${office}</div></section>`;
 const title=pageHead(role.title,departmentOf(role.department).name+'  ·  '+currentTier().name,
  short[0]?btn(short[0][0],short[0][1],'plus','btn primary magnetic25'):'');
 const strip=t==='b'?`<section class="desk-relay"><div class="relay-title"><div><span class="desk-kicker">${icon('workflow',16)}协同路径</span><p>${h(role.subject)}</p></div>
  <span class="desk-actor25">${roleArt25(role)}</span></div>
  <div class="relay-track">${(officePath25[role.id]||['办理','核对','完成']).map((step,i)=>`<span><i>0${i+1}</i>${step}</span>`).join('')}<i class="relay-token" aria-hidden="true">${icon('file-text',19)}</i></div>
  <div class="relay-action">${btn('relay-preview','预览交接','play','btn small')+btn('nav:handoffs','协同交接','arrow-up-right','quiet')}</div></section>`:'';
 const intro=t==='c'?`<div class="desk-pair25">${objectEntry25(role)}${actionsPanel}</div>`:strip;
 const staff=t==='c'?common:actionsPanel+common;
 const content=`<div class="jx-work-layout">${inbox}<div class="jx-work-secondary">${staff}</div></div>`;
 return `<div class="desk25 desk-${t}">${title}${t==='c'?tabs+intro:intro+tabs}${content}${homeConvenience()}${saved}</div>`;
}
const objectLayers25=[
 {id:'files',name:'资料与样品',ico:'folders',label:'核对询盘、订单及送样清单',modules:['inquiries','quotes','orders','samples','clients','followups'],pages:['intake','sample-intake']},
 {id:'test',name:'检测与报告',ico:'flask-conical',label:'查看工单、检测记录与报告复核',modules:['jobs','labreports','readings'],pages:['dispatch','testing','review']},
 {id:'money',name:'收款与核销',ico:'wallet',label:'核对应收、回款及放行条件',modules:['receivables','invoices','costs'],pages:['settlement']},
 {id:'cert',name:'证书与归档',ico:'award',label:'复核、签发并归档证书',modules:['certs','archives'],pages:['certification']}
];
function workObjectLayers25(projectId){
 if(!projectId&&!roleAllows('project-view')){
  return (ROLE_HOME_ACTIONS[currentRole().id]||[]).map(([action,name,ico],i)=>({id:'quick'+i,name,ico,label:currentRole().subject,action,modules:[],pages:[]}));
 }
 return objectLayers25.filter(layer=>!projectId||layer.modules.some(roleAllows)||layer.pages.some(roleAllows));
}
function getObject25(id){
 if(!id)return {record:null,project:null};
 if(!roleAllows('project-view'))return null;
 const record=repository.find('projects',id),project=record&&workflowCase(id);
 return record&&project&&canSeeFlow(project)?{record,project}:null;
}
function openObject25(id='',expanded=false){
 if(!currentTier()?.immersive||!inWorkspace())return;
 const current=getObject25(id);if(!current){showToast('当前岗位无法查看此项目',true);return}
 const {record}=current,layers=workObjectLayers25(id),desk=!record&&!roleAllows('project-view'),open=reduceMotion.matches;
 const art=roleArt25(currentRole());
 const list=layers.map((item,i)=>btn('object-layer:'+item.id+(id?':'+id:''),
  `<em>0${i+1}</em><span><b>${item.name}</b><small>${item.label}</small></span>${icon('arrow-up-right',17)}`,item.ico,'jx-sheet','style="--row:'+i+';--depth:'+(layers.length-i)+'" aria-label="'+item.name+'"')).join('');
 const title=record?h(record.title):desk?'岗位任务':'拆开一笔业务';
 drawer('object25',title,'layers',
  `<section class="jx-explorer ${open?'simple':''}" data-id="${h(id)}">
    <div class="object-toolbar">${btn('object-view','列表视图','list-checks','btn small switch-obj25')}${btn('object-reset','复位','rotate-ccw','quiet')}</div>
    <div class="jx-stack ${open?'is-open':''}" style="--count:${layers.length};--open:${open?1:0}">
     <div class="stack-instrument">${ringArt25()}<div class="stack-asset">${art}</div></div>
     <div class="stack-planes">${list}</div>
     <button type="button" class="stack-pull" data-action="object-toggle" aria-expanded="${open}">${icon('layers',17)}<span>${open?'合起':'展开查看'}</span>${icon('chevron-down',16)}</button>
    </div>
    <div class="stack-adjust"><span>合拢</span><input type="range" aria-label="分层展开进度" id="object-slide" min="0" max="100" value="${open?100:0}"><span>展开</span></div>
    <p class="stack-hint">${open?'选择分区查看对应内容。':'上下拖动物件或滑块，也可以直接点击展开。'}</p>
  </section>`,record?'关联记录 · 仅显示本岗位可见内容':desk?'从岗位操作直接进入业务页面':'流程预览 · 不创建项目或业务记录','centered object-modal25');
 const el=$('.jx-explorer');if(!el)return;
 initObjectDrag25(el);
 if(!record)openStackFromCard25(el,expanded);
}
function updateStack25(el,p,live=false){
 const stack=$('.jx-stack',el),slider=$('#object-slide',el);
 if(!stack)return;
 p=clamp25(p);const expanded=p>=.5;
 stack.style.setProperty('--open',p);
 stack.classList.toggle('is-open',expanded);stack.classList.toggle('is-dragging',live);
 slider.value=Math.round(100*p);
 $('.stack-pull',stack).setAttribute('aria-expanded',String(expanded));
 $('.stack-pull span',stack).textContent=expanded?'合起':'展开查看';
 $$('.jx-sheet',stack).forEach(b=>{b.inert=!expanded;b.tabIndex=expanded?0:-1});
 $('.stack-hint',el).textContent=expanded?'选择一层查看详情，按 Esc 逐层返回。':'上下拖动物件或滑块，也可以直接点击展开。';
}
function initObjectDrag25(el){
 const stack=$('.jx-stack',el),slider=$('#object-slide',el);
 updateStack25(el,+slider.value/100);
 slider.oninput=()=>updateStack25(el,+slider.value/100,true);
 slider.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();updateStack25(el,['ArrowUp','ArrowRight','End'].includes(e.key)?1:0);
 };
 slider.onchange=()=>updateStack25(el,+slider.value>=50?1:0);
 let drag=null,suppress=false;
 stack.onpointerdown=e=>{
  if(e.button!==0||el.classList.contains('simple')||e.target.closest('.jx-sheet'))return;
  drag={y:e.clientY,x:e.clientX,id:e.pointerId,expanded:stack.classList.contains('is-open'),moved:false};suppress=false;
 };
 stack.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||!e.buttons)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,distance=Math.max(Math.abs(dx),Math.abs(dy));
  if(distance<5&&!drag.moved)return;
  drag.moved=true;stack.setPointerCapture(e.pointerId);
  updateStack25(el,drag.expanded?1-distance/165:distance/165,true);
 };
 const release=()=>{if(!drag)return;if(drag.moved){suppress=true;updateStack25(el,+slider.value>=46?1:0);setTimeout(()=>suppress=false,250)}drag=null};
 stack.onpointerup=release;stack.onpointercancel=release;stack.onlostpointercapture=release;
 stack.addEventListener('click',e=>{
  if(suppress){e.stopPropagation();e.preventDefault();suppress=false;return}
  if(!e.target.closest('button')&&!el.classList.contains('simple'))updateStack25(el,stack.classList.contains('is-open')?0:1)
 },true);
}
function objectLayer25(layerId,id=''){
 if(!inWorkspace()||!currentTier()?.immersive)return;
 const layer=workObjectLayers25(id).find(x=>x.id===layerId),data=getObject25(id);
 if(!layer||!data){showToast('当前岗位无权打开该分区',true);return}
 const {project,record}=data;
 if(layer.action){const direct=document.createElement('button');direct.dataset.action=layer.action;act(direct);return}
 const rows=project?projectModules(record,project,layer.modules):[];
 const pages=layer.pages.filter(roleAllows).map(key=>btn(project?'flow-nav:'+key+':'+id:'nav:'+key,FLOW_PAGES[key].name,FLOW_PAGES[key].icon,'btn small primary'));
 const available=layer.modules.filter(roleAllows);
 let content=`<section class="object-detail25"><p>${layer.label}</p>`;
 if(!project){
  content+=pathDemo25(layer.id);
  const steps={files:['业务员登记询盘与报价','跟单客服核对资料','样品管理员确认实收'],test:['测试主管安排安规与 EMC 工单','工程师记录检测与复测','测试主管复核报告'],money:['财务专员登记到账','核对收款与特批条件','尾款收齐并核销后结案'],cert:['认证专员准备证书','稽核主管复核与签发','归档后核对结案条件']};
  content+='<ol class="object-steps">'+steps[layer.id].map((s,i)=>'<li><b>0'+(i+1)+'</b>'+s+'</li>').join('')+'</ol>';
 }
 if(project)content+=rows.length?rows.join(''):'<p class="drawer-note">本分区暂无可见的关联记录。</p>';
 content+='<div class="form-actions">'+pages.join('')+available.map(m=>btn('nav:'+m,moduleOf(m).name,'arrow-up-right','btn small')).join('')+'</div>';
 if(!project&&!pages.length&&!available.length)content+='<p class="drawer-note">本岗位可查看流程说明。具体记录由对应岗位办理。</p>';
 content+='</section>';
 drawer('object-layer25',layer.name,layer.ico,content,record?h(record.title):'流程预览 · 不创建业务数据');
}
function relayPreview25(){
 const track=$('.relay-track'),tag=$('.relay-token',track||document);
 if(!track||!tag)return;
 const slots=$$('span',track);
 if(!motionFull25()){
  showToast('交接路径预览 · '+slots.map(s=>s.lastChild.textContent).join(' → '));return
 }
 tag.getAnimations().forEach(a=>a.cancel());
 const r=track.getBoundingClientRect(),mid=slots.map(s=>{const b=s.getBoundingClientRect();return b.x+b.width/2-r.x-14});
 const duration=1560;
 const arc=Array.from({length:65},(_,i)=>{
   const u=i/64,segment=u>.5?1:0;
   const phase=(u-segment*.5)*2,progress=ease25((phase-.1)/.79);
   const x=mid[segment]+(mid[segment+1]-mid[segment])*progress;
   const force=Math.sin(Math.PI*progress),y=-Math.min(30,r.height*.68)*force;
   const scale=phase<.1?.98-.12*Math.sin(phase*10*Math.PI):.98+.09*force;
   return {transform:'translate3d('+x+'px,'+y+'px,0) scale('+scale+') rotate('+(-7*force)+'deg)',opacity:clamp25(Math.min(u,1-u)*15)};
 });
 tag.animate(arc,{duration,easing:'linear'});
 for(const [i,s] of slots.entries()){
  s.getAnimations().forEach(a=>a.cancel());
  s.animate([{boxShadow:'0 0 0 0 #0d956000'},{boxShadow:'0 0 0 5px #0d95601c',background:'#c4eede',transform:'translateY(-2px)'},{boxShadow:'0 0 0 9px #0d956000',background:'#fff',transform:'none'}],{duration:435,delay:i?i*duration/2-130:0,easing:'ease-out'});
 }
}
function workAction25(key,a,b,c,el){
 if(key==='lane-demo'||key==='payment-demo'){changePathDemo25(key,a,el);return true}
 if(key==='relay-preview'){relayPreview25();return true}
 if(key==='object-open'){openObject25(a);return true}
 if(key==='object-layer'){objectLayer25(a,b);return true}
 if(['object-toggle','object-view','object-reset'].includes(key)){
  const root=el.closest('.jx-explorer');if(!root)return true;
  if(key==='object-view'){
   if(reduceMotion.matches){showToast('减少动态效果下使用列表视图');return true}
   const simple=root.classList.toggle('simple');
   $('.switch-obj25',root).innerHTML=icon(simple?'layers':'list-checks',16)+(simple?'空间视图':'列表视图');
   updateStack25(root,1);
  }else{
   if(key==='object-reset'&&!reduceMotion.matches){root.classList.remove('simple');$('.switch-obj25',root).innerHTML=icon('list-checks',16)+'列表视图'}
   updateStack25(root,reduceMotion.matches?1:key==='object-reset'?0:$('.jx-stack',root).classList.contains('is-open')?0:1);
  }
  return true;
 }
 return false;
}
function mountWork25(){
 const tier=currentTier();if(!tier)return;
 if(page==='supervisor'&&tier.id!=='a'){
  const lead=$('.dept-header');
  if(lead&&!$('.dept-actor25',lead))lead.insertAdjacentHTML('afterbegin','<div class="dept-actor25" aria-hidden="true">'+roleArt25(currentRole())+'</div>');
 }
 if(page==='home'&&tier.immersive){
  const obj=$('.desk-object-visual');if(obj)bindObjectPull25(obj);
 }
 if(reduceMotion.matches)return;
 const tabs=$('.jx-queue-tabs');
 if(tabs)for(const b of $$('button',tabs))b.addEventListener('click',()=>{
  const old=$('.jx-queue.active',tabs)?.getBoundingClientRect();
  requestAnimationFrame(()=>{const next=$('.jx-queue.active');if(!old||!next||!next.isConnected)return;
   const r=next.getBoundingClientRect();
   const halo=document.createElement('i');halo.className='queue-halo25';
   Object.assign(halo.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
   document.body.append(halo);const a=animateNavigation(halo,[{opacity:.48,transform:'translate('+(old.left-r.left)+'px,'+(old.top-r.top)+'px)'},{opacity:.1,transform:'none'}],235);
   if(a)a.onfinish=()=>halo.remove();else halo.remove();setTimeout(()=>halo.remove(),420)
  })
 },{once:true});
}

/* Report confirmed state changes. The renderer is never called on a rejected transaction. */
function handoffDelta25(before,after){
 const names=ids=>[...new Set(ids.map(id=>positionOf(id)?.name).filter(Boolean))];
 const waiting=review=>{
  if(!review||review.status!=='pending')return [];
  const open=(review.roles||[]).filter(r=>!Object.hasOwn(review.done||{},r));
  return review.sequence==='serial'?open.slice(0,1):open;
 };
 for(const [id,job] of Object.entries(after.flows||{})){
  const prev=before.flows?.[id],closed=prev?.stage!=='closed'&&job.stage==='closed';
  if(closed)return {label:'项目已结案',to:[],from:currentRole()?.name||'经办岗位',routed:[],closed:true,back:false};
  const prevTasks=new Map((prev?.tasks||[]).map(t=>[t.id,t]));
  const sent=(job.tasks||[]).filter(t=>{
   const old=prevTasks.get(t.id);
   return t.status==='pending'&&t.from!==t.to&&(!old||['queued','returned'].includes(old.status)||old.to!==t.to);
  });
  const returned=(job.tasks||[]).filter(t=>t.status==='returned'&&prevTasks.get(t.id)?.status!=='returned');
  const openReviews=[];let reviewBack='',hasSerial=false,hasParallel=false;
  for(const review of job.signoffs||[]){
   const previous=prev?.signoffs?.find(k=>k.id===review.id);
   const prior=waiting(previous);
   const fresh=waiting(review).filter(r=>!prior.includes(r));
   if(fresh.length){
    openReviews.push(...fresh);
    if(review.sequence==='serial')hasSerial=true;else hasParallel=true;
   }
   if(review.status==='returned'&&previous?.status!=='returned')reviewBack=review.origin;
  }
  const back=!!(returned.length||reviewBack);
  if(!sent.length&&!openReviews.length&&!back)continue;
  // A created work order is not a dispatch until a receiving task has actually opened.
  const delivery=sent.some(t=>t.to==='engineer');
  const lanes=delivery?[...new Set((after.records?.jobs||[]).filter(x=>(x.project===id||x._case===id)&&
   (!(before.records?.jobs||[]).some(old=>old.id===x.id)||sent.some(t=>t.to==='engineer'&&prevTasks.get(t.id)?.status==='queued')))
   .map(j=>j._lane).filter(Boolean))]:[];
  const targets=openReviews.length?openReviews:sent.length?sent.map(t=>t.to):reviewBack?[reviewBack]:returned.map(t=>t.from);
  const to=names(targets);
  if(!to.length)continue;
  const routed=lanes.length>1?lanes.map(lane=>lane+'工单'):to;
  const label=back?'已退回':hasSerial&&!hasParallel?'已转交审批':openReviews.length?'已发起会签':lanes.length>1?'已派发工单':'已交接';
  const documentTitle=after.records?.projects?.find(project=>project.id===id)?.title||sent[0]?.label||'交接单据';
  return {label,documentTitle,from:positionOf(sent[0]?.from||returned[0]?.to)?.name||currentRole()?.name||'经办岗位',to,routed,closed:false,back};
 }
 return null;
}
let relayPending25=0,relayEnded25=0;
function clearRelay25(){
 clearTimeout(relayPending25);clearTimeout(relayEnded25);
 $$('.transfer25').forEach(el=>el.remove());
}
function committed25(oldData,newData){
 const role=currentRole(),tier=currentTier();
 if(!role||!tier)return;
 const delta=handoffDelta25(oldData,newData);
 if(!delta)return;
 clearRelay25();
 relayPending25=setTimeout(()=>{
  if(role!==currentRole()||tier!==currentTier()||!inWorkspace())return;
  presentRelay25(delta);
 },105);
}
function presentRelay25(d){
 if(!d||!currentTier())return;
 const tier=currentTier().id;
 const mode=motionLevel(),lanes=(tier==='c'?d.routed:d.to).slice(0,4);
 const el=document.createElement('div');
 el.setAttribute('role','status');el.setAttribute('aria-live','polite');
 const compact=mode!=='full'||tier==='a'||d.closed;
 el.className='transfer25 grade-'+tier+(compact?' transfer-compact':'')+(d.back?' transfer-back':'')+(d.closed?' transfer-closed':'');
 const receiver=lanes.length?lanes.join('、'):d.to.join('、');
 const namedRelay=tier==='b'&&d.documentTitle;
 if(namedRelay)el.classList.add('transfer26');
 const title=namedRelay?'<span class="transfer-document26" title="'+h(d.documentTitle)+'">'+h(d.documentTitle)+'</span>':'';
 el.innerHTML=compact?`<span class="relay-mark25">${d.closed?JX_BRAND_SVG:icon(d.back?'rotate-ccw':'check',19)}</span><b>${h(d.label)}</b>${receiver?'<small>'+(namedRelay?h(d.from)+' → ':'')+h(receiver)+'</small>':''}${title}`:
 `<div class="transfer-from">${icon('file-text',19)}<span>${h(d.from)}</span>${namedRelay?'<small>发出岗位</small>':''}</div>
 <div class="transfer-road"><svg viewBox="0 0 152 72" preserveAspectRatio="none">${lanes.map((_,i)=>`<path d="M4 36C55 6 95 ${lanes.length===1?6:36+(i-(lanes.length-1)/2)*18} 148 ${36+(i-(lanes.length-1)/2)*19}" fill="none" stroke="#80b6a9" stroke-width="1.3" stroke-dasharray="3 4"/>`).join('')}</svg><strong>${h(d.label)}${title}</strong>${lanes.map((_,i)=>`<i style="--lane:${i}">${icon('file-text',15)}</i>`).join('')}</div>
 <div class="transfer-to">${lanes.map((name,i)=>`<b style="--lane:${i}">${h(name)}</b>`).join('')}${namedRelay?'<small>接收岗位</small>':''}</div>`;
 document.body.append(el);
 if(!compact){
  const tokens=$$('.transfer-road i',el),w=$('.transfer-road',el).getBoundingClientRect().width;
  const dests=$$('.transfer-to b',el);
  tokens.forEach((token,i)=>{
   const y=dests[i].getBoundingClientRect().top+dests[i].offsetHeight/2-($('.transfer-road',el).getBoundingClientRect().top+36);
   const dx=w-12;
   const arc=Array.from({length:21},(_,j)=>{
    const u=j/20,k=u*u*(3-2*u),m=Math.sin(Math.PI*k);
    return {transform:'translate('+dx*k+'px,'+(y*k-20*m)+'px) scale('+(1.12-.32*k)+') rotate('+(-8*m)+'deg)',opacity:Math.min(1,4*u,7*(1-u))}
   });
   token.animate(arc,{duration:tier==='b'?680:810,delay:120+i*60,fill:'both'});
  });
 }
 relayEnded25=setTimeout(()=>el.remove(),mode==='daily'?1100:1950);
}
document.addEventListener('pointerdown',e=>{if(e.target.closest('.transfer25'))clearRelay25()},true);
