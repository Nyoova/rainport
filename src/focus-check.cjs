'use strict'
// Run with node src/focus-check.cjs after building the standalone page.
// Use real game input and real DOM events. Model the browser's lock decision so
// the same offline run covers permission denial, late grants and external loss.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const file=path.join(__dirname,'../docs/index.html')
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))

function probe(){
 let next,element=null,requests=0,decision='grant'
 window.requestAnimationFrame=fn=>{next=fn}
 weather.draw=()=>{}
 Object.defineProperty(document,'pointerLockElement',{get:()=>element,configurable:true})
 const notify=el=>{
  element=el
  queueMicrotask(()=>document.dispatchEvent(new Event('pointerlockchange')))
 }
 document.exitPointerLock=()=>{if(element)notify(null)}
 canvas.requestPointerLock=()=>{
  requests++
  if(decision==='deny')return Promise.reject(new DOMException('Permission denied by fixture','NotAllowedError'))
  if(decision==='delay')return new Promise(resolve=>{window.grantLater=()=>{notify(canvas);resolve()}})
  notify(canvas)
  return Promise.resolve()
 }
 window.permission=value=>{decision=value}
 window.focusState=n=>{
  for(let i=0;i<n;i++)next(last+1000/60)
  return {mode,look,drive:lens.drive,pitch:lens.inputPitch,active:mouseLook.active,
   pending:!!mouseLook.pending,captured:element===canvas,requests,preference:'wanted' in mouseLook,
   studio:typeof portrait!=='undefined'&&!!portrait.active,cinema:typeof cinema!=='undefined'&&!!cinema,
   target:typeof forced!=='undefined'&&!!forced,air:air.active,casting:player.casting,
   mouseCast:castId==='mouse',casts,keys:keys.size,input:movement.lengthSq(),drag:lens.drag,
   foes:typeof foes==='undefined'?0:foes.length,boom:lens.boom,focus:lens.focus}
 }
}
function build(){
 const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 const marker='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(html.split(marker).length,2,'Check game bootstrap')
 return html.replace('<script>','<script>let seedQA=233;Math.random=()=>((seedQA=Math.imul(1664525,seedQA)+1013904223>>>0)/4294967296);')
  .replace(marker,()=>'\n;('+probe.toString()+')()'+marker)
}
async function exercise(browser,html,open){
 // Use the desktop pointer media query for capture. The explicit touch
 // sequence below covers a second input device without turning off fine input.
 const page=await browser.newPage({viewport:{width:960,height:540},offline:true})
 const kb=page.keyboard,mouse=page.mouse,errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
 // about:blank is the game's ground fixture. The second copy uses its normal
 // world bootstrap. All requests are intercepted, even in an offline context.
 await page.route('**/*',route=>route.request().isNavigationRequest()
  ?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.abort())
 if(open)await page.goto('http://localhost/rainport/?world=open#swing',{waitUntil:'domcontentloaded'})
 else await page.setContent(html,{waitUntil:'domcontentloaded'})
 const step=async(n=0)=>{
  assert.deepEqual(errors,[])
  const s=await page.evaluate(n=>window.focusState(n),n)
  assert.deepEqual(errors,[])
  assert.equal(s.foes,0,'Practice map spawned enemies')
  assert.ok(!s.preference&&!s.studio&&!s.cinema&&!s.target,'Another camera mode is available '+JSON.stringify(s))
  assert.equal(s.active,s.captured,'Capture flag out of sync')
  return s
 }
 const resume=async()=>{
  const box=await page.locator('#resume').boundingBox()
  assert.ok(box,'Missing resume button')
  await mouse.click(box.x+box.width/2,box.y+box.height/2)
 }
 assert.equal(await page.locator('#view,#display,#mouseView,#swap').count(),0)
 const ready=await step()
 assert.ok(!ready.active&&!ready.requests&&ready.mode==='ready')
 assert.equal(ready.air,open,'Wrong starting fixture')
 await mouse.move(362,282);await mouse.down()
 const first=await step(3)
 assert.ok(first.active&&first.requests===1&&!first.pending&&!first.casting&&!first.mouseCast&&!first.casts,'First click should only capture')
 await mouse.up()
 assert.equal((await step()).casts,0)
 await mouse.move(575,250,{steps:5})
 const turned=await step(22)
 assert.ok(angle(first.look,turned.look)>.2,'Hover did not turn the camera')
 assert.ok(angle(turned.look,turned.drive)<.01,'Movement no longer follows the camera')
 for(const key of ['KeyV','KeyC','KeyZ','KeyQ','KeyR','Tab']){
  await kb.press(key)
  const s=await step(6)
  assert.ok(s.active&&s.requests===1&&angle(s.look,turned.look)<.005&&Math.abs(s.pitch-turned.pitch)<.005,'View changed on '+key)
 }
 await mouse.down({button:'middle'});await mouse.up({button:'middle'});await mouse.wheel(0,120)
 const stable=await step(107)
 assert.ok(stable.active&&stable.requests===1&&angle(stable.look,turned.look)<.005,'Unexpected camera recenter or target swap')
 if(!open){
  await mouse.down()
  const charging=await step(10)
  assert.ok(charging.casting&&charging.mouseCast,'Second click should cast')
  await page.evaluate(()=>document.exitPointerLock())
  await mouse.up()
  const lost=await step(6)
  assert.ok(!lost.active&&!lost.mouseCast&&!lost.casting&&!lost.casts&&lost.requests===1,'Unlock leaked a cast or retried on its own')
  assert.equal(lost.mode,'pause','Browser escape should leave the player safe')
  await resume()
  const restored=await step(5)
  assert.ok(restored.active&&restored.requests===2&&!restored.casts,'Click after unlock did not reacquire cleanly')
  await mouse.down();await step(12);await mouse.up()
  const released=await step(36)
  assert.ok(released.casts===1&&!released.casting&&!released.boom&&!released.focus,'Ground cast changed the camera')
 }else{
  await kb.press('KeyW')
  const flying=await step(32)
  assert.ok(flying.air&&flying.mode==='play'&&angle(flying.look,turned.look)<.005,'Flight stole mouse yaw')
 }
 await kb.down('KeyD');await step(2)
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await kb.up('KeyD')
 const paused=await step()
 assert.ok(paused.mode==='pause'&&!paused.active&&!paused.keys&&!paused.input&&!paused.mouseCast,'Blur retained controls')
 await resume()
 const resumed=await step()
 assert.ok(resumed.mode==='play'&&resumed.active&&resumed.requests===paused.requests+1,'Resume did not request capture')
 await kb.press('KeyP')
 await page.evaluate(()=>window.permission('deny'))
 await resume()
 const denied=await step(1)
 assert.ok(!denied.pending&&!denied.active&&denied.requests===resumed.requests+1,'Denied lock did not settle')
 await mouse.move(397,281);await mouse.move(657,285,{steps:7})
 const hovering=await step(16)
 assert.ok(angle(denied.look,hovering.look)>.18&&hovering.requests===denied.requests,'Denied capture required a drag or retried on hover')
 if(!open){
  await kb.press('KeyP');await page.evaluate(()=>window.permission('delay'))
  await resume()
  assert.ok((await step()).pending,'No pending capture to cancel')
  await kb.press('KeyP');await page.evaluate(()=>window.grantLater())
  const late=await step()
  assert.ok(late.mode==='pause'&&!late.active&&!late.pending,'A late grant captured a paused game')
 }else{
  const before=await step()
  await page.evaluate(()=>{
   const c=document.querySelector('#scene')
   // A synthetic touch has no OS pointer ID, so stub only the capture call.
   const capture=c.setPointerCapture
   c.setPointerCapture=()=>{}
   try{
    for(const [type,x] of [['pointerdown',404],['pointermove',490],['pointermove',611],['pointerup',611]])
     c.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:91,pointerType:'touch',clientX:x,clientY:281,buttons:type==='pointerup'?0:1}))
   }finally{c.setPointerCapture=capture}
  })
  const touch=await step(16)
  assert.ok(angle(touch.look,before.look)>.2&&touch.drag==null&&touch.requests===before.requests,'Touch drag interfered with mouse capture')
 }
 await page.close()
 console.log('PASS',open?'open world / touch':'ground / release / late grant','single mouse-follow camera, capture, pause and fallback')
}
// No fixture for the actual desktop lock path. Keep the simulation clock
// deterministic so headless WebGL performance cannot affect the assertions.
async function nativeCapture(browser){
 const page=await browser.newPage({viewport:{width:1024,height:576},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').replace('\nreset()\nrenderFrame(1/60)\n',`
 window.requestAnimationFrame=()=>{}
 weather.draw=()=>{}
 window.readGame=()=>{
  for(let i=0;i<12;i++)tick(1/60)
  return {active:mouseLook.active,mode,look,pitch:lens.inputPitch,casts,count:foes.length}
 }
 reset()
 renderFrame(1/60)
 `)
 await page.route('**/*',route=>route.request().isNavigationRequest()
  ?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.abort())
 await page.goto('http://localhost/rainport/?world=open#swing')
 const state=()=>page.evaluate(()=>window.readGame())
 async function locked(wanted){
  await page.waitForFunction(on=>(document.pointerLockElement===document.querySelector('#scene'))===on,wanted,{polling:40,timeout:4500})
  const s=await state()
  assert.equal(s.active,wanted)
  return s
 }
 await page.mouse.click(510,270)
 const start=await locked(true)
 assert.equal(start.casts,0)
 await page.mouse.move(612,243,{steps:4})
 const rotated=await state()
 assert.ok(angle(start.look,rotated.look)>.08,'Native relative look')
 await page.keyboard.press('KeyC')
 await page.keyboard.press('KeyZ')
 await page.keyboard.down('KeyG')
 const forward=await locked(true)
 await page.keyboard.up('KeyG')
 assert.equal(forward.mode,'play')
 assert.equal(forward.count,0)
 assert.ok(angle(forward.look,rotated.look)<.004)
 await page.keyboard.press('KeyP')
 assert.equal((await locked(false)).mode,'pause')
 await page.locator('#resume').click()
 const after=await locked(true)
 assert.equal(after.mode,'play')
 assert.equal(after.casts,0)
 assert.ok(angle(after.look,forward.look)<.004)
 await page.evaluate(()=>document.exitPointerLock())
 assert.equal((await locked(false)).mode,'pause')
 assert.deepEqual(errors,[])
 console.log('PASS native Edge pointer lock, look, swing and resume')
 await page.close()
}
async function main(){
 const html=build()
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio',
  '--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  if(process.argv.includes('--native'))await nativeCapture(browser)
  else for(const open of [false,true])await exercise(browser,html,open)
 }
 finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
