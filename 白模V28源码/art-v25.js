/* Standalone instrument illustrations. All coordinates are in the model's local plane. */
let artSeq25=0;
const repeat25=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function lightArt25(mode='exploded',opts={}){
 const id='lx'+(++artSeq25),draft=mode==='draft',open=mode==='exploded',compact=mode==='compact';
 const grade=(name,alt)=>draft?alt:'url(#'+id+name+')';
 const tone=draft?'#216c64':'#162e35', metal=grade('metal','#f0f7f6'),black=grade('black','#ecf4f3'),ring=grade('frame','#f3faf9'),shade=grade('shade','#d4e6e1');
 const gradient=(n,colors,dir='x1="0" y1="0" x2=".8" y2="1"')=>' <linearGradient id="'+id+n+'" '+dir+'>'+colors.map((color,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
 const rect=(x,y,w,h,r=3,f='none',s=tone,sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
 const pin=(x,y,s=3.3)=>`<g transform="translate(${x} ${y})"><circle r="${s+1}" stroke="${tone}" stroke-width=".8" fill="${metal}"/><path d="M-2 0h4M0 -2v4" stroke="${tone}" stroke-width="1.2"/></g>`;
 const corners=repeat25(4,i=>pin((i%2?1:-1)*94,(i>1?1:-1)*60,2.3));
 const lam=(x,y,i,layers)=>`<g class="lx-component lx-${i}" data-part="${i}" transform="translate(${x} ${y})"><g class="lx-shift" style="--part:${i}">${layers}</g></g>`;
 const ledGrid=repeat25(40,i=>{
  const x=-69+(i%8)*19.6,y=-39+Math.floor(i/8)*19.6;
  return `<g transform="translate(${x} ${y})">${rect(-6,-5.8,12,11.6,1.6,draft?'#f9fdfc':'#f7f9f7',draft?tone:'#8c948f',.6)}${rect(-4.2,-3.75,8.4,7.5,1,draft?'#cce4dd':'#ffcb51',draft?tone:'#cf9b23',.45)}</g>`;
 });
 const lenses=repeat25(40,i=>`<g transform="translate(${-69+(i%8)*19.6} ${-39+Math.floor(i/8)*19.6})"><circle r="8.1" stroke="${draft?tone:'#7bafa9'}" stroke-width=".8" fill="${draft?'none':'url(#'+id+'optic)'}"/><circle r="5.2" stroke="${draft?tone:'#fff'}" stroke-width=".8" fill="none"/><path d="M-5.7 0Q-5 -5 0 -6" stroke="#fff" fill="none" stroke-width="1.5"/></g>`);
 const frame=(fill,stroke,w)=>`<path d="M-92-70h184q12 0 12 12V58q0 12-12 12H-92q-12 0-12-12V-58q0-12 12-12ZM-82-55H82q6 0 6 6v98q0 6-6 6H-82q-6 0-6-6v-98q0-6 6-6Z" fill-rule="evenodd" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
 const shell=`<g transform="translate(17 -6)">
  <path d="M-116-2v91q0 13 13 13H99q13 0 13-13V-1" fill="none" stroke="${tone}" stroke-width="11" stroke-linejoin="round"/><path d="M-116-2v91q0 13 13 13H99q13 0 13-13V-1" fill="none" stroke="${draft?'#fff':'#465058'}" stroke-width="8"/><path d="M-106 98H104" fill="none" stroke="${draft?tone:'#9daeb0'}" stroke-width="1.5"/><path d="M-70 102h26m80 0h26" stroke="${draft?tone:'#161f25'}" stroke-width="3" stroke-linecap="round"/>
  ${rect(-98,-66,198,132,10,black)}
  ${repeat25(19,i=>`<path d="M${-89+i*10} -61v124l-17 7V-55Z" fill="${ring}" stroke="${tone}" stroke-width="1.2"/><path d="M${-89+i*10} -61l-17 6" stroke="${draft?tone:'#a6bcc1'}" stroke-width="1"/>`)}
  ${pin(113,0,7)}${pin(-113,0,7)}</g>
  ${repeat25(5,i=>`<g transform="translate(${8-i*2} ${-4+i})">${rect(-104,-70,208,140,11,black,tone,.75)}</g>`)}
  ${rect(-97,-63,194,126,8,metal)}${rect(-92,-58,184,116,5,shade)}${corners}`;
 const board=`${rect(-89,-56,178,112,4,grade('pcb','#fff'),draft?tone:'#95aba7',1.2)}${repeat25(5,i=>`<path d="M-83 ${-39+i*19.6}h166" stroke="#b8a470" stroke-width=".7"/>`)}${ledGrid}${repeat25(4,i=>pin((i%2?1:-1)*83,(i>1?1:-1)*50,1))}`;
 const optic=`${rect(-88,-54,176,108,5,draft?'none':'url(#'+id+'glass)',draft?tone:'#548986',1.4)}${lenses}`;
 const outer=`${rect(-102,-69,204,138,9,draft?'none':'url(#'+id+'glass)',draft?tone:'#67908e',1.1)}${frame(ring,tone,1.5)}
  ${rect(-100,-66,200,132,8,'none',draft?tone:'#93a6a8',.85)}${corners}
  <path d="M-84 5L-17-53H19L-81 35ZM-32 54L83-42V-23L-10 54Z" fill="#fff" opacity=".25"/>`;
 const x=[-134,-78,-28,22,61,102,165],y=[32,19,7,-5,-15,-25,-87];
 const put=(i,html)=>lam(open?x[i]:(i-3)*3,open?y[i]:(3-i)*1.5,i,html);
 const ticks=`<g fill="none" stroke="#568b80" stroke-width=".85" opacity=".8" class="lx-guides">
 <path d="M-124 -93H106m-234 14v-24m238 24v-24M-123 -98l-6 10m242-10-6 10M-139 -62V69m-13-137h30m-30 142h30m-21-137 8-9m-8 150 8-9"/>
 <path stroke-dasharray="3 5" d="M-160 0H162M0 -118V122M-115 99l-12 5m249-6 9 5"/>
 <path d="M-115-92l8-2v4ZM98-92l-8-2v4ZM-139-59l2 8h-4ZM-139 62l-2-8h4Z" fill="#548e85"/>
 </g>`;
 const camera=open?'matrix(.87 .27 0 1.01 0 -1)':compact?'matrix(1 .25 0 1 0 -8)':'matrix(1 .28 -.1 1.01 0 -6)';
 const box=open?'-248 -132 496 264':compact?'-170 -125 340 250':'-178 -143 356 286';
 return `<svg class="light-art lamp-${mode}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" overflow="visible">
 <defs>
 ${gradient('metal',['#a7b4b6','#f5faf9','#87969c','#63787b'])}${gradient('shade',['#2e3e46','#666f73','#95a6a9'])}
 ${gradient('frame',['#798c93','#303d43','#212b30','#455057','#121d22'])}${gradient('black',['#0e171c','#313d41','#162025'])}
 ${gradient('pcb',['#fff','#f8f9f6','#dce7e5'])}
 <linearGradient id="${id}glass" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="#e7fffd" stop-opacity=".9"/><stop offset=".48" stop-color="#c1e8e6" stop-opacity=".3"/><stop offset=".95" stop-color="#87bfb7" stop-opacity=".55"/></linearGradient>
 <radialGradient id="${id}optic" fx=".26" fy=".18"><stop stop-color="white" stop-opacity=".93"/><stop offset=".55" stop-color="#d7f6ed" stop-opacity=".2"/><stop offset=".87" stop-color="#9fc9c2" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></radialGradient>
 </defs>
 <g transform="${camera}" stroke-linecap="round" stroke-linejoin="round">
 ${draft?ticks:''}${open?`<path d="M-228 65l441-106M-228-50L213-156M-228 143L213 37" stroke="#32786d" stroke-width=".8" stroke-dasharray="4 6" opacity=".55"/>`:''}
 ${opts.driver?put(6,rect(-56,-25,112,50,6,black,tone,1.3)+rect(-45,-20,90,40,4,metal)+repeat25(5,i=>'<path d="M-34 '+(i*5-10)+'h'+(60-i%2*13)+'" fill="none" stroke="#273e42" stroke-width="1.5"/>')+pin(-49,0,2)+pin(49,0,2)):''}${put(5,shell)}${put(4,rect(-90,-56,180,112,4,metal,tone,.65))}${put(3,board)}${put(2,optic)}
 ${put(1,frame(black,tone,1.6))}${put(0,outer)}
 </g></svg>`;
}
function ringArt25(count=3){
 return `<div class="orbit-lines" aria-hidden="true">${repeat25(count,i=>`<i style="--i:${i}"></i>`)}<em></em></div>`;
}
function globeArt25(){
 return `<span class="jade-art" aria-hidden="true"><span class="jade-shadow"></span><canvas class="jade-planet" width="416" height="416"></canvas><span class="jade-shine"></span></span>`;
}
/* Orthographic projection for small globe previews. Uses the same local land geometry as the 3D instrument. */
let worldPixels25;
function paintPlanet25(canvas,lon=116,lat=23){
 if(!canvas||!canvas.isConnected)return;
 if(!worldPixels25){
  const image=document.createElement('canvas');image.width=2048;image.height=1024;
  const cx=image.getContext('2d',{willReadFrequently:true}),shape=new Path2D(JX_EARTH_LAND);
  cx.fillStyle='#fff';cx.fill(shape);cx.lineWidth=1.3;cx.strokeStyle='#778888';cx.stroke(shape);
  worldPixels25=cx.getImageData(0,0,2048,1024).data;
 }
 const ctx=canvas.getContext('2d'),s=canvas.width,h=s/2,px=ctx.createImageData(s,s),d=px.data;
 const pitch=lat*Math.PI/180,yaw=lon*Math.PI/180,sp=Math.sin(pitch),cp=Math.cos(pitch);
 for(let j=0;j<s;j++)for(let i=0;i<s;i++){
  const x=(i-h+.5)/h,y=(h-j-.5)/h,z2=1-x*x-y*y;
  if(z2<0)continue;
  const z=Math.sqrt(z2),yy=y*cp+z*sp,zz=z*cp-y*sp;
  const a=Math.atan2(x,zz)+yaw,b=Math.asin(Math.max(-1,Math.min(1,yy)));
  const u=(((a/(Math.PI*2)+.5)*2048+2048)|0)%2048,v=Math.min(1023,Math.max(0,(.5-b/Math.PI)*1024|0));
  const k=(v*2048+u)*4,land=worldPixels25[k+3]/255,edge=(worldPixels25[k]!==255&&land>.3)?1:0;
  const light=Math.max(0,-x*.5+y*.6+z*.61),rim=Math.pow(1-z,3.2),grid=(Math.abs(Math.sin(a*12))<.027||Math.abs(Math.sin(b*12))<.026)?.13:0;
  const spec=Math.pow(Math.max(0,-x*.34+y*.62+z*.707),42)*.6;
  const val=(j*s+i)*4,c=light*.93+.07,f=grid+spec+.65*rim+.15*edge;
  d[val]=4+land*(58+60*c)+f*187;
  d[val+1]=40+c*80+land*(65+40*c)+f*203;
  d[val+2]=39+c*68+land*(56+37*c)+f*199;
  d[val+3]=Math.min(255,z*2000);
 }
 ctx.putImageData(px,0,0);
}
function paintPlanets25(root=document){$$('canvas.jade-planet',root).forEach(el=>{if(!el.dataset.drawn){paintPlanet25(el);el.dataset.drawn='yes';}});}
