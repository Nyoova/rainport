'use strict'
// Compare the same approach from three heights. No directional input or
// winch after the cast. The ordinary controls pick the real facade.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const file=process.argv[2]||path.join(__dirname,'../docs/index.html')
function trials(){
 window.requestAnimationFrame=()=>{}
 weather.draw=()=>{}
 const h=player,a=air
 const press=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
 function fresh(){
  clearInput();reset();begin();renderFrame(1/60)
 }
 function entry(height,velocity=23,vy=0){
  fresh()
  flyToggle()
  h.p.y=height;h.vy=vy;h.v.set(0,0,-velocity)
  a.amount=1;a.speed=velocity
  press('KeyG')
  if(!a.anchor)throw Error('No facade at '+height)
 }
 const slope=()=>Math.hypot(h.v.length(),h.vy)
 const round=n=>Math.round(n*100)/100
 const take=()=>[h.p.x,h.p.y,h.p.z,h.v.length(),h.vy,slope(),camera.fov].map(round)
 window.arcs=fps=>{
  const dt=1/fps
  const traces=[]
  for(const high of [8,22,32]){
   entry(high)
   const line=a.anchor.toArray().map(round)
   let low=take(),peak=0,was=false,rush=0,climb=0
   for(let i=1;i<fps*2.4;i++){
    tick(dt)
    const vel=h.v.length()
    if(h.p.y<low[1])low=take()
    if(h.vy<-.5)was=true
    peak=Math.max(peak,vel)
    rush=Math.max(rush,a.glideRush||0)
    if(was&&h.vy>0)climb=Math.max(climb,h.p.y-low[1])
    if(climb>0&&h.vy<=0||!a.swing)break
   }
   traces.push({high,line,low,peak:round(peak),rush:round(rush),climb:round(climb)})
  }
  return traces
 }
 window.dives=fps=>{
  const dt=1/fps,results=[]
  for(const high of [11,20,32]){
   // The same east-west intersection underneath, different amounts
   // of air to spend on a dive. Grab at 8m, then hold the line.
   entry(high,21)
   press('KeyG',false);press('KeyX')
   for(let i=0;h.p.y>8&&i<fps*1.5;i++)tick(dt)
   const dip=take()
   press('KeyX',false);press('KeyG')
   const active=!!a.anchor
   let at=0,peak=0,bottom=Infinity,highFov=0
   for(let i=0;i<fps*1.6;i++){
    tick(dt)
    if(h.v.length()>peak){peak=h.v.length();at=h.p.y}
    bottom=Math.min(bottom,h.p.y)
    highFov=Math.max(highFov,camera.fov)
   }
   results.push({high,dip:dip[1],vy:dip[4],active,peak:round(peak),at:round(at),bottom:round(bottom),fov:round(highFov)})
  }
  return results
 }
 window.controls=fps=>{
  const dt=1/fps
  function wait(t){for(let i=0;i<Math.round(t*fps);i++)tick(dt)}
  fresh()
  press('KeyW');press('Space')
  let first=0;while(!a.anchor&&first<1){tick(dt);first+=dt}
  wait(2.12-first)
  const before=take()
  press('Space',false);press('KeyW',false);tick(dt)
  const after=take()
  const lateral=h.v.x
  press('KeyD');wait(.15);press('KeyD',false)
  const turn=round(h.v.x-lateral)
  wait(.36)
  const apex=take()
  let prior=take(),touch=take(),fall=0
  for(let i=0;i<fps*3&&a.swing;i++){prior=take();tick(dt);touch=take();fall+=dt}
  wait(.25)
  const stop=take()
  entry(16,21)
  press('KeyG',false)
  press('KeyX');wait(.233);press('KeyG');wait(.05);press('KeyX',false);wait(.067)
  const queued=a.anchor!==null
  fresh()
  press('KeyU');press('Digit2');press('KeyJ');press('KeyJ',false)
  wait(1.18);press('KeyJ');press('KeyJ',false);wait(.2)
  const castsResult=casts
  fresh()
  press('KeyU');press('Digit2');press('KeyJ');press('KeyJ',false)
  wait(1.18);press('KeyJ');press('KeyJ',false)
  press('Digit3');wait(.2);press('Digit2');wait(.05)
  const cancelled=casts===1
  entry(12)
  const held=a.anchor
  press('Digit4');press('KeyJ');press('KeyJ',false);wait(.09)
  const tied=a.anchor===held&&a.swing&&h.vy>0
  press('KeyX');wait(.18);press('KeyX',false);wait(.22)
  const manual=a.swing&&!a.anchor
  fresh()
  press('Space');wait(.05);press('Space',false);wait(.165)
  const jump=h.jump&&!a.active
  press('Space');wait(.05)
  const second=!!a.anchor
  return {first:round(first),turn,before,after,apex,prior,touch,stop,queued,castsResult,cancelled,tied,manual,jump,second}
 }
}
async function run(){
 const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 const mark='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(source.split(mark).length,2)
 const html=source.replace(mark,()=> '\n;('+trials.toString()+')()'+mark)
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--use-angle=swiftshader','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const p=await b.newPage({offline:true,viewport:{width:960,height:540}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent(html,{waitUntil:'domcontentloaded'})
  assert.deepEqual(errors,[])
  let reference
  for(const fps of [60,30]){
   const {arcs,c,dives}=await p.evaluate(fps=>({arcs:window.arcs(fps),c:window.controls(fps),dives:window.dives(fps)}),fps)
   console.log(fps,'horizontal peak m/s',arcs.map(a=>a.peak),'dive tests',JSON.stringify(dives))
   if(fps===60)console.log(JSON.stringify(c))
   assert.deepEqual(errors,[])
   // Optional HTML argument runs the same probes on an older build.
   if(!process.argv[2]){
    assert.ok(dives.every(d=>d.active&&d.bottom>=.96&&d.peak<=53&&d.fov<=77))
    assert.ok(dives[2].peak>dives[1].peak&&dives[1].peak>dives[0].peak+6)
    if(reference)assert.ok(dives.every((d,i)=>Math.abs(d.peak-reference[i].peak)<1))
    reference=dives
    assert.ok(c.first<=.15&&c.turn>7&&c.queued&&c.jump&&c.second)
    assert.ok(c.castsResult===2&&c.cancelled&&c.tied&&c.manual)
    assert.ok(c.touch[3]>.75*c.prior[3]&&c.stop[3]<1)
   }
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
