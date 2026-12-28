const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
const lucideLocal=fs.existsSync(path.join(__dirname,'node_modules/lucide/package.json'))?path.join(__dirname,'node_modules/lucide/package.json'):path.join(__dirname,'..','JX-Studio','node_modules','lucide','package.json');
const lucide=createRequire(lucideLocal)('lucide');
const joined=fs.readdirSync(__dirname).filter(file=>file.endsWith('.js')&&file!=='icons.js'&&file!=='visual-bundle.js'&&file!=='import-assets.js').map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n');
const names=new Set(Array.from(joined.matchAll(/'([a-z]+(?:-[a-z0-9]+)*)'/g),m=>m[1]));
const icons={};
for(const name of names){
 const key=name.replace(/(^|-)([a-z0-9])/g,(_,dash,ch)=>ch.toUpperCase());
 const icon=lucide[key];
 if(!Array.isArray(icon))continue;
 icons[name]=icon[2].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).filter(([key])=>key!=='key').map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
}
console.log(Object.keys(icons).length+' icons');
const license=fs.readFileSync(path.join(path.dirname(lucideLocal),'LICENSE'),'utf8');
fs.writeFileSync(path.join(__dirname,'icons.js'),'/*\n'+license+'\n*/\nconst ICONS='+JSON.stringify(icons,null,2)+';\n');
