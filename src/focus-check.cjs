'use strict'
// node src/focus-check.cjs after rebuilding the standalone game.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const file=path.join(__dirname,'../docs/index.html')

// Run the real controls and simulation on a private copy. Keep the clock
// stopped between inputs so a stale cast destination cannot hide in a tick.
function probe(){
 let next
 window.requestAnimationFrame=fn=>{next=fn}
 weather.draw=()=>{}
 window.focusState=n=>{
  for(let i=0;i<n;i++)next(last+1000/60)
  const h=player
  return {mode,look,yaw:h.yaw,view:camera.rotation.y,drive:lens.drive,
   follow:mouseLook.wanted,captured:mouseLook.active,studio:portrait.active,
   pos:[h.p.x,h.p.z],velocity:Math.hypot(h.v.x,h.v.z),heading:Math.atan2(-h.v.x,-h.v.z),
   keys:keys.size,input:movement.lengthSq(),drag:lens.drag,boom:lens.boom,focus:lens.focus,
   target:foes.indexOf(forced),point:forced&&[clamp(forced.p.x,-18,18),clamp(forced.p.z,-31,19)],
   casting:h.casting,casts,impact:storm&&[storm.p.x,storm.p.z],stacks:h.stacks,dash:h.dash}
 }
}
function build(){
 const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 const marker='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(html.split(marker).length,2,'Check game bootstrap')
 return html.replace('<script>','<script>let seedQA=233;Math.random=()=>((seedQA=Math.imul(1664525,seedQA)+1013904223>>>0)/4294967296);')
  .replace(marker,()=>'\n;('+probe.toString()+')()'+marker)
}
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio',
  '--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},offline:true})
  const kb=page.keyboard,mouse=page.mouse,right={button:'right'},errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  await page.setContent(build(),{waitUntil:'domcontentloaded'})
  async function step(n=0){
   const s=await page.evaluate(n=>window.focusState(n),n)
   assert.deepEqual(errors,[])
   return s
  }
  async function reset(){
   await kb.press('Escape');await kb.press('KeyR')
   const s=await step(6)
   assert.ok(s.mode==='play'&&s.target<0&&!s.casts&&!s.casting,'Bad restart')
   return s
  }
  const supported=await page.evaluate(()=>!!document.querySelector('#scene').requestPointerLock)
  const waitCapture=on=>page.waitForFunction(on=>
   (document.pointerLockElement===document.querySelector('#scene'))===on&&window.focusState(0).captured===on,
   on,{polling:20,timeout:3000})
  if(supported){
   const armed=await step()
   assert.ok(armed.follow&&!armed.captured&&armed.mode==='ready','Follow should wait for a canvas click')
   await mouse.move(350,290);await mouse.down();await waitCapture(true)
   const entry=await step(10)
   assert.ok(entry.casting&&!entry.casts,'First click was consumed by capture')
   await mouse.up()
   const thrown=await step()
   assert.ok(thrown.casts===1&&!thrown.casting&&thrown.captured,'Click did not release exactly once')
   await mouse.move(605,287,{steps:4})
   assert.ok(angle(thrown.look,(await step(10)).look)>.12,'Default follow required dragging')
   await kb.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await waitCapture(false);await kb.up('KeyD')
   const blur=await step()
   assert.ok(blur.mode==='pause'&&blur.follow&&!blur.keys&&!blur.input,'Blur retained input or disabled follow')
   await kb.press('KeyP');await reset()
   await kb.press('KeyV');await mouse.click(492,266)
   const gallery=await step()
   assert.ok(gallery.studio&&!gallery.captured&&!gallery.casts,'Studio captured a game click')
   await kb.press('KeyV');await mouse.down(right);await waitCapture(true);await mouse.up(right)
   const evade=await step()
   assert.ok(evade.stacks===1&&evade.dash>0&&!evade.drag,'First right click did not dodge')
   await kb.press('KeyZ');await waitCapture(false)
   assert.equal((await step()).follow,false,'Z did not select free drag')
   console.log('PASS default mouse follow, first cast/dodge, blur and studio')
  }
  await kb.press('KeyW')
  const base=await reset()
  await mouse.move(230,290);await mouse.down(right);await mouse.move(643,268,{steps:8});await mouse.up(right)
  const free=await step(30),still=await step(192)
  assert.ok(!free.captured&&!free.follow,'Manual drag recaptured the mouse')
  assert.ok(angle(free.look,base.look)>.75&&free.stacks===2,'Drag failed or spent a dodge')
  assert.ok(angle(free.look,still.look)<.08&&angle(free.view,still.view)<.12,'Idle camera snapped to enemy')
  await kb.down('KeyA');const run=await step(39);await kb.up('KeyA')
  assert.ok(run.velocity>2&&distance(still.pos,run.pos)>1.1&&angle(run.heading,run.yaw)<.22,'Free movement strafed')
  assert.ok(angle(run.heading,still.drive+Math.PI/2)<.28,'A did not run camera-left')
  console.log('PASS free orbit, no 3-second recenter, camera-relative movement')

  await reset();await kb.press('KeyQ')
  const hard=await step(12)
  assert.ok(hard.target>=0,'No explicit lock')
  await mouse.wheel(0,120)
  await page.waitForFunction(id=>window.focusState(0).target!==id,hard.target,{polling:20,timeout:2000})
  const wheel=await step(6)
  assert.ok(wheel.target>=0&&wheel.target!==hard.target,'Wheel failed to switch target')
  await kb.press('KeyQ')
  assert.equal((await step(3)).target,-1,'Q did not unlock')
  await kb.press('KeyQ');await kb.down('KeyJ')
  const old=await step(30)
  await kb.press('Tab')
  const changed=await step()
  assert.ok(old.target>=0&&changed.target>=0&&old.target!==changed.target&&changed.casting,'Tab failed during cast')
  await kb.up('KeyJ')
  const hit=await step()
  assert.ok(hit.casts===1&&distance(hit.impact,changed.point)<.001,'Spell missed new target on same-frame release')
  console.log('PASS Q toggle, wheel, Tab, same-frame release at',hit.impact)

  await reset();await mouse.move(390,276);await mouse.down()
  const charge=await step(62)
  assert.ok(charge.casting&&charge.focus>.25,'Expected charge close-up')
  await mouse.down(right);await mouse.move(638,312,{steps:6})
  const drag=await step(21)
  assert.ok(drag.casting&&angle(drag.look,charge.look)>.45,'RMB orbit blocked by held LMB')
  await mouse.up()
  const cast=await step()
  assert.ok(!cast.casting&&cast.casts===1&&cast.impact,'LMB release while dragging did not cast')
  await mouse.move(711,320,{steps:3})
  const manual=await step(54)
  assert.ok(manual.boom<.12&&manual.focus<.12&&angle(manual.look,drag.look)>.1,'Cinematic overrode manual input')
  await mouse.up(right);const end=await step(3)
  assert.ok(!end.dash&&end.stacks===2&&end.casts===1,'RMB release triggered dodge or duplicate cast')
  const later=await step(58)
  assert.ok(later.impact&&later.boom<.12&&angle(later.look,end.look)<.08,'Cinematic returned after manual orbit')
  console.log('PASS simultaneous buttons and manual camera priority')

  await reset();await kb.down('KeyD');await mouse.down();await mouse.down(right)
  await mouse.move(540,280,{steps:4});await step(8);await kb.press('Escape')
  const paused=await step(4)
  assert.ok(paused.mode==='pause'&&!paused.casting&&!paused.input&&!paused.keys&&paused.drag==null,'Pause retained input')
  await kb.up('KeyD');await mouse.up();await mouse.up(right);await kb.press('Escape')
  const resumed=await step(48)
  assert.ok(resumed.mode==='play'&&!resumed.casts&&!resumed.dash&&resumed.stacks===2&&resumed.velocity<.02,'Phantom input after pause')
  console.log('PASS pause and resume')
  await reset()
  await mouse.move(342,260);await mouse.down(right);await mouse.move(770,370,{steps:4});await mouse.up(right)
  const offAxis=await step(25)
  assert.ok(angle(offAxis.look,offAxis.yaw)>1.1)
  await kb.press('KeyR')
  const aligned=await step(52)
  assert.ok(angle(aligned.look,aligned.yaw)<.055&&distance(aligned.pos,offAxis.pos)<.001,'R moved the avatar instead of the view')
  console.log('PASS recenter')
  if(supported){
   await kb.press('KeyZ')
   await waitCapture(true)
   const start=await step(1)
   await mouse.move(635,235,{steps:3})
   const tracked=await step(12)
   assert.ok(angle(start.look,tracked.look)>.05,'Relative mouse input not steering')
   await kb.press('KeyP')
   await waitCapture(false)
   assert.equal((await step()).mode,'pause')
   console.log('PASS mouse capture, look and release on pause')
   await kb.press('KeyP');await mouse.down();await waitCapture(true)
   await page.evaluate(()=>document.exitPointerLock());await waitCapture(false);await mouse.up()
   const escaped=await step()
   assert.ok(!escaped.follow&&!escaped.casting&&!escaped.casts,'External unlock retained the cast or follow')
   await page.evaluate(()=>{
    window.requests=0
    document.querySelector('#scene').requestPointerLock=()=>{
     window.requests++
     return Promise.reject(new DOMException('Denied by test','NotAllowedError'))
    }
   })
   await mouse.click(458,269,right)
   assert.equal(await page.evaluate(()=>window.requests),0,'Automatic recapture after external unlock')
   await kb.press('KeyZ')
   const denied=await step()
   assert.ok(!denied.captured&&!denied.follow,'Denied request did not restore manual mode')
   await mouse.down(right);await mouse.move(690,274,{steps:4});await mouse.up(right)
   assert.ok(angle(denied.look,(await step(14)).look)>.3,'Denied capture disabled manual drag')
   assert.equal(await page.evaluate(()=>window.requests),1,'Retried a denied capture without consent')
   console.log('PASS external unlock, denied capture and drag fallback')
  }
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
