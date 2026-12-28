import {
 AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry,
 CylinderGeometry, DirectionalLight, DoubleSide, Euler, Float32BufferAttribute, Group, Line,
 LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
 PerspectiveCamera, Quaternion, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry,
 Vector2, Vector3, WebGLRenderer, ShaderMaterial
} from 'three';

const radians=Math.PI/180;
const earthCoordinates={
 dongguan:[113.75,23.02],china:[103,35],eastasia:[139,37],southeast:[104,9],southasia:[78,22],
 europe:[14,49],northamerica:[-100,42],southamerica:[-58,-13],middleeast:[48,28],africa:[20,5],oceania:[143,-25]
};
const geoVector=(lon,lat,r=1)=>new Vector3(Math.cos(lat)*Math.sin(lon)*r,Math.sin(lat)*r,Math.cos(lat)*Math.cos(lon)*r);
const earthPoint=(id,r=1)=>geoVector(...earthCoordinates[id].map(deg=>deg*radians),r);
const ease=t=>t*t*(3-2*t);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const lerp=(a,b,t)=>a+(b-a)*t;
const orientation=(lon,lat)=>new Quaternion().setFromEuler(new Euler(lat*radians,-lon*radians,0,'XYZ'));

function makeRenderer(canvas,loss){
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
 if(loss)canvas.addEventListener('webglcontextlost',loss);
 return renderer;
}
function applyViewport(renderer,camera,canvas){
 const width=Math.max(2,canvas.clientWidth),height=Math.max(2,canvas.clientHeight);
 renderer.setSize(width,height,false);
 if(camera.isPerspectiveCamera)camera.aspect=width/height;
 else{
  const ratio=width/height;
  const vertical=Math.max(1.39,1.4/ratio);
  camera.top=vertical;camera.bottom=-vertical;camera.left=-vertical*ratio;camera.right=vertical*ratio;
 }
 camera.updateProjectionMatrix();
}
function cleanScene(scene,renderer){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 scene.traverse(object=>{
  if(object.geometry)geometries.add(object.geometry);
  for(const mat of [].concat(object.material||[])){
   materials.add(mat);
   if(mat.map)textures.add(mat.map);
   if(mat.uniforms?.surface?.value)textures.add(mat.uniforms.surface.value);
  }
 });
 geometries.forEach(geometry=>geometry.dispose());
 materials.forEach(material=>material.dispose());
 textures.forEach(texture=>texture.dispose());
 renderer.dispose();
}
function earthTexture(){
 const image=document.createElement('canvas');
 image.width=2048;image.height=1024;
 const brush=image.getContext('2d');
 const ocean=brush.createLinearGradient(0,0,0,image.height);
 ocean.addColorStop(0,'#337d74');ocean.addColorStop(.34,'#087666');ocean.addColorStop(.63,'#035648');ocean.addColorStop(1,'#064438');
 brush.fillStyle=ocean;brush.fillRect(0,0,image.width,image.height);
 brush.strokeStyle='#91e2c340';brush.lineWidth=1.55;
 for(let line=0;line<=12;line++){
  const x=line*image.width/12,y=line*image.height/12;
  brush.beginPath();brush.moveTo(x,0);brush.lineTo(x,image.height);brush.moveTo(0,y);brush.lineTo(image.width,y);brush.stroke();
 }
 const land=new Path2D(JX_EARTH_LAND);
 brush.shadowColor='#012f2a';brush.shadowBlur=6;brush.shadowOffsetY=3;
 const shade=brush.createLinearGradient(0,0,0,image.height);
 shade.addColorStop(0,'#bae9da');shade.addColorStop(.31,'#79ceb5');shade.addColorStop(.63,'#49af92');shade.addColorStop(1,'#a0dfc9');
 brush.fillStyle=shade;brush.fill(land);
 brush.shadowBlur=0;brush.shadowOffsetY=0;brush.strokeStyle='#b6efda';brush.lineWidth=1.7;brush.stroke(land);
 brush.save();brush.clip(land);brush.fillStyle='#ecfff43f';
 for(let y=2;y<1024;y+=7){for(let x=3+(y%2)*3;x<2048;x+=7)brush.fillRect(x,y,1.8,1.8)}brush.restore();
 const texture=new CanvasTexture(image);texture.colorSpace=SRGBColorSpace;
 return texture;
}

function earthMesh(){
 const cols=128,rows=64,points=[],flat=[],uv=[],indices=[];
 for(let row=0;row<=rows;row++){
  const lat=(.5-row/rows)*Math.PI;
  for(let col=0;col<=cols;col++){
   const lon=(col/cols-.5)*2*Math.PI;
   points.push(...geoVector(lon,lat).toArray());
   const phi2=lat*lat,phi4=phi2*phi2;
   const east=lon*(.8707-.131979*phi2+phi4*(-.013791+phi4*(.003971*phi2-.001529*phi4)));
   const north=lat*(1.007226+phi2*(.015085+phi4*(-.044475+.028874*phi2-.005916*phi4)));
   flat.push(east*.82,north*.83,0);
   uv.push(col/cols,1-row/rows);
   if(col<cols&&row<rows){
    const a=row*(cols+1)+col,b=a+cols+1;
    indices.push(a,b,a+1,a+1,b,b+1);
   }
  }
 }
 const geometry=new BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new Float32BufferAttribute(points,3));
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geometry.computeVertexNormals();
 const material=new ShaderMaterial({
  side:DoubleSide,uniforms:{surface:{value:earthTexture()},mixFlat:{value:0}},
  vertexShader: 'varying vec2 vUv;varying vec3 vNormal;void main(){vUv=uv;vNormal=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `
  varying vec2 vUv;varying vec3 vNormal;
  uniform sampler2D surface;uniform float mixFlat;
  void main(){
    vec3 n=normalize(vNormal);
    vec3 p=texture2D(surface,vUv).rgb;
    vec3 light=normalize(vec3(-.32,.68,.78));
    float d=max(dot(n,light),0.0);
    float fres=pow(max(0.0,1.0-abs(n.z)),2.7);
    float gleam=pow(max(dot(n,normalize(vec3(-.38,.68,.82))),0.0),26.0);
    float edge=pow(max(dot(n,normalize(vec3(.45,-.82,.27))),0.0),16.0);
    vec3 c=p*(.37+.83*d)+vec3(.002,.013,.011)+fres*vec3(.20,.68,.56);
    c+=gleam*vec3(.23,.29,.26)+edge*vec3(.14,.28,.19);
    c+=.16*pow(max(0.,abs(n.y)*.8+abs(n.x)*.41),18.)*vec3(.59,.96,.87);
    gl_FragColor=vec4(mix(c,p*.73+vec3(.12,.19,.19),mixFlat),1.);
    #include <colorspace_fragment>
  }`
 });

 return {mesh:new Mesh(geometry,material),geometry,points,flat};
}

function mountGlobe(canvas,labels,regions,options){
 const loss=event=>{event.preventDefault();options.loss?.();};
 const renderer=makeRenderer(canvas,loss);
 const scene=new Scene();
 const camera=new OrthographicCamera(-2,2,1.4,-1.4,.1,20);
 camera.position.set(0,0,6);
 const body=new Group();scene.add(body);
 const {mesh,geometry,points,flat}=earthMesh();body.add(mesh);
 const base=orientation(...earthCoordinates[options.focus]||earthCoordinates.dongguan);
 const first=orientation(59,14);
 body.quaternion.copy(options.intro?first:base);
 const rim=new Mesh(new SphereGeometry(1.017,48,24),new MeshBasicMaterial({color:'#65d5bb',transparent:true,opacity:.046,side:DoubleSide,depthWrite:false}));
 const routes=new Group();
 body.add(rim,routes);
 const pins=[];
 const home=earthPoint('dongguan',1.009);
 const homeMesh=new Mesh(new SphereGeometry(.025,18,12),new MeshBasicMaterial({color:'#eaffee'}));
 homeMesh.position.copy(home);routes.add(homeMesh);
 const homeRing=new Mesh(new TorusGeometry(.059,.004,8,32),new MeshBasicMaterial({color:'#f6ffdd',transparent:true,opacity:.88}));
 homeRing.quaternion.setFromUnitVectors(new Vector3(0,0,1),home.clone().normalize());
 homeRing.position.copy(home);routes.add(homeRing);
 for(const region of regions){
  const end=earthPoint(region.id,1);
  const start=home.clone().normalize();
  const distance=start.angleTo(end);
  const axis=new Vector3().crossVectors(start,end).normalize();
  const track=Array.from({length:49},(_,index)=>{
   const t=index/48;
   return start.clone().applyAxisAngle(axis,t*distance).multiplyScalar(1.011+Math.sin(t*Math.PI)*(.05+distance*.12));
  });
  const color=region.severity==='late'?'#c74b48':region.severity==='watch'?'#dc9126':'#159680';
  const line=new Line(new BufferGeometry().setFromPoints(track),new LineBasicMaterial({color,transparent:true,opacity:.87}));
  const light=new Mesh(new SphereGeometry(.012,10,8),new MeshBasicMaterial({color:'#e4ffed'}));
  routes.add(line,light);
  const button=document.createElement('button');
  button.type='button';button.className='globe-pin '+region.severity;
  button.dataset.action='board-market:'+region.id;
  button.textContent=region.name;
  button.title=region.name+' · '+region.label;
  button.setAttribute('aria-label',button.title);
  labels.append(button);
  pins.push({button,position:end.multiplyScalar(1.014),line,light,track});
 }
 const homeLabel=document.createElement('button');homeLabel.type='button';homeLabel.dataset.action='home-globe';homeLabel.title='定位东莞总部';
 homeLabel.className='globe-home';
 homeLabel.innerHTML=(options.brand||'')+'<span>东莞总部</span>';
 labels.append(homeLabel);
 let frame=0,disposed=false,started=performance.now(),intro=options.intro;
 let flightStart=started,rotation=null,drag=null,targetZoom=1,velocity=null,morph=null,previousTime=started;
 if(!intro&&Array.isArray(options.view?.quaternion)&&options.view.quaternion.length===4){
  body.quaternion.fromArray(options.view.quaternion).normalize();
  targetZoom=clamp(Number(options.view.zoom)||1,.8,2.2);
  camera.zoom=targetZoom;camera.updateProjectionMatrix();
 }
 const positions=geometry.getAttribute('position');
 let lastMix=-1;
 const render=now=>{
  if(disposed)return;
  const elapsed=now-started;
  const dt=clamp(now-previousTime,1,50);previousTime=now;
  let mix=0;
  if(morph){
   const t=clamp((now-morph.at)/morph.duration,0,1);
   const phase=lerp(morph.start,morph.fold?0:1,t);
   morph.phase=phase;
   mix=ease(clamp((phase-.23)/.77,0,1));
   body.quaternion.copy(morph.from).slerp(new Quaternion(),ease(clamp(phase/.45,0,1)));
   const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
   camera.zoom=lerp(morph.zoom,Math.min(.92,Math.max(1.39,1.4/aspect)*aspect/2.36),mix);
   camera.updateProjectionMatrix();
   routes.visible=mix<.08;rim.visible=mix<.07;
   if(t>=1){
    const done=morph.done;const folded=morph.fold;morph=null;
    done?.();if(disposed||!folded)return;
   }
  }else if(intro){
   const turn=ease(clamp(elapsed/1420,0,1));
   body.quaternion.copy(first).slerp(base,turn);
   camera.zoom=lerp(.82,1,turn);camera.updateProjectionMatrix();
   routes.visible=elapsed>=880;rim.visible=true;
   if(elapsed>=1460){intro=false;options.interact?.()}
  }else{
   routes.visible=true;rim.visible=true;
   if(velocity&&!drag&&!rotation){
    const decay=Math.exp(-dt/165);
    body.quaternion.premultiply(new Quaternion().setFromEuler(new Euler(velocity.y*dt,velocity.x*dt,0,'XYZ')));
    velocity.x*=decay;velocity.y*=decay;
    if(Math.abs(velocity.x)+Math.abs(velocity.y)<.000025)velocity=null;
   }
   if(rotation){
    const t=options.motion?ease(clamp((now-rotation.at)/610,0,1)):1;
    body.quaternion.copy(rotation.from).slerp(rotation.to,t);
    if(t===1)rotation=null;
   }
   if(Math.abs(camera.zoom-targetZoom)>.001){camera.zoom=options.motion?lerp(camera.zoom,targetZoom,.16):targetZoom;camera.updateProjectionMatrix();}
  }
  if(mix!==lastMix){
   mesh.material.uniforms.mixFlat.value=mix;

   for(let i=0;i<positions.array.length;i++)positions.array[i]=lerp(points[i],flat[i],mix);
   positions.needsUpdate=true;lastMix=mix;
  }
  renderer.render(scene,camera);
  const screen=(point,node)=>{
   const p=point.clone().applyQuaternion(body.quaternion);
   const visible=p.z>.12&&mix<.23&&routes.visible;
   node.hidden=!visible;
   if(visible){
    p.project(camera);node.style.left=(p.x*.5+.5)*100+'%';node.style.top=(-p.y*.5+.5)*100+'%';
   }
  };
  screen(home,homeLabel);
  pins.forEach((pin,i)=>{
   const time=(now-(intro?started+880:flightStart)-i*115)/1050;
   const progress=options.motion?clamp(time,0,1):1;
   pin.line.geometry.setDrawRange(0,Math.ceil(49*progress));
   pin.light.visible=progress>0&&progress<1;
   pin.light.position.copy(pin.track[Math.floor(progress*48)]);
   screen(pin.position,pin.button);
  });
  if(intro||morph||rotation||velocity||Math.abs(camera.zoom-targetZoom)>.001||options.motion&&now-flightStart<1800+pins.length*115)schedule();
 };
 function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(now=>{frame=0;render(now);});}
 function interrupt(){
  velocity=null;morph=null;
  if(!intro)return;
  intro=false;lastMix=-1;flightStart=performance.now();
  options.interact?.();
 }
 const resize=new ResizeObserver(()=>{applyViewport(renderer,camera,canvas);schedule();});resize.observe(canvas);
 applyViewport(renderer,camera,canvas);
 canvas.onpointerdown=event=>{
  if(event.button!==0||morph)return;
  interrupt();rotation=null;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,at:performance.now()};
  canvas.setPointerCapture(event.pointerId);schedule();
 };
 canvas.onpointermove=event=>{
  if(!drag||event.pointerId!==drag.id)return;
  const deltaX=(event.clientX-drag.x)*.007,deltaY=(event.clientY-drag.y)*.007;
  body.quaternion.premultiply(new Quaternion().setFromEuler(new Euler(deltaY,deltaX,0,'XYZ')));
  const stamp=performance.now(),delta=clamp(stamp-drag.at,8,60);
  if(options.motion)velocity={x:clamp(deltaX/delta,-.005,.005),y:clamp(deltaY/delta,-.005,.005)};
  drag.x=event.clientX;drag.y=event.clientY;drag.at=stamp;schedule();
 };
 canvas.onlostpointercapture=()=>{if(drag&&performance.now()-drag.at>110)velocity=null;drag=null;schedule();};
 canvas.ondblclick=event=>{
  if(morph)return;
  const rect=canvas.getBoundingClientRect(),v=new Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  const ray=new Raycaster();ray.setFromCamera(v,camera);
  const hit=ray.intersectObject(mesh)[0];if(!hit)return;
  interrupt();
  const target=new Quaternion().setFromUnitVectors(hit.point.clone().normalize(),new Vector3(0,0,1)).multiply(body.quaternion);
  rotation={from:body.quaternion.clone(),to:target,at:performance.now()};targetZoom=1.4;schedule();
 };
 canvas.onwheel=event=>{if(!options.embedded&&!event.ctrlKey){event.preventDefault();event.stopPropagation();api.zoom(event.deltaY<0?'in':'out')}};
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key))return;e.preventDefault();
  if(morph){if(['Home','+','-'].includes(e.key))options.onZoom?.(e.key==='Home'?'reset':e.key==='+'?'in':'out');return}
  if(['+','-','Home'].includes(e.key)){api.zoom(e.key==='Home'?'reset':e.key==='+'?'in':'out');return}
  interrupt();rotation=null;const v=e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0,h=e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0;
  body.quaternion.premultiply(new Quaternion().setFromEuler(new Euler(v,h,0,'XYZ')));schedule();
 };
 const api={
  view(){return {quaternion:(morph?.from||body.quaternion).toArray(),zoom:targetZoom};},
  morph(fold,done){
   const prior=morph;
   const start=prior?.phase??(fold?1:0),distance=Math.abs(start-(fold?0:1));
   const from=prior?.from||body.quaternion.clone(),zoom=prior?.zoom??targetZoom;
   interrupt();rotation=null;
   morph={fold,at:performance.now(),duration:Math.max(45,distance*1220),start,phase:start,from,zoom,done};
   if(!options.motion){morph=null;done?.();return}
   schedule();
  },
  focus(id,zoomTo=1.3){
   if(!earthCoordinates[id]||morph)return;
   interrupt();
   rotation={from:body.quaternion.clone(),to:orientation(...earthCoordinates[id]),at:performance.now()};
   targetZoom=zoomTo;schedule();
  },
  zoom(action){
   if(morph){options.onZoom?.(action);return}
   interrupt();
   targetZoom=action==='reset'?1:clamp(targetZoom*(action==='in'?1.2:1/1.2),.8,2.2);
   if(action==='reset')rotation={from:body.quaternion.clone(),to:base.clone(),at:performance.now()};
   schedule();
  },
  dispose(){
   disposed=true;cancelAnimationFrame(frame);resize.disconnect();labels.replaceChildren();
   canvas.onwheel=canvas.ondblclick=canvas.onkeydown=canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
   canvas.removeEventListener('webglcontextlost',loss);
   cleanScene(scene,renderer);
  }
 };
 schedule();return api;
}

const standard=(color,opacity=1)=>new MeshStandardMaterial({color,metalness:.25,roughness:.38,transparent:opacity<1,opacity});
function shape(group,geometry,color,position,action,opacity){
 const item=new Mesh(geometry,standard(color,opacity));
 item.position.set(...position);
 if(action)item.userData.action=action;
 group.add(item);return item;
}
const box=(group,x,y,z,color,pos,action)=>shape(group,new BoxGeometry(x,y,z),color,pos,action);
function wire(group,points,color='#59a893'){
 group.add(new Line(new BufferGeometry().setFromPoints(points.map(p=>new Vector3(...p))),new LineBasicMaterial({color})));
}
function departmentModel(group,dept,accent){
 const silver='#d5e5e5',dark='#1c434b',mint='#85c6ae';
 box(group,3.65,.13,2.16,silver,[0,-.77,0]);
 if(dept==='business'){
  [1.02,.74,.48].forEach((size,i)=>{
   const funnel=shape(group,new CylinderGeometry(size,size*.67,.34,48,1,true),i===1?mint:accent,[0,.54-i*.47,0],'dept-bucket:'+i,.83);
   const rim=shape(group,new TorusGeometry(size,.023,10,48),silver,[0,funnel.position.y+.17,0]);
   rim.rotation.x=Math.PI/2;
  });
  return;
 }
 if(dept==='testing'){
  box(group,2.72,1.12,.8,accent,[0,-.14,0],'dept-related:equipment');
  box(group,1.72,.78,.055,dark,[-.29,-.13,.426],'dept-related:jobs');
  wire(group,Array.from({length:65},(_,i)=>[-1.01+i*.023,-.12+Math.sin(i*.3)*.21*Math.exp(-i/57),.467]),'#60f0c2');
  [1,.79].forEach((x,i)=>{const dial=shape(group,new CylinderGeometry(.12,.12,.12,24),silver,[x,-.23+i*.31,.47],'dept-bucket:'+i);dial.rotation.x=Math.PI/2;});
  return;
 }
 if(dept==='certification'){
  [0,1,2].forEach(i=>{
   const y=-.37+i*.35;
   box(group,2.16,.08,1.27,i===2?'#f7faff':mint,[(i-1)*.14,y,0],'dept-bucket:'+i);
   const badge=shape(group,new CylinderGeometry(.23,.23,.04,32),accent,[.54+(i-1)*.14,y+.06,.34],'dept-bucket:'+i);
   badge.rotation.y=i*.4;
   [.16,-.09,-.34].forEach(z=>box(group,.91,.015,.037,accent,[-.35+(i-1)*.14,y+.052,z]));
  });
  return;
 }
 if(dept==='assurance'){
  box(group,2.45,.16,1.52,accent,[0,-.52,0],'dept-related:samples');
  shape(group,new CylinderGeometry(.41,.58,.26,6),silver,[0,-.28,0],'dept-related:samples');
  [-.93,.93].forEach(x=>box(group,.11,1.12,.16,dark,[x,-.02,-.42],'dept-related:quality'));
  box(group,1.98,.12,.16,accent,[0,.5,-.42],'dept-related:quality');
  const scan=shape(group,new BoxGeometry(1.83,.025,1.22),'#62d3a7',[0,-.09,0],'dept-related:quality',.56);
  scan.userData.scan=true;return;
 }
 if(dept==='accounting'){
  [-.98,0,.98].forEach((x,i)=>{
   const sizes=[.62,1.01,.43];
   box(group,.56,sizes[i],.58,[accent,mint,silver][i],[x,-.65+sizes[i]/2,0],i===0?'dept-related:receivables':i===1?'dept-bucket:0':'dept-related:costs');
  });
  [0,1].forEach(i=>wire(group,Array.from({length:25},(_,j)=>[(i-1)*.98+j*.98/24,Math.sin(j*Math.PI/24)*.35+.52,0]),'#2a996f'));
  return;
 }
 const levels=[[0,.66,0],[-.93,.16,0],[0,.16,0],[.93,.16,0],[-1.16,-.38,0],[-.57,-.38,0],[.57,-.38,0],[1.16,-.38,0]];
 levels.forEach((pos,i)=>{
  box(group,i===0?.7:.47,.22,.45,i===0?accent:i<4?mint:silver,pos,i<4?'dept-related:staff':'dept-related:progress');
  if(i>0){const above=levels[i<4?0:i<6?1:3];wire(group,[[above[0],above[1]-.1,0],[above[0],(above[1]+pos[1])/2,0],[pos[0],(above[1]+pos[1])/2,0],[pos[0],pos[1]+.1,0]],accent);}
 });
}
function mountDepartment(canvas,dept,accent,reduced,preview=false){
 const renderer=safeRenderer(canvas);
 if(!renderer)return fallbackDepartment(canvas,preview);
 const scene=new Scene(), group=new Group(),camera=new PerspectiveCamera(36,1,.1,30);
 scene.add(group,new AmbientLight('#e9f9ff',1.65));
 const sun=new DirectionalLight('#ffffff',2.35);sun.position.set(-2,4,3);scene.add(sun);
 camera.position.set(3.2,2.65,4.9);camera.lookAt(0,0,0);
 departmentModel(group,dept,accent);
 const scan=group.children.find(obj=>obj.userData.scan);
 let frame=0,disposed=false,drag=null;
 const started=performance.now();
 const draw=now=>{
  if(disposed)return;
  const time=(now-started)/1000;
  if(!drag&&!reduced&&time<4)group.rotation.y=-.32*(1-ease(clamp(time/3,0,1)));
  if(scan&&!reduced)scan.position.y=-.23+.28*Math.sin(Math.min(time,4)*2);
  renderer.render(scene,camera);
  if(!reduced&&time<4)frame=requestAnimationFrame(draw);
 };
 const observer=new ResizeObserver(()=>{applyViewport(renderer,camera,canvas);renderer.render(scene,camera);});observer.observe(canvas);
 const watches=new MutationObserver(()=>{if(!canvas.isConnected)dispose();});watches.observe(document.body,{childList:true,subtree:true});
 const loss=event=>{event.preventDefault();fallbackDepartment(canvas,preview);dispose();};
 canvas.addEventListener('webglcontextlost',loss);
 function dispose(){
  if(disposed)return;
  disposed=true;observer.disconnect();watches.disconnect();cancelAnimationFrame(frame);
  canvas.removeEventListener('webglcontextlost',loss);cleanScene(scene,renderer);
 }
 canvas.onpointerdown=event=>{if(event.button!==0)return;drag={id:event.pointerId,x:event.clientX,origin:event.clientX};canvas.setPointerCapture(event.pointerId);};
 canvas.onpointermove=event=>{
  if(!drag||event.pointerId!==drag.id)return;
  group.rotation.y+=(event.clientX-drag.x)*.014;drag.x=event.clientX;renderer.render(scene,camera);
 };
 canvas.onpointerup=event=>{
  if(!drag)return;
  const moved=Math.abs(event.clientX-drag.origin);drag=null;
  if(moved>5)return;
  const rect=canvas.getBoundingClientRect();
  const ray=new Raycaster();
  ray.setFromCamera(new Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
  const hit=ray.intersectObjects(group.children).find(hit=>hit.object.userData.action);
  if(preview){document.querySelector('#department-screen [data-action="dept-object"]')?.click();return;}
  if(hit){const action=hit.object.userData.action;document.querySelector('#dialog [data-action="'+action+'"]')?.click();}
 };
 canvas.onlostpointercapture=()=>{drag=null;};
 applyViewport(renderer,camera,canvas);
 canvas.parentElement.classList.add('has-3d');frame=requestAnimationFrame(draw);
 return {dispose};
}
function safeRenderer(canvas){try{return makeRenderer(canvas);}catch{return null;}}
function fallbackDepartment(canvas,preview){canvas.parentElement.classList.add('no-3d');if(!preview)showToast('此设备使用轻量图示');return null;}
export {mountGlobe,mountDepartment};
export {buildModel as mountLamp} from './floodlight.mjs';
export {mountStudio} from './studio.mjs';
