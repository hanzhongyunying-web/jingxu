/* Offline product walkthrough recorded from the actual, empty standalone file. 
 * Playwright's clock and the Web Animations playhead are stepped together for
 * reproducible full-motion captures even on machines using CPU WebGL. */
const {chromium}=require('./test-driver.cjs');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'V2.8预览'),fps=24;
const source=pathToFileURL(path.join(root,'JX-Platform-Demo-V2.8.html')).href+'?blank=1';
const edge=process.env.JX_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const stills=process.argv.includes('--stills'),probe=process.argv.includes('--probe');
fs.mkdirSync(output,{recursive:true});
const size={width:1440,height:960};
(async()=>{
 const browser=await chromium.launch({executablePath:edge,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let encoder,exit,error=null;
 try{
  const page=await browser.newPage({offline:true,viewport:size,deviceScaleFactor:1});
  page.setDefaultTimeout(4500);
  const bad=[];
  page.on('pageerror',e=>bad.push(e.stack));
  page.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});
  const client=await page.context().newCDPSession(page);
  const t=Date.now();
  await page.clock.install({time:new Date(t)});await page.clock.pauseAt(new Date(t+2000));
  await page.goto(source);
  if(!stills&&!probe){
   encoder=spawn(process.env.JX_FFMPEG||'ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','16','-threads','4','-movflags','+faststart',path.join(root,'经续检测-V2.8交互预览.mp4')],{windowsHide:true,stdio:['pipe','ignore','pipe']});
   encoder.stderr.on('data',d=>console.error(d.toString()));encoder.on('error',e=>error=e);encoder.stdin.on('error',e=>error=e);
   exit=once(encoder,'exit');
  }
  let frame=0,clock=0;
  const update=async advance=>{
   if(advance)await page.clock.fastForward(advance);
   await page.evaluate(()=>{
    // The screenshot and compositor both see the same sampled instant.
    const known=window.__capturePlayheads ||= new WeakMap();
    const now=performance.now();
    for(const a of document.getAnimations()){
     if(!known.has(a)){known.set(a,now);a.pause()}
     const end=a.effect.getComputedTiming().endTime;
     const value=Math.max(0,now-known.get(a));
     if(value>=end&&isFinite(end)){
      if(a.playState!=='finished')try{a.finish()}catch{}
     }else a.currentTime=value;
    }
   });
  };
  const shot=async name=>{
   const {data}=await client.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
   fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
   console.log(name,'·',frame,'frames',Math.round(clock/100)/10+'s');
  };
  const movie=async()=>{
   if(error)throw error;
   const {data}=await client.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,captureBeyondViewport:false});
   if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
  };
  async function hold(ms,name){
   const n=Math.max(1,Math.round(ms/1000*fps));
   const step=encoder?1:3;
   for(let j=0;j<n;j+=step){
    frame+=Math.min(step,n-j);
    const to=Math.round(frame*1000/fps);
    await update(to-clock);clock=to;
    if(encoder)await movie();
    if(bad.length)throw Error(bad.join(', '));
   }
   if(name)await shot(name);
  }
  const tap=async action=>{
   const btn=page.locator('[data-action="'+action+'"]:visible').first();
   await btn.waitFor({state:'visible'});
   await btn.evaluate(el=>{el.focus({preventScroll:true});el.click()});await update(0);
  };
  const resetMouse=async()=>page.mouse.move(12,13);
  const login=async grade=>{
   await tap('roles:'+grade);await hold(400);
   await tap('login:'+grade+':sales-rep');await resetMouse();
  };
  const home=async()=>{await page.goto(source+'#/');await update(0);await hold(320)};
  await update(0);
  await hold(880,'01-精密校准');await hold(1410,'02-经续标志');await hold(1300,'03-版本选择');
  if(!probe){
   await hold(600);await login('a');await hold(1230,'04-A线稿登录');await hold(500);
   await tap('enter:a:sales-rep');await hold(690,'05-A个人工作台');await hold(850);
   await home();await login('b');await hold(3380,'06-B分层拆解');await hold(1050);
   await tap('enter:b:sales-rep');await hold(860);await tap('relay-preview');await hold(390,'07-B单据接力');await hold(1450);
   await home();await tap('roles:c');await hold(980,'08-C部门与岗位');
   await tap('login:c:sales-rep');await hold(1250);await tap('lamp-part:3');await hold(675,'09-C灯板关注点');
   await hold(750);await tap('lamp-part:6');await hold(810);await tap('enter:c:sales-rep');await hold(1850,'10-C个人工作台');
   const r=await page.locator('.desk-object-visual').boundingBox(),cx=r.x+r.width*.48,cy=r.y+r.height*.5;
   await page.mouse.move(cx,cy);await page.mouse.down();
   for(let i=1;i<=14;i++){
    await page.mouse.move(cx-i*7,cy-i*1.8);await hold(42);
   }
   await page.mouse.up();await resetMouse();await hold(910,'11-C项目分层');await hold(700);
   await tap('object-layer:test');await hold(900,'12-C派工路径');await hold(800);
   await page.keyboard.press('Escape');await page.waitForSelector('.jx-stack.is-open',{state:'visible'});await hold(475);
   await page.keyboard.press('Escape');await hold(450);
   await home();await tap('roles:c');await hold(530);
   await tap('login:c:executive');await hold(1700,'13-C驾驶舱登录');
   await tap('enter:c:executive');await hold(1690,'14-C老板驾驶舱');await hold(700);
   const g=await page.locator('#map-globe-canvas').boundingBox(),x=g.x+g.width*.48,y=g.y+g.height*.38;
   await page.mouse.move(x,y);await page.mouse.down();
   for(let i=0;i<17;i++){await page.mouse.move(x+8*i,y+1*i);await hold(42)}
   await page.mouse.up();await resetMouse();await hold(880);
   await tap('map-shape:flat');await hold(1450,'15-C浮雕地图');await hold(780);
   await tap('map-shape:globe');await hold(1400);await tap('board-map-zoom:reset');await hold(1580);
   assert.equal(await page.evaluate(()=>Object.keys(db.records).length),0);
   assert.equal(await page.locator('#market-board.show-globe').count(),1);
  }
  if(encoder){encoder.stdin.end();assert.equal((await exit)[0],0)}
  console.log('Preview checked',frame,clock,JSON.stringify(bad));
 }finally{
  if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.end();
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});

