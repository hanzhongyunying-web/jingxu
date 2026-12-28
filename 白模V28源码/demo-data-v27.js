/* Fictional demonstration dataset. Identifiers are stable and dates are relative to first import. */
function makeDemoSnapshot27(today=new Date()){
 const snapshot=cleanState();
 const names=['林若衡','程书妍','许闻溪','顾景言','沈知远','陆以宁','周砚川','唐之瑜','叶清晏','谢安禾','方予珊','梁望舒','乔思齐','孟语棠','苏映雪','袁星桐','白初晴','何雅舟'];
 const customers=[
  ['澄屿照明','德国','户外 LED 投光灯'],['岚序电气','美国','储能逆变器'],
  ['云岑智造','日本','工业控制器'],['汀禾能源','新加坡','便携储能电源'],
  ['栖蓝电子','澳大利亚','智能充电桩'],['山檀科技','中国','智能网关'],
  ['南霁器件','印度','开关电源'],['鹭湾机电','阿联酋','防水接线盒'],
  ['陶川光电','英国','线性灯具'],['溪行自动化','巴西','交流伺服驱动器']
 ];
 const stamp=day=>day+'T10:00:00+08:00';
 const before=days=>{
  const date=new Date(today);date.setDate(date.getDate()-days);return dateKey(date);
 };
 const ownerInfo=new Map();
 function add(module,id,title,status,values={},role=DEFAULT_ASSIGNMENTS[module]||'sales-rep',day=before(0)){
  const staff=ownerInfo.get(role);
  const row={id,title,status,created:stamp(day),updated:stamp(day),owner:staff?.title||'',_assignee:role,_creator:role,...values};
  if(staff && ['inquiries','quotes','orders','projects','jobs','labreports','receivables','certs','quality','approvals'].includes(module))row._ownerStaff=staff.id;
  (snapshot.records[module]??=[]).push(row);
  return row;
 }
 POSITIONS.forEach((role,i)=>{
  const title=names[i],id='demo-staff-'+(i+1);
  ownerInfo.set(role.id,add('staff',id,title,'在岗',{
   department:departmentOf(role.department).name,position:role.name,employeeNo:'DEMO-'+String(i+1).padStart(3,'0'),
   email:'staff'+(i+1)+'@jingxu-demo.example',extension:String(8001+i),
   joined:before(560-i*19),notes:'虚构演示人员。'
  },'training-specialist',before(180)));
 });
 for(const [i,[name,market]] of customers.entries()){
  add('clients','demo-client-'+i,name,'合作中',{market,history:i%3?'老客户已核验':'新客户',nda:'常规',email:'client'+i+'@jingxu-demo.example'},'sales-rep',before(235-i));
 }
 add('equipment','demo-equipment-01','EMC 传导骚扰测试工位','可用',{code:'DEMO-E01',model:'EMC 台架',location:'一号实验室',due:before(-21)});
 add('equipment','demo-equipment-02','电气安规综合测试仪','运行中',{code:'DEMO-E02',model:'安规台架',location:'二号实验室',due:before(-46)});
 add('standards','demo-standard-01','投光灯送检资料规范','现行',{code:'DEMO-PROC-01',version:'2026.1',effective:before(85)},'quality-specialist',before(85));
 const stageLabels={intake:'资料核对',dispatch:'等待派工',testing:'检测与报告',release:'制证与核款',tail:'待收尾款',closed:'已结案'};
 const stageStatus={intake:'待受理',dispatch:'已立项',testing:'检测中',release:'待复核',tail:'待收尾款',closed:'已完成'};
 const receiver={intake:'order-coordinator',dispatch:'test-lead',testing:'engineer',release:'certifier',tail:'finance-specialist'};
 const flowsForMonth=[5,5,6,5,7,6,7,9];
 let offset=0;
 for(let month=7;month>=0;month--){
  const slots=flowsForMonth[7-month];
  const calendarMonth=new Date(today.getFullYear(),today.getMonth()-month,1);
  const cap=month===0?today.getDate():new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate();
  for(let j=0;j<slots;j++){
   const index=offset++,item=customers[index%customers.length],[,market,product]=item;
   const day=dateKey(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1+Math.floor(j*(cap-1)/slots)));
   const key=String(index+1).padStart(3,'0'),project='demo-project-'+key,quote='demo-quote-'+key,inquiry='demo-inquiry-'+key;
   const client='demo-client-'+index%customers.length,order='demo-order-'+key,report='demo-report-'+key;
   const title=product+' · '+market+' · '+key,amount=7800+(index*3491%24400)+Math.max(0,7-month)*1100;
   const stage=month>1?'closed':month===1?(j===0?'tail':'closed'):
     ['closed','testing','dispatch','intake','release','testing','tail','testing','closed'][j];
   const final=stage==='closed',tail=stage==='tail',released=final||tail;
   const paid=final?amount:tail?Math.round(amount*.72):['testing','release'].includes(stage)?Math.round(amount*.42):0;
   const lane=index%3===0?'安规':'EMC',onsite=index%7===0,mode=onsite?'现场检测':'寄样检测';
   const due=final?day:stage==='testing'&&j%2?before(5+j):before(-6-j);
   const target=receiver[stage],stageFrom={intake:'sales-rep',dispatch:'order-coordinator',testing:'test-lead',release:'test-lead',tail:'audit-lead'};
   add('inquiries',inquiry,title,'已成单',{client,channel:['邮件','企业微信','网站'][index%3],market,due,notes:'演示询盘，包含送样和报告要求。'},'sales-rep',day);
   add('quotes',quote,title+' · 报价',final?'已结案':'已确认',{inquiry,client,product,market,power:'220V',qty:2,min:amount,max:amount,version:'V1',standard:'demo-standard-01',scope:lane+'检测',due},'sales-rep',day);
   add('projects',project,title,stageStatus[stage],{_case:project,client,inquiry,quote,lane,mode,due,site:onsite?'虚构客户试验场':'',basis:onsite?'现场检测委托记录':'',notes:'DEMO '+key+(final?' 已交付。':' 处理中。')},target||'engineer',day);
   add('orders',order,title+' · 订单','已签约',{_case:project,quote,client,project,amount,signedAt:day,due,_creator:'sales-rep'},'finance-specialist',day);
   add('receivables','demo-receipt-'+key,'检测费用 · '+key,paid===amount?'已收款':paid?'部分收款':'待收款',{_case:project,client,order,project,amount,paid,paidAt:paid?day:'',due:tail?before(6):due},'finance-specialist',day);
   const sample=onsite?'':'demo-sample-'+key;
   if(sample)add('samples',sample,product+'送检样品 · '+key,released?'已留样':stage==='intake'?'待收样':'已入库',{_case:project,project,code:'DEMO-S'+key,batch:'B-'+key,location:'留样区 A'+(index%5+1),quantity:2,due},'sample-keeper',day);
   if(!['intake','dispatch'].includes(stage)){
    const job='demo-job-'+key;
    add('jobs',job,title+' · '+lane,stage==='testing'?'测试中':'完成',{_case:project,project,sample,equipment:'demo-equipment-01',method:lane+'例行检测',result:stage==='testing'?'':'合格',due,_lane:lane,_creator:'test-lead'},'engineer',day);
    add('labreports',report,'检测报告 · '+key,released?'已签发':stage==='release'?'待复核':'编制中',{_case:project,project,job,version:'1.0',due},'engineer',day);
   }
   if(released||stage==='release'){
    const expired=month>2&&index%11===0;
    add('certs','demo-cert-'+key,'检测证书 · '+key,released?(expired?'已过期':'有效'):'待制证',{
      _case:project,client,project,report,number:'DEMO-CERT-'+key,issued:released?day:'',term:'手动指定',
      due:expired?before(10):month?before(-14-index%30):before(-90),window:30
    },'certifier',day);
   }
   if(released){
    add('archives','demo-archive-'+key,'交付归档 · '+key,'已归档',{_case:project,project,report,kind:'报告',version:'1.0',archivedAt:day},'certifier',day);
    add('invoices','demo-invoice-'+key,'检测服务发票 · '+key,'已开票',{client,order,number:'DEMO-INV-'+key,amount,issued:day},'finance-specialist',day);
   }
   if(stage!=='intake')add('costs','demo-cost-'+key,'检测成本 · '+key,final?'已核算':'待核算',{project,kind:'人工',amount:Math.round(amount*.38),date:day},'finance-specialist',day);
   const tasks=target?[{id:'demo-task-'+key,from:stageFrom[stage],to:target,label:stageLabels[stage],status:j===2?'active':'pending',at:stamp(day)}]:[];
   snapshot.flows[project]={id:project,quote,sales:'sales-rep',stage,amount:amount*100,policyTier:'b',delivery:'auto',
    lanes:[lane],checks:Object.fromEntries(FLOW_CHECKS.map(([id])=>[id,stage!=='intake'])),
    tasks,events:[{at:stamp(day),label:'客户确认下单',actor:'sales-rep',note:'演示业务流转'},{at:stamp(day),label:stageLabels[stage],actor:target||'audit-lead',note:''}],
    receipts:paid?[{date:day,at:stamp(day),cents:paid*100,ref:'DEMO-PAY-'+key}]:[],
    exception:tail?{status:'approved',due:before(-14),balance:(amount-paid)*100,reason:'演示分期授权'}:null,
    revision:1,updated:stamp(day),returnReason:'',financeConfirmed:released,signoffs:[]};
  }
 }
 for(let i=0;i<12;i++){
  const [,market,product]=customers[i%customers.length],id='demo-pipeline-'+i;
  add('inquiries',id,product+' · 待跟进询盘','待跟进',{client:'demo-client-'+i%customers.length,market,channel:'邮件',due:before(i%3===0?3:-4),notes:'请核对目标市场和产品型号。'},'sales-rep',before(Math.min(i%4,today.getDate()-1)));
  if(i%2===0)add('quotes','demo-pending-'+i,product+' · 复核报价','待人工确认',{inquiry:id,client:'demo-client-'+i%customers.length,product,market,min:8900,max:12000,due:before(-12)},'sales-rep',before(Math.min(i%4,today.getDate()-1)));
  add('followups','demo-followup-'+i,'确认规格与交期 · '+product,i%2?'跟进完成':'待回复',{inquiry:id,channel:'邮件',due:before(-2),notes:'联系客户确认铭牌资料。'});
 }
 const project='demo-project-'+String(offset-1).padStart(3,'0');
 add('quality','demo-quality-01','防水结构复测偏差','整改中',{project,category:'不符合项',due:before(5),notes:'复查密封圈装配，安排同条件复测。'});
 add('quality','demo-quality-02','送检清单缺少电源版本','待验证',{project,category:'内部稽核',due:before(-3),notes:'核验变更后型号清单。'});
 add('watch','demo-watch-01','认可资质版本复核','待核查',{url:'https://standards.example',current:'DEMO 2026.1',frequency:30,due:before(2),notes:'虚构的监测示例。'});
 add('materials','demo-material-01','阻燃绝缘测试胶带','待补货',{code:'DEMO-M01',location:'物资架 B2',unit:'卷',quantity:4,threshold:8});
 add('moves','demo-move-01','测试胶带领用','已核对',{material:'demo-material-01',kind:'领用',quantity:2,date:before(0)});
 for(let i=0;i<7;i++){
  const date=before(i),equipment='demo-equipment-01';
  add('readings','demo-reading-'+i,'台架环境温度','已核对',{equipment,value:23.1+i*.18,unit:'℃',at:date+'T10:00'},'equipment-keeper',date);
 }
 add('alarms','demo-alarm-01','工位校准检查','待处理',{equipment:'demo-equipment-01',level:'提示',due:before(-3)});
 add('products','demo-bom-01','LED 投光灯物料清单','已确认',{client:'demo-client-0',model:'DEMO-FL100',version:'1.2'});
 add('changes','demo-change-01','驱动电源替代变更','待评审',{product:'demo-bom-01',standard:'demo-standard-01',before:'1.2',after:'1.3',due:before(-4)});
 add('vendors','demo-vendor-01','岑岳仪器服务','可合作',{scope:'仪器校准及配件',rating:'A',due:before(-190)});
 add('purchase','demo-purchase-01','检测耗材补货','待审批',{vendor:'demo-vendor-01',material:'demo-material-01',amount:1850,due:before(-4)});
 add('outsourcing','demo-external-01','环境应力补充检测','待交付',{project,vendor:'demo-vendor-01',amount:5600,due:before(-8)});
 add('payables','demo-payable-01','校准服务尾款','部分付款',{vendor:'demo-vendor-01',amount:4800,paid:2000,paidAt:before(0),due:before(-5)});
 add('approvals','demo-approval-01','实验室耗材采购审批','待审批',{kind:'采购',reviewer:'行政人事主管',_approver:'admin-lead',amount:1850,due:before(-1)},'admin-buyer');
 add('tasks','demo-meeting-01','本周经营与交期复盘','进行中',{kind:'会议',at:before(0)+'T15:00',due:before(-1)});
 add('notices','demo-notice-01','本周送样和资料核对安排','已发布',{audience:'全员',date:before(0),notes:'提交送检资料时请同时核对样品编号。'});
 add('topics','demo-topic-01','户外灯具出口欧盟认证流程','已立项',{market:'德国',audience:'照明企业',topic:'技术指南'});
 add('content','demo-content-01','投光灯送检前的五项检查','待排期',{topic:'demo-topic-01',market:'德国',channel:'企业官网',due:before(-3)});
 add('mentions','demo-mention-01','投光灯认证问题跟踪','已复核',{topic:'demo-topic-01',engine:'AI 搜索模拟观察',date:before(0),queries:40,mentions:14});
 add('knowledge','demo-knowledge-01','寄样业务资料核对手册','可学习',{tag:'新人培训',audience:'全员',version:'1.1'});
 add('courses','demo-course-01','检测项目入门','开放学习',{knowledge:'demo-knowledge-01',audience:'新人学员',level:'入门'});
 add('questions','demo-question-01','送样资料完整性判断','可练习',{course:'demo-course-01',level:'入门',kind:'判断',notes:'客户寄出样品即表示资料齐全吗？',answer:'需要逐项核对资料。'});
 add('practice','demo-practice-01','跟单客服与客户确认规格','待演练',{course:'demo-course-01',level:'进阶',notes:'请模拟确认规格、收样和交期。'});
 add('progress','demo-progress-01','检测项目入门 · 白初晴','学习中',{course:'demo-course-01',learner:ownerInfo.get('new-hire').id,percent:68,due:before(-7)});
 add('worklogs','demo-worklog-01','本周询盘与签约小结','已整理',{period:'周报',date:before(0),notes:'围绕投光灯、控制器和储能项目复核交付状态。'},'sales-rep');
 return snapshot;
}
const blankDemo27=new URLSearchParams(location.search).get('blank')==='1';
function isDemoData27(){return Boolean(db?.records?.staff?.some(person=>person.employeeNo?.startsWith('DEMO-')))}
let demoImportIssue27='';
function seedDemo27(){
 if(blankDemo27||storageFault.read)return;
 try{
  if(localStorage.getItem(STORAGE_KEY)===null)repository.restore(JSON.stringify(makeDemoSnapshot27()));
 }catch(error){demoImportIssue27=error.message}
}

