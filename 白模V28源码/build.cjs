const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,'');
const withDarkPalette=require('./theme-build.cjs');
const css=['style.css','portal.css','v21.css','executive-board.css','dashboards-v22.css','interface-v23.css','work-v24.css','design-v25.css','motion-v25.css','scenes-v25.css','desk-v25.css','globe-v25.css','interface-v26.css'].map(file=>withDarkPalette(read(file))).join('\n')+'\n'+read('interface-v27.css')+'\n'+read('intake-v28.css');
const script=['icons.js','schema.js','tiers.js','organization.js','roles.js','store.js','workspace.js',
 'login-scenes.js','portal.js','view.js','role-home.js','flow-model.js','flow-actions.js','flow-views.js',
 'workspace-tools.js','executive-contacts.js','executive-details.js','advanced-views.js','executive-board.js','market-board.js','department-board.js','scenes.js','brand.js','navigation-layers.js','workspace-navigation.js','quick-search.js','flow-v24.js','work-v24.js','services-v24.js','features-v24.js','rules-v24.js','check-v24.js','art-v25.js','motion-v25.js','stage-parts.js','stage-v25.js','explorer-v25.js','narration-v25.js','navigation-v25.js','desk-v25.js','micro-v26.js','demo-data-v27.js','preferences-v27.js','import-assets.js','file-readers-v28.js','import-mapping-v28.js','intake-v28.js','controller.js'].map(read).join('\n');
new Function(script);
const floodlight=fs.readFileSync(path.join(root,'floodlight.png')).toString('base64');
const geography=JSON.stringify(JSON.parse(read('board-geography.json')));
const visual='const JX_EARTH_LAND='+JSON.stringify(JSON.parse(read('earth-land.json')))+';\n'+read('visual-bundle.js')+';\n';
const brand='const JX_BRAND_SVG='+JSON.stringify(read('jingxu-mark.svg'))+';\n';
const source=visual+brand+'const BOARD_GEOGRAPHY='+geography+';\nconst FLOODLIGHT_IMAGE="data:image/png;base64,'+floodlight+'";\n'+script;
const html=read('index.html').replace('/* STYLE */',()=>css).replace('/* SCRIPT */',()=>source.replace(/<\/script/gi,'<\\/script'));
const target=path.join(root,'..','JX-Platform-Demo-V2.8.html');
fs.writeFileSync(target,html,'utf8');
console.log(target+' · '+Buffer.byteLength(html)+' bytes');
