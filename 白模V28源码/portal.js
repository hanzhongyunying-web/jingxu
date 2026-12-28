function portalBrand() {
 return btn('portal',`${logo}<span><b>经续检测</b><small>JINGXU TESTING</small></span>`,'','brand');
}
function portalHeader(tier, actions = '') {
 return `<header class="portal-top">
  <div class="portal-brandline">${portalBrand()}${tier ? `<span class="tier-label">${tier.name}</span>` : ''}</div>
  <div class="portal-actions">${themeButton27()}${motionButton25()}${actions}</div>
 </header>`;
}
function tierPicker() {return versionHome25();}
function executiveEntry(tier) {
 const topics = tier.risks ? '经营总览 · 回款与成本 · 项目风险' : '经营总览 · 部门协作 · 签约与回款';
 return btn('login:'+tier.id+':executive',`
  <span class="executive-copy">
   <span class="executive-title" id="executive-entry-title">${icon('gauge',25)}<strong>老板驾驶舱</strong></span>
   <span class="executive-topics">${topics}</span>
   <span class="executive-open">进入驾驶舱 ${icon('arrow-right',16)}</span>
  </span>
  <span class="executive-art" aria-hidden="true">
   <span class="executive-orbit executive-orbit-wide"></span>
   <span class="executive-orbit executive-orbit-tight"></span>
   <span class="executive-emblem">${icon('gauge',49)}</span>
   <span class="executive-node executive-node-flow">${icon('workflow',21)}</span>
   <span class="executive-node executive-node-cost">${icon('wallet',21)}</span>
   <span class="executive-node executive-node-chart">${icon('chart-no-axes-combined',21)}</span>
  </span>`,'','executive-entry','aria-labelledby="executive-entry-title"');
}
function supervisorEntry(tier,role) {
 return btn('login:'+tier.id+':'+role.id,`
  <span class="supervisor-symbol">${icon('panels-top-left',20)}</span>
  <span class="supervisor-copy"><strong id="position-${role.id}">${role.name}</strong><small>${role.title}</small></span>
  ${icon('arrow-up-right',16)}`,'','supervisor-entry',`aria-labelledby="position-${role.id}"`);
}
function rolePicker(tier) {
 return `${portalHeader(tier,btn('portal-versions:'+tier.id,'切换版本','chevrons-up-down','btn'))}
 <div class="portal-content role-picker">
  <h1 tabindex="-1">选择部门与岗位</h1>
  <p class="portal-intro">员工查看个人待办，主管查看部门进度。</p>
  ${tier.executive ? executiveEntry(tier) : ''}
  <div class="department-grid">${DEPARTMENTS.map(department => {
   const positions = POSITIONS.filter(role => role.department === department.id);
   const roleButton = role => btn('login:'+tier.id+':'+role.id,
    `<span>${role.name}</span>${icon('chevron-right',15)}`,'','position-link');
   return `<section class="department-card" data-department="${department.id}">
    <div class="department-heading"><span class="tileicon teal">${icon(department.icon,21)}</span><h2>${department.name}</h2></div>
    <p>${department.description}</p>
    <div class="employee-positions">${positions.filter(role => role.scope === 'personal').map(roleButton).join('')}</div>
    <div class="lead-positions">${positions.filter(role => role.scope === 'department').map(role => supervisorEntry(tier,role)).join('')}</div>
   </section>`;
  }).join('')}</div>
 </div>`;
}
function roleLogin(tier, role) {
 const department = departmentOf(role.department);
 const scopeLabels = {personal:'个人工作台',department:'部门主管工作台',company:'公司经营视图'};
 return `${portalHeader(tier,btn('roles:'+tier.id,'返回岗位选择','arrow-left','btn'))}
 <div class="portal-content login-content">
  ${sceneMarkup25(tier,role,department,workspacesVisited.get(tier.id+'/'+role.id)?.preview)}
  <section class="login-panel" aria-labelledby="login-heading">
   <span class="portal-kind">${department?.name || '公司管理'} · ${scopeLabels[role.scope]}</span>
   <h1 id="login-heading" tabindex="-1">${role.name}登录</h1>
   <p>进入后打开「${role.title}」。</p>
   <div class="login-fields">
    <label>账号<input type="text" disabled placeholder="正式版账号" autocomplete="off"></label>
    <label>密码<input type="password" disabled placeholder="正式版密码" autocomplete="off"></label>
   </div>
   ${btn('enter:'+tier.id+':'+role.id,'进入工作台','arrow-right','btn primary login-enter')}
   <p class="login-hint">当前可直接体验。账号和密码供正式版启用。</p>
  </section>
 </div>`;
}
function openLocalData() {
 drawer('local-data','白模本地数据','database',`<p class="drawer-note">这里管理当前浏览器中的整套白模数据。${isDemoData27()?'当前含虚构演示人员和经营记录。':'请只录入可用于演示的资料。'}${demoImportIssue27?'<span class="demo-import-error27">模拟数据导入失败。'+h(demoImportIssue27)+'</span>':''}</p>
  <div class="form-actions">${btn('backup','下载 JSON 备份','download')}${btn('restore','导入 JSON 备份','upload')}</div>`,
  '离线存储','centered');
}
