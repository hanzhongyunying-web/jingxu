const key28=value=>String(value??'').normalize('NFKC').trim().toLowerCase().replace(/[\s/\\_\-:：()（）【】\[\].]+/g,'');
const aliases28={
 title:'标题|名称|主题|公司名称|条目名称|name|title|subject',
 owner:'负责人员|经办人|责任人|承办人|owner|assignee',
 status:'当前状态|业务状态|处理状态|status|state',
 client:'客户|客户名|客户名称|企业名称|customer|client|company',
 market:'市场|出口市场|目标市场|地区|国家|country|market|region',
 contact:'姓名|联系人姓名|联系人|contact|contactname',
 phone:'电话|联系电话|联系方式|手机|手机号|phone|mobile|tel',
 email:'电子邮件|邮件地址|邮箱|email|mail',
 department:'部门|所属部门|部门名称|department|team',
 position:'岗位|职务|职位|position|role|jobtitle',
 employeeNo:'工号|员工编号|员工工号|empno|employeeid|employeeno|staffno',
 joined:'入职日期|入职时间|joined|hiredate',
 wecom:'企微|企微账号|企业微信|wechat|wecom',
 extension:'分机|分机号|extension',
 product:'产品|产品名称|型号|产品型号|规格型号|product|model',
 channel:'来源|渠道|客户来源|询盘来源|source|channel',
 amount:'金额|合计金额|总金额|人民币|费用|amount|total|price|订单金额',
 paid:'已收|实收|到账金额|回款金额|已收款|已付|实付|paid|received',
 paidAt:'到账日期|回款日期|收款日期|付款日期|paidat|paymentdate',
 signedAt:'下单日期|订单日期|签约日期|signedat|orderdate',
 due:'截止|截止日期|截至日期|到期|到期日|有效期至|duedate|deadline|expirydate',
 issued:'签发日期|发证日期|开票日期|issued|issuedate',
 number:'编号|证书编号|证书号码|发票号码|发票编号|number|certno',
 project:'项目|项目名|项目名称|检测项目|project|projectname',
 inquiry:'询盘|询盘名称|询盘主题|inquiry',
 quote:'报价|报价单|报价名称|报价标题|quote',
 order:'订单|订单名|订单名称|order',
 sample:'样品|样品名称|送检样品|sample',
 code:'编码|样品编号|设备编号|编号|code|serial',
 qty:'数量|送检数量|样品数量|qty|quantity',
 quantity:'数量|件数|送检数量|quantity|qty',
 power:'功率|输入电压|电压|功率和输入电压|power|voltage',
 scope:'检测项目|检测范围|测试范围|检测要求|scope|testscope',
 min:'报价下限|最低价|参考费用下限|min|minprice|报价金额',
 max:'报价上限|最高价|参考费用上限|max|maxprice|报价金额',
 notes:'备注|说明|详情|正文|描述|摘要|notes|note|remarks|description',
 date:'日期|发生日期|登记日期|date',
 value:'测量值|数值|读数|value',
 location:'位置|地点|库位|location|warehouse',
 version:'版本|版本号|version',
 model:'型号|规格型号|model',
 filename:'附件|文件名|资料文件名|filename'
};
const titleAliases28={
 staff:'姓名|员工姓名|人员姓名|fullname|employeename|staffname',
 clients:'客户|客户名|客户名称|企业|企业名称|公司|公司名称|clientname|customername|company|customer|client',
 inquiries:'询盘|询盘主题|询盘标题|询盘名称|询价主题|咨询主题|subject|inquiry',
 quotes:'报价|报价单|报价标题|报价名称|报价单标题|quotetitle|quotation',
 projects:'项目名|项目|项目名称|检测项目|project|projectname',
 orders:'订单|订单名|订单名称|order|ordername',
 receivables:'应收事项|应收项目|收款事项|收款名称|receivable',
 payables:'应付事项|应付项目|付款事项|payable',
 certs:'证书|证书名称|证书标题|certificatename',
 samples:'样品|样品名|样品名称|送检样品|sample|samplename',
 equipment:'设备名称|设备|仪器|仪器名称|equipment|equipmentname',
 vendors:'供应商|供应商名称|vendor|supplier',
 invoices:'发票|发票名称|发票事项|invoice'
};
const signatures28={
 staff:'人员|人事|员工|通讯录|通讯|staff|employee',
 clients:'客户档案|客户名单|客户通讯|customer|clients',
 inquiries:'询盘|询价|inquiry|rfq',
 quotes:'报价|quote|quotation',
 projects:'检测项目|项目清单|projects',
 orders:'订单|采购订单|orders',
 receivables:'应收|回款|收款|receivable',
 payables:'应付|付款|payable',
 certs:'资质证书|检测证书|证书|certificate',
 samples:'样品|sample',
 equipment:'设备|仪器|equipment',
 vendors:'供应商|vendor|supplier',
 invoices:'发票|invoice'
};
function namesFor28(field,module){
 const specific=field.key==='title'?titleAliases28[module]||'':'';
 return new Set([field.label,field.key,...(aliases28[field.key]||'').split('|'),...specific.split('|')].map(key28).filter(Boolean));
}
function matchImportHeader28(label,fields,module){
 const key=key28(label);
 if(!key)return null;
 const exact=fields.find(field=>key28(field.label)===key||key28(field.key)===key);
 if(exact)return exact;
 if(key==='姓名'&&module==='clients')return fields.find(field=>field.key==='contact')||null;
 const shortened=key.replace(/(?:人民币|万元?|cny|rmb|台|件)$/i,'');
 return fields.find(field=>namesFor28(field,module).has(key)||(['number','percent','signed'].includes(field.type)&&namesFor28(field,module).has(shortened)))||null;
}
function documentPairs28(text){
 const clean=String(text).normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'');
 const pairs=[];
 for(const line of clean.split(/\r?\n/)){
  const match=line.trim().match(/^([a-z\u3400-\u9fff][a-z0-9\u3400-\u9fff（）() /_-]{0,25})\s*[:：]\s*(.+)$/i);
  if(match)pairs.push([match[1].trim(),match[2].trim()]);
 }
 return pairs;
}
function importFields28(id){return repository.fields(id).filter(field=>field.type!=='file'||field.key==='filename')}
function importModules28(){return MODULES.filter(def=>canWrite(def.id))}
function inspectTable28(chunk,module){
 const fields=importFields28(module),samples=chunk.rows.slice(0,12);
 const candidates=samples.map((row,index)=>{
  const map=row.map(value=>matchImportHeader28(value,fields,module)?.key||'');
  const unique=new Set(map.filter(Boolean));
  return {index,map,score:unique.size*2+Number(unique.has('title'))*5};
 }).sort((a,b)=>b.score-a.score||a.index-b.index);
 return candidates[0]||{index:0,map:[],score:0};
}
function keyValueTable28(chunk,module){
 if(!['PDF 表格','Word 表格'].includes(chunk.kind)||chunk.rows.length<2)return null;
 const fields=importFields28(module);
 const pairs=chunk.rows.flatMap(row=>{
  if(row.length!==2||!row[1]?.trim())return [];
  const key=matchImportHeader28(row[0].replace(/[:：]$/,''),fields,module);
  if(!key||matchImportHeader28(row[1],fields,module))return [];
  return [[row[0].replace(/[:：]$/,''),row[1]]];
 });
 return pairs.length>=2&&pairs.length>=Math.ceil(chunk.rows.length*.65)?pairs:null;
}
function matchModule28(chunk,modules,preferred){
 const matches=modules.map(def=>{
  const id=def.id;
  const displayed=chunk.name.toLowerCase();
  let score=id===chunk.moduleHint||id===key28(chunk.moduleHint)?20:0;
  if([def.name,def.title,...(signatures28[id]||'').split('|')].filter(Boolean).some(value=>displayed.includes(value.toLowerCase())))score+=7;
  if(chunk.rows)score+=Math.max(inspectTable28(chunk,id).score,(keyValueTable28(chunk,id)?.length||0)*3);
  else{
   const guessed=documentPairs28(chunk.text).map(([label])=>matchImportHeader28(label,importFields28(id),id)?.key).filter(Boolean);
   score+=new Set(guessed).size*2+Number(guessed.includes('title'))*5;
  }
  return {id,score};
 }).sort((a,b)=>b.score-a.score);
 if(preferred&&modules.some(def=>def.id===preferred))return preferred;
 return matches[0]?.score>0?matches[0].id:modules.find(def=>def.id==='inquiries')?.id||modules[0]?.id;
}
function sourceGrid28(chunk,module){
 const labelPairs=chunk.rows?keyValueTable28(chunk,module):null;
 if(chunk.rows&&!labelPairs){
  const decision=inspectTable28(chunk,module);
  // Treat an unrecognized first row as data and keep every column available for mapping.
  const width=Math.max(...chunk.rows.map(row=>row.length));
  const guessed=decision.score>=2;
  const headerRow=guessed?decision.index:-1;
  const headers=Array.from({length:width},(_,i)=>String((guessed?chunk.rows[headerRow]?.[i]:null)||'第 '+(i+1)+' 列'));
  const data=chunk.rows.slice(headerRow+1);
  if(data.length>importLimits28.rows)throw Error('单张表超过 500 条，请拆分工作表');
  return {headers,data,map:headers.map(header=>matchImportHeader28(header,importFields28(module),module)?.key||''),headerRow};
 }
 const originalText=chunk.text||chunk.rows?.map(row=>row.join(' ')).join('\n')||'';
 const pairs=labelPairs||documentPairs28(originalText);
 const fields=importFields28(module);
 const readKey=label=>matchImportHeader28(label,fields,module)?.key;
 const mapped=new Set(pairs.map(([label])=>readKey(label)));
 // Common business documents can carry contact or power values outside their key-value blocks.
 if(fields.some(field=>field.key==='email')&&!mapped.has('email')){
  const emails=[...new Set(originalText.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)||[])];
  if(emails.length===1)pairs.push(['邮箱',emails[0]]);
 }
 if(fields.some(field=>field.key==='power')&&!mapped.has('power')){
  const power=[...new Set(originalText.match(/\b\d{1,4}(?:\.\d+)?\s*(?:VAC|VDC|kW|W|V)\b/gi)||[])];
  if(power.length&&power.length<=3)pairs.push(['功率和输入电压',power.join(' / ')]);
 }
 const mainHeading=chunk.name.replace(/\.[a-z0-9]+(?= · |$)/i,'');
 // Keep the original text in notes when the source cannot be split reliably.
 const notes=importFields28(module).find(field=>field.key==='notes');
 if(notes&&!pairs.some(([label])=>namesFor28(notes,module).has(key28(label))))pairs.push(['备注',originalText]);
 if(!pairs.some(([label])=>matchImportHeader28(label,importFields28(module),module)?.key==='title'))pairs.unshift(['标题',mainHeading]);
 return {headers:pairs.map(pair=>pair[0]),data:[pairs.map(pair=>pair[1])],map:pairs.map(([label])=>readKey(label)||'')};
}
function dateFromCell28(value){
 const input=String(value).normalize('NFKC').trim();
 const parts=input.match(/^(\d{4})[.\/年-](\d{1,2})[.\/月-](\d{1,2})(?:日)?(?:[T ](\d{1,2}):([0-5]\d)(?::[0-5]\d)?(?:Z|[+-]\d{2}:?\d{2})?)?$/);
 if(parts){
  const [,year,month,day,hour,minute]=parts;
  const local=new Date(Number(year),Number(month)-1,Number(day));
  if(local.getFullYear()!==Number(year)||local.getMonth()!==Number(month)-1||local.getDate()!==Number(day)||Number(hour||0)>23)return '';
  return dateKey(local)+(hour?'T'+hour.padStart(2,'0')+':'+minute:'');
 }
 if(/^\d{5}(\.\d+)?$/.test(input)&&Number(input)>20000&&Number(input)<80000){
  return new Date(Date.UTC(1899,11,30)+Math.round(Number(input)*86400000)).toISOString().slice(0,16);
 }
 return '';
}
function normalizeImportCell28(field,value,module){
 const raw=String(value??'').trim();
 if(!raw)return {value:''};
 const normalized=raw.normalize('NFKC');
 if(['date','datetime-local'].includes(field.type)){
  const date=dateFromCell28(normalized);
  if(!date)return {value:raw,error:field.label+'的日期无法识别'};
  return {value:field.type==='date'?date.slice(0,10):date.includes('T')?date:date+'T00:00'};
 }
 if(['number','signed','percent'].includes(field.type)){
  let clean=normalized.replace(/^[¥￥$]\s*|^CNY\s*|^RMB\s*|\s*元$|[%\s,]/gi,'');
  if(/^-?\d+(?:\.\d+)?万$/.test(clean))clean=String(Number(clean.slice(0,-1))*10000);
  return !/^-?\d+(?:\.\d+)?$/.test(clean)?{value:raw,error:field.label+'须为数字'}:{value:clean};
 }
 if(field.type==='link'){
  const options=repository.list(field.options);
  const byId=options.find(row=>row.id===raw);
  if(byId)return {value:byId.id};
  const matches=options.filter(row=>key28(row.title)===key28(raw));
  return matches.length===1?{value:matches[0].id}:{value:raw,error:field.label+(matches.length?'有重名，请选择记录':'未找到可见的关联记录')};
 }
 if(field.type==='select'){
  const option=field.options.find(item=>key28(item)===key28(raw));
  const synonyms=field.key==='status'?{active:'在岗',pending:'待处理',draft:'草稿',expired:'已过期',valid:'有效',signed:'已签约',closed:'已完成'}:{};
  const translated=option||synonyms[key28(raw)];
  return field.options.includes(translated)?{value:translated}:{value:raw,error:field.label+'不是有效选项'};
 }
 return {value:raw};
}

