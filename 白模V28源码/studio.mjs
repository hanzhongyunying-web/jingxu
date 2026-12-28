/* Parametric solids for role-specific inspection equipment, document sets and training scenes. */
import {WebGLRenderer,Scene,OrthographicCamera,Group,DirectionalLight,HemisphereLight,Mesh,MeshStandardMaterial,MeshBasicMaterial,CanvasTexture,SRGBColorSpace,PlaneGeometry,CylinderGeometry,TorusGeometry,Raycaster,Vector2,Vector3,DoubleSide,Color} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function mountStudio(canvas,role,kind,labels,subject){
 const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));
 const scene=new Scene(),cam=new OrthographicCamera(-5,5,3,-3,.1,80);
 const main=new Group(),layers=labels.map((name,i)=>{const g=new Group();main.add(g);g.userData.slot=i;return g});
 scene.add(main,new HemisphereLight('#f7ffff','#adbdbb',2.1));
 function light(col,x,y,z,intensity){const a=new DirectionalLight(col,intensity);a.position.set(x,y,z);scene.add(a)}
 light('#fffef9',-4,5,5,2.05);light('#bdffff',6,2,-4,2.3);light('#dadce1',3,-5,4,.7);
 const ink='#163b39',jade='#0c7261',silver='#adc2c4',paper='#f8fcfa',mint='#89d3bc',body='#1d353b',brass='#bb9958';
 const material=(color,metalness=.12,roughness=.38)=>new MeshStandardMaterial({color,metalness,roughness});
 const add=(idx,geo,mat,x=0,y=0,z=0)=>{const mesh=new Mesh(geo,mat);mesh.position.set(x,y,z);mesh.userData.id=idx;layers[idx].add(mesh);return mesh};
 const rect=(i,w,h,d,x,y,z,c=paper,r=.045,m=.12)=>add(i,new RoundedBoxGeometry(w,h,d,3,Math.min(r,d*.48,h*.48,w*.48)),material(c,m),x,y,z);
 const disc=(i,r,h,x,y,z,c,m=.18)=>{const a=add(i,new CylinderGeometry(r,r,h,48),material(c,m),x,y,z);a.rotation.x=Math.PI/2;return a};
 const rim=(i,r,t,x,y,z,c)=>add(i,new TorusGeometry(r,t,10,64),material(c,.35),x,y,z);
 const face=(i,w,h,x,y,z,paint)=>{
  const texture=document.createElement('canvas');texture.width=768;texture.height=Math.round(768*h/w);
  const c=texture.getContext('2d');c.scale(768/600,768/600);paint(c,600,600*h/w);
  const tex=new CanvasTexture(texture);tex.colorSpace=SRGBColorSpace;tex.anisotropy=4;
  return add(i,new PlaneGeometry(w,h),new MeshBasicMaterial({map:tex,side:DoubleSide,transparent:true,depthWrite:false}),x,y,z)
 };
 const paperLines=(i,width,height,title,n)=>{
  face(i,width,height,0,0,.046,(c,w,h)=>{
   c.fillStyle='#075e53';c.font='bold 29px "Microsoft YaHei",sans-serif';c.fillText(title,42,77);
   c.font='bold 13px sans-serif';c.fillText('J I N G X U    /    T E S T I N G',42,110);
   c.fillRect(42,135,w-84,2);
   for(let k=0;k<n;k++){
    const y=171+k*33;
    if(y>h-42)break;
    c.fillStyle=k%3===0?'#8ea7a4':'#c0d3d0';
    c.fillRect(42,y,(w-128)*(.6+Math.cos(k*2)*.22),8);
    c.strokeStyle='#829c96';c.lineWidth=2;c.strokeRect(w-83,y-5,17,17)
   }
  })
 };
 const variant=['sales-lead','quality-lead','admin-lead','test-lead','finance-lead','audit-lead'].includes(role);
 let spread=[[-1.82,.05,.24],[0,0,0],[1.82,-.05,-.24]],targetY=-.44,pitch=.29,zoom=1;
 if(kind==='test'){
  rect(2,5.18,3.08,1.65,0,.05,-.53,'#53666b',.22,.43);
  rect(2,5.36,3.17,.26,0,.05,-1.32,ink,.1,.27);
  for(let k=0;k<13;k++)rect(2,.04,.1,.83,1.2+.08*k,1.56,-.51,ink,.02);
  rect(1,5.34,3.23,.38,0,.05,.21,'#e4eae8',.18);
  rect(1,3.42,2.54,.19,-.68,.09,.445,body,.08);
  face(0,3.13,2.2,-.68,.09,.58,(c,w,h)=>{
   c.fillStyle='#102928';c.fillRect(0,0,w,h);
   c.strokeStyle='#325052';c.lineWidth=1.3;
   for(let k=0;k<15;k++){c.beginPath();c.moveTo(k*42,0);c.lineTo(k*42,h);c.stroke();c.beginPath();c.moveTo(0,k*42);c.lineTo(w,k*42);c.stroke()}
   for(const [freq,color,offset] of [[4.6,'#4ff1bf',.42],[3.4,'#e4c164',.69]]){
    c.strokeStyle=color;c.lineWidth=3.5;c.beginPath();
    for(let x=0;x<w;x++){let y=h*(offset-Math.sin(x/w*Math.PI*freq)*.14);if(x)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()
   }
   c.fillStyle='#d3f8ee';c.font='600 20px sans-serif';c.fillText(role==='equipment-keeper'?'CALIBRATION':role==='test-lead'?'TEST PLANNING':'EMC    /    SAFETY',24,34);
  });
  for(let k=0;k<2;k++){const x=1.53+.61*k;disc(0,.252,.26,x,.98,.53,body);disc(0,.216,.15,x,.98,.703,silver,.68);rim(0,.243,.018,x,.98,.78,ink);rect(0,.026,.095,.018,x,1.1,.783,jade)}
  for(let k=0;k<9;k++)rect(0,.225,.15,.1,1.38+(k%3)*.39,.36-Math.floor(k/3)*.31,.47,k%5===0?jade:'#adbcbd',.04);
  for(let k=0;k<3;k++){disc(0,.163,.15,1.35+k*.44,-.97,.475,ink);rim(0,.114,.025,1.35+k*.44,-.97,.558,brass)}
  for(const sign of [-1,1])rect(2,.65,.15,1.13,sign*1.86,-1.58,-.5,ink);
  spread=[[-1.48,.24,1.1],[0,0,0],[1.1,0,-.56]];
  targetY=-.47;pitch=.24;zoom=1.17;
 }else if(kind==='qa'){
  rect(2,4.4,.29,2.62,0,-1.17,0,silver,.15,.5);rect(2,4.04,.126,2.3,0,-.99,0,ink);
  for(const s of [-1,1]){rect(2,.22,2.71,.32,1.84*s,.2,-.78,silver,.075,.8);rect(2,.085,2.56,.04,1.85*s,.2,-.611,ink)}
  rect(1,2.5,1.44,1.54,0,-.24,.05,role==='sample-keeper'?'#d5e6e5':'#ebf4f4',.12);
  rect(1,2.58,.25,1.6,0,.49,.05,jade,.085);rect(1,1.86,.63,.034,0,-.23,.83,'#f3f9f7');
  face(1,1.7,.55,0,-.24,.858,c=>{c.fillStyle='#165652';c.font='bold 31px sans-serif';c.fillText('JINGXU    /    SAMPLE',6,42);for(let k=0;k<53;k++)c.fillRect(7+11*k,65,2+(k*17%5),71)});
  rect(0,4.14,.38,.85,0,1.57,-.47,ink,.115);rect(0,3.69,.052,.6,0,1.34,-.46,mint);
  for(let k=0;k<35;k++)rect(0,.012,k%5===0?.18:.09,.012,-1.7+.1*k,1.58,-.037,paper);
  const glass=rect(0,3.48,.021,1.88,0,.86,.17,'#42c5a6');glass.material.transparent=true;glass.material.opacity=.36;
  spread=[[-.16,.68,0],[.9,.11,.88],[-.35,-.27,-.25]];targetY=-.48;pitch=.35;
 }else if(role==='new-hire'||role==='training-specialist'||role==='admin-lead'){
  for(let i=2;i>=0;i--){
   const x=(i-1)*.23,y=(1-i)*.19,z=-i*.32;
   rect(i,3.87,2.8,.15,x,y,z,i===2?ink:i===1?mint:paper,.08);
   if(i===0){
    disc(0,.34,.063,-1.02,.38,.1,jade);rect(0,1.24,.49,.082,-1.02,-.213,.112,jade,.14);
    for(let k=0;k<4;k++)rect(0,1.37-(k%2)*.28,.072,.02,.75,k*-.3+.6,.105,k===0?jade:silver);
    rect(0,3.32,.09,.016,0,-.89,.11,mint);
    face(0,3.25,.33,0,1.045,.086,c=>{c.fillStyle='#035e52';c.font='bold 23px sans-serif';c.fillText(role==='new-hire'?'LEARNING JOURNEY':variant?'TEAM OVERVIEW':'JINGXU    /    TRAINING',0,35)})
   }
  }
 }else{
  const isCash=kind==='money',cert=kind==='cert',folder=role==='admin-buyer'||role==='order-coordinator';
  const w=isCash?4.05:3.38,h=isCash?2.66:4;
  for(let i=2;i>=0;i--){
   rect(i,w,h,.08,0,0,0,i===2?jade:i===1?'#c9e1d9':paper,.045);
   paperLines(i,w,h,i?labels[i]:subject,cert?8:6);
   if(i===0&&cert){
    rim(i,.32,.025,.98,-1.25,.08,jade);rim(i,.248,.012,.98,-1.25,.09,jade);disc(i,.13,.015,.98,-1.25,.098,jade);
   }
   if(i===0&&isCash){
    disc(0,.4,.055,1.14,-.58,.07,brass,.52);rim(0,.34,.018,1.14,-.58,.103,'#ffe2a0');
    face(0,.6,.6,1.14,-.58,.116,(c,w,h)=>{c.font='bold 397px Arial';c.fillStyle='#fff3bc';c.fillText('¥',183,438)})
   }
   if(i===2&&folder)rect(i,w*.52,.45,.075,-.7,h/2,0,jade,.05);
   layers[i].position.z=-.23*i;layers[i].rotation.z=-i*.09
  }
  spread=[[-1.81,.06,.36],[0,0,0],[1.81,-.06,-.38]];
  targetY=-.43;pitch=.22;zoom=1.08;
 }
 const init=layers.map(g=>g.position.clone()),ray=new Raycaster(),ptr=new Vector2();
 let oldW=0,oldH=0;
 function draw(v,lift,flash,selected,az=0,el=0){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(w!==oldW||h!==oldH){renderer.setSize(w,h,false);oldW=w;oldH=h}
  const units=Math.max(4.95*zoom,(6.1+3.2*v)*h/w);cam.left=-units*w/h/2;cam.right=-cam.left;cam.top=units/2;cam.bottom=-units/2;
  main.rotation.set(pitch+el,targetY+.15*lift+az,variant?.015:0,'YXZ');
  main.position.y=.09*lift;
  cam.position.set(0,0,16);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  layers.forEach((g,i)=>{const t=clamp((v-i*.07)/.86),u=t*t*(3-2*t);const a=spread[i];g.position.set(init[i].x+a[0]*u,init[i].y+a[1]*u+(selected===i?.17:0),init[i].z+a[2]*u+(selected===i?.27:0))});
  renderer.render(scene,cam);
 }
 function hit(x,y){const r=canvas.getBoundingClientRect();ptr.set((x-r.x)*2/r.width-1,1-(y-r.y)*2/r.height);ray.setFromCamera(ptr,cam);return ray.intersectObjects(layers,true)[0]?.object.userData.id??-1}
 function at(i){const p=layers[i].getWorldPosition(new Vector3()).project(cam);return [(p.x+1)/2,(1-p.y)/2]}
 function dispose(){scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});renderer.dispose()}
 return {draw,at,hit,dispose};
}
