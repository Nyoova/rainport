'use strict'
// node src/swing-check.cjs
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
   if(air.swing&&air.anchor){
    const p=air.anchor
    if(!district.facades.some(b=>Math.abs(p.x-(b.x-Math.sign(b.x)*(b.w*.5+.24)))<.001&&
       Math.abs(p.z-b.z)<b.d*.5&&p.y<b.h))throw Error('Sky hook '+JSON.stringify(p))
   }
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
  return {kick:air.kick,swing:air.swing,anchor:air.anchor?.toArray()||null,taut:air.taut,chain:air.chain,launch:air.launch,rope:air.rope,course:air.course,boom:camera.position.distanceTo(up(player.p,1.25)),fly:air.active,bridge:air.bridge,height:player.p.y,x:player.p.x,z:player.p.z,up:air.updraft,rate:air.rate,vy:player.vy,speed:player.v.length(),angle:air.bank,bend:air.bend,flightCasts:skyCasts.map(a=>a.id),image:show?window.rawFrame:null,steps,renders,sample,mode,damage,kills,broken,casts,index:spellIndex,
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
  const spawn=async(x=0,yaw=0,z=12)=>page.evaluate(p=>window.edgeSpawn(p),[x,yaw,z])
  // First test the controls from an unmodified ground spawn.
  await kb.press('Space');await shot(6);assert.ok(!state.fly&&state.height>0,'tap must jump')
  await spawn()
  await kb.down('KeyW');await kb.down('Space')
  let speed=0,lo=Infinity,hi=0,north=false,south=false
  const pins=new Map(),arcs=new Map()
  for(let i=0;i<100;i++){
   const label=[1,5,8,10,13,23,27,37,66,82].includes(i)?'silk'+i:''
   const q=await shot(6,label)
   assert.ok(q.swing&&q.height>0&&q.height<=24&&Math.abs(q.x)<14,'Lost safe corridor #'+i)
   speed=Math.max(speed,q.speed)
   north||=q.z<-238;south||=q.z>57
   if(q.chain>1&&q.chain<=4){lo=Math.min(lo,q.height);hi=Math.max(hi,q.height)}
   if(q.anchor){
    if(pins.has(q.chain))assert.deepEqual(q.anchor,pins.get(q.chain),'hook must stay on one window')
    else pins.set(q.chain,q.anchor)
    const arc=arcs.get(q.chain)||{down:false,up:false}
    arc.down||=q.vy<-4;arc.up||=q.vy>4
    arcs.set(q.chain,arc)
   }
  }
  const cycles=[...arcs.values()].filter(a=>a.up&&a.down).length
  console.log('route',pins.size,'pins',cycles,'full arcs','peak m/s',speed.toFixed(2),'height',lo.toFixed(2),hi.toFixed(2))
  assert.ok(cycles>=6&&hi-lo>4&&speed>29&&north&&south)
  await kb.up('Space');await kb.up('KeyW');await kb.press('KeyG')
  await shot(350)
  assert.ok(!state.fly&&!state.swing&&state.height===0,'return to ground')
  // Manual cuts at the bottom vs uphill. Velocity must survive the cut.
  async function release(frames){
   await spawn();await kb.down('KeyW');await kb.down('Space')
   const pre=await shot(frames)
   assert.ok(pre.taut&&pre.anchor)
   await kb.up('Space');const post=await shot(1)
   assert.ok(!post.anchor&&post.launch>.85&&post.swing)
   assert.ok(Math.abs(post.speed-pre.speed)<1&&Math.abs(post.vy-pre.vy+28/24)<.1)
   const coast=await shot(5)
   await kb.up('KeyW')
   return [pre,coast]
  }
  const [low,skid]=await release(39)
  const [high,vault]=await release(48)
  assert.ok(skid.height<low.height&&vault.height>high.height+1.4)
  console.log('manual cuts vertical m/s',low.vy.toFixed(2),high.vy.toFixed(2))
  for(const key of ['KeyD','KeyA']){
   await kb.down(key);await kb.down('Space');await shot(4)
   assert.ok(state.anchor&&state.anchor[0]*(key==='KeyD'?1:-1)>0)
   await kb.up(key);await kb.up('Space');await shot(2)
  }
  await kb.down('Space');await shot(4);await kb.down('KeyX');await shot(7)
  assert.ok(!state.anchor&&state.vy<0,'dive cuts the line')
  await kb.up('KeyX');await shot(4)
  assert.ok(state.anchor,'recover into a new swing')
  await kb.press('Shift');await shot(1);assert.ok(state.kick>0)
  for(const d of [1,2,3,4]){
   await kb.press('Digit'+d);await kb.press('KeyJ');await shot(2)
   assert.equal(state.casts,d)
  }
  await kb.up('Space');await kb.press('KeyU');await shot(3)
  assert.ok(state.fly&&!state.swing,'parasol switch')
  await kb.press('Escape');await kb.press('KeyR');await shot(1)
  assert.ok(!state.fly&&!state.swing&&!state.anchor&&state.casts===0)
  // Low route under the railway deck. Never fire through the underside.
  await spawn(0,Math.PI,15)
  await kb.press('KeyG');await shot(5);await kb.down('KeyX')
  let under=false
  for(let i=0;i<24&&!under;i++){
   await shot(2)
   if(Math.abs(state.z-48)<4)under=state.height<3&&!state.anchor
  }
  assert.ok(under,'low track crossing')
  await kb.up('KeyX')
  let caught=false
  for(let i=0;i<35&&!caught;i++){
   await shot(3)
   if(state.z<39&&state.anchor)caught=true
  }
  assert.ok(caught,'must be able to grab after escaping below train')
  // A pointer starts flight, switches to manual, and releases via capture.
  await spawn()
  await page.addStyleTag({content:'#touch,#jump{display:block!important} #jump{position:fixed!important;top:70px!important;left:60px!important;pointer-events:auto!important;z-index:5000!important}'})
  const r=await page.locator('#jump').boundingBox()
  await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await shot(12)
  assert.ok(state.swing&&state.anchor)
  await page.mouse.up();await shot(1);assert.ok(!state.anchor)
  check()
  console.log('PASS',state.steps,'gameplay frames')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
