const importAccept28='.xlsx,.csv,.tsv,.json,.docx,.pdf,.txt,.png,.jpg,.jpeg,.webp,.bmp';
const importPageSize28=18;
const managedImportModules28=new Set(['jobs','labreports','certs','receivables','orders','archives']);
function sourceIdentity28(module,values){
 const keys={staff:['employeeNo','email'],clients:['title'],inquiries:['title','client'],quotes:['title','inquiry','client'],certs:['number'],invoices:['number'],samples:['code'],equipment:['code']};
 const fields=keys[module]||['title'];
 if(module==='staff'){
  const key=fields.find(id=>values[id]);
  return key?key+':'+key28(values[key]):'title:'+key28(values.title)+'|dept:'+key28(values.department);
 }
 if(fields[0]!=='title'&&!values[fields[0]])return '';
 return fields.map(id=>key28(values[id])).join('|');
}
function duplicateImport28(data,module,values){
 const key=sourceIdentity28(module,values);
 return Boolean(key&&readRecords(data,module).some(row=>canReadRecord(module,row)&&sourceIdentity28(module,row)===key));
}
function candidateImport28(frame,index,patch=true){
 const {module,grid}=frame;
 const fields=importFields28(module);
 const defaults=Object.fromEntries(fields.map(field=>[field.key,'']));
 const problems=[];
 const values={...defaults};
 const originals={};
 const edits=patch?frame.edits.get(index)||{}:{};
 grid.data[index].forEach((cell,col)=>{
  const key=grid.map[col];
  if(!key||!String(cell??'').trim()||originals[key])return;
  originals[key]=cell;
 });
 for(const field of fields){
  const raw=Object.hasOwn(edits,field.key)?edits[field.key]:originals[field.key];
  const result=normalizeImportCell28(field,raw,module);
  values[field.key]=result.value;
  if(result.error)problems.push(result.error);
 }
 if(!values.status)values.status=moduleOf(module).states[0];
 if(module==='staff'){
  const department=DEPARTMENTS.find(dept=>[dept.id,dept.name].some(value=>key28(value)===key28(values.department)));
  if(department)values.department=department.name;
  const role=POSITIONS.find(item=>[item.id,item.name].some(value=>key28(value)===key28(values.position)));
  if(role){
   values.position=role.name;
   if(!values.department)values.department=departmentOf(role.department).name;
   if(department&&role.department!==department.id)problems.push('岗位和部门不一致');
  }
 }
 if(module==='quotes'&&values.min&&!values.max&&!Object.hasOwn(edits,'max'))values.max=values.min;
 if(module==='quotes'&&values.max&&!values.min&&!Object.hasOwn(edits,'min'))values.min=values.max;
 if(frame.quoteForm){
  if(!['product','market','power','qty','inquiry','client','gaps','scope','min','max','due'].some(key=>values[key]))problems.push('没有识别到可回填的报价字段');
  return {values,problems,duplicate:false};
 }
 for(const field of fields)if(field.required&&!values[field.key])problems.push('缺少'+field.label);
 if(!problems.length){
  try{
   if(managedImportModules28.has(module)&&workflowCase(values.project))throw Error('该记录由项目流程管理，请在项目工作区办理');
   // Reuse the usual writer to validate special fields and business rules without persisting.
   writeLedgerRecord28({...db,records:{...db.records}},module,values,null,null,false,true);
  }catch(error){problems.push(error.message)}
 }
 return {values,problems:[...new Set(problems)],duplicate:duplicateImport28(db,module,values)};
}
function importReview28(frame){
 const seen=new Set();
 return frame.grid.data.map((_,index)=>{
  const result=candidateImport28(frame,index);
  const identity=sourceIdentity28(frame.module,result.values);
  const repeated=Boolean(identity&&seen.has(identity));
  if(!result.problems.length&&identity)seen.add(identity);
  return {...result,index,duplicate:!frame.quoteForm&&(result.duplicate||repeated)};
 });
}
function makeImportFrame28(chunk,preferred,quoteForm){
 const module=quoteForm?'quotes':matchModule28(chunk,importModules28(),preferred);
 const frame={chunk,module,quoteForm,edits:new Map(),skipped:new Set(),page:0,editing:-1,error:''};
 try{frame.grid=sourceGrid28(chunk,module)}
 catch(error){frame.error=error.message}
 return frame;
}
function importButton28(module='',compact=false){
 if(scenarioContext()||!inWorkspace()||!importModules28().length)return '';
 return btn('smart-import'+(module?':'+module:''),compact?'':'<span>文件导入</span>','file-up',
  compact?'iconbtn import-top28':'btn import-button28','title="智能文件导入" aria-label="智能文件导入"');
}
function openImport28(preferred='',quoteForm=null){
 if(scenarioContext()||!inWorkspace()||!importModules28().length)return;
 if(preferred&&!canWrite(preferred))return;
 const header=quoteForm?'识别报价资料':'智能文件导入';
 drawer('smart-import28',header,'file-up',
  '<div class="intake-root28"><div class="intake-intro28"><span class="intake-icon28">'+icon('file-up',24)+'</span><div>'+
  '<h3>把业务文件交给工作台</h3><p>自动识别字段，核对结果后批量录入。文件在本机处理。</p></div></div>'+
  '<label class="intake-drop28"><input type="file" id="intake-files28" accept="'+importAccept28+'" multiple>'+
  '<b>选择或拖入文件</b><small>Excel · CSV · Word · PDF · 图片 · 文本 · JSON</small>'+
  '<small>每批最多 12 个文件，单个文件不超过 24 MB</small></label>'+
  '<p class="intake-progress28" role="status" aria-live="polite"></p><div class="intake-content28"></div></div>',
  quoteForm?'识别后回填当前报价，按原流程人工确认':'核对后录入当前岗位可写台账','sheet intake-sheet28');
 const root=$('.intake-root28');
 if(!root)return;
 const state={root,preferred,quoteForm,frames:[],active:0,loading:false,errors:[],written:0};
 root.intakeState=state;
 const drop=$('.intake-drop28',root),input=$('#intake-files28',root);
 input.onchange=()=>{const files=[...input.files];input.value='';if(files.length)processImportFiles28(state,files)};
 drop.addEventListener('dragover',event=>{event.preventDefault();drop.classList.add('is-over')});
 drop.addEventListener('dragleave',()=>drop.classList.remove('is-over'));
 drop.addEventListener('drop',event=>{
  event.preventDefault();drop.classList.remove('is-over');processImportFiles28(state,[...event.dataTransfer.files]);
 });
 root.addEventListener('change',event=>changeImport28(state,event));
 root.addEventListener('click',event=>clickImport28(state,event));
 const picked=quoteForm?.elements.filename?.files?.[0];
 if(picked)processImportFiles28(state,[picked]);
}
async function processImportFiles28(state,files){
 if(state.loading||!files.length)return;
 const root=state.root,progress=$('.intake-progress28',root),input=$('#intake-files28',root);
 if(files.length>importLimits28.files){progress.textContent='每批最多 12 个文件，请分批导入。';return}
 state.loading=true;input.disabled=true;
 state.frames=[];state.errors=[];state.active=0;state.written=0;paintImport28(state);
 for(const [index,file] of files.entries()){
  if(!root.isConnected)break;
  const update=message=>{progress.textContent=(index+1)+' / '+files.length+' · '+file.name+' · '+message};
  update('正在识别');
  try{
   const chunks=await readImportFile28(file,update);
   for(const chunk of chunks){chunk.filename=file.name;state.frames.push(makeImportFrame28(chunk,state.preferred,state.quoteForm))}
  }catch(error){
   state.errors.push({name:file.name,message:error?.name==='PasswordException'?'PDF 有密码保护，请使用已解锁的副本':error.message||'文件解析失败'});
  }
 }
 state.loading=false;input.disabled=false;
 progress.textContent=state.frames.length?'发现 '+state.frames.length+' 个可核对的数据来源。':'没有可导入的数据来源。';
 paintImport28(state);
}
function mapChoices28(frame,index){
 const used=frame.grid.map[index],fields=importFields28(frame.module);
 return '<label class="intake-map-row28"><span title="'+h(frame.grid.headers[index])+'">'+h(frame.grid.headers[index])+
  '</span><select data-import-map="'+index+'" aria-label="映射 '+h(frame.grid.headers[index])+'"><option value="">不录入</option>'+
  fields.map(field=>'<option value="'+h(field.key)+'" '+(used===field.key?'selected':'')+'>'+h(field.label)+(field.required?' *':'')+'</option>').join('')+
  '</select></label>';
}
function editableImport28(frame,result){
 const fields=frame.quoteForm?importFields28(frame.module).filter(field=>frame.quoteForm.elements[field.key]):importFields28(frame.module);
 return '<section class="intake-edit28"><h3>核对第 '+(result.index+1)+' 条</h3><div class="fields">'+
  fields.map(field=>{
   const value=result.values[field.key]??'';
   if(field.type==='link'){
    const options=repository.list(field.options);
    return '<label class="field"><span>'+h(field.label)+'</span><select data-import-edit="'+h(field.key)+'"><option value="">请选择</option>'+
     (value&&!options.some(item=>item.id===value)?'<option selected value="'+h(value)+'">'+h(value)+'（未匹配）</option>':'')+
     options.map(item=>'<option value="'+h(item.id)+'" '+(item.id===value?'selected':'')+'>'+h(item.title)+'</option>').join('')+'</select></label>';
   }
   if(field.type==='select'){
    return '<label class="field"><span>'+h(field.label)+'</span><select data-import-edit="'+h(field.key)+'"><option value="">请选择</option>'+
     (value&&!field.options.includes(value)?'<option selected value="'+h(value)+'">'+h(value)+'（未匹配）</option>':'')+
     field.options.map(item=>'<option '+(item===value?'selected':'')+'>'+h(item)+'</option>').join('')+'</select></label>';
   }
   const control=field.type==='textarea'?'<textarea rows="2" data-import-edit="'+h(field.key)+'">'+h(value)+'</textarea>':
    '<input data-import-edit="'+h(field.key)+'" type="text" value="'+h(value)+'">';
   return '<label class="field"><span>'+h(field.label)+'</span>'+control+'</label>';
  }).join('')+'</div><button type="button" class="btn primary" data-import-cmd="edit-done">确认修改</button></section>';
}
function paintImport28(state,{focus}={}){
 const host=$('.intake-content28',state.root);
 const errorPanel=state.errors.length?'<ul class="intake-errors28">'+state.errors.map(item=>'<li><b>'+h(item.name)+'</b> · '+h(item.message)+'</li>').join('')+'</ul>':'';
 const options=state.frames.length>1?'<label class="field intake-source28"><span>数据来源</span><select id="intake-source28">'+state.frames.map((item,index)=>
  '<option value="'+index+'" '+(index===state.active?'selected':'')+'>'+h(item.chunk.name)+(item.saved?' · 已录入':'')+'</option>').join('')+'</select></label>':'';
 let prefix=errorPanel+options;
 if(state.written)prefix+='<p class="intake-result28" role="status">本批已录入 '+state.written+' 条记录。</p>';
 const frame=state.frames[state.active];
 if(!frame){host.innerHTML=prefix;return}
 const {chunk,module}=frame;
 if(frame.saved){host.innerHTML=prefix+'<div class="intake-result28"><b>'+h(chunk.name)+'</b><p>已录入 '+frame.saved+' 条。</p>'+
  btn('nav:'+module,'打开'+moduleOf(module).name,'arrow-up-right','btn')+'</div>';return}
 const target=state.quoteForm?'': '<label class="field"><span>录入台账</span><select id="intake-module28">'+importModules28().map(def=>
  '<option value="'+h(def.id)+'" '+(def.id===module?'selected':'')+'>'+h(def.name)+'</option>').join('')+'</select></label>';
 prefix+='<div class="intake-source-head28"><div><b>'+h(chunk.name)+'</b><small>'+h(chunk.kind)+(chunk.confidence==null?'':' · OCR '+chunk.confidence+'%')+'</small></div>'+target+'</div>';
 if(frame.error){host.innerHTML=prefix+'<p class="intake-errors28">'+h(frame.error)+'</p>';return}
 if(!frame.grid.map.some(Boolean)){
  prefix+='<p class="intake-errors28">请把源文件中的列映射到台账字段。</p>';
 }
 if(frame.banner)prefix+='<p class="intake-errors28" role="alert">'+h(frame.banner)+'</p>';
 const results=importReview28(frame),okay=results.filter(row=>!row.problems.length&&!row.duplicate),selected=okay.filter(row=>!frame.skipped.has(row.index));
 if(frame.editing>=0&&results[frame.editing]){
  host.innerHTML=prefix+editableImport28(frame,results[frame.editing]);
  return;
 }
 const duplicate=results.filter(row=>row.duplicate&&!row.problems.length).length;
 const details='<details class="intake-map28" '+(!frame.grid.map.some(Boolean)?'open':'')+'><summary>字段映射 · '+new Set(frame.grid.map.filter(Boolean)).size+' / '+frame.grid.headers.length+' 列</summary>'+
  '<div class="intake-map-grid28">'+frame.grid.headers.map((_,i)=>mapChoices28(frame,i)).join('')+'</div></details>';
 const start=frame.page*importPageSize28;
 const rows=results.slice(start,start+importPageSize28).map(row=>{
  const good=!row.problems.length&&!row.duplicate;
  const note=row.problems.join('、')||(row.duplicate?'疑似重复，已跳过':'可录入');
  const highlights=importFields28(frame.module).filter(field=>!['title','notes','status','owner'].includes(field.key)&&row.values[field.key]).slice(0,3)
   .map(field=>field.label+' '+(field.type==='link'?repository.find(field.options,row.values[field.key])?.title||row.values[field.key]:row.values[field.key])).join(' · ');
  return '<li class="intake-row28 '+(good?'is-ready':'needs-check')+'">'+(state.quoteForm?'':'<input type="checkbox" data-import-check="'+row.index+'" aria-label="录入第 '+(row.index+1)+' 条" '+(good&&!frame.skipped.has(row.index)?'checked':'')+' '+(good?'':'disabled')+'>')+
   '<div><b>'+h(row.values.title||'第 '+(row.index+1)+' 条')+'</b>'+(highlights?'<span class="intake-highlight28">'+h(highlights)+'</span>':'')+'<small>'+h(note)+'</small></div>'+
   '<button type="button" class="btn small" data-import-cmd="edit" data-index="'+row.index+'">核对</button>'+
   (state.quoteForm?'<button type="button" class="btn small primary" data-import-cmd="quote" data-index="'+row.index+'" '+(good?'':'disabled')+'>回填报价</button>':'')+'</li>';
 }).join('');
 const pager=results.length>importPageSize28?'<div class="intake-pager28"><button type="button" class="btn small" data-import-cmd="previous" '+(frame.page?'':'disabled')+'>上一页</button>'+
  '<span>'+Math.min(results.length,start+1)+'–'+Math.min(results.length,start+importPageSize28)+' / '+results.length+'</span><button type="button" class="btn small" data-import-cmd="next" '+(start+importPageSize28<results.length?'':'disabled')+'>下一页</button></div>':'';
 const raw=chunk.text?'<details class="intake-raw28"><summary>查看识别原文</summary><pre>'+h(chunk.text.slice(0,15000))+'</pre></details>':'';
 host.innerHTML=prefix+details+'<div class="intake-counts28"><span>识别 '+results.length+' 条</span><span>可录入 '+okay.length+' 条</span><span>待核对 '+(results.length-okay.length-duplicate)+' 条</span><span>重复 '+duplicate+' 条</span></div>'+
  (rows?'<ul class="intake-rows28">'+rows+'</ul>':'<p class="drawer-note">识别到表头，表内没有可录入的记录。</p>')+pager+raw+
  (state.quoteForm?'':'<div class="intake-actions28"><p>当前选中 '+selected.length+' 条。缺项和疑似重复记录已跳过。</p><button type="button" class="btn primary" data-import-cmd="commit" '+(selected.length?'':'disabled')+'>确认录入 '+selected.length+' 条</button></div>');
 if(focus)host.querySelector(focus)?.focus({preventScroll:true});
}
function changeImport28(state,event){
 const target=event.target;
 if(target.id==='intake-source28'){
  state.active=Number(target.value);paintImport28(state,{focus:'#intake-source28'});return;
 }
 const frame=state.frames[state.active];
 if(!frame||frame.saved)return;
 if(target.id==='intake-module28'){
  state.frames[state.active]=makeImportFrame28(frame.chunk,target.value,false);
  paintImport28(state,{focus:'#intake-module28'});return;
 }
 if(target.hasAttribute('data-import-map')){
  const index=Number(target.dataset.importMap);
  if(target.value)frame.grid.map=frame.grid.map.map((key,i)=>key===target.value&&i!==index?'':key);
  frame.grid.map[index]=target.value;frame.banner='';
  paintImport28(state,{focus:'[data-import-map="'+index+'"]'});
  const details=$('.intake-map28',state.root);if(details)details.open=true;
 }else if(target.hasAttribute('data-import-check')){
  const index=Number(target.dataset.importCheck);
  if(target.checked)frame.skipped.delete(index);else frame.skipped.add(index);
  paintImport28(state,{focus:'[data-import-check="'+index+'"]'});
 }
}
function clickImport28(state,event){
 const action=event.target.closest('[data-import-cmd]');
 const frame=state.frames[state.active];
 if(!action||!frame||state.loading||frame.saved||frame.error)return;
 const command=action.dataset.importCmd;
 const index=Number(action.dataset.index);
 if(command==='edit'){frame.editing=index;paintImport28(state);$('[data-import-edit]',state.root)?.focus();return}
 if(command==='edit-done'){
  frame.edits.set(frame.editing,Object.fromEntries($$('[data-import-edit]',state.root).map(input=>[input.dataset.importEdit,input.value])));
  frame.editing=-1;frame.banner='';
 }else if(command==='previous'||command==='next')frame.page+=command==='next'?1:-1;
 else if(command==='quote'){
  const row=candidateImport28(frame,index);
  if(row.problems.length||!state.quoteForm)return;
  for(const key of ['product','power','market','qty','client','inquiry','gaps']){
   const input=state.quoteForm.elements[key];
   if(input&&row.values[key])input.value=row.values[key];
  }
  const filename=state.quoteForm.elements.filename_prior;
  if(filename&&frame.chunk.filename&&!state.quoteForm.elements.filename?.files?.length)filename.value=frame.chunk.filename;
  const message=$('#quote-service-status',state.quoteForm);
  if(message)message.textContent='文件字段已回填，请核对后继续报价。';
  boardBack(()=>{
   state.quoteForm.dispatchEvent(new Event('input',{bubbles:true}));
   const draft=quoteDrafts.get(drawerData.key);
   if(draft){
    for(const key of ['title','scope','min','max','version','days','due','standard']){
     if((draft[key]==null||draft[key]==='')&&row.values[key])draft[key]=row.values[key];
    }
   }
   state.quoteForm.elements.product?.focus({preventScroll:true});
  });return;
 }else if(command==='commit'){
  const selected=importReview28(frame).filter(row=>!row.problems.length&&!row.duplicate&&!frame.skipped.has(row.index));
  if(!selected.length)return;
  try{
   if(!canWrite(frame.module)||scenarioContext())throw Error('当前岗位无法录入该台账');
   transaction(data=>{
    for(const row of selected){
     if(duplicateImport28(data,frame.module,row.values))throw Error('台账中已有同名或同编号记录，请重新核对');
     const saved=writeLedgerRecord28(data,frame.module,row.values,null);
     saved._importSource=frame.chunk.name.slice(0,250);
    }
   });
   frame.saved=selected.length;state.written+=selected.length;
   refreshPage();showToast('已录入 '+selected.length+' 条记录');
  }catch(error){frame.banner='本批未保存。'+error.message}
 }
 paintImport28(state);
}

