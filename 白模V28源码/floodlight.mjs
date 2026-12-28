import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const smooth=v=>{const a=Math.max(0,Math.min(1,v));return a*a*(3-2*a)};
export function buildModel(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1.25))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,4,-4,.1,90),root=new T.Group(),ray=new T.Raycaster(),ptr=new T.Vector2()
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pm.fromScene(room,.04).texture;pm.dispose();room.dispose();scene.environmentIntensity=.79
 scene.add(root)
 const groups=Array.from({length:7},(_,i)=>{const g=new T.Group();g.userData.id=i;root.add(g);return g})
 function light(x,y,z,col,n){const l=new T.DirectionalLight(col,n);l.position.set(x,y,z);scene.add(l)}
 light(-4,7,4,0xfff8ed,2.05);light(4,3,-3,0x9ddfff,2.6);light(1,-3,3,0xc8e0ff,.56)
 const mat=(c,m=.1,r=.4,extra={})=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...extra})
 const cast=mat(0x252c33,.72,.42),mid=mat(0x47515b,.77,.37),black=mat(0x0b1016,.32,.44),rubber=mat(0x191e23,.06,.72),metal=mat(0xa4acb5,.89,.26),chrome=mat(0xe5eff6,.86,.19),white=mat(0xe9ebdd,.15,.33),yellow=mat(0xffa600,.11,.34,{emissive:0xffb20d,emissiveIntensity:.07})
 const glass=mat(0x9ae3f7,.35,.1,{opacity:.18,transparent:true,depthWrite:false,side:T.DoubleSide}),optic=mat(0xd8faff,.36,.13,{opacity:.17,transparent:true,depthWrite:false,side:T.DoubleSide}),rim=mat(0xb6d2dd,.78,.18),clear=mat(0xe1f7ff,.26,.13,{opacity:.15,transparent:true,depthWrite:false})
 const rect=(w,h,r)=>{let x=w/2,y=h/2,sh=new T.Shape();sh.moveTo(-x+r,-y);sh.lineTo(x-r,-y);sh.quadraticCurveTo(x,-y,x,-y+r);sh.lineTo(x,y-r);sh.quadraticCurveTo(x,y,x-r,y);sh.lineTo(-x+r,y);sh.quadraticCurveTo(-x,y,-x,y-r);sh.lineTo(-x,-y+r);sh.quadraticCurveTo(-x,-y,-x+r,-y);return sh}
 function add(i,geom,m,x,y,z){let o=new T.Mesh(geom,m);o.position.set(x,y,z);groups[i].add(o);return o}
 function box(i,w,h,d,x,y,z,m,r=0){return add(i,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
 function plate(i,w,h,d,z,m,r=.1,hole=0,x=0,y=0){const sh=rect(w,h,r);if(hole)sh.holes.push(rect(w-hole*2,h-hole*2,Math.max(.038,r-hole*.36)));const g=new T.ExtrudeGeometry(sh,{depth:d,bevelSegments:2,steps:1,bevelSize:.009,bevelThickness:.009,curveSegments:6});return add(i,g,m,x,y,z-d*.5)}
 function cyl(i,r,d,x,y,z,m,ax=0,n=32){const t=add(i,new T.CylinderGeometry(r,r,d,n),m,x,y,z);if(!ax)t.rotation.x=Math.PI/2;else t.rotation.z=Math.PI/2;return t}
 function screw(i,x,y,z,r=.056){cyl(i,r*1.3,.012,x,y,z,black);cyl(i,r,.026,x,y,z+.015,chrome,0,12);box(i,r*1.4,.014,.007,x,y,z+.03,black);box(i,.014,r*1.4,.007,x,y,z+.031,black)}
 plate(5,4.32,2.98,.32,-.1,cast,.24);plate(5,4.42,3.06,.12,.087,mid,.245);plate(5,4.4,3.04,.1,.153,cast,.238,.18);plate(5,4.09,2.75,.04,.113,black,.145);plate(5,3.96,2.6,.038,.14,metal,.13)
 for(let i=-10;i<=10;i++){const x=i*.197;box(5,.085,2.78,.52,x,0,-.45,cast,.035);box(5,.025,2.68,.016,x+.017,0,-.715,mid,.006)}
 for(let s of [-1,1]){
 box(5,.093,2.55,.5,s*2.37,-1.17,-.25,cast,.04)
 for(const [offset,r,d,m] of [[2.2,.22,.32,black],[2.31,.174,.18,metal],[2.427,.194,.06,mid],[2.484,.133,.098,chrome],[2.539,.074,.018,black]])cyl(5,r,d,s*offset,0,-.25,m,1,offset===2.484?6:32)
 }
 box(5,4.8,.105,.5,0,-2.415,-.25,cast,.05);for(const x of [-1.4,0,1.4])box(5,.54,.012,.15,x,-2.355,-.25,black,.025)
 plate(4,3.91,2.55,.04,.205,mat(0x95a8b8,.32,.49),.115)
 plate(3,3.94,2.61,.056,.28,metal,.12);plate(3,3.93,2.6,.011,.318,white,.113)
 const gold=mat(0xbca66c,.54,.42),hldr=mat(0xd4d4ca,.4,.32),reflect=mat(0xbacbd4,.82,.18)
 for(let s of [-1,1])for(let t of [-1,1]){screw(3,s*1.839,t*1.177,.329,.049);screw(5,s*2.05,t*1.364,.214,.064)}
 for(let j=0;j<5;j++){let y=(j-2)*.458;box(3,3.56,.009,.005,0,y,.335,gold)
 for(let k=0;k<8;k++){
 const x=(k-3.5)*.455
 box(3,.259,.243,.034,x,y,.345,hldr,.016);box(3,.232,.208,.038,x,y,.365,white,.012);box(3,.177,.163,.015,x,y,.39,yellow,.009)
 const ring=add(2,new T.TorusGeometry(.193,.011,6,28),reflect,x,y,.527)
 const eye=add(2,new T.SphereGeometry(.18,20,10,0,Math.PI*2,0,Math.PI/2),optic,x,y,.512);eye.rotation.x=Math.PI/2;eye.scale.y=.68
 add(2,new T.TorusGeometry(.115,.009,6,24),clear,x,y,.582)
 }}
 plate(2,3.973,2.65,.048,.464,glass,.13);plate(2,3.99,2.67,.055,.47,rim,.13,.024)
 plate(1,4.305,2.938,.078,.651,rubber,.207,.145);plate(1,4.213,2.853,.023,.691,black,.17,.027)
 plate(0,4.337,2.983,.066,.756,clear,.216);plate(0,4.363,3.001,.078,.758,rim,.212,.02)
 const gloss=new T.Shape()
 gloss.moveTo(-1.80,-1.20);gloss.lineTo(-.92,-1.20);gloss.lineTo(1.33,1.26);gloss.lineTo(.45,1.26);gloss.closePath()
 add(0,new T.ShapeGeometry(gloss),new T.MeshBasicMaterial({color:0xf3ffff,opacity:.24,transparent:true,depthWrite:false}),0,0,.813)
 plate(0,4.312,2.957,.021,.806,cast,.2,.171)
 for(let s of [-1,1])for(let t of [-1,1])screw(0,s*2.013,t*1.337,.839,.058)
 plate(6,2.72,1.38,.455,-.95,cast,.14);plate(6,2.8,1.48,.065,-.726,mid,.13);plate(6,2.08,1.04,.018,-.675,metal,.08)
 for(let i=0;i<7;i++)box(6,i===0?1.25:1.78-(i%3)*.19,i===0?.08:.024,.009,-.09,(3-i)*.104,-.654,cast)
 for(let s of [-1,1]){for(let t of [-1,1])screw(6,s*1.22,t*.564,-.68);cyl(6,.155,.25,s*1.44,0,-.947,rubber,1,8);cyl(6,.11,.24,s*1.6,0,-.947,mid,1)}
 for(let [i,g] of groups.entries()){
 const sets=new Map()
 for(const o of [...g.children]){o.updateMatrix();let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;geo.applyMatrix4(o.matrix);if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(geo);g.remove(o)}
 for(const [m,arr]of sets){let geo=mergeGeometries(arr);const mesh=add(i,geo,m,0,0,0);mesh.userData.id=i;if(m.transparent)mesh.renderOrder=i===0?5:2}
 }
 let prevW=0,prevH=0,lastAngle=0
 function draw(v,lift,flash,selected,azimuth=0,elevation=0){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 if(w!==prevW||h!==prevH){renderer.setSize(w,h,false);prevW=w;prevH=h}
 const spread=[6.5,4.72,3.55,2.24,1.15,0,-2.02],t=smooth(v)
 groups.forEach((g,i)=>{const q=smooth((v-[0,.055,.108,.16,.21,0,.18][i])/.79);g.position.z=spread[i]*q+(i===selected?(i===6?-.13:.12):0);g.position.y=i===6?.43*q:0})
 const yaw=.564+lift*.21+azimuth,el=Math.max(-.9,Math.min(1.18,.29+lift*.055+elevation)),scale=Math.max((5.93+5.88*t)*h/w,5.64+1.73*t)
 const ctr=new T.Vector3(0,-.32+.36*t-.12*lift,1.88*t-.12)
 cam.position.set(Math.sin(yaw)*20,Math.tan(el)*20,Math.cos(yaw)*20).add(ctr);cam.lookAt(ctr)
 cam.left=-scale*w/h/2;cam.right=-cam.left;cam.top=scale/2;cam.bottom=-scale/2;cam.updateProjectionMatrix()
 yellow.emissiveIntensity=.11+flash*3.7;yellow.emissive.set(flash>.1?0xfff5d1:0xffb90c)
 renderer.render(scene,cam)
 }
 function hit(x,y){const r=canvas.getBoundingClientRect();ptr.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);ray.setFromCamera(ptr,cam);let hits=ray.intersectObjects(groups,true);return hits[0]?.object.userData.id??-1}
 function at(i){let p=new T.Vector3([-.6,-1.93,0,.8,-.6,1.58,1.1][i],[1.37,1.05,1.18,1.05,1.03,1.2,.46][i],[.78,.66,.5,.34,.2,.17,-.68][i]);p.add(groups[i].position).project(cam);return [(p.x+1)/2,(1-p.y)/2]}
 function dispose(){
 const geometries=new Set(),materials=new Set();
 scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material)});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.environment?.dispose();renderer.dispose();
 }
 return {draw,hit,at,dispose}
}
