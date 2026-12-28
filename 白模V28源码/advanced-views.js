function storeEditorDraft(){
 const form=$('#record-form');
 if(!form||!drawerData.draftKey)return;
 const saved=editorValues(form,drawerData.module);
 draftForms.set(drawerData.draftKey,saved);
 drawerData.dirty=false;
 showToast('已在本页会话暂存草稿');
}
function editorValues(form,module){
 const data=new FormData(form);
 return {...Object.fromEntries(repository.fields(module).map(field=>{
  const value=data.get(field.key);
  return [field.key,field.type==='file'?value?.name||data.get(field.key+'_prior')||'':String(value??'')];
 })),...(data.has('_ownerStaff')?{_ownerStaff:data.get('_ownerStaff')}:{})};
}
function quickCreateReference(module,key){
 const source=$('#record-form');
 if(!source||!canWrite(module))return;
 const reference=repository.fields(drawerData.module).find(field=>field.key===key&&field.type==='link'&&field.options===module);
 if(!reference)return;
 const target=moduleOf(module);
 const fields=repository.fields(module).filter(field=>field.key!=='status');
 processForm('创建关联记录',target.name,fields.map(field=>fieldMarkup(field,'',field.key==='title')).join(''),form=>
  repository.save(module,{...form,status:target.states[0]}),row=>{
   if(!source.isConnected)return;
   const select=document.getElementById('fld-'+key);
   if(!select)return;
   select.add(new Option(row.title,row.id,true,true));
   select.value=row.id;
   select.dispatchEvent(new Event('input',{bubbles:true}));
   select.focus({preventScroll:true});

  });
}
let boardFilter={...boardPeriodBounds('month'),department:''};

function boardDeliveredDate(row){
 const archived=repository.list('archives').find(file=>file.project===row.id&&file.status==='已归档'&&file.archivedAt);
 return archived?.archivedAt||row.updated||row.created;
}

function executiveRows(module){
 const key={orders:'signedAt',projects:'created',inquiries:'created',quotes:'created',jobs:'created',costs:'date',certs:'issued',samples:'created',approvals:'created',quality:'created'}[module]||'updated';
 const dated=module==='orders'||module==='costs';
 return boardScope(module).filter(row=>boardDateMatch(row[key]||(dated?'':row.updated||row.created)));
}

function boardAging(rows){
 const bands=[['1–30 天',0,30],['31–60 天',30,60],['61–90 天',60,90],['90 天以上',90,Infinity]];
 return '<div class="board-details-summary"><span>逾期余额 <b>'+cny(boardSum(rows,boardBalance))+'</b></span>'+
  bands.map(([name,min,max])=>{
   const items=rows.filter(row=>{const days=-remaining(boardEffectiveDue(row));return days>min&&days<=max;});
   return '<span>'+name+' <b>'+cny(boardSum(items,boardBalance))+'</b></span>';
  }).join('')+'</div>';
}

function boardDrill(module,key){
 if(!isExecutive()||!roleAllows(module))return;
 const snapshots=new Set(['balance','debt','testing','overdue','expiry','quality']);
 const rows=key==='delivered'?boardScope(module).filter(row=>executiveFilter(module,key)(row)&&boardDateMatch(boardDeliveredDate(row))):
  snapshots.has(key)?boardScope(module).filter(executiveFilter(module,key)):executiveRead(module,key);
 const list=rows.map(row=>({module,row,description:key==='debt'?
  cny(boardBalance(row))+' 未收 · '+boardEffectiveDue(row)+' 应收':null}));
 let content='';
 const title=BOARD_RISK_ITEMS.find(item=>item[1]===module&&item[2]===key)?.[0]||moduleOf(module).name;
 if(key==='signed'||key==='accounted'){
  content=boardTrend(boardScope('orders').filter(executiveFilter('orders','signed')),boardScope('costs').filter(executiveFilter('costs','accounted')),true);
 }
 if(module==='receivables'&&key==='receipts'){
  const cash=boardCash();
  const dated=cash.dated.sort((a,b)=>b.item.date.localeCompare(a.item.date)).map(({row,item})=>
   ({module,row,description:item.date+' · 到账 '+cny(item.cents/100)}));
  const undated=cash.undated.map(({row,cents})=>({module,row,description:'累计 '+cny(cents/100)+' · 未登记到账日'}));
  boardSheet('board-cash-drill','实际回款','wallet',
   '<div class="board-details-summary"><span>按日期登记的到账 <b>'+cny(cash.total)+'</b></span></div>'+
   '<h3 class="board-section-title">期间到账明细</h3>'+boardRows(dated,'期间内暂无到账明细')+
   (undated.length?'<h3 class="board-section-title">未分配到期间的累计回款</h3>'+boardRows(undated):''));
  return;
 }
 if(key==='debt')content=boardAging(rows);
 if(module==='jobs'&&key==='')content=executiveLabGauge(rows);
 if(['inquiries','quotes','orders'].includes(module)&&!['signed','accounted'].includes(key))content+=boardConversion();
 if(module==='receivables'&&key==='balance')content='<div class="board-details-summary"><span>应收余额 <b>'+cny(boardSum(rows,boardBalance))+'</b></span></div>';
 if(module==='projects'&&key==='testing')content='<div class="board-details-summary">'+['检测中','暂停','待复核'].map(status=>
  '<span>'+status+' <b>'+rows.filter(row=>row.status===status).length+'</b></span>').join('')+'</div>';
 boardSheet('board-drill',title,moduleOf(module).icon,content+boardRows(list),
  snapshots.has(key)?'按当前状态统计。':'按驾驶舱所选期间与部门统计。');
}

function boardTeam(id){boardDepartmentSheet(id);}
function boardFull(){toggleBoardFullscreen($('#main'));}
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement)$('#main')?.classList.remove('map-only','dept-only');
 const departmentButton=$('[data-action="dept-full"]');
 if(departmentButton)departmentButton.innerHTML=icon('maximize',17)+(document.fullscreenElement?'退出早会':'早会全屏');
 const button=document.querySelector('.executive-screen [data-action="board-full"]');
 if(button)button.innerHTML=icon('maximize',17)+(document.fullscreenElement?'退出全屏':'全屏看板');
});
