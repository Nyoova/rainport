'use strict'
// Run after third/build.cjs. All commands below use the normal input handlers.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const file=path.join(__dirname,'../docs/index.html')

// Only the QA copy of the HTML is instrumented. Read the actual inputs to
// the animated rig and inspect the resulting world transforms every step.
function probe(){
  let input={},frames=0
  const update=rig.update
  rig.update=function(dt,s){input=s;return update.call(this,dt,s)}
  const grip=V(),shaft=V()
  window.requestAnimationFrame=fn=>{window.nextFrame=fn}
  weather.draw=()=>{}
  window.motion=([n,fps])=>{
    const out=[]
    for(let i=0;i<n;i++){
      window.nextFrame(last+1000/fps)
      const h=player
      const pose=window.motionPose
      frames++
      if(![...h.p.toArray(),...h.v.toArray(),h.yaw,look,...camera.matrixWorld.elements,
        ...Object.values(input).filter(v=>typeof v==='number'),
        ...Object.values(pose).filter(v=>typeof v==='number')].every(Number.isFinite))
        throw Error('Invalid input or camera transform at frame '+frames)
      rig.root.updateMatrixWorld(true)
      rig.root.traverse(o=>{
        if(!o.matrixWorld.elements.every(Number.isFinite)||o.morphTargetInfluences?.some(x=>!Number.isFinite(x)))
          throw Error('Invalid bone or morph '+o.name+' at frame '+frames)
      })
      rig.grasp.getWorldPosition(grip);rig.shaft.getWorldPosition(shaft)
      if(shaft.distanceTo(grip)>.00001)throw Error('Detached parasol at frame '+frames)
      out.push({frames,mode,view:portrait.active,toon:rig.finish.enabled,
        demo:document.getElementById('castPose').getAttribute('aria-pressed')==='true',
        x:h.p.x,y:h.p.y,z:h.p.z,yaw:h.yaw,look,drive:lens.drive,casts,
        start:pose.start,brake:pose.brake,turn:Math.abs(pose.turn),pivot:pose.pivot,
        gait:pose.gait,slide:pose.slide,airPose:pose.jump,
        weight:pose.land,brace:pose.brace,heel:pose.heelLift,hip:pose.hip,
        ...input})
    }
    return out
  }
}
function build(){
  const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
  const marker='\nreset()\nrenderFrame(1/60)\n'
  assert.equal(html.split(marker).length,2,'Check the HTML bootstrap')
  assert.equal(html.split('skull(pose);hem(pose)').length,2,'Check the rig pose hook')
  return html.replace('<script>','<script>let testSeed=233;Math.random=()=>((testSeed=Math.imul(1664525,testSeed)+1013904223>>>0)/4294967296);')
    .replace('skull(pose);hem(pose)','window.motionPose={...pose,hip:hips.position.y};skull(pose);hem(pose)')
    .replace(marker,()=>'\n;('+probe.toString()+')()'+marker)
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const peak=(rows,key)=>Math.max(...rows.map(s=>s[key]))
async function main(){
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio',
    '--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
  try{
    const page=await browser.newPage({viewport:{width:960,height:540},offline:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.stack?.slice(0,500)||e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
    const check=()=>assert.deepEqual(errors,[])
    await page.setContent(build(),{waitUntil:'domcontentloaded'})
    check()
    const kb=page.keyboard,mouse=page.mouse
    async function trace(sec,fps=30){
      const rows=await page.evaluate(args=>window.motion(args),[Math.max(1,Math.round(sec*fps)),fps])
      check();return rows
    }
    const step=async(sec=0)=>(await trace(sec)).at(-1)
    async function reset(){
      await kb.press('Escape');await kb.press('KeyR')
      const s=await step(.1)
      assert.ok(s.mode==='play'&&s.grounded&&!s.dash&&!s.jump&&!s.coil&&!s.land&&!s.vy&&!s.casting&&!s.air&&s.y===0,'Reset left motion active')
      return s
    }
    assert.equal((await step()).mode,'ready')
    await kb.press('KeyW')
    await reset();await kb.press("KeyQ")
    let prev=await step(.22)
    for(const dir of ['W','S','D','A','WD','AS','WA','SD']){
      const x=Number(dir.includes('D'))-Number(dir.includes('A'))
      const f=Number(dir.includes('W'))-Number(dir.includes('S'))
      for(const key of dir)await kb.down('Key'+key)
      const moving=await trace(.44),run=moving.at(-1)
      for(const key of dir)await kb.up('Key'+key)
      const slowing=await trace(.37),stop=slowing.at(-1)
      // Transform the camera-relative input back into the local rig frame.
      const d=run.yaw-prev.drive
      const expectedX=x*Math.cos(d)+f*Math.sin(d),expectedF=f*Math.cos(d)-x*Math.sin(d)
      const dot=(expectedX*run.mx+expectedF*run.mz)/(Math.hypot(x,f)*Math.hypot(run.mx,run.mz))
      assert.ok(dot>.93&&distance(prev,run)>1&&run.speed>.8,dir+' direction '+JSON.stringify({dot,run}))
      assert.ok(peak(moving,'start')>.25&&run.gait>.5&&peak(slowing,'brake')>.25,dir+' gait blend')
      assert.ok(stop.speed<.07&&distance(run,stop)<1.1,'Did not brake after '+dir)
      prev=stop
    }
    console.log('Eight local gaits and brakes passed')
    for(const fps of [30,60]){
      await reset()
      await kb.down('KeyX');await kb.down('KeyW')
      const walk=await trace(.87,fps)
      await kb.up('KeyW');await kb.up('KeyX')
      assert.ok(walk.slice(-8).every(q=>q.mps>1.42&&q.mps<1.54&&q.walk>.95),'Slow walk at '+fps+' Hz '+JSON.stringify(walk.at(-1)))
      console.log(fps+' Hz sustained walk',walk.at(-1).mps.toFixed(2),'m/s')
    }
    const base=await reset()
    await mouse.move(180,280);await mouse.down({button:'right'})
    await mouse.move(769,279,{steps:8});const spin=await trace(.13);await mouse.up({button:'right'})
    spin.push(...await trace(.77))
    const orbit=spin.at(-1)
    assert.ok(angle(orbit.yaw,base.yaw)<.03&&angle(orbit.look,base.look)>1.3,'Free orbit rotated the body')
    await kb.down('KeyW');spin.push(...await trace(.32));await kb.up('KeyW')
    const facing=spin.at(-1)
    assert.ok(peak(spin,'turn')>.15&&peak(spin,'pivot')>.24,'No pivot step')
    assert.ok(!facing.dash&&distance(base,orbit)<.02&&angle(facing.yaw,base.yaw)>1.3&&angle(facing.yaw,facing.look)<.18,
      'Character did not pivot with camera '+JSON.stringify(facing))
    console.log('Pivot angle',Math.round(angle(facing.yaw,base.yaw)*180/Math.PI))
    for(const fps of [30,60]){
      await reset()
      await kb.down('KeyW');await kb.press('Space')
      const rows=await trace(1.42,fps)
      await kb.up('KeyW')
      const apex=peak(rows,'y'),land=rows.findIndex(s=>s.land>0)
      assert.ok(rows[0].coil>0&&apex>.9&&peak(rows,'airPose')>.9&&rows.some(s=>s.jump&&s.vy>1)&&rows.some(s=>s.jump&&s.vy< -1))
      assert.ok(rows.every(s=>!s.dash&&!s.air&&s.y>=0)&&land>0&&rows.at(-1).grounded&&rows.at(-1).y===0)
      assert.ok(distance(rows[0],rows[land])>2,'No horizontal control in flight')
      const steps=rows.slice(land)
      const at=key=>steps.findIndex(q=>q[key]===peak(steps,key))
      const pelvis=at('weight'),shoulder=at('brace')
      assert.ok(steps[0].heel>.8 && steps[0].weight<.12,'missed staggered first contact')
      assert.ok(pelvis/fps>=.08&&pelvis/fps<.14 && shoulder>pelvis,'landing needs pelvis then shoulders')
      assert.ok(steps[0].hip-steps[pelvis].hip>8 && steps[pelvis].weight>.9,'knees did not absorb impact')
      assert.ok(steps.at(-1).weight===0 && steps.at(-1).brace===0,'failed to stand back up')
      console.log(fps+' Hz jump, apex (m)',apex.toFixed(2),'landing (s)',((land+1)/fps).toFixed(3))
    }
    // A second press high in the air must not trigger an extra ascent.
    // A press just before contact should be consumed by the next takeoff.
    await reset();await kb.press('Space');await step(.26)
    await kb.press('Space')
    const descent=await trace(.50)
    assert.ok(peak(descent,'y')<1.7&&descent.at(-1).vy< -4)
    await kb.press('Space')
    const buffered=await trace(.45)
    assert.ok(buffered.some(s=>s.land>0)&&buffered.some(s=>s.coil>0)&&buffered.at(-1).jump&&buffered.at(-1).vy>0,'Jump buffering')
    await reset()
    const hit=await page.locator('#jump').boundingBox()
    assert.ok(hit,'No touch jump button')
    await page.touchscreen.tap(hit.x+hit.width*.5,hit.y+hit.height*.5)
    const up=await step(.23)
    assert.ok(up.jump&&!up.grounded)
    await kb.down('KeyA');await kb.press('ShiftLeft')
    const evasive=await step(.16);await kb.up('KeyA')
    assert.ok(evasive.dash>0&&evasive.slide>.45&&up.x-evasive.x>1.5&&Math.abs(up.z-evasive.z)<.6,'Jump into directional evade')
    await reset();await kb.press('Space');await step(.24)
    await kb.down('KeyJ')
    const flight=await trace(2.25)
    const full=flight.at(-1)
    assert.ok(full.casting&&full.air&&full.charge===1&&full.y>1&&!full.jump)
    assert.ok(flight.slice(1).every((s,i)=>Math.abs(s.y-flight[i].y)<.48),'Discontinuous jump into hover')
    await kb.up('KeyJ')
    const release=await step(.1)
    assert.ok(!release.casting&&release.casts===1&&release.release>0)
    await reset();await kb.press('Space');assert.ok((await step(.3)).jump)
    await reset()
    await kb.press('KeyV');await kb.press('Space')
    const view=await step()
    assert.ok(view.view&&view.demo)
    await kb.press('KeyB');await kb.press('Space')
    const changed=await step()
    assert.ok(!changed.demo&&changed.toon!==view.toon)
    await kb.press('KeyB');await kb.press('KeyV')
    const final=await step()
    assert.ok(!final.view&&final.toon===view.toon&&final.grounded&&!final.jump&&!final.casting)
    console.log('PASS jump buffer, touch, airborne dodge, jump to spell, midair reset, studio Space and B;',final.frames,'frames')
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
