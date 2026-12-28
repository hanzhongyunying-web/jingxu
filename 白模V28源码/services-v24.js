
const SERVICE_RECORDS = {
 geo:{title:'撰写营销内容',detail:'根据选题、渠道和目标市场填写正文，保存后进入内部审核。',module:'content',
  fields:[['topic','关联选题','link','topics'],['channel','发布渠道'],['market','目标市场'],['due','计划发布日期','date'],['notes','正文','textarea',true]],
  allowed:['geo-operator','sales-lead']},
 quiz:{title:'编辑题库题目',detail:'模型出题待配置。可手工编写、核对并送审。',module:'questions',
  fields:[['course','课程','link','courses'],['level','难度','select',['入门','进阶','实战']],['kind','题型','select',['选择','判断','问答','情景']],['notes','题干与选项','textarea',true],['answer','评分要点','textarea',true]],
  allowed:['training-specialist','admin-lead']},
 practice:{title:'情景对练',detail:'模拟客户模型待配置。可选择难度，记录真实练习内容并提交导师点评。',module:'practice',
  fields:[['course','课程','link','courses'],['level','难度','select',['入门','进阶','实战']],['notes','沟通目标与对话记录','textarea',true]],
  allowed:['new-hire','training-specialist','admin-lead']},
 watch:{title:'核查官网及认可资质',detail:'定时监测服务待配置。登记官方来源、当前版本、观察到的版本和核查周期。',module:'watch',
  fields:[['url','官方网站','url',true],['current','当前认可资质版本','text',true],['observed','官方最新版本','text',true],['checked','核查日期','date',true],['frequency','核查周期（天）','number',true],['notes','变更摘要与依据','textarea']],
  allowed:['quality-specialist','quality-lead']}
};
function serviceField([key,label,type='text',options],value=''){
 if(type==='link')return fieldSelect(key,label,repository.list(options).map(row=>[row.id,row.title]));
 if(type==='select')return formOptions(key,label,options,value);
 return formPlain(key,label,type,value,options===true);
}

function serviceNotice(message){
 return '<p class="drawer-note jx-service-note" role="status">'+h(message)+'</p>';
}

const quoteDrafts = new Map();
const quoteTabs = ['资料与缺项','检测范围与报价','复核与保存'];
function quoteEditorKey(inquiry,id){return userViewKey()+'/报价/'+(id||inquiry||'new');}
function quoteWizard(inquiryId='',quoteId='',step=0,replace=false){
 if(!canWrite('quotes'))return;
 const quote=quoteId?repository.find('quotes',quoteId):null;
 if(quoteId&&(!quote||!canEditRecord('quotes',quote)||Object.values(db.flows).some(flow=>flow.quote===quoteId)))return;
 const inquiry=inquiryId?repository.find('inquiries',inquiryId):quote?.inquiry?repository.find('inquiries',quote.inquiry):null;
 const key=quoteEditorKey(inquiryId,quoteId);
 const draft=quoteDrafts.get(key)||{inquiry:inquiry?.id||'',client:inquiry?.client||'',market:inquiry?.market||'',
  product:'',title:inquiry?.title?inquiry.title+' · 参考报价':'',...quote};
 const value=name=>draft[name]||'';
 const optional=(name,label,type='text')=>formPlain(name,label,type,value(name),false);
 const choices=(name,title,mod)=>fieldMarkup(rel(name,title,mod),value(name));
 const mainFields=[
  choices('inquiry','关联询盘','inquiries')+choices('client','客户','clients')+
   fieldMarkup(f('filename','本地资料','file'),value('filename')).replace(/accept="[^"]+"/,'accept="'+importAccept28+'"')+
   '<div class="full form-actions">'+btn('quote-file-intake','识别并回填资料','scan-line')+'<span id="quote-service-status" role="status"></span></div>'+
   formPlain('product','产品名称 / 型号','text',value('product'),false)+optional('power','功率和输入电压')+
   optional('market','目标市场')+optional('qty','送检数量','number')+optional('gaps','人工记录资料缺口','textarea')+
   '<div class="full" id="quote-gaps" role="status"></div>',
  formPlain('title','报价标题','text',value('title'))+optional('version','版本')+
   fieldMarkup(rel('standard','适用标准与版本','standards'),value('standard'))+
   optional('scope','检测项目和范围','textarea')+optional('min','参考费用下限（元）','number')+
   optional('max','参考费用上限（元）','number')+optional('days','预计工作日','number')+optional('due','有效期','date')+
   optional('notes','内部报价说明','textarea')+
   (currentTier().id==='a'?'':'<div class="full form-actions">'+btn('quote-reference','查参考报价','search')+
     btn('case-action:sales-engineering','发起工程核价','workflow')+'</div><div class="full" id="quote-reference"></div>')+
   (currentTier().risks?'<div class="full">'+btn('quote-compare','多方案比较','chart-line')+'</div>':''),
  '<div class="full jx-facts"><div><b>'+h(draft.title||'未填写报价标题')+'</b><p>'+h(draft.product||'型号待填')+' · '+h(draft.market||'市场待填')+'</p>'+
   '<p>'+h(draft.scope||'检测范围待填写')+'</p></div><div><b>内部参考</b><p>'+
   h(draft.min!==undefined&&draft.min!==''?draft.min+'–'+(draft.max||'未填')+' 元':'费用待填写')+'</p>'+
   '<p>'+h(draft.gaps||'请核对资料缺口')+'</p></div></div>'+
   formOptions('status','保存状态',['草稿','待人工确认','已确认'],['草稿','待人工确认','已确认'].includes(draft.status)?draft.status:'待人工确认')+
   '<label class="full"><input type="checkbox" name="confirmed" value="yes"> 已人工核对资料、检测范围与费用</label>'
 ];
 const tabs='<div class="form-actions">'+quoteTabs.map((label,i)=>btn('quote-step:'+i,label,'',i===step?'btn small primary':'btn small','aria-pressed="'+(i===step)+'"')).join('')+'</div>';
 drawer('quote-wizard',quote?'编辑内部报价':'快速报价','calculator',tabs+
  '<form id="quote-wizard-form">'+serviceNotice('可导入本地文件识别并回填字段。提交前请核对识别结果。')+
  '<div class="fields">'+mainFields[step]+'</div>'+errorBox()+'<div class="form-footer">'+
  (step?btn('quote-step:'+(step-1),'上一步','arrow-left'):btn('board-back','返回','arrow-left'))+
  btn('quote-stash','暂存本次报价','file-text')+'<button class="btn primary" type="submit">'+
  (step===2?'保存内部报价':'下一步')+'</button></div></form>','不自动外发。');
 const form=$('#quote-wizard-form');
 drawerData={quoteId,inquiryId,key,step,dirty:false};
 const update=()=>{
  const incoming=Object.fromEntries(Array.from(new FormData(form),([name,value])=>[name,value instanceof File?value.name:String(value)]));
  if(step===0){
   incoming.filename=incoming.filename||incoming.filename_prior||'';
   delete incoming.filename_prior;
   const selected=repository.find('inquiries',incoming.inquiry);
   if(!incoming.client&&selected?.client)incoming.client=selected.client;
   if(!incoming.market&&selected?.market)incoming.market=selected.market;
   if(!incoming.title&&selected?.title&&!draft.title)incoming.title=selected.title+' · 参考报价';
  }
  const next={...draft,...incoming};
  quoteDrafts.set(key,next);
  return next;
 };
 drawerData.collect=update;
 const gap=()=>{
  if(step!==0)return;
  const current=Object.fromEntries(new FormData(form));
  const missing=[['product','型号'],['power','电气参数'],['market','目标市场'],['client','客户']].filter(([k])=>!String(current[k]||'').trim()).map(([,label])=>label);
  $('#quote-gaps',form).textContent=missing.length?'待补资料 · '+missing.join('、'):'基础字段已填写，仍需人工核对标准与测试范围。';
 };
 form.oninput=()=>{drawerData.dirty=true;update();gap();};
 gap();
 form.onsubmit=event=>{
  event.preventDefault();
  const next=update();
  const context={...drawerData};
  try{
   if(step<2){
    if(step===1&&next.min!==''&&next.max!==''&&Number(next.min)>Number(next.max))throw Error('费用上限不能低于下限');
    drawerData.dirty=false;
    quoteWizard(inquiryId,quoteId,step+1,true);
    return;
   }
   if(next.status==='已确认'){
    requireFlow(next.confirmed==='yes','请勾选人工确认');
    requireFlow(next.title&&next.product&&next.market&&next.scope&&next.min!==''&&next.min!=null&&next.max!==''&&next.max!=null,'请填写型号、市场、检测范围及费用区间');
   }
   const saved=repository.save('quotes',next,quote);
   quoteDrafts.delete(context.key);
   drawerData.dirty=false;
   refreshPage();
   detail('quotes',saved.id,false,true);
   showToast('内部报价已保存');
  }catch(err){formError(err.message);}
 };
}

function quoteReference(){
 if(currentTier().id==='a'||drawerView!=='quote-wizard')return;
 const state=drawerData.collect();
 const results=repository.list('quotes').filter(row=>row.id!==drawerData.quoteId&&['已确认','已结案'].includes(row.status)&&
  (state.product&&row.product?.toLowerCase().includes(state.product.toLowerCase())||state.market&&row.market===state.market));
 $('#quote-reference').innerHTML=results.length?results.slice(0,8).map(row=>recordRow(moduleOf('quotes'),row)).join(''):'<p>没有匹配的已确认历史报价，可手动填写。</p>';
}

function quoteCompare(){
 if(!currentTier().risks||drawerView!=='quote-wizard')return;
 const state=drawerData.collect();
 const fields=['A','B','C'].map(k=>'<fieldset class="full jx-compare"><legend>方案 '+k+'</legend>'+
  formPlain(k+'price','报价（元）','number','',false)+formPlain(k+'cost','预计成本（元）','number','',false)+
  formPlain(k+'days','交期（工作日）','number','',false)+formPlain(k+'risk','交付风险','text','',false)+'</fieldset>').join('');
 drawer('quote-compare','比较报价方案','chart-line',serviceNotice('填写金额、预计成本和交付信息。毛利按报价减预计成本计算，对比结果供人工选择。')+
  '<form id="quote-compare-form"><div class="fields">'+fields+'</div><div id="quote-plan-results"></div>'+errorBox()+
  '<div class="form-actions"><button class="btn primary" type="submit">计算并比较</button></div></form>',state.title||'内部参考');
 $('#quote-compare-form').onsubmit=e=>{
  e.preventDefault();
  const form=new FormData(e.currentTarget),results=[];
  for(const k of ['A','B','C']){
   if(form.get(k+'price')===''&&form.get(k+'cost')==='')continue;
   if(!(Number(form.get(k+'price'))>0)||form.get(k+'cost')==='')return formError('请填写方案 '+k+' 的报价与成本');
   const price=Number(form.get(k+'price')),cost=Number(form.get(k+'cost')),days=form.get(k+'days'),risk=form.get(k+'risk');
   results.push('<div class="jx-compare-result"><b>方案 '+k+'</b><p>报价 '+cny(price)+' · 预计成本 '+cny(cost)+
    ' · 参考毛利 '+cny(price-cost)+' · 毛利率 '+((price-cost)/price*100).toFixed(1)+'%</p><p>'+h(days?days+' 工作日':'未估交期')+
    ' · '+h(risk||'未填风险')+'</p>'+btn('quote-choose-plan:'+k,'采用此方案','check','btn small')+'</div>');
  }
  $('#quote-plan-results').innerHTML=results.join('')||'<p>至少填写一个方案后比较。</p>';
  drawerData.planValues=Object.fromEntries(form);
 };
}

function openService(kind,ref=''){
 if(kind==='exam')return learningExam();
 const service=SERVICE_RECORDS[kind];
 if(!service||!service.allowed.includes(currentRole().id)||!canWrite(service.module))return;
 const existing=ref?repository.find(service.module,ref):null;
 const start=(name)=>existing?.[name]||'';
 const fields=formPlain('title',moduleOf(service.module).title,'text',start('title'))+
  service.fields.map(field=>serviceField(field,start(field[0]))).join('');
 processForm(service.title,service.detail,fields,values=>{
  const status={geo:'草稿',quiz:'待审核',practice:'待点评',watch:values.current===values.observed?'版本一致':'检测到变更'}[kind];
  const row={...existing,...values,status};
  if(kind==='watch'){
   requireFlow(Number.isSafeInteger(Number(values.frequency))&&Number(values.frequency)>0,'请填写正整数核查周期');
   requireFlow(values.checked<=dateKey(),'核查日期不能晚于今天');
   row.due=scheduledDate(values.checked,{days:Number(values.frequency)});
  }
  if(kind==='practice')row.feedback=values.notes;
  const saved=repository.save(service.module,row,existing);
  if(kind==='practice'&&currentRole().id==='new-hire'){
   // 已提交练习由人事培训岗位从共享任务入口点评。
   createReviewForPractice(saved.id);
  }
 });
}

function voiceWorkspace(){
 if(!currentTier().voice)return;
 drawer('voice','语音助手','mic',serviceNotice('语音识别服务待配置。可选取本地音频并手动填写口述内容。')+
  '<form id="voice-form"><div class="fields"><label class="field full">本地音频<input name="audio" type="file" accept="audio/*"></label>'+
  formPlain('text','口述内容或检索词','textarea')+'</div><div class="form-actions">'+
  '<button class="btn primary" type="submit">检索台账</button>'+btn('voice-report','整理为工作汇报','file-text')+
  '</div><div id="voice-results"></div></form>');
 $('#voice-form').onsubmit=e=>{
  e.preventDefault();
  const value=new FormData(e.currentTarget).get('text');
  const rows=findRecords(value);
  $('#voice-results').innerHTML=rows.length?rows.map(row=>recordRow(row.module,row.record)).join(''):'<p>当前岗位没有匹配记录。</p>';
 };
}

function learningWorkspace(){
 if(currentRole().id!=='new-hire')return;
 const rows=repository.list('courses').filter(row=>row.status==='开放学习');
 drawer('learning','我的学习任务','book-open',rows.length?rows.map(row=>btn('learning-course:'+row.id,h(row.title)+' · '+h(row.level||'未分级'),'graduation-cap','list-row')).join(''):
  blankStage('book-open','暂无开放课程','人事培训发布课程后可在这里继续学习和测验。'),'', 'sheet');
}
function openLearningCourse(id){
 const course=repository.find('courses',id);
 if(currentRole().id!=='new-hire'||course?.status!=='开放学习')return;
 const item=repository.find('knowledge',course.knowledge);
 drawer('learning-course',h(course.title),'book-open',
  '<p>'+h(course.notes||'课程暂无说明。')+'</p>'+(item?'<article class="jx-learning-notes"><b>'+h(item.title)+'</b><p>'+h(item.notes)+'</p></article>':'')+
  '<div class="form-actions">'+btn('learning-exam:'+id,'进入课程测验','list-checks','btn primary')+
  btn('learning-progress:'+id,'登记学习进度','chart-line')+'</div>',course.level||'');
}
function learningExam(courseId=''){
 if(!['new-hire','training-specialist','admin-lead'].includes(currentRole().id))return;
 const questions=repository.list('questions').filter(row=>row.status==='可练习'&&(!courseId||row.course===courseId));
 const levels=['全部难度','入门','进阶','实战'];
 drawer('learning-exam','分级测验','list-checks',serviceNotice('自动评分待配置。提交作答后由培训岗点评。')+
  '<form id="jx-exam-form"><div class="fields">'+formOptions('level','难度',levels,levels[0])+
  '<div class="full" id="jsx-questions"></div></div>'+errorBox()+'<div class="form-actions"><button type="submit" class="btn primary">提交作答</button></div></form>');
 const form=$('#jx-exam-form');
 const answers=new Map();
 const active=level=>questions.filter(row=>level===levels[0]||row.level===level);
 const paint=()=>{
  const rows=active(form.elements.level.value);
  $('#jsx-questions',form).innerHTML=rows.length?rows.map(row=>'<div class="jx-quiz-question"><b>'+h(row.title)+'</b><p>'+h(row.notes)+'</p>'+
   formPlain('q-'+row.id,'我的回答','textarea',answers.get(row.id)||'')+'</div>').join(''):'<p>当前难度暂无已发布的题目。</p>';
  $('button[type=submit]',form).disabled=!rows.length;
 };
 form.addEventListener('input',event=>{if(event.target.name.startsWith('q-')){answers.set(event.target.name.slice(2),event.target.value);drawerData.dirty=true;}});
 form.elements.level.onchange=paint;
 paint();
 form.onsubmit=e=>{
  e.preventDefault();
  const values=active(form.elements.level.value).map(q=>q.title+'\n'+answers.get(q.id)).join('\n\n');
  try{
   createCase('training-answer',{title:'待评测验 · '+form.elements.level.value,ref:courseId,notes:values},'pending');
   drawerData.dirty=false;closeDrawer(true);refreshPage();showToast('作答已交培训岗点评');
  }catch(err){formError(err.message);}
 };
}

function projectCopilot(id){
 const record=repository.find('projects',id),project=workflowCase(id);
 if(!currentTier().risks||!record||!project)return;
 const tasks=project.tasks.filter(task=>['queued','pending','active'].includes(task.status));
 const summaries=[['进度',flowStageName(project.stage)],['当前待办',tasks.map(task=>task.label+' · '+positionOf(task.to)?.name).join('、')||'无'],
  ['缺少材料',FLOW_CHECKS.filter(([key])=>!project.checks[key]).map(([,label])=>label).join('、')||'已核对']];
 if(roleAllows('receivables'))summaries.push(['未收金额',flowAmount(flowBalance(project).balance)+' 元']);
 const generated=summaries.map(([label,value])=>label+' '+value).join('\n');
 drawer('project-copilot','项目副驾','sparkles',serviceNotice('模型服务待配置。下方可编辑摘要来自当前项目台账。')+
  '<form id="jx-copilot"><div class="fields">'+formPlain('notes','项目摘要及下一步建议','textarea',generated)+'</div>'+errorBox()+
  '<div class="form-actions"><button class="btn primary" type="submit">保存为汇报草稿</button></div></form>',h(record.title));
 $('#jx-copilot').onsubmit=e=>{
  e.preventDefault();
  try{repository.save('worklogs',{title:'项目汇报 · '+record.title,notes:new FormData(e.target).get('notes'),status:'草稿',date:dateKey()});
   closeDrawer(true);refreshPage();showToast('已保存为汇报草稿');}
  catch(err){formError(err.message);}
 };
}

function runServiceAction(key,a,b){
 if(key==='quote-identify'&&drawerView==='quote-wizard'){$('#quote-service-status').textContent='识别服务待配置，请手动填写下方字段。';return true;}
 if(key==='quote-step'&&drawerView==='quote-wizard'){
  const ctx=drawerData;
  ctx.collect();ctx.dirty=false;
  quoteWizard(ctx.inquiryId,ctx.quoteId,Number(a),true);return true;
 }
 if(key==='quote-stash'&&drawerView==='quote-wizard'){drawerData.collect();drawerData.dirty=false;showToast('已暂存本次报价');return true;}
 if(key==='quote-reference'){quoteReference();return true;}
 if(key==='quote-compare'){quoteCompare();return true;}
 if(key==='quote-choose-plan'&&drawerView==='quote-compare'){
  const values=drawerData.planValues;
  const parent=drawerFrames.get(activeDrawerTrail.at(-2))?.data;
  if(values&&parent&&['A','B','C'].includes(a)){
   const next=quoteDrafts.get(parent.key)||{};
   Object.assign(next,{min:values[a+'price'],max:values[a+'price'],days:values[a+'days'],
    notes:[next.notes,'方案 '+a+' · 预计成本 '+values[a+'cost']+' 元',values[a+'risk']].filter(Boolean).join('\n')});
   quoteDrafts.set(parent.key,next);
   boardBack(()=>quoteWizard(parent.inquiryId,parent.quoteId,1,true));
  }
  return true;
 }
 if(key==='voice-report'){
  const content=$('#voice-form')?.elements.text.value.trim();
  if(content)editor('worklogs','',{notes:content,status:'草稿',date:dateKey()});else showToast('请先填写口述内容');
  return true;
 }
 if(key==='learning-course'){openLearningCourse(a);return true;}
 if(key==='learning-exam'){learningExam(a);return true;}
 if(key==='learning-progress'){
  const course=repository.find('courses',a);
  if(course)editor('progress','',{course:a,title:course.title+' · 学习进度'});
  return true;
 }
 return false;
}

function clientCsvParse(text){
 const rows=[];
 let row=[],cell='',quoted=false;
 const input=text.replace(/^\ufeff/,'').replace(/\r\n/g,'\n');
 for(let index=0;index<input.length;index++){
  const c=input[index];
  if(quoted){
   if(c==='"'&&input[index+1]==='"'){cell+='"';index++;}
   else if(c==='"')quoted=false;
   else cell+=c;
  }else if(c==='"'&&cell==='')quoted=true;
  else if(c===','){row.push(cell.trim());cell='';}
  else if(c==='\n'){row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 requireFlow(!quoted,'CSV 存在未闭合的引号');
 row.push(cell.trim());
 if(row.some(Boolean))rows.push(row);
 return rows;
}
function clientsCsvImport(){
 if(!canWrite('clients'))return;
 drawer('client-import','导入客户 CSV','upload',
  '<p class="drawer-note">使用 UTF-8 CSV。第一行填写列名，客户名称必填，可选联系人、联系方式、邮箱、目标市场。相同名称保留原客户。</p>'+
  '<form id="jx-client-import"><label class="field">CSV 文件<input type="file" name="csv" accept=".csv,text/csv" required></label>'+
  errorBox()+'<div class="form-actions"><button class="btn primary" type="submit">检查导入内容</button>'+
  btn('client-template','下载空白模板','download')+'</div><div id="jx-import-preview"></div></form>');
 $('#jx-client-import').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,file=new FormData(form).get('csv');
  try{
   requireFlow(file.size>0&&file.size<2*1024*1024,'请选择小于 2MB 的非空 CSV 文件');
   const [header,...rows]=clientCsvParse(await file.text());
   if(!form.isConnected)return;
   requireFlow(header?.includes('客户名称')&&rows.length<=5000,'必须包含客户名称，每次最多检查 5,000 行');
   const data=rows.map(cells=>Object.fromEntries(header.map((name,index)=>[name,cells[index]||''])));
   const known=new Set(repository.list('clients').map(row=>row.title.normalize('NFKC').toLowerCase()));
   const prepared=[],errors=[];
   data.forEach((row,i)=>{
    const title=row['客户名称'];
    const key=title.normalize('NFKC').toLowerCase();
    if(!title||title.length>200){errors.push('第 '+(i+2)+' 行客户名称无效');return;}
    if(known.has(key))return;
    known.add(key);
    prepared.push({title,status:'待确认',contact:row['联系人']||'',phone:row['联系方式']||'',email:row['邮箱']||'',market:row['目标市场']||''});
   });
   drawerData.rows=prepared;
   $('#jx-import-preview',form).innerHTML='<div class="drawer-section"><h3>检查结果</h3><p>可导入 '+prepared.length+
    ' 条，重复跳过 '+(rows.length-errors.length-prepared.length)+' 条，错误 '+errors.length+' 条。</p>'+
    errors.slice(0,10).map(error=>'<p>'+h(error)+'</p>').join('')+
    (prepared.length?btn('client-import-confirm','确认导入 '+prepared.length+' 条','check','btn primary'):'')+'</div>';
  }catch(err){formError(err.message);}
 };
}
function saveClientCsv(){
 if(drawerView!=='client-import'||!drawerData.rows?.length||!canWrite('clients'))return;
 let count=0;
 try{
  transaction(data=>{
   const clients=data.records.clients||=[];
   const exists=new Set(clients.map(row=>row.title.normalize('NFKC').toLowerCase()));
   const created=nowISO(),owner=currentRole().id;
   for(const row of drawerData.rows){
    const key=row.title.normalize('NFKC').toLowerCase();
    if(exists.has(key))continue;
    const record={...row,id:uid(),_assignee:owner,_creator:owner,created,updated:created};
    checkRecord(data,'clients',record);
    clients.push(record);exists.add(key);count++;
   }
   appendActivity(data,'导入','clients','导入 '+count+' 条客户记录','');
  });
  closeDrawer(true);refreshPage();showToast('已导入 '+count+' 条客户记录');
 }catch(err){formError(err.message);}
}
function geoBatch(){
 if(!currentTier().handoffs||!canWrite('content'))return;
 const topics=repository.list('topics');
 processForm('多渠道排期','按人工确认的正文生成独立渠道排期待办。',
  fieldSelect('topic','关联选题',topics.map(row=>[row.id,row.title]),true)+
  formPlain('title','内容标题')+formPlain('due','计划发布日期','date')+
  formPlain('channels','发布渠道（每行一个）','textarea')+formPlain('notes','已核对的内容正文','textarea'),
  values=>{
   const channels=[...new Set(values.channels.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
   requireFlow(channels.length>0&&channels.length<=12,'请填写 1 至 12 个渠道');
   requireFlow(values.due>=dateKey(),'计划发布日期不能早于今天');
   transaction(data=>{
    for(const channel of channels){
     requireFlow(channel.length<=80,'渠道名称不能超过 80 字');
     const same=readRecords(data,'content').some(row=>row.title===values.title&&row.topic===values.topic&&row.channel===channel&&row.due===values.due);
     if(same)continue;
     const user=currentRole().id;
     const row={title:values.title,due:values.due,topic:values.topic,channel,notes:values.notes,status:'待审核',
      _creator:user,_assignee:'geo-operator',id:uid(),created:nowISO(),updated:nowISO()};
     checkRecord(data,'content',row);
     (data.records.content||=[]).unshift(row);
     appendActivity(data,'新建','content',row.title,row.id);
    }
   });
  });
}
function recordForecast(){
 if(!currentTier().risks||!['executive','sales-lead','finance-lead'].includes(currentRole().id))return;
 processForm('经营计划与预测假设','预测模型待配置。可录入管理层假设、目标与建议并保存为汇报。',
  formPlain('month','计划月份','month')+formPlain('amount','经营目标（元）','number')+formPlain('notes','预测依据及行动','textarea'),
  values=>repository.save('worklogs',{title:values.month+' · 经营计划',status:'草稿',date:dateKey(),
   notes:'经营目标 '+cny(values.amount)+'\n'+values.notes}));
}
function invoiceRequests(){
 if(!currentRole().ledgers.includes('invoices'))return;
 go('invoices',{statusFilter:'待申请'});
}
function invoiceRequest(orderId){
 const order=repository.find('orders',orderId);
 if(!order||order.status!=='已签约'||!['sales-rep','sales-lead','finance-specialist'].includes(currentRole().id))return;
 processForm('发起开票申请',order.title,formPlain('amount','本次申请金额（元）','number')+
  formPlain('notes','抬头、税号与开票说明','textarea'),values=>{
  const requested=moneyCents(values.amount);
  const description=flowText(values.notes,'开票说明');
  requireFlow(requested>0,'申请金额须大于零');
  transaction(data=>{
   const original=rawRow(data,'orders',orderId);
   requireFlow(original?.status==='已签约','订单已变化，请重新打开');
   const invoices=data.records.invoices||=[];
   const used=invoices.filter(row=>row.order===orderId&&row.status!=='已作废').reduce((sum,row)=>sum+moneyCents(row.amount||'0'),0);
   requireFlow(requested+used<=moneyCents(original.amount),'申请金额超过剩余可开票金额');
   const row={id:uid(),title:original.title+' · 开票申请',order:orderId,client:order.client||'',
    amount:flowAmount(requested),status:'待申请',notes:description,_assignee:'finance-specialist',_creator:currentRole().id,
    created:nowISO(),updated:nowISO()};
   checkRecord(data,'invoices',row);invoices.unshift(row);appendActivity(data,'新建','invoices',row.title,row.id);
  });
 });
}

function customerProspects(){
 if(!currentTier().risks||!['sales-lead','executive'].includes(currentRole().id))return;
 const money=n=>cny(n||0);
 const list=repository.list('clients');
 const orderList=repository.list('orders').filter(row=>row.status==='已签约');
 const ledgers=repository.list('inquiries');
 const rows=list.map(client=>{
  const orders=orderList.filter(row=>row.client===client.id);
  const inquiries=ledgers.filter(row=>row.client===client.id);
  const opening=inquiries.filter(row=>!['已开案','已关闭','已成单'].includes(row.status));
  const volume=orders.reduce((sum,row)=>sum+Number(row.amount||0),0);
  return {client,opening,volume,orders,inquiries};
 }).sort((a,b)=>b.volume-a.volume);
 const body=rows.map(({client,opening,volume,orders,inquiries})=>'<div class="jx-compare-result"><b>'+h(client.title)+'</b><p>'+
  h('历史签约 '+money(volume)+' · '+orders.length+' 笔 · '+opening.length+' 条商机待处理 · 共 '+inquiries.length+' 条询盘')+
  '</p>'+btn('detail:clients:'+client.id,'打开客户档案','arrow-right','btn small')+'</div>').join('');
 drawer('customer-prospects','客户价值与商机估算','chart-line',
  serviceNotice('预测模型待配置。历史签约从当前订单统计，录入预估金额和成交概率可计算参考值。')+
  '<form id="jx-prospect-form"><div class="fields">'+fieldSelect('inquiry','关联商机',ledgers.filter(row=>!['已成单','已关闭'].includes(row.status)).map(row=>[row.id,row.title]),true)+
  formPlain('amount','预估金额（元）','number')+formPlain('prob','预计概率（%）','number')+
  formPlain('notes','判断依据','textarea','',false)+'</div>'+errorBox()+
  '<div class="form-actions"><button class="btn primary" type="submit">计算参考值</button><button id="jx-save-prospect" class="btn" type="button" disabled>登记预估</button></div>'+
  '<div id="jx-prospect-out" role="status"></div></form><div class="drawer-section"><h3>客户签约与商机</h3>'+
  (body||'<p>录入客户、订单及询盘后显示统计。</p>')+'</div>');
 const form=$('#jx-prospect-form');
 function preview(){
  const values=Object.fromEntries(new FormData(form));
  const prob=Number(values.prob),amount=Number(values.amount);
  requireFlow(values.prob!==''&&prob>=0&&prob<=100&&amount>0,'请填写有效金额和 0 至 100 的概率');
  return {...values,expected:amount*prob/100};
 }
 form.oninput=()=>{ $('#jx-save-prospect',form).disabled=true;drawerData.dirty=true; };
 form.onsubmit=e=>{
  e.preventDefault();
  try{const result=preview();
   $('#jx-prospect-out').textContent='商机参考值 '+cny(result.expected);
   $('#jx-save-prospect',form).disabled=false;
  }catch(err){formError(err.message);}
 };
 $('#jx-save-prospect',form).onclick=()=>{
  try{
   const values=preview(),row=repository.find('inquiries',values.inquiry);
   requireFlow(row,'请选择可见商机');
   repository.save('worklogs',{title:'商机估算 · '+row.title,status:'草稿',date:dateKey(),
    notes:'参考金额 '+cny(values.expected)+' · '+values.prob+'% 概率\n'+values.notes});
   drawerData.dirty=false;closeDrawer(true);showToast('商机估算已保存为汇报草稿');
  }catch(err){formError(err.message);}
 };
}

function versionImpact(){
 if(!currentTier().handoffs||!['quality-specialist','quality-lead','audit-lead','sales-lead'].includes(currentRole().id))return;
 const entries=repository.list('watch'),available=repository.list('standards');
 const options=[...entries.map(row=>['watch/'+row.id,row.title]),...available.map(row=>['standard/'+row.id,row.title])];
 drawer('version-impact','版本差异与续证影响','scan-line',
  serviceNotice('版本变化依据人工登记的官方来源。人工确认适用范围后再变更报价和项目。')+
  '<div class="fields">'+fieldSelect('impact','请选择监测事项或标准',options)+'</div><div id="jx-version-impact" role="status"></div>');
 const select=$('#fld-impact');
 const paint=()=>{
  const [kind,id]=select.value.split('/');
  const item=kind==='watch'?repository.find('watch',id):repository.find('standards',id);
  const ids=kind==='watch'&&item?available.filter(row=>row.url&&row.url===item.url||row.title&&row.title===item.title).map(row=>row.id):[id];
  const quotes=readRecords(db,'quotes').filter(row=>row.standard&&ids.includes(row.standard));
  const flows=Object.values(db.flows).filter(project=>quotes.some(row=>row.id===project.quote));
  const projects=flows.map(flow=>repository.find('projects',flow.id)).filter(Boolean);
  const renewal=currentTier().risks?repository.list('certs').filter(row=>ids.length&&projects.some(project=>project.id===row.project)&&
   !['已注销'].includes(row.status)&&row.due&&remaining(row.due)<=Number(row.window||reminderConfig().renew)):[];
  const result=(heading,rows,module)=>'<h3>'+heading+'</h3>'+(rows.length?rows.map(row=>recordRow(moduleOf(module),row)).join(''):'<p>当前岗位暂无可查看记录。</p>');
  $('#jx-version-impact').innerHTML=item?'<div class="drawer-section"><b>'+h(item.title)+'</b><p>'+
   h(kind==='watch'?(item.current||'待登记旧版')+' → '+(item.observed||'待核查新版'):'现行版本 '+(item.version||'待登记'))+'</p>'+
   result('相关项目',projects,'projects')+(currentTier().risks?result('续证候选',renewal,'certs'):'')+'</div>':'<p>选择记录以核查版本差异和受影响项目。</p>';
 };
 select.onchange=paint;paint();
}
function trainingAssessment(){
 if(!['new-hire','training-specialist','admin-lead'].includes(currentRole().id))return;
 const entries=(db.work.cases||[]).filter(row=>['training-answer','training-practice','training-path'].includes(row.type)&&canSeeCase(row));
 drawer('learning-assessment','学习与点评记录','graduation-cap',entries.length?entries.map(row=>
  btn('case-record:'+row.id,'<span class="list-text"><b>'+h(row.title)+'</b><small>'+h(CASE_STATE[row.status])+'</small></span>','book-open','list-row')).join(''):
  blankStage('book-open','暂无训练记录','完成测验或对练后查看作答、人工评分及后续学习建议。'));
}
