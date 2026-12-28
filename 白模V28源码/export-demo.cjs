// Generate an importable JSON using the same validation and generator as the app.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const files=['schema.js','organization.js','roles.js','store.js','flow-model.js','flow-v24.js','work-v24.js','demo-data-v27.js'];
const scripts=files.map(file=>fs.readFileSync(path.join(__dirname,file),'utf8'));
const snapshot=vm.runInNewContext(scripts.join('\n')+[
 '',
 'const demo = makeDemoSnapshot27();',
 'for (const [module, records] of Object.entries(demo.records)) {',
 ' for (const record of records) checkRecord(demo,module,record,true);',
 '}',
 'parseFlowState(demo.flows,demo.records);',
 'demo;'
].join('\n'),{URLSearchParams,location:{search:''},h:String});
const target=path.resolve(__dirname,'..','经续检测-V2.8模拟数据.json');
fs.writeFileSync(target,JSON.stringify(snapshot,null,2)+'\n','utf8');
console.log(JSON.stringify({
 target,modules:Object.keys(snapshot.records).length,
 records:Object.values(snapshot.records).reduce((sum,rows)=>sum+rows.length,0),
 staff:snapshot.records.staff.length,projects:Object.keys(snapshot.flows).length
}));

