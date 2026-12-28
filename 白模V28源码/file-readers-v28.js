/* Local file readers. Raw document text is kept in the import drawer until confirmed. */
const importLimits28={files:12,bytes:24*1024*1024,rows:500,cols:100,pages:20,ocrPages:6};
const readerPromises28={};
function decodeAsset28(encoded){
 return Uint8Array.from(atob(encoded),letter=>letter.charCodeAt(0));
}
function scriptURL28(source){return URL.createObjectURL(new Blob([source],{type:'text/javascript'}))}
function loadImportLibrary28(name){
 if(readerPromises28[name])return readerPromises28[name];
 const url=scriptURL28(FILE_ASSETS28[name]);
 const promise=name==='pdf'?import(url).then(api=>{
  api.GlobalWorkerOptions.workerSrc=scriptURL28(FILE_ASSETS28.pdfWorker);
  return api;
 }):new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=url;
  script.onload=()=>{script.remove();resolve(window[name==='excel'?'ExcelJS':'mammoth'])};
  script.onerror=()=>{script.remove();reject(Error('无法启动本地文件解析器'))};
  document.head.append(script);
 });
 return readerPromises28[name]=promise.catch(error=>{delete readerPromises28[name];throw error}).finally(()=>URL.revokeObjectURL(url));
}
function decodeText28(bytes){
 const u=new Uint8Array(bytes);
 if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);
 if(u[0]===254&&u[1]===255)return new TextDecoder('utf-16be').decode(u);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}
 catch{return new TextDecoder('gb18030',{fatal:true}).decode(u)}
}
function separateRows28(text,separator){
 const rows=[];let row=[],field='',quoted=false;
 const push=()=>{row.push(field.trim());field='';if(row.length>importLimits28.cols)throw Error('列数超过 100 列，请分表导入')};
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++}
   else if(quoted||!field.trim())quoted=!quoted;
   else field+=ch;
  }else if(!quoted&&ch===separator)push();
  else if(!quoted&&(ch==='\r'||ch==='\n')){
   if(ch==='\r'&&text[i+1]==='\n')i++;
   push();if(row.some(Boolean))rows.push(row);row=[];
   if(rows.length>importLimits28.rows+22)throw Error('单张表超过 500 条，请拆分工作表');
  }else field+=ch;
 }
 if(quoted)throw Error('表格引号未闭合，请检查源文件');
 if(field||row.length){push();if(row.some(Boolean))rows.push(row)}
 return rows;
}
function separator28(text,extension){
 if(extension==='tsv')return '\t';
 const sample=text.split(/\r?\n/).slice(0,10).filter(line=>line.trim());
 const candidates=[',','\t',';','，'].map(mark=>{
  const counts=sample.map(line=>line.replace(/"(?:[^"]|"")*"/g,'').split(mark).length).filter(n=>n>1);
  const most=counts.length?Math.max(...counts.map(n=>counts.filter(k=>k===n).length)):0;
  return {mark,score:most*10+(Math.max(...counts,1)-1)};
 }).sort((a,b)=>b.score-a.score);
 return candidates[0].score?candidates[0].mark:null;
}
function tableChunk28(name,rows,kind='表格',moduleHint=''){
 const clean=rows.filter(row=>row.some(value=>String(value??'').trim()));
 if(clean.length>importLimits28.rows+22)throw Error('单张表超过 500 条，请拆分工作表');
 if(clean.some(row=>row.length>importLimits28.cols))throw Error('列数超过 100 列，请分表导入');
 return {name,kind,rows:clean,moduleHint};
}
function jsonChunks28(content,name){
 const parsed=JSON.parse(content);
 const records=(rows,label)=>{
  if(!rows.length||rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)))return null;
  const heads=[...new Set(rows.flatMap(row=>Object.keys(row)))].filter(key=>!key.startsWith('_')&&key!=='__proto__'&&key!=='constructor'&&rows.some(row=>['string','number','boolean'].includes(typeof row[key])));
  if(!heads.length)return null;
  const matrix=rows.map(row=>heads.map(key=>['string','number','boolean'].includes(typeof row[key])?String(row[key]):''));
  return tableChunk28(label?name+' · '+label:name,[heads,...matrix],'JSON',label);
 };
 if(Array.isArray(parsed)){
  const chunk=records(parsed,'');
  if(chunk)return [chunk];
 }
 if(parsed&&typeof parsed==='object'){
  if('version' in parsed&&'records' in parsed)throw Error('这是本地数据备份，请在平台首页「本地数据」中还原');
  const arrays=Object.entries(parsed).flatMap(([key,value])=>{
   if(!Array.isArray(value))return [];
   const chunk=records(value,key);
   return chunk?[chunk]:[];
  });
  if(arrays.length)return arrays;
  const row=records([parsed],'');
  if(row)return [row];
 }
 throw Error('JSON 中未找到可识别的记录对象');
}
function checkZip28(bytes){
 const data=new DataView(bytes);
 let end=-1;
 for(let i=data.byteLength-22;i>=Math.max(0,data.byteLength-65557);i--)
  if(data.getUint32(i,true)===0x06054b50&&i+22+data.getUint16(i+20,true)===data.byteLength){end=i;break}
 if(end===-1)throw Error('文件不是有效的 Office 文档');
 const count=data.getUint16(end+10,true),dir=data.getUint32(end+16,true);
 if(count>2000||dir>=end)throw Error('压缩文档结构过大');
 let unpacked=0,offset=dir;
 for(let i=0;i<count;i++){
  if(offset+46>end||data.getUint32(offset,true)!==0x02014b50)throw Error('压缩文档目录不完整');
  unpacked+=data.getUint32(offset+24,true);
  if(unpacked>90*1024*1024)throw Error('Office 文档解压后超过 90 MB，请拆分文件');
  offset+=46+data.getUint16(offset+28,true)+data.getUint16(offset+30,true)+data.getUint16(offset+32,true);
 }
}
function excelValue28(cell){
 const value=cell.value;
 if(value instanceof Date)return dateKey(value);
 if(value&&typeof value==='object'&&('formula' in value||'sharedFormula' in value)){
  return value.result==null?'':value.result instanceof Date?dateKey(value.result):String(value.result);
 }
 return cell.text||'';
}
async function readWorkbook28(bytes,name){
 checkZip28(bytes);
 const excel=await loadImportLibrary28('excel');
 const book=new excel.Workbook();
 await book.xlsx.load(bytes,{ignoreNodes:['drawing','picture','sheetProtection','dataValidations','conditionalFormatting','extLst']});
 const chunks=[];
 for(const sheet of book.worksheets){
  if(sheet.state!=='visible')continue;
  const rows=[];
  sheet.eachRow(row=>{
   if(rows.length>=importLimits28.rows+22)throw Error('工作表「'+sheet.name+'」超过 500 条，请拆分');
   if(row.cellCount>importLimits28.cols)throw Error('工作表「'+sheet.name+'」超过 100 列');
   rows.push(Array.from({length:row.cellCount},(_,i)=>excelValue28(row.getCell(i+1))));
  });
  if(rows.length)chunks.push(tableChunk28(name+' · '+sheet.name,rows,'Excel',sheet.name));
 }
 return chunks;
}
async function readWord28(bytes,name){
 checkZip28(bytes);
 const word=await loadImportLibrary28('word');
 const result=await word.convertToHtml({arrayBuffer:bytes},{convertImage:()=>Promise.resolve([]),externalFileAccess:false});
 const template=document.createElement('template');template.innerHTML=result.value;
 const chunks=[...template.content.querySelectorAll('table')].map((table,index)=>tableChunk28(name+' · 表 '+(index+1),
  [...table.rows].map(row=>[...row.cells].map(cell=>cell.textContent.trim())),'Word 表格'));
 for(const table of template.content.querySelectorAll('table'))table.remove();
 const prose=[...template.content.querySelectorAll('p,h1,h2,h3,li')].map(node=>node.textContent.trim()).filter(Boolean).join('\n');
 if(prose&&(!chunks.length||documentPairs28(prose).length>=2))chunks.push({name,kind:'Word 正文',text:prose});
 return chunks;
}
class OfflinePdfResources28{
 async fetch({kind,filename}){
  const pool=FILE_ASSETS28.pdfFiles[kind];
  if(!pool||!Object.hasOwn(pool,filename))throw Error('本地 PDF 资源不可用');
  return decodeAsset28(pool[filename]);
 }
}
async function makeOcr28(progress){
 const workerPath=scriptURL28(FILE_ASSETS28.ocrWorker);
 try{
  return await Tesseract.createWorker('chi_sim+eng',1,{
   workerPath,workerBlobURL:false,langPath:'https://offline.invalid',cacheMethod:'none',
   logger:event=>{if(event.status==='recognizing text')progress(Math.round(event.progress*100))},
   errorHandler:()=>{}
  });
 }finally{URL.revokeObjectURL(workerPath)}
}
function pdfLines28(items){
 const rows=[];
 for(const item of items){
  if(typeof item.str!=='string'||!item.str.trim())continue;
  const y=item.transform[5],x=item.transform[4];
  let line=rows.find(candidate=>Math.abs(candidate.y-y)<3.2);
  if(!line){line={y,cells:[]};rows.push(line)}
  line.cells.push({text:item.str,x,end:x+item.width});
 }
 const matrix=rows.sort((a,b)=>b.y-a.y).map(row=>{
  let end=0;const cols=[];
  for(const cell of row.cells.sort((a,b)=>a.x-b.x)){
   if(cols.length&&cell.x-end<12)cols[cols.length-1]+=(cell.x-end>3?' ':'')+cell.text;
   else cols.push(cell.text.trim());
   end=cell.end;
  }
  return cols;
 });
 return matrix;
}
async function readPdf28(bytes,name,progress){
 const api=await loadImportLibrary28('pdf');
 const loading=api.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,
  cMapUrl:'local-cmaps/',cMapPacked:true,standardFontDataUrl:'local-fonts/',wasmUrl:'local-wasm/',
  BinaryDataFactory:OfflinePdfResources28,useSystemFonts:true,maxImageSize:16_000_000});
 let engine;
 try{
  const pdf=await loading.promise;
  if(pdf.numPages>importLimits28.pages)throw Error('PDF 超过 20 页，请拆分后导入');
  const chunks=[],paragraphs=[];let scanned=0;
  for(let i=1;i<=pdf.numPages;i++){
   progress('第 '+i+' / '+pdf.numPages+' 页');
   const page=await pdf.getPage(i),data=await page.getTextContent();
   const matrix=pdfLines28(data.items);
   if(matrix.flat().join('').replace(/\s/g,'').length>=12){
    if(matrix.filter(row=>row.length>1).length>=2)chunks.push(tableChunk28(name+' · 第 '+i+' 页',matrix,'PDF 表格'));
    else paragraphs.push(matrix.map(row=>row.join(' ')).join('\n'));
   }else{
    if(++scanned>importLimits28.ocrPages)throw Error('扫描页超过 6 页，请拆分后导入');
    const view=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(3,2100/Math.max(view.width,view.height))});
    const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
    await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;
    engine??=await makeOcr28(value=>progress('扫描页识别 '+value+'%'));
    const result=await engine.recognize(canvas);
    const chunk=ocrChunk28(name+' · 第 '+i+' 页',result.data);
    if(chunk.text)chunks.push(chunk);
    canvas.width=canvas.height=1;
   }
   page.cleanup();
  }
  if(paragraphs.length)chunks.push({name,kind:'PDF 正文',text:paragraphs.join('\n')});
  return chunks;
 }finally{try{await engine?.terminate()}finally{await loading.destroy()}}
}
function ocrChunk28(name,data){
 return {name,kind:'本机 OCR',text:data.text?.trim()||'',confidence:Math.round(data.confidence||0)};
}
async function readImage28(file,progress){
 const bitmap=await createImageBitmap(file);
 let engine;
 try{
  const canvas=document.createElement('canvas'),scale=Math.min(1,2700/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  engine=await makeOcr28(value=>progress('图片 OCR '+value+'%'));
  const result=await engine.recognize(canvas);
  return [ocrChunk28(file.name,result.data)];
 }finally{bitmap.close();await engine?.terminate()}
}
async function readImportFile28(file,progress){
 if(file.size>importLimits28.bytes)throw Error('单个文件超过 24 MB');
 const extension=file.name.split('.').at(-1).toLowerCase();
 let chunks;
 if(['png','jpg','jpeg','webp','bmp'].includes(extension))chunks=await readImage28(file,progress);
 else{
  const bytes=await file.arrayBuffer();
  if(extension==='xlsx')chunks=await readWorkbook28(bytes,file.name);
  else if(extension==='docx')chunks=await readWord28(bytes,file.name);
  else if(extension==='pdf')chunks=await readPdf28(bytes,file.name,progress);
  else if(['csv','tsv','txt','json'].includes(extension)){
   const text=decodeText28(bytes);
   if(extension==='json')chunks=jsonChunks28(text,file.name);
   else{
    const sep=separator28(text,extension);
    chunks=sep? [tableChunk28(file.name,separateRows28(text,sep),extension.toUpperCase())]:[{name:file.name,kind:'文本',text}];
   }
  }else throw Error('不支持此格式。旧版 XLS 或 DOC 请先另存为 XLSX 或 DOCX');
 }
 chunks=chunks.filter(chunk=>chunk.rows?.length||chunk.text?.trim());
 if(!chunks.length)throw Error('未识别到可录入的文字或表格');
 return chunks;
}

