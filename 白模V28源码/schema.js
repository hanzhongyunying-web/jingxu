/* 字段格式为 [键, 显示名, 类型, 必填, 选项或关联台账]。所有配置均为字段和流程定义。 */
const f = (key, label, type='text', required=false, options=null) => ({key,label,type,required,options});
const date = (label='到期日期',key='due') => f(key,label,'date');
const rel = (key,label,module,required=false) => f(key,label,'link',required,module);
const select = (key,label,options,required=false) => f(key,label,'select',required,options.split('|'));
const money = (label='金额（元）',key='amount') => f(key,label,'number');
const notes = (label='备注',key='notes') => f(key,label,'textarea');

const GROUPS = [
 {id:'sales', name:'客户与业务', icon:'users-round', short:'客户、询盘、报价和跟进', tint:'indigo'},
 {id:'lab', name:'项目与检测', icon:'flask-conical', short:'立项、派工、检测和报告', tint:'violet'},
 {id:'quality', name:'质量与资质', icon:'shield-check', short:'证书、资质版本和质量整改', tint:'teal'},
 {id:'stock', name:'样品与物资', icon:'boxes', short:'样品流转、耗材和库存', tint:'cyan'},
 {id:'machines', name:'设备与运行', icon:'activity', short:'设备、校准、测点和报警', tint:'blue'},
 {id:'docs', name:'技术资料', icon:'files', short:'规格书、标准、BOM 和变更', tint:'violet'},
 {id:'supply', name:'采购与委外', icon:'truck', short:'供应商、采购和委外检测', tint:'amber'},
 {id:'finance', name:'经营财务', icon:'wallet', short:'应收应付、开票和利润核算', tint:'teal'},
 {id:'office', name:'办公协同', icon:'clipboard-list', short:'申请审批、公告和任务', tint:'indigo'},
 {id:'geo', name:'GEO 营销', icon:'megaphone', short:'选题、内容排期和提及监测', tint:'cyan'},
 {id:'learn', name:'新人培训', icon:'graduation-cap', short:'知识、课程、题库和对练', tint:'amber'},
];
const make = (id,group,name,icon,title,statuses,fields,flow=[]) => ({id,group,name,icon,title,states:statuses.split('|'),fields,flow});
const MODULES = [
 make('clients','sales','客户档案','contact-round','客户名称','待确认|合作中|停用',[f('contact','联系人'),f('phone','联系方式'),f('email','邮箱','email'),f('market','目标市场'),select('history','合作资格','新客户|老客户已核验'),select('nda','保密标记','常规|内部|保密'),notes()],[['inquiries','创建询盘','client']]),
 make('inquiries','sales','询盘管理','inbox','询盘主题','待跟进|已报价待跟进|待签核|已开案|已成单|已关闭',[rel('client','客户','clients'),select('channel','来源','企业微信|邮件|电话|网站|人工录入|文件'),f('market','目标市场'),date('跟进截止'),notes('检测需求','notes'),f('reason','关闭原因')],[['quotes','生成报价草稿','inquiry'],['projects','发起检测项目','inquiry'],['followups','记录跟进','inquiry']]),
 make('quotes','sales','智能报价','calculator','报价标题','草稿|待人工确认|已确认|已作废|已结案',[rel('inquiry','关联询盘','inquiries'),rel('client','客户','clients'),f('product','产品名称 / 型号'),f('market','目标市场'),f('power','功率和输入电压'),f('qty','送检数量','number'),rel('standard','适用标准与版本','standards'),notes('人工记录资料缺口','gaps'),notes('检测项目和范围','scope'),f('filename','本地资料文件名','file'),money('参考费用下限','min'),money('参考费用上限','max'),f('days','预计工作日','number'),date('报价有效期'),f('version','报价版本'),notes('测试范围与资料缺口')],[['projects','确认客户下单','quote']]),
 make('followups','sales','跟进记录','messages-square','跟进主题','待回复|跟进完成',[rel('inquiry','关联询盘','inquiries',true),select('channel','沟通方式','企业微信|邮件|电话|会议|其他'),date('下次跟进日期'),notes('沟通纪要','notes')]),
 make('projects','lab','检测项目','folders','项目名称','待受理|已立项|检测中|暂停|待复核|待收尾款|已完成',[rel('client','客户','clients'),rel('inquiry','关联询盘','inquiries'),rel('quote','关联报价','quotes'),select('lane','检测类别','安规|EMC|性能|其他'),date('计划完成日期'),select('mode','检测方式','寄样检测|现场检测'),f('site','检测地点'),f('basis','现场检测依据'),notes('检测范围与卡点')],[['jobs','生成检测工单','project'],['samples','登记送检样品','project'],['labreports','编制检测报告','project'],['archives','创建项目档案','project'],['outsourcing','发起委外','project'],['receivables','登记应收','project']]),
 make('jobs','lab','检测工单','list-checks','工单名称','待派工|待执行|测试中|暂停|待复测|完成',[rel('project','检测项目','projects',true),rel('sample','关联样品','samples'),rel('equipment','检测设备','equipment'),f('method','项目 / 方法'),select('result','检测结论','合格|不合格|需复测'),date('工单截止'),notes('测试结果或复测原因')]),
 make('labreports','lab','检测报告与复测','file-check-2','报告名称','编制中|待复核|待签发|已签发|待复测',[rel('project','检测项目','projects',true),rel('job','检测工单','jobs'),f('version','报告版本'),f('filename','本地报告文件名','file'),date('复核日期'),notes('复核或复测意见')],[['certs','登记证书','report'],['archives','归入项目档案','report']]),
 make('archives','lab','项目档案','folder-open','档案标题','待归档|已归档',[rel('project','检测项目','projects',true),rel('sample','关联样品','samples'),rel('report','关联报告','labreports'),select('kind','资料类型','送样资料|铭牌|现场照片|报告|证书|其他'),f('filename','本地档案文件名','file'),f('version','版本'),date('归档日期','archivedAt'),notes()]),
 make('certs','quality','证书台账','award','证书名称','待制证|待复核|待签发|有效|续证中|已过期|已注销',[rel('client','客户','clients'),rel('project','检测项目','projects'),rel('report','检测报告','labreports'),f('number','证书编号'),date('签发日期','issued'),select('term','有效周期','3 年|5 年|手动指定'),date('到期日期'),f('window','提前提醒天数','number'),notes()]),
 make('watch','quality','官网与资质版本','scan-line','监测事项','待核查|版本一致|检测到变更|已处理',[f('url','官方网站','url'),f('current','认可资质 / 标准版本'),f('observed','核查到的版本'),f('checked','最近核查日期','date'),f('frequency','计划核查周期（天）','number'),date('下次核查'),notes('变更说明')]),
 make('quality','quality','客诉与质量整改','badge-alert','问题标题','待受理|调查中|整改中|待验证|已结案',[rel('client','客户','clients'),rel('project','检测项目','projects'),select('category','问题类型','客诉|不符合项|内部稽核|CAPA'),date('整改截止'),notes('原因、纠正措施和验证结果')]),
 make('samples','stock','样品台账','package','样品名称','待收样|已入库|已领用|检测中|已留样|已退回|已处置',[rel('project','检测项目','projects'),f('code','样品编号'),f('batch','批次'),f('location','库位'),f('quantity','登记数量','number'),f('filename','本地样品照片文件名','file'),date('计划退样日期'),notes()],[['moves','登记样品流转','sample']]),
 make('materials','stock','耗材与库位','warehouse','物资名称','在库|待补货|停用',[f('code','物料编码'),f('location','库位'),f('unit','计量单位'),f('quantity','期初数量','number'),f('threshold','库存预警值','number'),notes()],[['moves','登记出入库','material']]),
 make('moves','stock','出入库与盘点','arrow-left-right','流转事项','待核对|已核对',[rel('sample','关联样品','samples'),rel('material','关联耗材','materials'),select('kind','操作','入库|领用|归还|留样|退回|销毁|出库|盘点',true),f('quantity','数量（盘点填实存）','number',true),date('操作日期','date'),f('location','目标库位'),notes()]),
 make('equipment','machines','设备台账','monitor-cog','设备名称','可用|运行中|维护中|停机',[f('code','设备编号'),f('location','设备位置'),f('model','设备型号'),date('校准到期'),notes()],[['readings','登记测点读数','equipment'],['alarms','记录设备报警','equipment']]),
 make('readings','machines','测点与读数','chart-line','测点名称','待核对|已核对',[rel('equipment','设备','equipment',true),f('value','测量值','signed',true),f('unit','计量单位'),f('at','测量时间','datetime-local'),notes()]),
 make('alarms','machines','报警与维护','bell-ring','异常或维护事项','待处理|处理中|已恢复',[rel('equipment','设备','equipment',true),select('level','严重程度','提示|一般|紧急'),date('计划处理日期'),notes('异常或处置记录')]),
 make('products','docs','产品与 BOM','layers-3','产品名称','待评审|已确认|已停用',[rel('client','客户','clients'),rel('sample','关联样品','samples'),f('model','规格型号'),f('version','BOM 版本'),f('filename','本地 BOM 文件名','file'),notes('物料与关键部件')]),
 make('standards','docs','标准与技术文件','book-open','文件名称','草稿|待评审|现行|作废',[f('code','标准号 / 文档编号'),f('version','版本'),date('生效日期','effective'),f('filename','本地资料文件名','file'),f('url','来源网址','url'),notes('适用范围或变更摘要')],[['changes','发起版本变更','standard']]),
 make('changes','docs','版本与变更','git-compare-arrows','变更标题','草稿|待评审|已生效|已撤销',[rel('standard','关联技术文件','standards'),rel('product','关联产品','products'),f('before','原版本'),f('after','目标版本'),date('计划生效日期'),notes('影响范围与评审意见')]),
 make('vendors','supply','供应商档案','building-2','供应商名称','待评估|可合作|暂停',[f('scope','能力范围'),f('contact','联系人'),f('phone','联系方式'),f('rating','分级'),date('资质到期'),notes()],[['purchase','发起采购','vendor'],['outsourcing','发起委外','vendor']]),
 make('purchase','supply','采购申请','shopping-bag','采购事项','草稿|待审批|已通过|已到货|已取消',[rel('vendor','供应商','vendors'),rel('material','关联物资','materials'),money('采购预算（元）'),date('计划交付日期'),notes()],[['payables','登记应付','purchase']]),
 make('outsourcing','supply','委外检测','truck','委外事项','待评估|待交付|待验收|已验收|已取消',[rel('project','检测项目','projects'),rel('vendor','供应商','vendors'),money('委外费用（元）'),date('交付截止'),notes('检测范围、交付与验收要求')],[['payables','登记应付','outsourcing']]),
 make('orders','finance','业务订单','briefcase-business','订单名称','草稿|待确认|已签约|已取消',[rel('quote','关联报价','quotes'),rel('client','客户','clients'),rel('project','检测项目','projects'),money('订单金额（元）'),date('签约日期','signedAt'),date('交付日期'),notes()],[['receivables','登记应收','order'],['invoices','登记开票','order']]),
 make('receivables','finance','应收与收款','arrow-down-to-line','应收事项','待收款|部分收款|已收款|已取消',[rel('client','客户','clients'),rel('order','关联订单','orders'),rel('project','检测项目','projects'),money('应收金额（元）'),money('已收金额（元）','paid'),date('最近到账日期','paidAt'),date('预计收款日期'),notes()]),
 make('payables','finance','应付与付款','arrow-up-from-line','应付事项','待付款|部分付款|已付款|已取消',[rel('vendor','供应商','vendors'),rel('purchase','关联采购','purchase'),rel('outsourcing','关联委外','outsourcing'),rel('project','检测项目','projects'),money('应付金额（元）'),money('已付金额（元）','paid'),date('付款登记日期','paidAt'),date('计划付款日期'),notes()]),
 make('invoices','finance','发票台账','receipt','发票事项','待申请|待开票|已开票|已作废',[rel('client','客户','clients'),rel('order','订单','orders'),f('number','发票号码'),money('发票金额（元）'),date('开票日期','issued'),notes()]),
 make('costs','finance','项目成本','coins','成本事项','待核算|已核算',[rel('project','检测项目','projects',true),select('kind','成本分类','人工|耗材|设备|委外|其他'),money('成本金额（元）'),date('入账日期','date'),notes()]),
 make('approvals','office','事项审批','clipboard-check','申请事项','草稿|待审批|已通过|退回',[select('kind','申请类型','请假|出差|报销|采购|用印|通用',true),f('reviewer','审批岗位'),money('金额（元）'),date('审批截止'),date('开始日期','start'),date('结束日期','end'),notes('申请说明与意见')]),
 make('tasks','office','任务与会议','calendar-check','任务 / 会议名称','待处理|进行中|已完成|已取消',[select('kind','事项类型','普通任务|会议|提醒'),rel('project','关联项目','projects'),f('at','会议时间','datetime-local'),date('截止日期'),notes('执行事项与会议纪要')]),
 make('notices','office','内部公告','megaphone','公告标题','草稿|已发布|已归档',[f('audience','可见范围说明'),date('内部发布时间','date'),notes('公告正文')]),
 make('staff','office','人员资料','id-card','人员姓名','在岗|待入职|离职',[f('department','部门'),f('position','岗位'),f('work','原工作联系方式'),f('employeeNo','员工工号'),f('phone','工作电话','tel'),f('wecom','企业微信账号'),f('email','工作邮箱','email'),f('extension','办公分机'),date('入职日期','joined'),date('试用期到期日','due'),notes()]),
 make('topics','geo','关键词与选题','search-check','关键词 / 问题','待评估|已立项|已归档',[f('market','目标市场'),f('audience','目标客户'),f('topic','内容方向'),notes('搜索意图与选题说明')],[['content','创建内容草稿','topic']]),
 make('content','geo','内容审核与发布','calendar-range','内容标题','草稿|待审核|待排期|已登记发布',[rel('topic','关联选题','topics'),f('channel','渠道'),f('market','目标市场'),date('计划发布日期'),f('url','已发布页面网址','url'),notes('内容正文')]),
 make('mentions','geo','AI 提及监测','radar','监测主题','待测量|已测量|已复核',[rel('topic','关联选题','topics'),f('engine','AI 搜索平台'),date('测量日期','date'),f('queries','查询总次数','number'),f('mentions','提及次数','number'),notes('观察记录')]),
 make('knowledge','learn','知识库','library-big','知识条目','草稿|待审核|可学习|已下架',[f('tag','标签 / 岗位'),f('audience','发布范围'),f('version','版本'),f('filename','本地材料文件名','file'),notes('正文与学习资料说明')],[['courses','创建课程','knowledge']]),
 make('courses','learn','课程与学习路径','book-open-check','课程名称','待发布|开放学习|已归档',[rel('knowledge','关联知识','knowledge'),f('audience','学习岗位'),select('level','学习难度','入门|进阶|实战'),notes('学习目标与步骤')],[['progress','登记学习进度','course']]),
 make('questions','learn','题库与测验','list-todo','题目标题','草稿|待审核|可练习',[rel('course','关联课程','courses'),select('level','难度','入门|进阶|实战'),select('kind','题型','选择|判断|问答|情景'),notes('题干与选项'),notes('参考答案与评分要点','answer')]),
 make('practice','learn','对练与反馈','message-circle-more','对练情景','草稿|待演练|待点评|已完成',[rel('course','关联课程','courses'),select('level','难度','入门|进阶|实战'),notes('角色与沟通目标'),notes('对练记录与反馈','feedback')]),
 make('progress','learn','学习进度','graduation-cap','学习任务','未开始|学习中|待考核|已完成',[rel('course','关联课程','courses',true),rel('learner','学员','staff'),f('percent','完成百分比','percent'),date('学习截止'),notes()]),
 make('worklogs','insight','工作汇报','file-chart-line','汇报标题','草稿|已整理|已归档',[select('period','汇报周期','日报|周报|月报'),date('汇报日期','date'),notes('汇报正文')])
];

const SPECIAL = {
 office:{name:'我的办公',icon:'briefcase-business'}, home:{name:'工作台', icon:'layout-dashboard'}, supervisor:{name:'主管看板',icon:'panels-top-left'},
 insights:{name:'经营分析',icon:'chart-no-axes-combined'}, executive:{name:'老板驾驶舱',icon:'gauge'}, markets:{name:'市场分布',icon:'earth'},
 settings:{name:'工作台设置',icon:'settings'}, handoffs:{name:'协同交接',icon:'workflow'}, risks:{name:'风险与项目副驾',icon:'badge-alert'}
};
const moduleOf = id => MODULES.find(module => module.id===id);
const groupOf = id => GROUPS.find(group => group.id===id);
const baseFields = mod => [f('title',mod.title,'text',true),f('owner','负责人'), select('status','状态',mod.states.join('|'),true), ...mod.fields];
const dueStates = new Set('已完成|完成|已处置|已签发|已退回|已恢复|已结案|已归档|已销毁|已作废|作废|已注销|已撤销|已取消|已收款|已付款|已关闭|已发布|跟进完成|已处理|已通过|已核对|已到货|已验收|已成单'.split('|'));
const notesFor = {
 quotes:'报价由人工录入并确认。资料选择仅登记文件名，报价识别服务可后续接入。',
 watch:'在这里维护官网地址、监测周期和认可资质版本。白模支持人工登记和到期提醒，自动抓取需要后续部署。',
 content:'内容审核和排期在工作台内流转。外部发布结果由操作人登记。',
 mentions:'提及率由录入的提及次数与查询次数计算。',
 practice:'可维护情景、难度、演练记录和点评。自动对练服务可后续接入。',
 readings:'按录入的设备、时间和测量值生成趋势。自动采集需要设备接入。',
 certs:'可按签发日期和 3 年或 5 年有效周期计算到期日，也可手动填写。提醒天数留空时使用 30 天。',
 moves:'选定一个样品或耗材。已核对的耗材流转计入库存，盘点数量按实存更新。'
};
