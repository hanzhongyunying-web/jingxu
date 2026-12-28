/* 页面与数据存储通过 repository 交互，部署版可以在这里替换成本地 API。 */
const STORAGE_KEY='jingxu.blank-workbench.v28'+(new URLSearchParams(location.search).get('blank')==='1'?'.blank':'');
const SNAPSHOT_VERSION=3;
const cleanState = () => ({version:SNAPSHOT_VERSION,records:{},custom:{},activity:[],flows:{},work:{}});
const storageFault = {read:false,write:false};
function parseState(json) {
 const saved = JSON.parse(json);
 if (![1,2,SNAPSHOT_VERSION].includes(saved?.version) || Array.isArray(saved.records) || !saved.records || typeof saved.records!=='object') throw Error('数据版本不兼容');
 if (!Array.isArray(saved.activity) || !saved.custom || typeof saved.custom!=='object' || Array.isArray(saved.custom)) throw Error('数据结构不完整');
 for (const [module,items] of Object.entries(saved.records)) {
  if (!moduleOf(module) || !Array.isArray(items)) throw Error('台账定义不匹配');
  const ids = new Set();
  for (const item of items) {
   if (typeof item?.id!=='string' || !/^[a-z0-9-]{4,80}$/i.test(item.id) || ids.has(item.id) || typeof item.title!=='string' || !Number.isFinite(Date.parse(item.updated)) || !Number.isFinite(Date.parse(item.created)) || !moduleOf(module).states.includes(item.status)) throw Error('备份包含不可识别的记录');
   if (Object.values(item).some(value => !['string','number','boolean'].includes(typeof value))) throw Error('备份记录字段不可识别');
   ids.add(item.id);
  }
 }
 for(const [module,fields] of Object.entries(saved.custom)){
  if(!moduleOf(module)||!Array.isArray(fields)||fields.some(field=>typeof field?.label!=='string'||!/^x_[a-z0-9]+$/.test(field.key)||!['text','number','date','textarea'].includes(field.type))) throw Error('备份字段不可识别');
 }
 if (!saved.activity.every(x=>x && typeof x.at==='string' && typeof x.type==='string' && typeof x.title==='string')) throw Error('备份日志不可识别');
 const flows=saved.flows===undefined ? {} : parseFlowState(saved.flows,saved.records);
 return {version:SNAPSHOT_VERSION,records:saved.records,custom:saved.custom,activity:saved.activity,flows,work:readV24Work(saved.work)};
}
function readLocal(){
 try { const stored=localStorage.getItem(STORAGE_KEY);return stored ? parseState(stored) : cleanState(); }
 catch { storageFault.read=true; return cleanState(); }
}
let db;
const uid=()=>globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const nowISO=()=>new Date().toISOString();
function dateKey(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function remaining(value) {
 if(!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
 return Math.round((Date.parse(value)-Date.parse(dateKey()))/86400000);
}
function scheduledDate(value,{years=0,days=0}) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
 const parsed = new Date(value+'T00:00:00Z');
 if (!Number.isFinite(+parsed)) return '';
 if (years) {
  const month=parsed.getUTCMonth();
  parsed.setUTCFullYear(parsed.getUTCFullYear()+years);
  if (parsed.getUTCMonth()!==month) parsed.setUTCDate(0);
 }
 if (days) parsed.setUTCDate(parsed.getUTCDate()+days);
 return Number.isFinite(+parsed) && parsed.getUTCFullYear()<=9999 ? parsed.toISOString().slice(0,10) : '';
}
const sortNewest = (a,b) => b.updated.localeCompare(a.updated);
const readRecords = (data,module) => data.records[module] || [];
function appendActivity(next,type,module,title,id) {
 next.activity.unshift({at:nowISO(),type,module,title,id,actor:currentRole()?.id || ''});
 next.activity=next.activity.slice(0,500);
}
function persist(next){
 if(storageFault.read) throw Error('本地数据无法读取，当前禁止覆盖。可从其他浏览器配置文件打开白模。');
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));storageFault.write=false;}
 catch{storageFault.write=true;throw Error('浏览器未能保存，可能关闭了本地存储或空间不足。');}
 db=next;
}
function transaction(change){
 if(scenarioContext()){
  const next=structuredClone(scenario.db);
  change(next);
  const oldScene=db;
  db=scenario.db=next;
  queueMicrotask(()=>committed25(oldScene,next));
  return;
 }
 if(storageFault.read) throw Error('本地数据无法读取，当前禁止覆盖。');
 const latest=readLocal();
 const next=structuredClone(latest);
 change(next);
 persist(next);
 queueMicrotask(()=>committed25(latest,next));
}
function checkRecord(next,module,record,restoring=false){
 const config=moduleOf(module);
 for(const field of [...baseFields(config), ...(next.custom[module]||[])]){
  const val=record[field.key];
  const legacyField=restoring&&field.key.startsWith('x_')&&!Object.hasOwn(record,field.key);
  if(field.required&&!legacyField&&!String(val??'').trim()) throw Error('请填写'+field.label);
  if(val===''||val==null) continue;
  if(['number','signed','percent'].includes(field.type)){
   const n=Number(val);
   if(!Number.isFinite(n)|| (field.type!=='signed'&&n<0)||(field.type==='percent'&&n>100)) throw Error(field.label+'超出有效范围');
  }
  if(field.type==='link' && !readRecords(next,field.options).some(x=>x.id===val)) throw Error(field.label+'已经不存在，请重新选择');
  if(field.type==='select'&&!field.options.includes(val)) throw Error('请选择有效的'+field.label);
  if(field.type==='url'&&!/^https?:\/\//i.test(val)) throw Error('请填写以 https:// 或 http:// 开头的网址');
 }
 if(module==='staff'&&record.employeeNo&&readRecords(next,'staff').some(person=>person.id!==record.id&&String(person.employeeNo||'').toLowerCase()===record.employeeNo.toLowerCase())) throw Error('该员工工号已存在');
 if(module==='quotes'&&record.min!==''&&record.max!==''&&Number(record.min)>Number(record.max)) throw Error('费用上限须大于或等于下限');
 if(module==='payables'&&record.paidAt&&record.paidAt>dateKey())throw Error('付款登记日期不能晚于今天');
 if(['receivables','payables'].includes(module)&&record.amount!==''&&Number(record.paid)>Number(record.amount)) throw Error('已结算金额须小于或等于登记金额');
 if(module==='moves'&&Number(Boolean(record.sample))+Number(Boolean(record.material))!==1) throw Error('请选择一个样品或耗材');
 if(module==='mentions'&&Number(record.mentions)>Number(record.queries)) throw Error('提及次数须小于或等于查询次数');
 if(module==='certs' && ['有效','续证中','已过期'].includes(record.status) && !record.due) throw Error('请填写证书到期日，或填写签发日期并选择有效周期');
}
function payableHistory(row){
 if(!row)return [];
 try{
  if(row._paidHistory){
   const entries=JSON.parse(row._paidHistory);
   if(Array.isArray(entries))return entries.filter(item=>item&&/^\d{4}-\d{2}-\d{2}$/.test(item.date)&&Number.isSafeInteger(item.cents));
  }
 }catch{}
 const cents=Math.round(Number(row.paid||0)*100);
 return row.paidAt&&cents?[{date:row.paidAt,cents}]:[];
}
function writeLedgerRecord28(next,module,values,existing,flow=null,handoff=false,validateOnly=false){
 let saved;
 const list=next.records[module] ||= [];
 const old=existing&&list.find(row=>row.id===existing.id);
 if(existing&&(!old||old.updated!==existing.updated)) throw Error('这条记录已变化，请关闭表单后重新打开');
 if(old?._case || (['jobs','labreports','certs','receivables','orders','archives'].includes(module) && next.flows[values.project])){
  throw Error('该记录由项目流程管理，请在对应工作区办理');
 }
 if(module==='quotes' && old && Object.values(next.flows).some(project=>project.quote===old.id)){
  throw Error('此报价已发起项目，请在项目全景查看进度');
 }
 if(module==='quotes' && (values.status==='已结案' || (values.status==='已确认' && !['sales-rep','sales-lead'].includes(currentRole().id)))){
  throw Error('该状态由业务确认或项目结案后更新');
 }
 const fields=[...baseFields(moduleOf(module)),...(next.custom[module]||[])];
 const clean=Object.fromEntries(fields.map(field=>[field.key,String(values[field.key]??'').trim().slice(0,field.type==='textarea'?25000:2000)]));
 const choices = assignablePositions(module);
 const suggested = old?._assignee || assignedRole(module,old || {})?.id;
 const assignee = choices.some(role=>role.id===values._assignee) ? values._assignee : old ? suggested : assignmentFor(module,handoff);
 saved={...clean,id:old?.id||uid(),created:old?.created||nowISO(),updated:nowISO(),
  _assignee:assignee || currentRole().id,_creator:old?._creator || (old ? suggested : currentRole().id) || currentRole().id,
  _sourceModule:old?._sourceModule || (handoff ? flow.module : ''),
  _sourceId:old?._sourceId || (handoff ? flow.id : '')};
 const staffId=String(values._ownerStaff??old?._ownerStaff??'');
 if(staffId){
  const staff=eligibleStaff(next).find(person=>person.id===staffId);
  if(!staff&&staffId!==old?._ownerStaff)throw Error('请选择可分派的在岗员工');
  saved._ownerStaff=staffId;
  if(staff)saved.owner=staff.title;
 }
 if(module==='payables'){
  const history=payableHistory(old);
  const before=Math.round(Number(old?.paid||0)*100),after=Math.round(Number(saved.paid||0)*100);
  const delta=after-before;
  if(saved.paidAt&&delta)history.push({date:saved.paidAt,cents:delta});
  else if(saved.paidAt&&after&&!history.length)history.push({date:saved.paidAt,cents:after});
  saved._paidHistory=JSON.stringify(history);
 }
 if (currentRole().id === 'new-hire' && module === 'questions') saved.answer = old?.answer || '';
 if (handoff) saved[flow.key] = flow.id;
 if (module==='certs' && old && saved.due===old.due && (saved.issued!==old.issued || saved.term!==old.term) && saved.term!=='手动指定') saved.due='';
 if (module==='watch' && old && saved.due===old.due && (saved.checked!==old.checked||saved.frequency!==old.frequency)) saved.due='';
 if (module==='certs' && !saved.due && ['3 年','5 年'].includes(saved.term)) {
  saved.due=scheduledDate(saved.issued,{years:Number.parseInt(saved.term,10)});
 }
 if (module==='watch' && !saved.due && Number(saved.frequency)>0) {
  saved.due=scheduledDate(saved.checked,{days:Math.floor(Number(saved.frequency))});
 }
 normalizeOfficeRecord(next,module,saved,old);
 validateBusinessLedger(next,module,saved,old);
 checkRecord(next,module,saved);
 if(validateOnly)return saved;
 if(old) list[list.indexOf(old)]=saved; else list.unshift(saved);
 afterLedgerSave(next,module,saved,old);
 appendActivity(next,old?'更新':'新建',module,saved.title,saved.id);
 return saved;
}
const repository={
 list(module){return readRecords(db,module).filter(row=>canReadRecord(module,row)).sort(sortNewest);},
 find(module,id){return readRecords(db,module).find(row=>row.id===id && canReadRecord(module,row));},
 fields(module){
  const fields = [...baseFields(moduleOf(module)),...(db.custom[module]||[])];
  return currentRole()?.id === 'new-hire' && module === 'questions' ? fields.filter(field=>field.key!=='answer') : fields;
 },
 save(module,values,existing,flow=null){
  const source=flow && repository.find(flow.module,flow.id);
  const handoff=Boolean(flow && canStartFlow(flow.module,source,module,flow.key));
  if (!(existing ? canEditRecord(module,existing) : handoff || canWrite(module))) throw Error('当前岗位无法保存这条记录');
  let saved;
  transaction(next=>{saved=writeLedgerRecord28(next,module,values,existing,flow,handoff)});

  return saved;
 },
 remove(module,existing){
  if(existing?._case) throw Error('项目流程记录需要保留');
  if(!canEditRecord(module,existing)) throw Error('当前岗位无法删除这条记录');
  if(module==='moves'&&existing.status==='已核对')throw Error('已核对流转需要通过反向操作更正');
  if(module==='invoices'&&existing.status==='已开票')throw Error('已开票记录需先办理作废');
  if(module==='moves'&&existing.status==='已核对')throw Error('已核对流转需要通过反向操作更正');
  if(module==='invoices'&&existing.status==='已开票')throw Error('已开票记录需先办理作废');
  transaction(next=>{
   const rows=readRecords(next,module);
   const old=rows.find(row=>row.id===existing.id);
   if(!old||old.updated!==existing.updated) throw Error('这条记录已变化，请重新打开');
   if(module==='staff'&&MODULES.some(def=>readRecords(next,def.id).some(row=>row._ownerStaff===old.id))) throw Error('该员工仍有关联责任记录，可在人员资料中标记离职');
   for (const def of MODULES) {
    const references=def.fields.filter(field=>field.type==='link'&&field.options===module);
    if(readRecords(next,def.id).some(row=>references.some(field=>row[field.key]===old.id))) throw Error('该记录已被其他台账引用，请先解除关联');
   }
   next.records[module]=rows.filter(row=>row!==old);
   appendActivity(next,'删除',module,old.title,old.id);
  });
 },
 addField(module,label,type,required){
  if(!canWrite(module)) throw Error('当前岗位无台账配置权限');
  transaction(next=>{
   if(!moduleOf(module)||!['text','number','date','textarea'].includes(type)) throw Error('无法识别字段类型');
   if(!label.trim()) throw Error('请填写字段名称');
   const fields=next.custom[module] ||= [];
   if([...baseFields(moduleOf(module)),...fields].some(field=>field.label===label.trim())) throw Error('字段名称已存在');
   fields.push(f('x_'+uid().replace(/[^a-z0-9]/gi,'').slice(0,24).toLowerCase(),label.trim().slice(0,32),type,required));
   appendActivity(next,'新增字段',module,label,null);
  });
 },
 backup(){return JSON.stringify(db,null,2);},
 restore(contents){
  const snapshot=parseState(contents);
   upgradeV23Balances(snapshot);
  for (const [module,items] of Object.entries(snapshot.records)) {
   for(const item of items) checkRecord(snapshot,module,item,true);
  }
  persist(snapshot);
 }
};
function allRecords(){
 return MODULES.flatMap(module=>repository.list(module.id).map(record=>({module,record})));
}
function reminders(){
 return allRecords().flatMap(({module,record})=>{
  const days=remaining(recordDeadline(module.id,record));
  const threshold=module.id==='certs' ? Number(record.window||(currentTier()?.handoffs?reminderConfig().renew:30)) : module.id==='inquiries'?0:7;
  if(days===null||days>threshold||dueStates.has(record.status)) return [];
  return [{module,record,days}];
 }).sort((a,b)=>a.days-b.days);
}
function totalMoney(id,key='amount',filter=()=>true){
 return repository.list(id).filter(row=>filter(row)&&!['已取消','已作废'].includes(row.status)).reduce((c,row)=>c+Math.round(Number(row[key]||0)*100),0)/100;
}
function stockCount(id){
 const base=repository.find('materials',id);
 return repository.list('moves').filter(r=>r.material===id&&r.status==='已核对').sort((a,b)=>(a.date||a.created).localeCompare(b.date||b.created)||a.created.localeCompare(b.created)).reduce((count,r)=>{
  const quantity=Number(r.quantity);
  if(r.kind==='盘点') return quantity;
  if(['出库','领用','销毁'].includes(r.kind)) return count-quantity;
  return count+quantity;
 },Number(base?.quantity||0));
}
