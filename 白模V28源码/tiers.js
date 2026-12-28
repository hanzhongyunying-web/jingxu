const TIERS = [
 {id:'a', name:'A 标准版', title:'全部门基础业务', summary:'把各岗位日常工作、业务台账和进度汇报放在同一个平台。',
  features:['六部门办理与台账','资料带入、人工确认及交接','文字助手与到期提醒','部门主管看板'], departmentExtras:false, immersive:false, voice:false, executive:false, handoffs:false, risks:false},
 {id:'b', name:'B 协同版', title:'全流程跨部门协同', summary:'看清业务从询盘、测试到证书和回款的交接进度。',
  features:['自动派发与跨岗催办','工程核价、排期建议、语音助手入口','部门早会与全球经营驾驶舱'], departmentExtras:true, immersive:false, voice:true, executive:true, handoffs:true, risks:false},
 {id:'c', name:'C 旗舰版', title:'企业智能经营', summary:'把经营总览与项目风险集中起来，预留多岗位智能协作。',
  features:['条件分支、并行会签、超时升级','方案对比与项目副驾','三维经营看板及历史回放'], departmentExtras:true, immersive:true, voice:true, executive:true, handoffs:true, risks:true}
];
const tierOf = id => TIERS.find(tier => tier.id === id);
