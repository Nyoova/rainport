'use strict'
// node src/arsenal-check.cjs [--bench]
// Gameplay is driven by the normal key handlers. The browser stays offline.
// Bench samples include the simulation, all rendering passes and a blocking
// readback. Compare on the same device only, not as a hardware frame rate.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const bench=process.argv.includes('--bench')
const file=path.join(__dirname,'../docs/index.html')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
const spells=['wind','blood','meteor','ice']
const seed=233,viewport=bench?{width:960,height:540}:{width:1280,height:720}

// Insert immediately before the game bootstrap. Only suppress the expensive
// final draw on frames that aren't sampled. Leave updates and input intact.
function instrumentation(measure){
 let paint=false,steps=0,renders=0
 const draw=weather.draw.bind(weather)
 weather.draw=(...params)=>{if(paint){draw(...params);renders++}}
 window.requestAnimationFrame=callback=>{window.arsenalTick=callback}
 const pixel=new Uint8Array(4)
 window.advanceSpell=([n,show])=>{
  let sample=null
  for(let i=0;i<n;i++){
   paint=show&&i===n-1
   const timing=measure&&paint
   if(timing){renderer.info.autoReset=false;renderer.info.reset()}
   const start=timing?performance.now():0
   window.arsenalTick(last+50)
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
   if(storm)numbers.push(storm.time,storm.elapsed,storm.life,...storm.p.toArray(),...storm.dir.toArray())
   for(const e of foes)numbers.push(...e.p.toArray(),e.hp,e.stun)
   if(!numbers.every(Number.isFinite))throw Error('Non-finite state at frame '+steps)
   if(paint){
    scene.traverseVisible(o=>{
     if(!o.isInstancedMesh||!o.count)return
     const m=o.instanceMatrix
     if(o.count>m.count||!m.array.subarray(0,o.count*16).every(Number.isFinite))
       throw Error('Bad instanced transform '+o.name+' at frame '+steps)
    })
   }
  }
  return {steps,renders,sample,mode,damage,kills,broken,casts,index:spellIndex,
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
  async function capture(name,n){
    const s=await step(n,true)
    assert.ok(s.active,'Spell expired before capture')
    await page.screenshot({path:path.join(out,'arsenal-'+name+'.jpg'),quality:96})
    check()
  }
  async function cast(i){
    if(state.mode==='play')await kb.press('Escape')
    if(state.mode!=='ready')await kb.press('KeyR')
    await kb.press('Digit'+(i+1))
    const selected=await step(2)
    assert.equal(selected.index,i);assert.equal(selected.chosen,spells[i])
    assert.equal(selected.selectedHUD,String(i+1),'HUD selection')
    assert.ok(!selected.active&&!selected.casting&&!selected.carried&&!selected.casts)
    await kb.down('KeyJ')
    const full=await step(45)
    assert.ok(full.casting&&full.charge===1,'Full charge failed for '+spells[i])
    await kb.up('KeyJ')
    const s=await step(1)
    assert.equal(s.active?.id,spells[i]);assert.equal(s.active.spec,spells[i])
    assert.equal(s.active.level,2);assert.equal(s.casts,1)
  }
  const rounded=x=>+x.toFixed(1)
  const mean=rows=>rounded(rows.reduce((a,b)=>a+b,0)/rows.length)
  const median=rows=>{const v=[...rows].sort((a,b)=>a-b);return rounded((v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2)}
  const totals=[]
  console.log('Offline',viewport.width+'x'+viewport.height,'seed',seed,bench?'benchmark / SwiftShader':'functional')
  await step(1)
  for(let i=0;i<spells.length;i++){
   const id=spells[i],slot=i+1
   await cast(i)
   if(bench){
    // Warm the environment and per-spell shaders. Keep the same callback
    // indices for every run, even if effects apply hit stop or slow motion.
    await step(10,true)
    const runs=[]
    for(const delta of [5,7,7]){
     const s=await step(delta,true)
     assert.ok(s.active?.id===id&&s.sample.calls>0&&s.sample.triangles>0)
     runs.push(s.sample);totals.push(s.sample)
    }
    console.log(id,JSON.stringify({frames:runs,medianMs:median(runs.map(s=>s.ms))}))
    continue
   }
   await capture(slot,[31,22,24,26][i])
   assert.ok(state.active.time>.62&&state.active.elapsed>.55)
   await kb.press('KeyJ')
   const quick=await step(1)
   assert.ok(quick.active&&quick.active.time<=.60,id+' early trigger failed')
   if(i>0)await capture(slot+'-finish',[0,5,9,4][i])
   const next=slot%spells.length
   await kb.press('Digit'+(next+1))
   const queued=await step(1)
   assert.equal(queued.chosen,spells[next])
   assert.equal(queued.active?.id,id,'Queued switch replaced an active finisher')
   const early=await step(23)
   assert.ok(!early.active&&!early.carried&&early.damage>0&&early.casts===1,id+' early recovery failed')
   await cast(i)
   const before=await step(66)
   assert.equal(before.active?.id,id,'Spell ended too early')
   for(let j=0;j<16&&state.active;j++)await step(8)
   assert.ok(!state.active&&!state.carried&&state.casts===1&&state.damage>0,id+' natural recovery failed')
   console.log(id,{earlyDamage:early.damage,naturalDamage:state.damage,kills:state.kills,broken:state.broken})
  }
  check()
  if(bench)console.log('Summary',JSON.stringify({sampleCount:totals.length,
    meanMs:mean(totals.map(s=>s.ms)),medianMs:median(totals.map(s=>s.ms)),
    calls:mean(totals.map(s=>s.calls)),triangles:mean(totals.map(s=>s.triangles))}))
  console.log('PASS',state.steps,'updates',state.renders,'renders')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
