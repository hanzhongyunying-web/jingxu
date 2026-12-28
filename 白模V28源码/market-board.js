const BOARD_MAP_MODES={
 order:{name:'签约金额',module:'orders',money:true},
 receipt:{name:'实际回款',module:'receivables',money:true},
 growth:{name:'市场增长',module:'orders'},
 delivery:{name:'项目交付',module:'projects'},
 risk:{name:'经营风险'}
};
let boardMapMode='order';
let boardMapTransform={x:0,y:0,scale:1};
let boardMapHistoryMonth='';
let boardMapIntroShown=false;
let boardMapShape='flat';
let boardMapRegion='';
let boardMapChart=null;
let pendingBoardCamera=null;
function boardMapCameraSnapshot(){return boardMapChart?.view?.()||null;}

function boardMarketValue(row,module){
 const order=module==='orders'?row:repository.find('orders',row.order);
 const project=module==='projects'?row:repository.find('projects',row.project||row._case||order?.project);
 const quote=module==='quotes'?row:repository.find('quotes',row.quote||order?.quote||project?.quote);
 const inquiry=module==='inquiries'?row:repository.find('inquiries',row.inquiry||quote?.inquiry||project?.inquiry);
 const client=repository.find('clients',row.client||order?.client||project?.client||quote?.client||inquiry?.client);
 return {market:row.market||order?.market||project?.market||quote?.market||inquiry?.market||client?.market||'',client,project};
}

function mapPeriod(){
 if(!boardMapHistoryMonth)return boardFilter;
 const [year,month]=boardMapHistoryMonth.split('-').map(Number);
 const start=boardMapHistoryMonth+'-01',end=dateKey(new Date(year,month,0));
 return {...boardFilter,start:boardFilter.start>start?boardFilter.start:start,end:boardFilter.end&&boardFilter.end<end?boardFilter.end:end};
}
function mapDatedMatch(date,range){
 const day=String(date||'').slice(0,10);
 return Boolean(day)&&(!range.start||day>=range.start)&&(!range.end||day<=range.end);
}
function previousMapRange(range){
 if(!range.start||!range.end||range.end<range.start)return null;
 const start=Date.parse(range.start+'T00:00:00Z'),end=Date.parse(range.end+'T00:00:00Z'),day=86400000;
 const iso=value=>new Date(value).toISOString().slice(0,10);
 return {start:iso(start-(end-start+day)),end:iso(start-day)};
}
function mapEntry(module,row,value=1,severity=''){
 const detail=boardMarketValue(row,module);
 if(!String(detail.market).trim())return null;
 return {module,row,value,severity,...detail,region:boardMarketFor(detail.market)};
}

function mapBusinessEntries(mode,range=mapPeriod()){
 if(mode==='risk'){
  const risks=[
   ['projects',executiveFilter('projects','overdue'),row=>'late'],
   ['receivables',executiveFilter('receivables','debt'),row=>'late'],
   ['certs',executiveFilter('certs','expiry'),row=>remaining(row.due)<0?'late':'watch'],
   ['quality',executiveFilter('quality','quality'),row=>remaining(row.due)<0?'late':'watch']
  ];
  return risks.flatMap(([module,accept,severity])=>boardScope(module).filter(accept).map(row=>mapEntry(module,row,1,severity(row)))).filter(Boolean);
 }
 if(mode==='receipt')return boardScope('receivables').filter(row=>row.status!=='已取消').flatMap(row=>{
  const receipts=row._case?workflowCase(row._case)?.receipts||[]:directReceiptHistory(row);
  const payments=receipts.filter(item=>mapDatedMatch(item.date,range));
  return payments.length?[mapEntry('receivables',row,payments.reduce((sum,item)=>sum+item.cents,0)/100)]:[];
 }).filter(Boolean);
 if(mode==='delivery')return boardScope('projects').filter(row=>boardMapHistoryMonth?
  row.status==='已完成'&&mapDatedMatch(boardDeliveredDate(row),range):
  row.status!=='已完成'||mapDatedMatch(boardDeliveredDate(row),range)).map(row=>mapEntry('projects',row)).filter(Boolean);
 return boardScope('orders').filter(row=>row.status==='已签约'&&mapDatedMatch(row.signedAt,range))
  .map(row=>mapEntry('orders',row,Number(row.amount)||0)).filter(Boolean);
}

function boardMapData(mode=boardMapMode){
 const range=mapPeriod(),entries=mapBusinessEntries(mode,range);
 const earlier=mode==='growth'?previousMapRange(range):null;
 const previous=earlier?mapBusinessEntries('order',earlier):[];
 const definitions=[...BOARD_MARKETS,{id:'other',name:'其他市场'}];
 const regions=definitions.flatMap(def=>{
  const rows=entries.filter(entry=>entry.region===def.id);
  const prior=previous.filter(entry=>entry.region===def.id);
  if(!rows.length&&!prior.length)return [];
  const amount=rows.reduce((sum,item)=>sum+item.value,0);
  const before=prior.reduce((sum,item)=>sum+item.value,0);
  const value=mode==='growth'?(before>0&&rows.length?(amount-before)/before*100:null):amount;
  const label=mode==='growth'?(value===null?'—':(value>0?'+':'')+Math.round(value)+'%'):
   BOARD_MAP_MODES[mode].money?cny(value):String(value);
  const severity=mode==='risk'?(rows.some(item=>item.severity==='late')?'late':'watch'):'';
  return [{...def,rows,prior,value,label,severity,weight:Math.abs(value??0)}];
 }).sort((a,b)=>b.weight-a.weight||b.rows.length-a.rows.length);
 return {regions,entries,range};
}

function mapNodeTooltip(region){
 return '<span class="map-node-card"><b>'+h(region.name)+'</b><small>'+h(BOARD_MAP_MODES[boardMapMode].name)+' · '+h(region.label)+'</small></span>';
}

function boardMap(){
 const {regions,entries}=boardMapData();
 const mode=BOARD_MAP_MODES[boardMapMode],prem=currentTier().immersive;
 const mapped=regions.filter(region=>region.id!=='other');
 const other=regions.find(region=>region.id==='other');
 const max=Math.max(1,...mapped.map(region=>region.weight));
 const [dx,dy]=BOARD_GEOGRAPHY.points.dongguan;
 const controls=Object.entries(BOARD_MAP_MODES).map(([id,item])=>btn('board-map-mode:'+id,item.name,'','board-map-tab','aria-pressed="'+(id===boardMapMode)+'"')).join('');
 const variants=prem?btn('map-shape:flat','浮雕地图','map','quiet','aria-pressed="'+(boardMapShape==='flat')+'"')+
  btn('map-shape:globe','三维地球','earth','quiet','aria-pressed="'+(boardMapShape==='globe')+'"')+
  btn('map-history','历史回放','history','quiet')+btn('map-intro','重播开场','play','quiet'):'';
 return '<section class="board-pane board-market market-v22" id="market-board">'+
  '<div class="board-pane-title"><div><h2>全球业务分布</h2><span>'+h(boardMapHistoryMonth?'回放 · '+boardMapHistoryMonth:mode.name+' · 目标市场')+'</span></div>'+
  '<div class="board-map-tabs" aria-label="地图经营指标">'+controls+'</div></div>'+
  '<div class="board-map-viewport" aria-label="世界地图"><div class="board-map-stage">'+
  '<svg viewBox="0 0 930 455" class="board-map-svg" aria-hidden="true"><defs>'+
  '<linearGradient id="board-land-fill" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#eef5f4"/><stop offset="1" stop-color="#c7ddda"/></linearGradient>'+
  '<filter id="map-land-shadow" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#284f53" flood-opacity=".19"/></filter></defs>'+
  '<path class="board-map-grid" d="'+BOARD_GEOGRAPHY.grid+'"/><path class="board-land-shadow" d="'+BOARD_GEOGRAPHY.land+'"/><path class="board-land" d="'+BOARD_GEOGRAPHY.land+'"/>'+
  mapped.map((region,index)=>{
   const [x,y]=BOARD_GEOGRAPHY.points[region.id];
   const arc='M'+dx+','+dy+' Q'+(x+dx)/2+','+Math.max(4,Math.min(y,dy)-Math.min(108,Math.abs(x-dx)*.25))+' '+x+','+y;
   return '<path id="map-flight-'+region.id+'" class="board-market-route '+region.severity+'" pathLength="1" style="--flight-delay:'+index*80+'ms" d="'+arc+'"/>'+
    (!reduceMotion.matches?'<circle class="map-flight-light '+region.severity+'" r="2.6"><animateMotion begin="'+(index*.08)+'s" dur="1s" repeatCount="1"><mpath href="#map-flight-'+region.id+'"/></animateMotion></circle>':'');
  }).join('')+
  '<circle class="map-hq-pulse" cx="'+dx+'" cy="'+dy+'" r="14"/><circle class="board-hq-ring" cx="'+dx+'" cy="'+dy+'" r="12"/>'+
  '<svg class="map-hq-mark" x="'+(dx-11)+'" y="'+(dy-11)+'" width="22" height="22" viewBox="0 0 1280 1280">'+JX_BRAND_SVG.replace(/^<svg[^>]+>|<\/svg>\s*$/g,'')+'</svg>'+
  '<text class="board-map-label" x="'+(dx+13)+'" y="'+(dy+17)+'">东莞总部</text></svg><div class="board-map-targets">'+mapped.map(region=>{
   const [x,y]=BOARD_GEOGRAPHY.points[region.id];
   const desc=region.name+' · '+mode.name+' '+region.label;
   const size=Math.round(Math.sqrt(region.weight/max)*25+20);
   const mark=mode.money?'':(mode.name==='市场增长'?(region.value===null?'—':region.value<0?'↘':'↗'):Math.round(region.value||0));
   return btn('board-market:'+region.id,'<span>'+mark+'</span>'+mapNodeTooltip(region),'','board-market-dot '+region.severity+(prem&&boardMapRegion===region.id?' region-selected':''),
    'style="--x:'+x/930*100+'%;--y:'+y/455*100+'%;--size:'+size+'px;--heat:'+(region.weight/max)+'" aria-label="'+h(desc)+'，查看地区详情"');
  }).join('')+'</div></div>'+
  (prem&&boardMapRegion&&mapped.some(region=>region.id===boardMapRegion)?'<div class="map-region-tag">'+h(BOARD_MARKETS.find(region=>region.id===boardMapRegion).name)+' · 区域特写</div>':'')+
  (prem?'<div class="map-globe-surface"><div class="jade-bench" aria-hidden="true">'+JX_BRAND_SVG+ringArt25(2)+'</div><canvas id="map-globe-canvas" tabindex="0" aria-label="三维地球，拖动或方向键旋转，双击定位，滚轮或加减键缩放，Home 复位"></canvas><div class="map-globe-labels"></div>'+
   btn('map-skip','跳过开场','skip-forward','btn small map-skip')+'</div>':'')+'</div>'+
  '<div class="board-map-tools">'+btn('board-map-zoom:in','','plus','iconbtn','aria-label="放大地图"')+
   btn('board-map-zoom:out','','minus','iconbtn','aria-label="缩小地图"')+
   btn('board-map-zoom:reset','','rotate-ccw','iconbtn','aria-label="复位地图"')+
   btn('map-full','','maximize','iconbtn','aria-label="地图独立全屏"')+'</div>'+
  '<footer class="board-map-key"><div class="map-variants">'+variants+'</div><span class="map-summary">'+
   (entries.length?entries.length+' 笔记录 · '+mapped.length+' 个已定位地区':'暂无'+h(mode.name)+'市场数据')+'</span>'+
   (other?btn('board-market:other','其他市场 · '+h(other.label),'arrow-up-right','quiet'):'')+'</footer></section>';
}

function boardMapUpdate(){
 const stage=$('.board-map-stage'),view=$('.board-map-viewport');
 if(!stage||!view)return;
 const {scale}=boardMapTransform;
 view.classList.toggle('is-zoomed',scale>1);
 const limit=(size,visible)=>Math.max(0,(size*scale-visible)/2)+Math.min(65,visible*.15)*(scale-1);
 const bound=(value,max)=>Math.max(-max,Math.min(max,value));
 boardMapTransform.x=bound(boardMapTransform.x,limit(stage.offsetWidth,view.clientWidth));
 boardMapTransform.y=bound(boardMapTransform.y,limit(stage.offsetHeight,view.clientHeight));
 stage.style.transform='translate('+boardMapTransform.x+'px,'+boardMapTransform.y+'px) scale('+scale+')';
}

function boardMapZoom(action){
 if($('#market-board.map-morphing')){
  if($('[data-action="map-shape:flat"][aria-pressed="true"]'))mapSettleFlat();
  else{pendingBoardCamera=boardMapCameraSnapshot();mountBoardGlobe(false)}
 }
 if(boardMapChart&&boardMapShape==='globe'){boardMapChart.zoom(action);return;}
 if(action==='reset'){boardMapTransform={x:0,y:0,scale:1};boardMapRegion='';$('.map-region-tag')?.remove();$('.region-selected')?.classList.remove('region-selected');}
 else boardMapTransform.scale=Math.min(3,Math.max(1,boardMapTransform.scale*(action==='in'?1.25:.8)));
 boardMapUpdate();
}
function stopBoardMap(){
 boardMapChart?.dispose();
 boardMapChart=null;
}
function mapReplayIntro(){
 if(!isExecutive()||!currentTier().immersive)return;
 boardMapIntroShown=true;
 mountBoardGlobe(true);
}
function mapSetShape(shape){
 if(!isExecutive()||!currentTier().immersive||!['flat','globe'].includes(shape))return;
 boardMapIntroShown=true;
 const market=$('#market-board');
 if(!market)return;
 const fold=shape==='globe';
 if($('[data-action="map-shape:'+shape+'"][aria-pressed="true"]',market))return;
 if(fold){
  if(!boardMapChart)mountBoardGlobe(false);
  if(!boardMapChart)return;
  if(!motionFull25()){market.classList.remove('map-morphing');whoseGlobeMode(market,true);return;}
  market.classList.add('map-morphing');whoseGlobeMode(market,true);
  boardMapChart.morph(true,()=>{pendingBoardCamera=null;market.classList.remove('map-morphing')});
 }else if(boardMapChart&&motionFull25()){
  pendingBoardCamera=boardMapCameraSnapshot();market.classList.add('map-morphing');
  whoseGlobeMode(market,false);boardMapChart.morph(false,mapSettleFlat);
 }else mapSettleFlat();
}
function boardMapSetup25(){
 if(!isExecutive()||page!=='executive')return;
 if(boardMapShape==='globe'){pendingBoardCamera=boardMapCameraSnapshot();mountBoardGlobe(false);}
 else boardMapUpdate();
}
function mapSettleFlat(){
 stopBoardMap();boardMapShape='flat';
 $('#market-board')?.classList.remove('show-globe','map-intro-playing','map-morphing');
 const flat=$('[data-action="map-shape:flat"]'),globe=$('[data-action="map-shape:globe"]');
 flat?.setAttribute('aria-pressed','true');globe?.setAttribute('aria-pressed','false');
}
function mountBoardGlobe(intro){
 stopBoardMap();
 const canvas=$('#map-globe-canvas'),surface=$('.map-globe-surface');
 if(!canvas||!surface)return;
 const market=$('#market-board');
 market.classList.add('show-globe');market.classList.remove('map-morphing');
 market.classList.toggle('map-intro-playing',intro&&motionFull25());
 const regions=boardMapData().regions.filter(region=>region.id!=='other');
 whoseGlobeMode(market,true);
 try{
  boardMapChart=JXVisual.mountGlobe(canvas,$('.map-globe-labels'),regions,{
   intro:intro&&motionFull25(),motion:motionFull25(),
   interact:()=>{market.classList.remove('map-intro-playing');boardMapShape='globe';},
   loss:()=>{mapSettleFlat();showToast('三维绘制已中断，已恢复浮雕地图');},
   onZoom:boardMapZoom,focus:boardMapRegion,view:intro?null:pendingBoardCamera,brand:JX_BRAND_SVG
  });
  if(!boardMapChart)throw Error('WebGL unavailable');
  boardMapShape='globe';
  pendingBoardCamera=null;
 }catch{
  mapSettleFlat();market.classList.add('map-no-3d');
  if(!intro)showToast('此设备使用浮雕地图');
 }
}
function whoseGlobeMode(market,globe){
 $('[data-action="map-shape:flat"]',market)?.setAttribute('aria-pressed',String(!globe));
 $('[data-action="map-shape:globe"]',market)?.setAttribute('aria-pressed',String(globe));
}
function boardMapSetup(){
 const view=$('.board-map-viewport');
 if(!view)return;
 let drag=null;
 view.onpointerdown=event=>{
  if(boardMapShape==='globe'||event.target.closest('button')||event.button!==0||boardMapTransform.scale<=1)return;
  drag={id:event.pointerId,x:event.clientX-boardMapTransform.x,y:event.clientY-boardMapTransform.y};
  view.setPointerCapture(event.pointerId);view.classList.add('is-dragging');
 };
 view.onpointermove=event=>{
  if(!drag||drag.id!==event.pointerId)return;
  boardMapTransform.x=event.clientX-drag.x;
  boardMapTransform.y=event.clientY-drag.y;boardMapUpdate();
 };
 view.onlostpointercapture=()=>{drag=null;view.classList.remove('is-dragging');};
 view.onwheel=event=>{
  if(!event.ctrlKey)return;
  event.preventDefault();boardMapZoom(event.deltaY<0?'in':'out');
 };
 boardMapUpdate();
 if(currentTier().immersive){
  if(!boardMapIntroShown){
   boardMapIntroShown=true;
   if(jxFlightCamera25)pendingBoardCamera=jxFlightCamera25;
   mountBoardGlobe(!pendingBoardCamera&&motionFull25());
  }
  else if(boardMapShape==='globe')mountBoardGlobe(false);
 }else boardMapShape='flat';
}

function mapFocusRegion(id,showDetail=true){
 const coords=BOARD_GEOGRAPHY.points[id];
 if(!coords){if(showDetail)boardMarketDrill(id);return;}
 boardMapRegion=id;
 if(currentTier().immersive){
  $('.region-selected')?.classList.remove('region-selected');
  $('[data-action="board-market:'+id+'"]')?.classList.add('region-selected');
  $('.map-region-tag')?.remove();
  const badge=document.createElement('div');badge.className='map-region-tag';
  badge.textContent=(BOARD_MARKETS.find(region=>region.id===id)?.name||'')+' · 区域特写';
  $('.board-map-viewport')?.append(badge);
  if(boardMapChart&&boardMapShape==='globe')boardMapChart.focus(id);
  else {
   const stage=$('.board-map-stage');
   if(stage){
    boardMapTransform={scale:1.8,x:(.5-coords[0]/930)*stage.offsetWidth*1.8,y:(.5-coords[1]/455)*stage.offsetHeight*1.8};
    $('#market-board').classList.add('map-region-focus');boardMapUpdate();
   }
  }
 }
 if(showDetail)boardMarketDrill(id);
}

function boardMarketDrill(id){
 if(!isExecutive())return;
 const region=[...BOARD_MARKETS,{id:'other',name:'其他市场'}].find(item=>item.id===id);
 if(!region)return;
 const mode=BOARD_MAP_MODES[boardMapMode];
 const current=boardMapData().regions.find(item=>item.id===id);
 const modes=Object.keys(BOARD_MAP_MODES).filter(key=>key!=='growth');
 const byMode=Object.fromEntries(modes.map(key=>[key,mapBusinessEntries(key).filter(item=>item.region===id)]));
 const entries=Object.values(byMode).flat();
 const clients=new Set(entries.flatMap(item=>item.client?.id?[item.client.id]:[]));
 const projects=new Map();
 for(const item of entries)if(item.project)projects.set(item.project.id,item.project);
 const statuses=new Map();
 for(const row of projects.values())statuses.set(row.status,(statuses.get(row.status)||0)+1);
 const teams=new Set(entries.map(item=>assignedRole(item.module,item.row)?.department).filter(Boolean));
 boardSheet('board-market-drill',h(region.name),'earth','<div class="board-details-summary">'+
  '<span>签约 <b>'+cny(byMode.order.reduce((sum,item)=>sum+item.value,0))+'</b></span>'+
  '<span>到账 <b>'+cny(byMode.receipt.reduce((sum,item)=>sum+item.value,0))+'</b></span>'+
  '<span>客户 <b>'+clients.size+'</b></span><span>风险 <b>'+byMode.risk.length+'</b></span></div>'+
  (statuses.size?'<h3 class="board-section-title">项目进度</h3><p>'+Array.from(statuses,([status,count])=>h(status)+' '+count).join(' · ')+'</p>':'')+
  '<h3 class="board-section-title">'+h(mode.name)+(current?' · '+h(current.label):'')+'</h3>'+
  (boardMapMode==='growth'?'<p class="drawer-note">比较相邻等长期间的签约金额。缺少可比记录时显示「—」。</p>':'')+
  boardRows(current?.rows||[])+
  (current?.prior.length?'<h3 class="board-section-title">上期签约记录</h3>'+boardRows(current.prior):'')+
  (teams.size?'<h3 class="board-section-title">负责团队</h3><div class="board-contact-actions">'+Array.from(teams,team=>
   btn('directory:'+team,departmentOf(team).name,'contact-round','btn small')).join('')+'</div>':''));
}

function mapRiskLink(module,id){
 if(!isExecutive()||!currentTier().immersive)return;
 const row=repository.find(module,id);
 if(!row)return;
 const {market}=boardMarketValue(row,module);
 const region=boardMarketFor(market);
 if(region==='other'||!market){showToast('记录暂无可定位的目标市场');return;}
 boardMapMode='risk';boardMapHistoryMonth='';boardMapRegion=region;
 closeDrawer(true);renderMain();mapFocusRegion(region,false);
 showToast('已定位 '+BOARD_MARKETS.find(item=>item.id===region).name);
}

function toggleBoardFullscreen(element,mode=''){
 if(!element)return;
 if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return;}
 if(!element.requestFullscreen){showToast('当前浏览器无法开启全屏');return;}
 if(mode)element.classList.add(mode);
 element.requestFullscreen().catch(()=>{if(mode)element.classList.remove(mode);showToast('当前浏览器无法开启全屏');});
}
function mapFullscreen(){if(isExecutive())toggleBoardFullscreen($('#main'),'map-only');}

function archivedMonths(dates){
 const keys=[...new Set(dates.filter(date=>/^\d{4}-\d{2}-\d{2}/.test(date||'')).map(date=>date.slice(0,7)))].sort();
 if(!keys.length)return [];
 const [sy,sm]=keys[0].split('-').map(Number);
 const [ey,em]=keys.at(-1).split('-').map(Number);
 const length=Math.min(120,(ey-sy)*12+em-sm+1);
 return Array.from({length},(_,i)=>dateKey(new Date(ey,em-length+i,1)).slice(0,7));
}

function openHistoryPlayer(title,months,apply,clear,description){
 if(!months.length){boardSheet('board-history',title,'history',blankStage('history','暂无可回放的历史数据','录入带业务日期的台账记录后可按月查看。'),description);return;}
 boardSheet('board-history',title,'history','<div class="history-player history-player26"><div class="history-preview26"><output id="history-month"></output><div id="history-summary" aria-live="polite"></div></div>'+historyChapters26(months)+'<input type="range" id="history-range" min="0" max="'+(months.length-1)+'" value="'+(months.length-1)+'" aria-label="选择回放月份">'+
  '<div class="board-contact-actions"><button type="button" id="history-play" class="btn primary">播放</button><button type="button" id="history-look" class="btn">查看此月大屏</button><button type="button" id="history-clear" class="btn">恢复当前统计</button></div></div>',description);
 const input=$('#history-range'),output=$('#history-month'),summary=$('#history-summary'),play=$('#history-play');
 const chapterRail=$('.history-chapters26');
 const chapters=$$('button',chapterRail);
 const update=()=>{
  const index=Number(input.value),month=months[index];
  output.textContent=month;
  input.setAttribute('aria-valuetext',month);
  summary.textContent=historyMonthSummary26(month);
  chapters.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  const button=chapters[index];
  const bounds=chapterRail.getBoundingClientRect(),item=button.getBoundingClientRect();
  if(item.left<bounds.left||item.right>bounds.right)chapterRail.scrollLeft+=item.left-bounds.left-(bounds.width-item.width)/2;
 };
 let timer=null;
 const stop=()=>{clearInterval(timer);timer=null;play.textContent='播放';};
 input.oninput=update;
 chapterRail.addEventListener('click',event=>{
  const choice=event.target.closest('button');
  if(!choice)return;
  stop();input.value=choice.value;update();
 });
 play.onclick=()=>{
  if(timer){stop();return;}
  if(Number(input.value)===months.length-1){input.value=0;update();}
  play.textContent='暂停';
  timer=setInterval(()=>{
   if(!play.isConnected||drawerView!=='board-history'||Number(input.value)>=months.length-1){stop();return;}
   input.value=Number(input.value)+1;update();
  },1000);
 };
 $('#history-look').onclick=()=>{stop();apply(months[Number(input.value)]);closeDrawer(true);};
 $('#history-clear').onclick=()=>{stop();clear();closeDrawer(true);};
 update();
}

function mapHistory(){
 if(!isExecutive()||!currentTier().immersive)return;
 if(boardMapMode==='risk'){showToast('风险反映当前状态。切换经营指标后可回放历史。');return;}
 const dates=boardMapMode==='receipt'?boardScope('receivables').flatMap(row=>(row._case?workflowCase(row._case)?.receipts||[]:[]).map(item=>item.date)):
  boardMapMode==='delivery'?boardScope('projects').filter(row=>row.status==='已完成').map(boardDeliveredDate):
   boardScope('orders').filter(row=>row.status==='已签约').map(row=>row.signedAt);
 const months=archivedMonths(dates).filter(month=>(!boardFilter.start||month>=boardFilter.start.slice(0,7))&&(!boardFilter.end||month<=boardFilter.end.slice(0,7)));
 openHistoryPlayer('全球经营历史回放',months,key=>{boardMapHistoryMonth=key;renderMain();},()=>{boardMapHistoryMonth='';renderMain();},'按所选指标和业务日期逐月回放。');
}
