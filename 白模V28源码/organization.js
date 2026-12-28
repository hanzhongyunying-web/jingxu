const DEPARTMENTS = [
 {id:'business', name:'业务部', icon:'briefcase-business', scene:'sales', description:'客户、询盘报价、项目跟进与 GEO 营销'},
 {id:'testing', name:'测试工程部', icon:'flask-conical', scene:'test', description:'检测执行、报告复测与设备运行'},
 {id:'certification', name:'认证稽核部', icon:'award', scene:'cert', description:'资料核对、证书签发和结案归档'},
 {id:'assurance', name:'质量部', icon:'shield-check', scene:'qa', description:'样品流转、质量整改和认可资质监测'},
 {id:'accounting', name:'财务部', icon:'wallet', scene:'money', description:'应收应付、发票和项目成本'},
 {id:'administration', name:'行政人事部', icon:'clipboard-list', scene:'office', description:'行政采购、人员档案和新人培训'}
];
const departmentOf = id => DEPARTMENTS.find(dept => dept.id === id);

// 模块的默认接收岗位。跨部门单据仍指向同一台账记录。
const DEFAULT_ASSIGNMENTS = {
 clients:'sales-rep', inquiries:'sales-rep', quotes:'sales-rep', followups:'sales-rep',
 projects:'engineer', jobs:'engineer', labreports:'engineer', archives:'certifier',
 certs:'certifier', watch:'quality-specialist', quality:'quality-specialist',
 samples:'sample-keeper', materials:'admin-buyer', moves:'sample-keeper',
 equipment:'equipment-keeper', readings:'equipment-keeper', alarms:'equipment-keeper',
 products:'engineer', standards:'quality-specialist', changes:'engineer',
 vendors:'admin-buyer', purchase:'admin-buyer', outsourcing:'admin-buyer',
 orders:'finance-specialist', receivables:'finance-specialist', payables:'finance-specialist',
 invoices:'finance-specialist', costs:'finance-specialist',
 approvals:'admin-buyer', tasks:'admin-buyer', notices:'training-specialist', staff:'training-specialist',
 topics:'geo-operator', content:'geo-operator', mentions:'geo-operator',
 knowledge:'training-specialist', courses:'training-specialist', questions:'training-specialist',
 practice:'training-specialist', progress:'new-hire'
};
