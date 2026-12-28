const LOGIN_SCENES = {
 sales:{icon:'calculator', title:'客户与业务', tone:'mint', layers:['样品资料','检测需求','询盘与报价']},
 test:{icon:'activity', title:'测试与设备', tone:'blue', layers:['送检样品','工单与测试','报告与复测']},
 cert:{icon:'award', title:'认证与签发', tone:'violet', layers:['检测报告','编号与复核','证书与归档']},
 qa:{icon:'shield-check', title:'样品与质量', tone:'mint', layers:['样品追溯','版本核查','质量整改']},
 money:{icon:'wallet', title:'财务与对账', tone:'sand', layers:['业务订单','收付与发票','成本与核销']},
 office:{icon:'clipboard-list', title:'行政与培训', tone:'blue', layers:['人员与审批','课程与采购','进度与考核']},
 executive:{icon:'gauge', title:'经营全景', tone:'violet', layers:['签约与回款','部门协作','项目风险']}
};

// 白模绘制静态示意。后续的场景渲染器可按 data-scene / data-position 挂载。
function loginSceneMarkup(role,department,preview=false) {
 const id = role.scene || department.scene;
 const scene = LOGIN_SCENES[id];
 const subjectIcon = role.id === 'sales-rep' ? 'lamp' : moduleOf(role.ledgers[0])?.icon || scene.icon;
 const lamp = '<svg viewBox="0 0 96 96" fill="none" width="86" height="86" aria-hidden="true"><g stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="m14 27 61-10 10 8v44L23 81l-9-8zM14 27l9 8 62-10M23 35v46m5-41 51-9v30l-51 10zm8 8 35-6v12l-35 7zM36 79v7l41-8 8-10M9 42v23l5 4"/><path d="m43 47 0 12m8-14v12m8-13v12m8-14v12"/></g></svg>';
 return `<section class="login-scene scene-${scene.tone}${preview?' preview-scene':''}" data-scene="${id}" data-position="${role.id}">
  <div class="scene-heading"><h2>${role.subject}</h2><p>${role.action}</p></div>
  <div class="scene-diagram" aria-hidden="true">
   <div class="scene-layer layer-back">${icon(scene.icon,38)}</div><div class="scene-layer layer-middle"></div>
   <div class="scene-layer layer-front">${subjectIcon === 'lamp' ? lamp : icon(subjectIcon,70)}</div>
  </div>
  <div class="scene-steps">${scene.layers.map(label => `<span>${label}</span>`).join('')}</div>
 </section>`;
}
