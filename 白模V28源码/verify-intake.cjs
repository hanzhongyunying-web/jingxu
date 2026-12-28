const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./test-driver.cjs');
const file=path.resolve(__dirname,process.env.JX_FILE||'../JX-Platform-Demo-V2.8.html');
const url=pathToFileURL(file).href+'?blank=1';
const browserPath=process.env.JX_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
function pdfBytes(lines,image){
 const esc=s=>s.replace(/[\\()]/g,'\\$&');
 const text=lines.map((line,i)=>(i?'0 -28 Td ':'')+'('+esc(line)+') Tj').join('\n');
 const content=image?Buffer.from('q 600 0 0 300 6 230 cm /Pic Do Q'):Buffer.from('BT /F1 19 Tf 42 725 Td\n'+text+'\nET');
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> '+(image?'/XObject << /Pic 6 0 R >> ':'')+'>> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  Buffer.concat([Buffer.from('<< /Length '+content.length+' >>\nstream\n'),content,Buffer.from('\nendstream')])
 ];
 if(image)objects.push(Buffer.concat([Buffer.from('<< /Type /XObject /Subtype /Image /Width 1000 /Height 500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n'),image,Buffer.from('\nendstream')]));
 const chunks=[Buffer.from('%PDF-1.5\n')],offsets=[0];
 let length=chunks[0].length;
 for(const [i,object] of objects.entries()){
  offsets.push(length);
  const part=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),Buffer.from(object),Buffer.from('\nendobj\n')]);
  chunks.push(part);length+=part.length;
 }
 const xref='xref\n0 '+offsets.length+'\n'+offsets.map((n,i)=>String(n).padStart(10,'0')+(i?' 00000 n \n':' 65535 f \n')).join('');
 chunks.push(Buffer.from(xref+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
 return Buffer.concat(chunks);
}
const payload=(name,body,mimeType='application/octet-stream')=>({name,buffer:Buffer.from(body),mimeType});
const click=(p,id)=>p.locator('[data-action="'+id+'"]:visible').first().click();
async function upload(p,files,ready){
 await p.locator('#intake-files28').setInputFiles(files);
 await p.waitForFunction(()=>document.querySelector('#intake-files28')&&!document.querySelector('#intake-files28').disabled,{},{timeout:120000});
 if(ready)await p.locator('.intake-source-head28').waitFor({timeout:10000});
}
async function enter(p,role){
 await p.goto(url+'#/login/b/'+role);
 await click(p,'enter:b:'+role);
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:browserPath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const context=await browser.newContext({offline:true,reducedMotion:'reduce',viewport:{width:1440,height:960}});
  const p=await context.newPage(),network=[],errors=[];
  p.setDefaultTimeout(16000);
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  await enter(p,'sales-rep');
  await click(p,'smart-import');
  await upload(p,payload('客户档案.csv','客户名称,联系人,邮箱,目标市场\n澜枝实验器件,"赵,知遥",qa@example.invalid,日本\n,缺姓名,bad@example.invalid,美国\n澜枝实验器件,重名,duplicate@example.invalid,日本\n','text/csv'),true);
  assert.equal(await p.locator('#intake-module28').inputValue(),'clients');
  assert.match(await p.locator('.intake-counts28').innerText(),/重复 1/);
  assert.match(await p.locator('.intake-counts28').innerText(),/待核对 1/);
  assert.equal(await p.evaluate(()=>repository.list('clients').length),0);
  await p.locator('[data-import-cmd="edit"][data-index="1"]').click();
  await p.locator('[data-import-edit="title"]').fill('山照电器');
  await p.locator('[data-import-cmd="edit-done"]').click();
  await p.evaluate(()=>{
   window.savedSetItem28=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key===STORAGE_KEY)throw Error('验收模拟写入失败');
    return window.savedSetItem28.call(this,key,value);
   };
  });
  await p.locator('[data-import-cmd="commit"]').click();
  assert.match(await p.locator('.intake-errors28').innerText(),/本批未保存/);
  assert.equal(await p.evaluate(()=>repository.list('clients').length),0);
  await p.evaluate(()=>{Storage.prototype.setItem=window.savedSetItem28});
  await p.locator('[data-import-cmd="commit"]').click();
  assert.match(await p.locator('.intake-result28').first().innerText(),/2 条/);
  assert.equal(await p.evaluate(()=>repository.list('clients').find(item=>item.title==='澜枝实验器件').contact),'赵,知遥');
  await p.keyboard.press('Escape');
  await p.locator('#dialog').waitFor({state:'hidden'});
  console.log('CSV 列名识别、编辑缺项、重复跳过与批量保存通过');

  const Excel=require('exceljs'),book=new Excel.Workbook(),sheet=book.addWorksheet('询盘');
  sheet.addRows([['来自文件的标题','','',''],['询盘主题','客户名称','跟进截止','检测需求'],['低压控制器 EMC 咨询','澜枝实验器件','2027/01/08','检查辐射骚扰']]);
  const second=book.addWorksheet('客户档案');
  second.addRows([['客户名称','目标市场'],['文件中另一客户','德国']]);
  await click(p,'smart-import');
  await upload(p,[payload('客户询盘.xlsx',await book.xlsx.writeBuffer()),payload('客户补充.json','[{"customername":"JSON 测试客户","market":"马来西亚"}]','application/json')],true);
  assert.equal(await p.locator('#intake-source28 option').count(),3);
  assert.match(await p.locator('.intake-rows28').innerText(),/低压控制器 EMC 咨询/);
  await p.locator('[data-import-cmd="commit"]').click();
  assert.deepEqual(await p.evaluate(()=>repository.list('inquiries').map(row=>[row.due,repository.find('clients',row.client).title])),[['2027-01-08','澜枝实验器件']]);
  await p.locator('#intake-source28').selectOption('2');
  await p.locator('#intake-module28').selectOption('clients');
  await p.locator('[data-import-cmd="commit"]').click();
  assert.ok(await p.evaluate(()=>repository.list('clients').some(row=>row.title==='JSON 测试客户')));
  await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});
  console.log('XLSX 多表、JSON、日期标准化与客户关联通过');

  await click(p,'smart-import');
  const Zip=require('jszip'),zip=new Zip();
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>询盘主题：工商业储能检验</w:t></w:r></w:p><w:p><w:r><w:t>目标市场：意大利</w:t></w:r></w:p><w:sectPr/></w:body></w:document>');
  await upload(p,[payload('询盘.docx',await zip.generateAsync({type:'nodebuffer'})),payload('报价检查.pdf',pdfBytes(['Title: Power Adapter','Product: PD 120W','Market: Germany','Power: 220V']))],true);
  assert.equal(await p.locator('#intake-source28 option').count(),2);
  assert.match(await p.locator('.intake-rows28').innerText(),/工商业储能检验/);
  await p.locator('#intake-source28').selectOption('1');
  assert.match(await p.locator('.intake-rows28').innerText(),/Power Adapter/);
  await p.keyboard.press('Escape');await p.locator('#dialog').waitFor({state:'hidden'});
  console.log('DOCX 与文字 PDF 识别通过');

  await click(p,'nav:quotes');await click(p,'quote-wizard');
  await click(p,'quote-file-intake');
  await upload(p,payload('报价.pdf',pdfBytes(['Title: Adapter quotation','Product: PD 120W','Market: Germany','Power: 220V'])),true);
  await p.locator('[data-import-cmd="quote"]').click();
  await p.locator('#quote-wizard-form').waitFor();
  assert.equal(await p.locator('#quote-wizard-form [name=product]').inputValue(),'PD 120W');
  assert.equal(await p.locator('#quote-wizard-form [name=power]').inputValue(),'220V');
  console.log('从文件回填快速报价通过');

  if(!process.argv.includes('--no-ocr')){
   const jpeg=await p.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=500;
    const brush=canvas.getContext('2d');brush.fillStyle='white';brush.fillRect(0,0,1000,500);
    brush.fillStyle='black';brush.font='48px "Microsoft YaHei", Arial';
    ['Title: Industrial Adapter','Product: Adapter 120W','Market: Germany','Power: 220V','检测电源样品'].forEach((line,i)=>brush.fillText(line,60,80+i*72));
    return canvas.toDataURL('image/jpeg',.93).split(',')[1];
   });
   await click(p,'quote-file-intake');
   const image=Buffer.from(jpeg,'base64');
   await upload(p,[payload('报价-截图.jpg',image,'image/jpeg'),payload('报价-扫描.pdf',pdfBytes([],image),'application/pdf')],true);
   assert.match(await p.locator('.intake-raw28').innerText(),/查看识别原文/);
   assert.equal(await p.locator('#intake-source28 option').count(),2);
   await p.locator('#intake-source28').selectOption('1');
   assert.match(await p.locator('.intake-content28').innerText(),/Industrial Adapter/);
   assert.match(await p.locator('.intake-raw28 pre').textContent(),/检测|电源|样品/);
   console.log('图片及扫描 PDF 中英文本 OCR 通过');
  }
  assert.deepEqual(network,[]);
  assert.deepEqual(errors,[]);
  await context.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

