'use strict'
// node src/swing-check.cjs
// Gameplay is driven by the normal key handlers. The browser stays offline.
// --film records the same simulation with a side camera to study articulation.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const bench=false
const file=path.join(__dirname,'../docs/index.html')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
const render=process.argv.includes('--render')
const film=process.argv.includes('--film')
const sideStudy=film||process.argv.includes('--profile')
const seed=233,viewport={width:960,height:540}

// Insert immediately before the game bootstrap. Only suppress the expensive
// final draw on frames that aren't sampled. Leave updates and input intact.
function instrumentation(measure,fps){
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

 window.advanceSpell=([n,show])=>{
  let sample=null
  for(let i=0;i<n;i++){
   paint=show&&i===n-1
   const timing=measure&&paint
   if(timing){renderer.info.autoReset=false;renderer.info.reset()}
   const start=timing?performance.now():0
   window.arsenalTick(last+1000/fps)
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
    if(!district.buildings.some(b=>Math.abs(Math.max(Math.abs(p.x-b.x)-b.w/2,Math.abs(p.z-b.z)-b.d/2)-.26)<.001&&p.y<b.h))throw Error('Sky hook '+JSON.stringify(p))
   }
   if(air.active){
    const s=player.p.clone().add(V(0,1.04,0)).project(camera)
    if(Math.abs(s.x)>1||Math.abs(s.y)>1||s.z<0||s.z>1)throw Error('Rider left view at '+steps+' '+JSON.stringify(s))
    if(Math.abs(player.p.x)<24&&Math.abs(player.p.z-48)<3.5&&player.p.y>3.55&&player.p.y<11.65)throw Error('Train deck overlap')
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
  return {hand:player.hand.clone().sub(player.p).toArray(),tip:player.tip.clone().sub(player.p).toArray(),spread:rig.spread,corner:air.corner?.toArray(),wind:air.catchWind,t:air.tension,phase:air.phase,snap:air.snap,look,normal:air.hookNormal?.toArray(),next:air.nextHook?.toArray(),kick:air.kick,swing:air.swing,anchor:air.anchor?.toArray()||null,taut:air.taut,chain:air.chain,launch:air.launch,rope:air.rope,course:air.course,boom:camera.position.distanceTo(up(player.p,1.25)),fly:air.active,bridge:air.bridge,height:player.p.y,x:player.p.x,z:player.p.z,up:air.updraft,rate:air.rate,vy:player.vy,speed:player.v.length(),angle:air.bank,recross:air.recross,flightCasts:skyCasts.map(a=>a.id),image:show?window.rawFrame:null,steps,renders,sample,mode,damage,kills,broken,casts,index:spellIndex,
   chosen:spellBook[spellIndex].id,casting:player.casting,charge:player.charge,
   selectedHUD:document.querySelector('.spellKey[aria-pressed="true"]')?.getAttribute('aria-keyshortcuts'),
   carried:foes.filter(e=>e.carried).length+props.filter(e=>e.carried).length,
   active:storm&&{id:storm.id,spec:storm.spec.id,time:storm.time,elapsed:storm.elapsed,life:storm.life,level:storm.level}}
 }
}
async function main(){
 let source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 if(sideStudy)source=source.replace(' framing(realDt)',` framing(realDt)
 {
  camera.position.copy(h.p).add(V(4.08,2.32,-1.69))
  camera.fov=40;camera.lookAt(up(h.p,1.34));camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }`)
 const marker='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(source.split(marker).length,2,'Unrecognized game bootstrap')
 const html=source.replace('<script>',()=>'<script>let qaSeed='+seed+';Math.random=()=>((qaSeed=Math.imul(qaSeed,1664525)+1013904223>>>0)/4294967296);')
  .replace(marker,()=>'\n;('+instrumentation.toString()+')('+bench+','+(film?48:24)+')'+marker)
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

  if(film){
  const {spawn:startFilm,execFileSync}=require('node:child_process')
  const {once}=require('node:events')
  const ffmpeg=execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).trim()
  const output=path.join(out,'silk-motion.mp4'),working=output.replace('.mp4','.tmp.mp4')
  const encoder=startFilm(ffmpeg,['-v','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libx264','-threads','3','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',working],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const closed=once(encoder,'close')
  try{
   const cues={0:['+KeyW','+Space'],102:['-Space'],150:['+Space'],186:['-Space']}
   const start=Date.now()
   for(let i=0;i<207;i++){
    for(const key of cues[i]||[]){
     if(key[0]==='+')await kb.down(key.slice(1))
     else if(key[0]==='-')await kb.up(key.slice(1))
     else await kb.press(key)
    }
    const result=await step(1,true)
    const bytes=Buffer.from(result.image,'base64')
    if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
    if(i%24===0)console.log(i,Math.round((Date.now()-start)/1000),result.phase.toFixed(2),result.height.toFixed(2),result.speed.toFixed(2))
   }
   encoder.stdin.end()
   assert.equal((await closed)[0],0)
   check()
   execFileSync(ffmpeg,['-v','error','-xerror','-i',working,'-f','null','-'],{windowsHide:true})
   fs.renameSync(working,output)
   console.log('PASS 207 gameplay frames, 48Hz at half speed',fs.statSync(output).size)
  }finally{if(encoder.exitCode===null)encoder.kill()}
   return
  }
  const down=async(...keys)=>{for(const k of keys)await kb.down(k)}
  const up=async(...keys)=>{for(const k of keys)await kb.up(k)}
  const close=(a,b,d,msg)=>assert.ok(Math.abs(a-b)<d,msg+' '+a+' > '+b)
  const release=async key=>{
   const before=state
   await kb.up(key);await shot(1)
   assert.ok(!state.anchor&&state.launch>.85)
   close(state.vy,before.vy-27/24,.2,'Exit velocity changed')
   close(state.speed,before.speed,.7,'Horizontal impulse on release')
  }
  await down('KeyW','Space')
  const first=(await shot(9,'hook')).anchor
  assert.ok(first)
  await shot(24,'catch')
  assert.ok(state.t>.65&&state.vy<0&&state.snap>0)
  assert.deepEqual(state.anchor,first)
  const bottom=await shot(6,'low')
  assert.ok(bottom.t>.8&&bottom.speed>30&&Math.abs(bottom.vy)<3)
  await shot(12,'rise')
  assert.ok(state.vy>12&&state.phase>.4)
  assert.deepEqual(state.anchor,first)
  await release('Space')
  await shot(16,'wind')
  assert.ok(!state.anchor&&state.next&&state.wind>.75&&state.spread>.36)
  await shot(7)
  assert.equal(state.chain,1,'unexpected automatic handoff')
  await down('Space');await shot(6,'cross')
  assert.ok(state.chain===2&&state.anchor&&state.recross>.01)
  console.log('Manual exchange',first.map(Math.round),state.anchor.map(Math.round))
  await shot(12)
  await release('Space')
  await up('KeyW')
  await shot(52,'street')
  assert.ok(!state.fly&&state.height===0&&state.z<-100,'not a local landing')
  await spawn();await down('KeyW','Space')
  await shot(39)
  await release('Space')
  await shot(5,'cut')
  assert.ok(state.wind<.05&&state.spread<.15&&state.vy<-5,'low cut should skim')
  await up('KeyW')
  await spawn();await down('KeyW','Space')
  const held=(await shot(12)).anchor
  await shot(63,'held')
  assert.ok(state.chain===1)
  assert.deepEqual(state.anchor,held,'changed attachment while held')
  await up('Space','KeyW')
  // Pressing G or the pointer button must not invoke an autopilot.
  await spawn();await down('KeyW','KeyG');await shot(8)
  assert.ok(state.swing&&state.anchor)
  await kb.press('Digit2');await kb.press('KeyJ');await shot(2)
  assert.ok(state.casts===1&&state.chosen==='arc')
  await kb.press('Shift');await shot(1)
  assert.ok(state.kick>0)
  await down('KeyX');await shot(2);await up('KeyX');await shot(4)
  assert.ok(!state.anchor&&state.chain===1,'auto re-grip after diving')
  await up('KeyG','KeyW')
  // Command both flanks from the same starting point.
  for(const sign of [-1,1]){
   const key=sign<0?'KeyA':'KeyD'
   await spawn();await down(key,'Space');await shot(8)
   assert.ok(state.anchor?.[0]*sign>12,'failed flank '+sign)
   await up(key,'Space')
   await spawn(0,-sign*Math.PI/2,-7);await step(1)
   await down('KeyW','Space');await shot(54,'alley'+sign)
   assert.ok(sign*state.x>30,'blocked side street')
   await up('KeyW','Space')
  }
  await spawn();await down('ArrowUp');await step(8);await up('ArrowUp')
  await down('KeyG');await shot(7,'high')
  assert.ok(state.anchor?.[1]>first[1]+1,'ignored manual pitch')
  await up('KeyG')
  // Rapid re-grab before shoulder recovery. Track the local hand and
  // parasol tip to catch orientation changes that move the rig in one tick.
  await spawn();await down('KeyW','Space');await shot(45)
  const delta=(a,b)=>Math.hypot(...b.map((n,j)=>n-a[j]))
  let peakHand=0,peakTip=0
  for(let i=0;i<24;i++){
   if(i===0||i===12)await up('Space')
   if(i===2||i===14)await down('Space')
   const prev=state;await shot(1)
   peakHand=Math.max(peakHand,delta(prev.hand,state.hand))
   peakTip=Math.max(peakTip,delta(prev.tip,state.tip))
  }
  console.log('Rapid re-grab at 24 Hz, peak hand & tip delta',peakHand,peakTip,state.chain)
  assert.ok(peakHand<.72&&peakTip<1.12&&state.chain>=2)
  await up('Space','KeyW')
  console.log('PASS',state.steps,'frames')
  check()
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
