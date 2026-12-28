const fs=require('node:fs');
const path=require('node:path');
const modules=fs.existsSync(path.resolve(__dirname,'node_modules/three'))?path.resolve(__dirname,'node_modules'):path.resolve(__dirname,'../JX-Studio/node_modules');
const deps=name=>require(path.join(modules,name));
const geo=deps('d3-geo');
const topo=deps('topojson-client');
const world=deps('world-atlas/land-110m.json');
const land=topo.feature(world,world.objects.land);
const projection=geo.geoEquirectangular().scale(2048/(2*Math.PI)).translate([1024,512]);
const globalLand=geo.geoPath(projection).digits(1)(land);
fs.writeFileSync(path.join(__dirname,'earth-land.json'),JSON.stringify(globalLand));
deps('esbuild').buildSync({
 entryPoints:[path.join(__dirname,'visual-runtime.mjs')],
 outfile:path.join(__dirname,'visual-bundle.js'),
 bundle:true,format:'iife',globalName:'JXVisual',minify:true,legalComments:'inline',
 nodePaths:[modules]
});
const licenses=['three','world-atlas','d3-geo','topojson-client'].map(name=>{
 const dir=path.join(modules,name);
 const file=fs.readdirSync(dir).find(item=>/^LICENSE(?:\..+)?$/i.test(item));
 return name+'\n'+fs.readFileSync(path.join(dir,file),'utf8');
});
fs.writeFileSync(path.join(__dirname,'VISUAL-LICENSES.txt'),licenses.join('\n\n'));
