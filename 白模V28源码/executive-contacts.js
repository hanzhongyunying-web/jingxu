const BOARD_PEOPLE_MODULES=new Set(['inquiries','quotes','orders','projects','jobs','labreports','receivables','certs','quality','approvals']);
const boardContactStorage=STORAGE_KEY+'.contact-favorites';
const canAccessContacts=()=>isExecutive()||departmentPresentation();
const contactScope=()=>isExecutive()?activeStaff():departmentPresentation()?activeStaff().filter(person=>staffDepartment(person)===currentRole().department):[];
const contactSearchText=value=>String(value||'').normalize('NFKC').trim().toLocaleLowerCase();
const activeStaff=(data=db)=>readRecords(data,'staff').filter(person=>person.status==='在岗');
const staffDepartment=person=>DEPARTMENTS.find(dept=>[dept.id,dept.name].includes(person.department))?.id||'';
const staffPosition=person=>POSITIONS.find(role=>[role.id,role.name].includes(person.position))?.id||'';
const staffLabel=person=>[person.title,departmentOf(staffDepartment(person))?.name||person.department,positionOf(staffPosition(person))?.name||person.position,person.employeeNo].filter(Boolean).join(' · ');

function eligibleStaff(data=db,roleId=''){
 const role=currentRole();
 if(!role)return [];
 return activeStaff(data).filter(person=>{
  if(roleId&&staffPosition(person)!==roleId)return false;
  return isExecutive()||staffDepartment(person)===role.department;
 });
}

function staffOwnerField(module,value='',roleId=''){
 if(!BOARD_PEOPLE_MODULES.has(module))return '';
 const staff=eligibleStaff(db,roleId);
 if(!staff.length&&!value)return '';
 return '<div class="field"><label for="fld-_ownerStaff">关联员工</label><select id="fld-_ownerStaff" name="_ownerStaff"><option value="">使用文字负责人</option>'+
  staff.map(person=>'<option value="'+h(person.id)+'" '+(value===person.id?'selected':'')+'>'+h(staffLabel(person))+'</option>').join('')+
  (value&&!staff.some(person=>person.id===value)?'<option value="'+h(value)+'" selected>保留已关联员工</option>':'')+'</select></div>';
}

function contactFavorites(){
 if(scenarioContext())return [];
 try {
  const saved=JSON.parse(localStorage.getItem(boardContactStorage)||'[]');
  return Array.isArray(saved)?saved:[];
 }catch{return [];}
}

function contactDepartmentName(person){
 return departmentOf(staffDepartment(person))?.name||person.department||'未登记部门';
}

function contactDepartmentSort(a,b){
 return Number(positionOf(staffPosition(b))?.scope==='department')-Number(positionOf(staffPosition(a))?.scope==='department')||
  a.title.localeCompare(b.title,'zh-CN');
}

function contactListRow(person){
 const role=positionOf(staffPosition(person));
 return btn('staff-card:'+person.id,'<span class="directory-avatar">'+h(person.title.slice(0,1))+'</span><span class="list-text"><b>'+h(person.title)+'</b><small>'+
  h([contactDepartmentName(person),role?.name||person.position,person.employeeNo].filter(Boolean).join(' · '))+'</small></span>','chevron-right','list-row directory-row');
}

function boardDirectory(department=''){
 if(!canAccessContacts())return;
 if(!isExecutive())department=currentRole().department;
 boardSheet('board-directory','员工通讯录','contact-round',
  '<div class="board-directory-controls"><label class="search-line">'+icon('search',18)+'<input type="search" id="board-person-q" data-autofocus placeholder="姓名、部门、岗位、工号或工作电话" aria-label="搜索员工"></label>'+
  '<select id="board-person-dept" aria-label="员工部门">'+(isExecutive()?'<option value="">全部部门</option>':'')+DEPARTMENTS.filter(dept=>isExecutive()||dept.id===department).map(dept=>'<option value="'+dept.id+'" '+(department===dept.id?'selected':'')+'>'+dept.name+'</option>').join('')+'</select></div><div id="board-people" aria-live="polite"></div>');
 const input=$('#board-person-q'), select=$('#board-person-dept'), output=$('#board-people');
 const render=()=>{
  const terms=contactSearchText(input.value).split(/\s+/).filter(Boolean);
  const people=contactScope().filter(person=>{
   if(select.value&&staffDepartment(person)!==select.value)return false;
   const detail=contactSearchText([staffLabel(person),person.phone,person.work,person.email,person.wecom,person.extension].join(' '));
   return terms.every(term=>detail.includes(term)||(/\d/.test(term)&&detail.replace(/[ ()-]/g,'').includes(term.replace(/[ ()-]/g,''))));
  }).sort(contactDepartmentSort);
  const favorites=new Set(contactFavorites());
  const liked=people.filter(person=>favorites.has(person.id));
  const others=people.filter(person=>!favorites.has(person.id));
  output.innerHTML=people.length?
   (liked.length?'<h3 class="board-section-title">常用联系人</h3>'+liked.map(contactListRow).join(''):'')+
   (others.length?'<h3 class="board-section-title">'+(select.value?departmentOf(select.value).name:'在岗员工')+'</h3>'+others.map(contactListRow).join(''):''):
   blankStage('contact-round',terms.length?'找不到匹配员工':'暂无在岗员工','由行政人事在人员资料台账维护在岗名单和工作联系方式。');
 };
 input.oninput=render;
 input.onkeydown=event=>{
  if(event.key==='Enter'){
   const first=$('.directory-row',output);
   if(first&&$$('.directory-row',output).length===1){event.preventDefault();first.click();}
  }
 };
 select.onchange=render;
 render();
}

function staffFavorite(id){
 if(!canAccessContacts()||!contactScope().some(person=>person.id===id))return;
 if(scenarioContext()){showToast('演示会话不保存常用联系人');return;}
 const favorites=new Set(contactFavorites());
 const added=!favorites.delete(id);
 if(added)favorites.add(id);
 try{localStorage.setItem(boardContactStorage,JSON.stringify([...favorites]));}
 catch{showToast('当前浏览器无法保存常用联系人',true);return;}
 const control=$('[data-action="staff-favorite:'+id+'"]',$('#dialog'));
 if(control)control.textContent=added?'取消收藏':'收藏联系人';
 showToast(added?'已收藏联系人':'已取消收藏');
}

const contactPhone=value=>/^\+?[\d ()-]{5,24}$/.test(String(value||'').trim())&&String(value).replace(/\D/g,'').length>=5?String(value).trim():'';
const contactEmail=value=>/^[^@\s?&#]+@[^@\s?&#]+\.[^@\s?&#]+$/.test(String(value||'').trim())?String(value).trim():'';

function staffContactValues(person){
 return {
  phone:contactPhone(person.phone)||contactPhone(person.work),
  wecom:person.wecom||'',
  email:contactEmail(person.email)||contactEmail(person.work),
  extension:person.extension||''
 };
}

async function copyStaffContact(id,key){
 if(!canAccessContacts())return;
 const person=contactScope().find(item=>item.id===id);
 if(!person)return;
 const values=staffContactValues(person);
 const value=Object.hasOwn(values,key)?values[key]:'';
 if(!value)return;
 try {await navigator.clipboard.writeText(value);}
 catch {
  const dialog=$('#dialog');
  const text=document.createElement('textarea');
  text.className='contact-copy';
  text.value=value;dialog.append(text);text.select();
  if(!document.execCommand('copy')){showToast('内容已选中，可按 Ctrl+C 复制');return;}
  text.remove();
 }
 showToast('已复制');
}

function rowContacts(module,row,staff=activeStaff()){
 if(!row)return [];
 if(row._ownerStaff)return staff.filter(person=>person.id===row._ownerStaff);
 const owner=contactSearchText(row.owner);
 if(!owner)return [];
 if(POSITIONS.some(role=>contactSearchText(role.name)===owner)||DEPARTMENTS.some(dept=>contactSearchText(dept.name)===owner))return [];
 return staff.filter(person=>contactSearchText(person.title)===owner);
}

function staffCard(id){
 if(!canAccessContacts())return;
 const person=contactScope().find(item=>item.id===id);
 if(!person)return;
 const values=staffContactValues(person),dept=staffDepartment(person);
 const supervisor=contactScope().filter(item=>item.id!==id&&staffDepartment(item)===dept&&positionOf(staffPosition(item))?.scope==='department');
 const headings={phone:'工作电话',wecom:'企业微信',email:'工作邮箱',extension:'办公分机'};
 const details=Object.entries(values).map(([key,value])=>'<div class="board-contact-value"><span>'+headings[key]+'</span><b>'+h(value||'未登记')+'</b>'+
  (value?btn('staff-copy:'+id+':'+key,'复制','copy','quiet','aria-label="复制'+headings[key]+'"'):'')+'</div>').join('');
 const legacy=person.work&&!contactPhone(person.work)&&!contactEmail(person.work)?'<div class="board-contact-value"><span>原工作联系方式</span><b>'+h(person.work)+'</b></div>':'';
 const phone=values.phone.replace(/[^\d+]/g,'');
 const tasks=staffWork(person);
 boardSheet('board-contact',h(person.title),'contact-round',
  '<div class="board-contact-heading"><span class="directory-avatar">'+h(person.title.slice(0,1))+'</span><div><strong>'+h(person.title)+'</strong><small>'+h(staffLabel(person).split(' · ').slice(1).join(' · '))+'</small></div>'+
  btn('staff-favorite:'+id,contactFavorites().includes(id)?'取消收藏':'收藏联系人','','btn small')+'</div>'+
  '<div class="board-contact-values">'+details+legacy+'</div><div class="board-contact-actions">'+
  (phone?'<a class="btn primary" href="tel:'+h(phone)+'">'+icon('phone',17)+'拨打电话</a>':'')+
  (values.email?'<a class="btn" href="mailto:'+h(values.email.split('@').map(encodeURIComponent).join('@'))+'">'+icon('mail',17)+'发送邮件</a>':'')+'</div>'+
  '<div class="board-contact-more">'+btn('staff-work:'+id+':projects','当前负责项目 · '+tasks.projects.length,'folders','list-row')+
  btn('staff-work:'+id+':tasks','待处理事项 · '+tasks.tasks.length,'list-checks','list-row')+'</div>'+
  (supervisor.length?'<h3 class="board-section-title">部门主管</h3>'+supervisor.map(contactListRow).join(''):''));
}

function staffWork(person){
 const staff=activeStaff();
 const tasks=[...BOARD_PEOPLE_MODULES].flatMap(module=>repository.list(module)
  .filter(row=>!dueStates.has(row.status)&&row.status!=='有效')
  .filter(row=>{
   const matches=rowContacts(module,row,staff);
   return matches.length===1&&matches[0].id===person.id;
  }).map(row=>({module,row})));
 const projectIds=new Set(tasks.map(({module,row})=>module==='projects'?row.id:row.project||row._case).filter(Boolean));
 const projects=repository.list('projects').filter(row=>row.status!=='已完成'&&projectIds.has(row.id)).map(row=>({module:'projects',row}));
 return {projects,tasks};
}

function staffWorkSheet(id,key){
 if(!canAccessContacts()||!['projects','tasks'].includes(key))return;
 const person=contactScope().find(item=>item.id===id);
 if(!person)return;
 boardSheet('board-staff-work',h(person.title)+(key==='projects'?' · 当前负责项目':' · 待处理事项'),'list-checks',isExecutive()?boardRows(staffWork(person)[key]):departmentResultRows(staffWork(person)[key]));
}

function staffStageDisplay(label,module,row,roleId){
 const role=positionOf(roleId);
 const matched=rowContacts(module,row);
 const format=person=>btn('staff-card:'+person.id,h(person.title)+(matched.length>1?' · '+h(contactDepartmentName(person))+(person.employeeNo?' · '+h(person.employeeNo):''):''),'phone','quiet');
 if(matched.length)return '<div class="board-person-stage"><b>'+h(label)+'</b><div>'+
  (matched.length>1?'<small>同名候选，请核对</small>':'')+matched.map(format).join('')+'</div></div>';
 const candidates=activeStaff().filter(person=>staffPosition(person)===roleId);
 return '<div class="board-person-stage"><b>'+h(label)+'</b><div><small>'+h(row?.owner?row.owner+' · 未关联员工':role?'待确认经办人':'未指定人员')+'</small>'+
  (candidates.length?btn('staff-candidates:'+roleId,'查看岗位候选','contact-round','quiet'):
   role?.department?btn('directory:'+role.department,'查看部门成员','contact-round','quiet'):'')+'</div></div>';
}

function staffCandidates(roleId){
 const role=positionOf(roleId);
 if(!isExecutive()||!role)return;
 const people=activeStaff().filter(person=>staffPosition(person)===roleId).sort(contactDepartmentSort);
 boardSheet('board-staff-candidates',role.name+' · 岗位候选','contact-round',
  '<p class="drawer-note">请核对实际经办人。</p>'+people.map(contactListRow).join('')+
  btn('directory:'+role.department,'查看全体部门成员','contact-round','quiet'));
}

function staffProjectPeople(projectRow){
 if(!isExecutive()||!projectRow)return '';
 const related=module=>repository.list(module).filter(row=>row.project===projectRow.id||row._case===projectRow.id);
 const quote=repository.find('quotes',projectRow.quote);
 const inquiry=repository.find('inquiries',projectRow.inquiry||quote?.inquiry);
 const jobs=related('jobs');
 const flow=workflowCase(projectRow.id);
 const files=related('certs'), accounts=related('receivables');
 const openRoles=[...new Set(flow?.tasks.filter(task=>['pending','active'].includes(task.status)).map(task=>task.to)||[])];
 const currentRoleId=openRoles[0]||assignedRole('projects',projectRow)?.id;
 const currentContacts=(openRoles.length?openRoles:[currentRoleId]).filter(Boolean).map(roleId=>{
  const pair={engineer:['jobs',jobs.find(job=>job.status!=='完成')],
   'finance-specialist':['receivables',accounts[0]],certifier:['certs',files[0]]}[roleId]||['projects',roleId===assignedRole('projects',projectRow)?.id?projectRow:null];
  return staffStageDisplay('当前 · '+positionOf(roleId).name,...pair,roleId);
 }).join('');
 return '<section class="board-project-people"><h3>项目联系人</h3>'+
  (flow?.stage!=='closed'?currentContacts:'')+
  staffStageDisplay('业务负责人',quote?'quotes':'inquiries',quote||inquiry,assignedRole('quotes',quote||{})?.id)+
  staffStageDisplay('跟单客服','projects',currentRoleId==='order-coordinator'?projectRow:null,'order-coordinator')+
  (jobs.length?jobs.map(job=>staffStageDisplay(job._lane?'检测工程师 · '+job._lane:'检测工程师','jobs',job,'engineer')).join(''):staffStageDisplay('检测工程师','jobs',null,'engineer'))+
  staffStageDisplay('认证经办人','certs',files[0],'certifier')+
  staffStageDisplay('财务经办人','receivables',accounts[0],'finance-specialist')+
  ['sales-lead','test-lead','audit-lead','finance-lead'].map(roleId=>staffStageDisplay(positionOf(roleId).name,'projects',null,roleId)).join('')+
  '</section>';
}
