/* Micro interactions adapted from React Bits to the existing offline workspace. */
function departmentEmpty26(module,message='该期间暂无数据'){
 const definition=moduleOf(module);
 const link=definition&&roleAllows(module)
  ?btn('nav:'+module,'查看'+definition.name,'arrow-up-right','quiet'):'';
 return '<div class="dept-empty26">'+icon('chart-no-axes-combined',26)+
  '<p>'+h(message)+'</p>'+link+'</div>';
}

function mountDepartmentPeriod26(){
 const select=$('#dept-period');
 if(!select)return;
 const trigger=$('#dept-period-trigger'), menu=$('#dept-period-choices');
 const highlight=$('.period-highlight26',menu);
 const rows=$$('button',menu);
 let index=select.selectedIndex;
 const setActive=next=>{
  index=(next+rows.length)%rows.length;
  for(const [i,row] of rows.entries())row.tabIndex=i===index?0:-1;
  highlight.style.translate='0 '+(index*100)+'%';
 };
 const opened=()=>!menu.hidden;
 const close=(restore=false)=>{
  menu.hidden=true;
  trigger.setAttribute('aria-expanded','false');
  if(restore)trigger.focus({preventScroll:true});
 };
 const open=()=>{
  setActive(select.selectedIndex);
  menu.style.marginRight='0px';
  menu.hidden=false;
  const width=document.documentElement.clientWidth;
  const edge=trigger.getBoundingClientRect().right;
  const menuWidth=menu.offsetWidth;
  const safeEdge=Math.max(menuWidth+8,Math.min(width-8,edge));
  menu.style.marginRight=(edge-safeEdge)+'px';
  trigger.setAttribute('aria-expanded','true');
  rows[index].focus({preventScroll:true});
 };
 // Keep the native control available until all handlers are installed.
 trigger.addEventListener('click',()=>opened()?close(true):open());
 trigger.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  event.preventDefault();open();
 });
 menu.addEventListener('keydown',event=>{
  const destinations={ArrowDown:index+1,ArrowUp:index-1,Home:0,End:rows.length-1};
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return}
  if(!Object.hasOwn(destinations,event.key))return;
  event.preventDefault();setActive(destinations[event.key]);rows[index].focus({preventScroll:true});
 });
 menu.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch')return;
  const row=event.target.closest('button');
  if(row&&rows[index]!==row)highlight.style.translate='0 '+(rows.indexOf(row)*100)+'%';
 });
 menu.addEventListener('pointerleave',()=>setActive(index));
 for(const row of rows)row.addEventListener('click',()=>{
  close();
  if(row.value===select.value&&!departmentHistoryMonth){trigger.focus({preventScroll:true});return}
  departmentPeriodChange(row.value);
 });
 trigger.closest('.period26').addEventListener('focusout',event=>{
  if(!event.currentTarget.contains(event.relatedTarget))close();
 });
 select.hidden=true;
 trigger.closest('.period26').hidden=false;
}

function mountDepartmentHints26(){
 const metrics=$('.dept-kpis26');
 const hint=$('#dept-metric-hint');
 if(!metrics||!hint)return;
 let timer;
 const reveal=button=>{
  if(!button?.dataset.hint){hint.hidden=true;return}
  hint.textContent=button.dataset.hint;
  hint.hidden=false;
  const root=metrics.getBoundingClientRect(),source=button.getBoundingClientRect();
  const max=Math.max(0,root.width-hint.offsetWidth);
  hint.style.left=Math.min(max,Math.max(0,source.left-root.left+source.width/2-hint.offsetWidth/2))+'px';
  hint.style.top=(source.top-root.top+source.height+5)+'px';
 };
 const show=(event,keyboard=false)=>{
  const button=event.target.closest('[data-hint]');
  if(!button)return;
  clearTimeout(timer);
  if(keyboard||!hint.hidden)reveal(button);
  else timer=setTimeout(()=>reveal(button),290);
 };
 const hide=()=>{clearTimeout(timer);hint.hidden=true};
 metrics.addEventListener('pointerover',event=>{if(event.pointerType!=='touch')show(event)});
 metrics.addEventListener('pointerleave',hide);
 metrics.addEventListener('focusin',event=>show(event,true));
 metrics.addEventListener('focusout',event=>{if(!metrics.contains(event.relatedTarget))hide()});
}

function departmentPointSummary26(points,bins,i,group){
 const date=bins[i];
 let before=-1;
 for(let j=i-1;j>=0;j--)if(Number.isFinite(points[j].value)){before=j;break}
 const now=departmentFormat(group,points[i]);
 const previous=before===-1?'暂无上一有效区间':'上一区间 '+departmentFormat(group,points[before])+' · '+bins[before].start+' 至 '+bins[before].end;
 return {now,previous,dates:date.start===date.end?date.start:date.start+' 至 '+date.end};
}

function mountDepartmentTrend26(){
 const chart=$('.trend-scrub26'),svg=$('.dept-trend',chart||document);
 if(!chart||!svg)return;
 const points=$$('.dept-series circle[data-action]',svg);
 const readout=$('.trend-readout26',chart),guide=$('.trend-marker26',svg);
 const readoutParts=$$('span,strong',readout);
 let active=null;
 const clear=()=>{
  active?.classList.remove('is-inspected');active=null;
  guide.setAttribute('visibility','hidden');readout.hidden=true;
 };
 const inspect=point=>{
  if(point===active)return;
  active?.classList.remove('is-inspected');active=point;point.classList.add('is-inspected');
  const x=point.getAttribute('cx');guide.setAttribute('x1',x);guide.setAttribute('x2',x);
  guide.setAttribute('visibility','visible');
  const values=[point.dataset.period,point.dataset.metric+' '+point.dataset.now,point.dataset.previous];
  readoutParts.forEach((part,i)=>{part.textContent=values[i]});
  readout.hidden=false;
  const plot=chart.getBoundingClientRect(),node=point.getBoundingClientRect();
  const w=readout.offsetWidth,left=node.left-plot.left;
  readout.style.left=Math.max(5,Math.min(plot.width-w-5,left+10))+'px';
 };
 const nearest=event=>{
  const matrix=svg.getScreenCTM();
  if(!matrix)return;
  const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  if(x<22||x>529||y<12||y>148)return;
  return points.reduce((best,point)=>{
   const distance=Math.abs(point.cx.baseVal.value-x)*4+Math.abs(point.cy.baseVal.value-y);
   return !best||distance<best.distance?{point,distance}:best;
  },null)?.point;
 };
 svg.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch')return;
  const point=event.target.closest('circle[data-action]')||nearest(event);
  if(point)inspect(point);else clear();
 });
 svg.addEventListener('pointerleave',()=>{if(!svg.contains(document.activeElement))clear()});
 svg.addEventListener('focusin',event=>{if(points.includes(event.target))inspect(event.target)});
 svg.addEventListener('focusout',event=>{if(!svg.contains(event.relatedTarget))clear()});
 svg.addEventListener('click',event=>{
  if(event.target.closest('[data-action]'))return;
  const point=nearest(event);
  if(point){inspect(point);act(point)}
 });
 svg.addEventListener('keydown',event=>{
  const index=points.indexOf(event.target);
  if(index===-1)return;
  if(event.key==='Escape'){clear();return}
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  const series=points.filter(point=>point.parentElement===event.target.parentElement);
  const next=series[series.indexOf(event.target)+(event.key==='ArrowLeft'?-1:1)];
  if(next){event.preventDefault();next.focus({preventScroll:true})}
 });
 // Pointer movement previews a period. Clicking the chart opens its existing detail layer.
}

function historyRange26(month){
 const [year,index]=month.split('-').map(Number);
 return {start:month+'-01',end:dateKey(new Date(year,index,0)),label:month};
}

function historyMonthSummary26(month){
 if(isExecutive()){
  const saved=boardMapHistoryMonth;
  let data;
  try{boardMapHistoryMonth=month;data=boardMapData()}
  finally{boardMapHistoryMonth=saved}
  return data.entries.length+' 笔记录 · '+data.regions.filter(region=>region.id!=='other').length+' 个市场';
 }
 const config=DEPT_CONFIGURATION[currentRole().department];
 const groups=config.history||config.metrics.filter(group=>group.date||group.conversion);
 const range=historyRange26(month);
 return groups.map(group=>group.label+' '+departmentFormat(group,departmentStat(group,range))).join(' · ')
  ||'本部门人员及培训状态按现有记录展示';
}

function historyChapters26(months){
 return '<div class="history-chapters26" aria-label="回放月份">'+months.map((month,index)=>
  '<button type="button" value="'+index+'" aria-pressed="false">'+h(month)+'</button>').join('')+'</div>';
}

