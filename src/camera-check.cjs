'use strict'
// node src/camera-check.cjs [seed]
// Exercise the published single-file build, on one offline page. Keep the
// simulation and controls intact, limiting GPU work to selected keyframes.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const file = path.join(__dirname, '../docs/index.html')
const seed = Number(process.argv[2] || 233) >>> 0

// Inserted inside the game's closure, with read-only access to play state.
function instrument(){
  const realRender=weather.draw.bind(weather)
  let paint=true,frames=0,renders=0
  weather.draw=(...args)=>{
    if(!paint)return
    realRender(...args)
    paint=false
    renders++
  }
  window.requestAnimationFrame=callback=>{window.runFrame=callback}
  function state(){
    const h=player
    const warnings=foes.filter(e=>!e.dead && !e.carried && e.warn>0 &&
      flat(e.aim,h.p)<e.area+.48)
    const nums=[look,time,elapsed,damage,h.hp,h.yaw,h.charge,h.dash,h.recovery,
      lens.steer,lens.drive,lens.boom,lens.focus,lens.safeDistance,lens.pitchOffset,
      camera.fov,camera.rotation.x,camera.rotation.y,camera.rotation.z,
      ...camera.position.toArray(),...camera.matrixWorld.elements,...camera.projectionMatrix.elements,
      ...h.p.toArray(),...h.dest.toArray(),...h.v.toArray(),...h.tip.toArray(),...h.hand.toArray()]
    if(storm)nums.push(...storm.p.toArray(),storm.time,storm.elapsed,storm.radius)
    for(const e of foes)nums.push(...e.p.toArray(),e.hp,e.warn,e.yaw)
    for(const o of props)nums.push(o.x,o.z,o.hp)
    if(!nums.every(Number.isFinite))throw Error('Non-finite state at frame '+frames+' on wave '+(stage+1))
    return {frames,renders,mode,time,cinema,stage,stageClear,elapsed,casts,kills,damage,broken,
      hp:h.hp,pos:h.p.toArray(),yaw:camera.rotation.y,pitch:camera.rotation.x,fov:camera.fov,
      look,manual:lens.manual,drag:lens.drag,focus:lens.focus,boom:lens.boom,drive:lens.drive,
      casting:h.casting,charge:h.charge,recovery:h.recovery,stacks:h.stacks,dash:h.dash,
      danger:warnings.some(e=>e.warn<.32),remaining:foes.filter(e=>!e.dead).length,
      storm:storm&&{time:storm.time,level:storm.level,elapsed:storm.elapsed,
        dist:flat(h.p,storm.p),z:storm.p.z,held:storm.held.length,
        cars:storm.held.filter(o=>o.kind==='car').length}}
  }
  window.walk=([seconds,fps,draw,trace])=>{
    const rows=[]
    let s=state()
    for(let i=0,n=Math.round(seconds*fps);i<n;i++){
      if(draw && i===n-1)paint=true
      window.runFrame(last+1000/fps)
      frames++
      s=state()
      if(trace)rows.push(s)
    }
    return trace?rows:s
  }
}
function probe(){
  const marker='\nreset()\nrenderFrame(1/60)\n'
  const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
  assert.equal(html.split(marker).length,2,'Unrecognised game bootstrap. Check the built HTML.')
  const random='let qaSeed='+seed+';Math.random=()=>((qaSeed=Math.imul(1664525,qaSeed)+1013904223>>>0)/4294967296);'
  return html.replace('<script>',()=>'<script>'+random)
    .replace(marker,()=>'\n;('+instrument.toString()+')()'+marker)
}
const degrees=x=>+(180*x/Math.PI).toFixed(3)
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))
const dist=(a,b)=>Math.hypot(a.pos[0]-b.pos[0],a.pos[2]-b.pos[2])
async function main(){
  const html=probe(),errors=[]
  const browser=await chromium.launch({channel:'msedge',headless:true,args:[
    '--mute-audio','--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent(html,{waitUntil:'domcontentloaded'})
    const check=()=>assert.deepEqual(errors,[],'Browser error: '+errors.join('\n').slice(0,600))
    check()
    const step=async(seconds=0,fps=30,paint=false,trace=false)=>{
      const result=await page.evaluate(args=>window.walk(args),[seconds,fps,paint,trace])
      check()
      return result
    }
    const kb=page.keyboard,mouse=page.mouse
    const click=async id=>{
      const box=await page.locator('#'+id).boundingBox()
      assert.ok(box,'Missing button #'+id)
      await mouse.click(box.x+box.width/2,box.y+box.height/2)
    }
    async function restart(){
      if((await step()).mode==='play')await kb.press('Escape')
      await click('retry')
      const s=await step(.1)
      assert.equal(s.mode,'play')
      assert.ok(s.hp===120 && !s.storm && !s.casting && s.casts===0 && s.stage===0 && s.kills===0)
      return s
    }
    let s=await step(.1)
    assert.equal(s.mode,'ready')
    console.log('Seed',seed)
    await kb.press('KeyC')
    assert.notEqual((await step()).cinema,s.cinema)
    await click('view')
    assert.equal((await step()).cinema,s.cinema)
    await mouse.move(580,350)
    await mouse.down({button:'right'})
    await mouse.move(844,463,{steps:7})
    const drag=await step(.22)
    await mouse.up({button:'right'})
    const orbit=await step(.16)
    assert.ok(drag.drag!==null && orbit.drag===null && orbit.manual>0 && orbit.dash===0)
    assert.ok(turn(orbit.yaw,s.yaw)>.44 && Math.abs(orbit.pitch-s.pitch)>.15,'Orbit did not change both axes')
    console.log('RMB orbit (degrees)',{yaw:degrees(turn(orbit.yaw,s.yaw)),pitch:degrees(orbit.pitch-s.pitch)})
    await kb.press('KeyW')
    await restart()

    // The mouse and keyboard paths must each preserve charge through a dash.
    for(const key of ['mouse','KeyJ']){
      const start=await step()
      if(key==='mouse'){await mouse.move(631,395);await mouse.down()}
      else await kb.down(key)
      await kb.down('KeyA')
      const moving=await step(.57)
      assert.ok(moving.casting && moving.charge>.2 && dist(start,moving)>1)
      await kb.press('ShiftLeft')
      const dodging=await step(.2)
      assert.ok(dodging.casting && dodging.dash>0 && dodging.charge>moving.charge && dist(moving,dodging)>2)
      await kb.up('KeyA')
      const full=await step(1.65,30,key==='mouse')
      assert.ok(full.casting && full.charge===1 && full.pos[1]>1 && full.focus>.3)
      if(key==='mouse')await mouse.up()
      else await kb.up(key)
      const launched=await step(.87,30,key==='mouse')
      assert.ok(!launched.casting && launched.storm?.level===2 && launched.storm.held>0)
      console.log(key,'walk/dash (m)',dist(start,moving).toFixed(2),dist(moving,dodging).toFixed(2),
        'levitation',full.pos[1].toFixed(2),'caught',launched.storm.held,'cars',launched.storm.cars)
      if(key==='mouse'){
        await kb.press('Escape')
        const frozen=await step(.7)
        assert.equal(frozen.mode,'pause')
        assert.equal(frozen.storm.time,launched.storm.time)
        assert.equal(frozen.time,launched.time)
        await click('resume')
        s=await step(4.7,20)
        assert.ok(s.storm && s.storm.time>0,'Storm ended before natural expiry')
      }else{
        await mouse.click(590,380)
        assert.ok((await step()).storm.time<=.61,'Early collapse did not shorten the storm')
      }
      s=await step(.83)
      assert.ok(!s.storm && s.casts===1 && s.damage>0 && s.broken>0)
      console.log(key==='mouse'?'Auto collapse':'Early collapse',{kills:s.kills,broken:s.broken,damage:s.damage})
      await restart()
    }

    // Run straight through a fixed vortex centre, without repositioning any
    // actors. Report both input heading and the rendered yaw with shoulder bias.
    await kb.down('KeyJ')
    await step(.91)
    await kb.up('KeyJ')
    await kb.down('KeyW')
    const samples=await step(3.1,60,false,true)
    await kb.up('KeyW')
    const nearest=Math.min(...samples.map(f=>f.storm.dist))
    const maxStep=(field,rows)=>Math.max(...rows.slice(1).map((s,i)=>turn(rows[i][field],s[field])))
    const near=samples.filter(f=>f.storm.dist<2.65)
    assert.ok(near.length>5 && nearest<1.5 && near[0].pos[2]>near[0].storm.z && near.at(-1).pos[2]<near.at(-1).storm.z,
      'Route did not cross the centre closely enough')
    console.log('Crossing at 60 Hz',{nearest:nearest.toFixed(3),steps:near.length,
      nearYawDeg:degrees(maxStep('yaw',near)),nearLookDeg:degrees(maxStep('look',near)),
      maxYawDeg:degrees(maxStep('yaw',samples))})
    assert.ok(degrees(maxStep('yaw',near))<2 && degrees(maxStep('yaw',samples))<4,'Automatic camera jumped')
    await restart()

    // No world edits or synthesized damage. Hold until full, keep guards in
    // the updraft longer, and spend a dodge when an attack is about to land.
    const visited=new Set()
    let held=false,dodges=0
    s=await step()
    for(let i=0;i<700 && s.mode==='play';i++){
      if(!visited.has(s.stage)){
        visited.add(s.stage)
        console.log('Wave',s.stage+1,{hp:s.hp,kills:s.kills,casts:s.casts,elapsed:s.elapsed.toFixed(2)})
      }
      if(s.danger && s.stacks>=1 && !s.dash){
        const dir=dodges++%2?'KeyA':'KeyD'
        await kb.down(dir);await kb.press('ShiftLeft');await kb.up(dir)
      }
      if(!s.storm && !held && !s.stageClear && s.remaining && s.recovery<=0){
        await kb.down('KeyJ');held=true
      }else if(held && s.charge===1){
        await kb.up('KeyJ');held=false
      }else if(s.storm && s.storm.elapsed>(s.stage===1?3.4:1.8) && s.storm.time>.63){
        await kb.press('KeyJ')
      }
      s=await step(.15,20)
    }
    if(held)await kb.up('KeyJ')
    const outcome=await page.textContent('h2')
    console.log(outcome,{frames:s.frames,renders:s.renders,hp:s.hp,kills:s.kills,damage:s.damage,
      objects:s.broken,casts:s.casts,dodges,elapsed:s.elapsed.toFixed(2)})
    assert.equal(s.mode,'end')
    assert.ok(visited.size===3 && s.hp>0 && s.kills>0 && s.remaining===0 && s.stageClear,'Strategy did not finish all waves')
    await restart()
    check()
    console.log('PASS')
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
