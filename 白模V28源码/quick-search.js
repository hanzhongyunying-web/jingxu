function searchText(value) {
 return String(value||'').normalize('NFKC').trim().toLocaleLowerCase();
}

function paletteSection(label,rows) {
 return rows.length ? '<section class="palette-suggestions" aria-label="'+h(label)+'"><div class="result-label">'+
  h(label)+'</div>'+rows.join('')+'</section>' : '';
}

function paletteActions() {
 const actions = [
  ['quick-create','快捷新建','plus'],['alerts','到期提醒','calendar-clock'],
  ['report','整理工作汇报','file-text'],['assistant','AI 助手','sparkles'],
  ['messages','消息中心','bell']
 ];
 if (!scenarioContext()) actions.unshift(['switch-workspace','切换版本或岗位','chevrons-up-down']);
 if (canAccessContacts()) actions.unshift(['directory','员工通讯录','contact-round']);
 return actions;
}

function searchPanel(scope='') {
 if (!inWorkspace() || scope && !roleAllows(scope)) return;
 if (drawerView==='search') {
  $('#global-q')?.focus({preventScroll:true});
  return;
 }
 drawer('search','全局搜索','search',
  '<label class="search-line">'+icon('search',19)+'<input data-autofocus id="global-q" aria-label="全局检索词" '+
  'aria-controls="search-results" aria-describedby="palette-help" placeholder="搜索功能、台账或记录" type="search"></label>'+
  '<p id="palette-help" class="palette-help"><span>↑ ↓ 选择</span><span>Enter 打开</span><span>Esc 返回</span></p>'+
  '<div id="search-results" class="search-results"></div><span id="palette-summary" class="sr" role="status"></span>',
  scope?'仅搜索 '+moduleOf(scope).name:'按当前工作台范围搜索','centered search-palette');
 const input = $('#global-q'), output = $('#search-results');
 if (!input || !output) return;
 const rows = () => $$('button[data-action]',output).filter(button=>!button.disabled);
 const resultLink = (id,name,ico)=>btn('nav:'+id,'<span class="list-text"><b>'+h(name)+'</b></span>',
  ico,'list-row palette-result');
 function highlight(button) {
  rows().forEach(row=>row.classList.toggle('palette-result-active',row===button));
 }
 function paint() {
  const term = searchText(input.value);
  const words = term.split(/\s+/).filter(Boolean);
  const matches = value => words.every(word=>searchText(value).includes(word));
  const definitions = scope ? [moduleOf(scope)] : [
   ...Object.entries({...FLOW_PAGES,...SPECIAL}).filter(([id])=>roleAllows(id)).map(([id,info])=>({...info,id})),
   ...allowedModules().map(moduleOf)
  ];
  const functions = definitions.filter(def=>matches(def.name)).slice(0,term?14:7);
  const results = findRecords(term,scope);
  const people = !scope&&term&&canAccessContacts()
   ? contactScope().filter(person=>matches([staffLabel(person),person.phone,person.work,person.email,person.wecom].join(' '))).slice(0,8)
   : [];
  const history = scope||term ? [] : recentWorkspacePages().slice(0,5);
  const recent = scope||term ? [] : getRoleItems(recents).map(item=>
   [moduleOf(item.module),repository.find(item.module,item.id)]).filter(([,record])=>record).slice(0,4);
  const actions = scope ? [] : paletteActions().filter(([,label])=>matches(label)).map(([action,label,ico])=>
   btn(action,'<span class="list-text"><b>'+h(label)+'</b></span>',ico,'list-row palette-result'));
  output.innerHTML =
   paletteSection('最近访问',history.map(id=>resultLink(id,pageName(id),(moduleOf(id)||SPECIAL[id]||FLOW_PAGES[id])?.icon||'history'))) +
   paletteSection('最近记录',recent.map(([module,row])=>recordRow(module,row))) +
   paletteSection('员工',people.map(contactListRow)) +
   paletteSection('功能与台账',functions.map(def=>resultLink(def.id,def.name,def.icon))) +
   paletteSection('业务记录',results.map(({module,record})=>recordRow(module,record))) +
   paletteSection('快捷操作',actions);
  const options=rows();
  if (!options.length) output.innerHTML=blankStage('search','没有找到结果','可以尝试台账名称或更短的关键词。');
  $('#palette-summary').textContent=options.length?'共 '+options.length+' 个结果':'没有找到结果';
  highlight(options[0]);
 }
 const dialog = $('#dialog');
 function move(event) {
  if (!['ArrowDown','ArrowUp','Enter'].includes(event.key) || event.isComposing) return;
  const options = rows();
  if (!options.length) return;
  if (event.key==='Enter') {
   if (event.target!==input) return;
   event.preventDefault();
   (options.find(button=>button.classList.contains('palette-result-active'))||options[0]).click();
   return;
  }
  event.preventDefault();
  const index = options.indexOf(document.activeElement);
  const next = event.key==='ArrowDown' ? index+1 : index<0 ? options.length-1 : index-1;
  if (next<0 || next>=options.length) {
   input.focus();
   highlight(options[0]);
   return;
  }
  options[next].focus();
  highlight(options[next]);
 }
 input.oninput=paint;
 input.onkeydown=move;
 output.onkeydown=move;
 output.onfocusin=event=>{if(event.target.matches('button[data-action]'))highlight(event.target);};
 paint();
 dialog.scrollTop=0;
}

