const fs=require('node:fs');
const path=require('node:path');
const root=__dirname,modules=path.join(root,'node_modules');
const read=(file,encoding)=>fs.readFileSync(path.join(modules,file),encoding);
const txt=file=>read(file,'utf8').replace(/\/\/[#@] sourceMappingURL=[^\r\n]+/g,'');
const base=file=>read(file).toString('base64');
const pdf='pdfjs-dist/';
const pdfFiles={};
for(const [dir,kind] of [['cmaps','cMapUrl'],['standard_fonts','standardFontDataUrl'],['wasm','wasmUrl']]){
 pdfFiles[kind]=Object.fromEntries(fs.readdirSync(path.join(modules,pdf,dir))
  .filter(name=>!name.startsWith('LICENSE')&&/\.(bcmap|ttf|pfb|wasm|js)$/i.test(name)&&!name.startsWith('quickjs'))
  .map(name=>[name,base(pdf+dir+'/'+name)]));
}
const lang=Object.fromEntries(['chi_sim','eng'].map(code=>[code,base('@tesseract.js-data/'+code+'/4.0.0_best_int/'+code+'.traineddata.gz')]));
const localNetwork='const localLanguageData='+JSON.stringify(lang)+';\n'+
 "self.fetch=async url=>{const match=String(url).match(/\\/(chi_sim|eng)\\.traineddata\\.gz$/);if(!match)throw Error('Offline OCR resource unavailable');return new Response(Uint8Array.from(atob(localLanguageData[match[1]]),c=>c.charCodeAt(0)))};\n";
const assets={
 excel:txt('exceljs/dist/exceljs.min.js'),
 word:txt('mammoth/mammoth.browser.min.js'),
 pdf:txt(pdf+'legacy/build/pdf.min.mjs'),
 pdfWorker:txt(pdf+'legacy/build/pdf.worker.min.mjs'),
 pdfFiles,
 ocrWorker:localNetwork+txt('tesseract.js-core/tesseract-core-lstm.wasm.js')+'\n'+txt('tesseract.js/dist/worker.min.js')
};
const tesseract=txt('tesseract.js/dist/tesseract.min.js');
fs.writeFileSync(path.join(root,'import-assets.js'),tesseract+'\nconst FILE_ASSETS28='+JSON.stringify(assets)+';\n');
const licensePaths=['exceljs/LICENSE','mammoth/LICENSE','pdfjs-dist/LICENSE','tesseract.js/LICENSE','tesseract.js-core/LICENSE',
 'tesseract.js/dist/tesseract.min.js.LICENSE.txt','tesseract.js/dist/worker.min.js.LICENSE.txt',
 ...['cmaps','standard_fonts','wasm'].flatMap(dir=>fs.readdirSync(path.join(modules,pdf,dir))
 .filter(name=>name.startsWith('LICENSE')).map(name=>pdf+dir+'/'+name))];
const notices=licensePaths.filter(file=>fs.existsSync(path.join(modules,file))).map(file=>file+'\n'+read(file,'utf8')).join('\n\n');
fs.writeFileSync(path.join(root,'IMPORT-LICENSES.txt'),notices+'\n\nTesseract language data (chi_sim, eng) from tessdata_best int models. Copyright their respective contributors. Apache License 2.0, reproduced above with the Tesseract package.\n');
console.log('Offline file readers, OCR models and licenses bundled.');

