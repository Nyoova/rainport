'use strict'
// node src/flight-check.cjs
// Gameplay is driven by the normal key handlers. The browser stays offline.
// Bench samples include the simulation, all rendering passes and a blocking
// readback. Compare on the same device only, not as a hardware frame rate.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const bench=false
const file=path.join(__dirname,'../docs/index.html')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
const render=process.argv.includes('--render')
const seed=233,viewport={width:960,height:540}

// Insert immediately before the game bootstrap. Only suppress the expensive
// final draw on frames that aren't sampled. Leave updates and input intact.
function instrumentation(measure){
 let paint=false,steps=0,renders=0
 const draw=weather.draw.bind(weather)
 weather.draw=(...params)=>{if(paint){draw(...params);renders++}}
 window.requestAnimationFrame=callback=>{window.arsenalTick=callback}
 const pixel=new Uint8Array(4)
 window.edgeSpawn=([x,yaw,z=12,age=0])=>{
  paint=false;clearInput();reset()
  player.p.x=x;player.p.z=z;time=age;player.yaw=look=yaw;initCamera()
  renderFrame(1/60)
 }
 window.carDescent=()=>{
  const car=props.find(o=>o.kind==='car'&&o.z<0&&abs(o.x)<10)
  if(!car)throw Error('No landing obstacle')
  flyToggle()
  player.p.set(car.x,1.93,car.z);player.vy=-2
  air.age=2.25;air.speed=1.1
  lens.at.copy(player.p)
  flyToggle()
 }
 window.advanceSpell=([n,show])=>{
  let sample=null
  for(let i=0;i<n;i++){
   paint=show&&i===n-1
   const timing=measure&&paint
   if(timing){renderer.info.autoReset=false;renderer.info.reset()}
   const start=timing?performance.now():0
   window.arsenalTick(last+1000/24)
   if(timing){
    const gl=renderer.getContext()
    if(gl.isContextLost())throw Error('Lost WebGL context')
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    sample={ms:+(performance.now()-start).toFixed(1),calls:renderer.info.render.calls,
      triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,
      textures:renderer.info.memory.textures}
    renderer.info.autoReset=true
   }
   steps++
   const numbers=[elapsed,time,look,player.hp,player.charge,damage,...camera.matrixWorld.elements,
     ...player.p.toArray(),...player.hand.toArray(),...player.tip.toArray()]
   if(air.active){
    const s=player.p.clone().add(V(0,1.04,0)).project(camera)
    if(Math.abs(s.x)>1||Math.abs(s.y)>1||s.z<0||s.z>1)throw Error('Rider left view at '+steps+' '+JSON.stringify(s))
    if(Math.abs(player.p.z-48)<5&&player.p.y>3&&player.p.y<11)throw Error('Train deck overlap')
   }
   if(storm)numbers.push(storm.time,storm.elapsed,storm.life,...storm.p.toArray(),...storm.dir.toArray())
   for(const e of foes)numbers.push(...e.p.toArray(),e.hp,e.stun)
   if(!numbers.every(Number.isFinite))throw Error('Non-finite state at frame '+steps)
   if(paint){
    window.rawFrame=renderer.domElement.toDataURL("image/jpeg",.967).split(",")[1]
    scene.traverseVisible(o=>{
     if(!o.isInstancedMesh||!o.count)return
     const m=o.instanceMatrix
     if(o.count>m.count||!m.array.subarray(0,o.count*16).every(Number.isFinite))
       throw Error('Bad instanced transform '+o.name+' at frame '+steps)
    })
   }
  }
  return {course:air.course,boom:camera.position.distanceTo(up(player.p,1.25)),fly:air.active,bridge:air.bridge,height:player.p.y,x:player.p.x,z:player.p.z,up:air.updraft,rate:air.rate,vy:player.vy,speed:player.v.length(),angle:air.bank,bend:air.bend,flightCasts:skyCasts.map(a=>a.id),image:show?window.rawFrame:null,steps,renders,sample,mode,damage,kills,broken,casts,index:spellIndex,
   chosen:spellBook[spellIndex].id,casting:player.casting,charge:player.charge,
   selectedHUD:document.querySelector('.spellKey[aria-pressed="true"]')?.getAttribute('aria-keyshortcuts'),
   carried:foes.filter(e=>e.carried).length+props.filter(e=>e.carried).length,
   active:storm&&{id:storm.id,spec:storm.spec.id,time:storm.time,elapsed:storm.elapsed,life:storm.life,level:storm.level}}
 }
}
async function main(){
 const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 const marker='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(source.split(marker).length,2,'Unrecognized game bootstrap')
 const html=source.replace('<script>',()=>'<script>let qaSeed='+seed+';Math.random=()=>((qaSeed=Math.imul(qaSeed,1664525)+1013904223>>>0)/4294967296);')
  .replace(marker,()=>'\n;('+instrumentation.toString()+')('+bench+')'+marker)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio',
   '--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage({viewport,offline:true,deviceScaleFactor:1}),errors=[],kb=page.keyboard
  page.on('pageerror',e=>errors.push(e.stack?.slice(0,700)||e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))})
  const check=()=>assert.deepEqual(errors,[])
  await page.setContent(html,{waitUntil:'domcontentloaded'})
  check()
  let state
  const step=async(n,show=false)=>{
    const lastRenders=state?.renders||0
    state=await page.evaluate(args=>window.advanceSpell(args),[n,show])
    check()
    assert.equal(state.renders,lastRenders+Number(show),'Sampled frame not rendered')
    return state
  }


  async function shot(n,label=''){
   const t=await step(n,render&&!!label)
   assert.equal(t.mode,'play')
   if(t.image)fs.writeFileSync(path.join(out,'flight-'+label+'.jpg'),Buffer.from(t.image,'base64'))
   if(label)console.log(label,t.chosen,'x,z,h,v,vy',...[t.x,t.z,t.height,t.speed,t.vy].map(n=>+n.toFixed(1)),'dmg',t.damage)
   return t
  }
  await kb.press('Digit3');await kb.press('KeyU')
  await kb.down('KeyW');await kb.down('KeyJ')
  await shot(9,'launch');assert.ok(state.fly&&state.chosen==='gale'&&state.height>1)
  await shot(13,'glide');await kb.up('KeyJ')
  assert.ok(state.casts>=3&&state.damage>0)
  await kb.press('Digit2');await kb.press('KeyJ');await shot(4,'arc');assert.equal(state.casts,4)
  await kb.press('Digit3');await kb.press('KeyJ');await shot(6,'fire');assert.equal(state.casts,5)
  await kb.down('KeyX');await kb.press('Shift')
  await shot(13,'dive')
  assert.ok(state.speed>21&&state.vy<0)
  await kb.up('KeyX');await kb.down('Space')
  await shot(9,'lift');assert.ok(state.vy>0)
  await kb.up('Space');await kb.press('Digit4');await kb.press('KeyJ')
  await shot(11,'storm');assert.equal(state.casts,6)
  await shot(37,'bend')
  let minZ=100,maxZ=-100,turn=0
  for(let i=0;i<45;i++){
   await shot(8)
   if(process.argv.includes('--trace'))console.log(i,+state.x.toFixed(1),+state.z.toFixed(1),+state.height.toFixed(1),state.bend)
   if(Math.abs(state.angle)>.32)turn++
   minZ=Math.min(minZ,state.z);maxZ=Math.max(maxZ,state.z)
   assert.ok(state.height>0&&state.height<=19&&Math.abs(state.x)<14)
   if(Math.abs(state.z-48)<5)assert.ok(state.height<3||state.height>11)
  }
  console.log('route',minZ,maxZ,turn)
  assert.ok(minZ<-62&&maxZ>56&&turn>1)
  assert.equal(state.flightCasts.length,0)
  await kb.up('KeyW');await kb.down('KeyS');await shot(30,'hover')
  assert.ok(state.speed<2.4)
  await kb.up('KeyS');await kb.press('KeyU')
  await shot(150,'land')
  assert.ok(!state.fly&&state.chosen==='meteor'&&state.height===0)
  await kb.press('KeyU');await shot(5);await kb.press('KeyJ')
  await kb.press('Escape');await kb.press('KeyR')
  await shot(2)
  assert.ok(state.chosen==='meteor'&&!state.fly&&state.casts===0&&!state.flightCasts.length)
  // Turn from spawn to fly south. Rising into the wind clears the train.
  await kb.press('KeyU');await kb.down('KeyW');await kb.down('Space')
  await kb.down('KeyD');await shot(30);await kb.up('KeyD')
  let over=false
  for(let i=0;i<29&&!over;i++){
   await shot(5)
   if(state.z>43&&state.z<53&&state.height>=11)over=true
  }
  assert.ok(over,'high pass above the train')
  await shot(2,'bridge')
  await kb.press('KeyU');await kb.up('KeyW');await kb.up('Space')
  await shot(160)
  assert.ok(!state.fly&&state.height===0&&state.z<=20,'return under autopilot')
  // A held ground ritual is cancelled before takeoff; an already released
  // ground storm may finish underneath the air spells.
  await kb.down('KeyJ');await shot(8);await kb.press('KeyU');await kb.up('KeyJ');await shot(8)
  assert.ok(!state.casting&&!state.active&&state.fly)
  await kb.press('Escape');await kb.press('KeyR');await shot(1)
  await kb.press('Digit1');await kb.down('KeyJ');await shot(18);await kb.up('KeyJ');await kb.press('KeyU')
  await kb.press('Digit4');await kb.press('KeyJ');await shot(6)
  assert.ok(state.active&&state.flightCasts[0]==='tempest')
  await shot(59);assert.ok(!state.active&&!state.flightCasts.length)
  // The ground sidewalk runs beyond the air lane. Test departures while
  // braking immediately, with the boom parallel and normal to both walls.
  for(const sign of [1,-1]){
   for(const yaw of [0,sign*Math.PI/2]){
    await page.evaluate(args=>window.edgeSpawn(args),[sign*18.6,yaw])
    await kb.press('KeyU');await kb.down('KeyS')
    await shot(13);assert.ok(state.boom>2.5,'near-wall launch boom '+state.boom)
    await shot(52,sign===1&&yaw===0?'sidewalk':'')
    assert.ok(state.boom>3.2&&Math.abs(state.x)<14,'recovered from wall')
    await kb.up('KeyS')
   }
  }
  for(const early of ['Space','KeyX']){
   await page.evaluate(args=>window.edgeSpawn(args),[0,-Math.PI,12.506,.2])
   await kb.press('KeyU');await kb.down('KeyW')
   if(early==='KeyX')await kb.down('Space')
   await shot(21)
   if(early==='KeyX')await kb.up('Space')
   await kb.down(early);await kb.press('Shift')
   let worst=0,drift=0,deck=0
   for(let j=0;j<40;j++){
    const prev=state
    await shot(1)
    const actual=(state.height-prev.height)*24
    worst=Math.max(worst,Math.abs(actual))
    drift=Math.max(drift,Math.abs(actual-state.vy))
    if(Math.abs(state.z-48)<5)deck=state.height
   }
   console.log('Rail',early,'deck altitude',deck.toFixed(2),'peak m/s',worst.toFixed(2),'velocity delta',drift.toFixed(2))
   assert.ok(deck>0&&worst<18&&drift<3,'discontinuous railway crossing')
   await kb.up('KeyW');await kb.up(early)
  }
  for(const sign of [1,-1]){
   await page.evaluate(args=>window.edgeSpawn(args),[0,0])
   const k=sign>0?'KeyD':'KeyA'
   await kb.press('KeyU');await kb.down('KeyW');await kb.down(k)
   await shot(40)
   console.log('Carve',k,state.course.toFixed(2))
   assert.ok(state.course*sign<-1.65,'counter-steered away from held key')
   await kb.up('KeyW');await kb.up(k)
  }
  await page.evaluate(args=>window.edgeSpawn(args),[0,0])
  await page.evaluate(()=>window.carDescent())
  await shot(1)
  for(let i=0;i<48&&state.fly;i++){
   const prev=state
   await shot(1)
   assert.ok(Math.hypot(state.x-prev.x,state.z-prev.z)<.42,'landing popped sideways')
  }
  assert.ok(!state.fly&&state.broken>=1&&state.height===0)
  console.log('PASS',state.steps,'frames')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
