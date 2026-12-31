'use strict'
// Replay the same key changes at fixed dt. Compare in player-relative metres,
// so a fast dive does not count as the arm teleporting.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
const file=process.env.RAIN_BUILD||path.join(__dirname,'../docs/index.html')
function probe(){
 window.requestAnimationFrame=()=>{}
 const draw=weather.draw.bind(weather)
 weather.draw=()=>{}
 const press=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
 const h=player
 window.launchProbe=({fps,key,run,cut})=>{
  clearInput();reset()
  if(run)press('KeyW')
  press(key)
  const points=[],round=x=>+x.toFixed(2)
  const dt=1/fps
  for(let i=1;i<=fps*2.2;i++){
   if(cut&&i>fps*.11){press(key,false);cut=false}
   tick(dt)
   points.push({t:round(i*dt),x:round(h.p.x),y:round(h.p.y),z:round(h.p.z),v:round(h.v.length()),vy:round(h.vy),
    load:round(air.tension),beat:round(air.liftBeat||0),hook:!!air.anchor,phase:round(air.phase),spread:round(rig.spread),angle:round(camera.fov)})
  }
  return points
 }
 window.study=({fps,film,review})=>{
  clearInput();reset()
  const log=[],frames=[],dt=1/fps
  let last,frame=0
  const pos=obj=>obj.getWorldPosition(V()).sub(h.p)
  const sample=(label,seconds,events=[],capture=false)=>{
   for(const k of events)press(k.replace('-',''),!k.startsWith('-'))
   for(let n=0;n<Math.round(seconds*fps);n++){
    tick(dt)
    const p=[pos(rig.hand),pos(rig.grasp),pos(rig.tip)]
    const gap=pos(rig.shaft).distanceTo(p[1])
    const d=last?p.map((v,i)=>v.distanceTo(last[i])):[0,0,0]
    if(!Number.isFinite(gap+rig.spread+d[0]+d[1]+d[2])||gap>1e-4)throw Error('Invalid grip '+gap+' at '+frame)
    log.push({label,n,frame:frame++,y:h.p.y,v:h.v.length(),vy:h.vy,attached:!!air.anchor,swing:air.swing,flight:air.active,d,spread:rig.spread})
    last=p
    if(film&&capture&&n%2===0&&(!review||[0,6,12].includes(n))){
     camera.position.copy(h.p).add(V(3.98,1.94,-1.34))
     camera.fov=41;camera.lookAt(up(h.p,1.2));camera.updateProjectionMatrix();camera.updateMatrixWorld()
     draw(time,0)
     frames.push(canvas.toDataURL('image/jpeg',.948).split(',')[1])
    }
   }
  }
  sample('start',.5)
  sample('dive',1.1,['KeyX'])
  sample('plunge',.32,[],true)
  sample('catch',.45,['-KeyX','KeyG'],true)
  sample('release',.28,['-KeyG'],true)
  sample('sail',.48,['KeyU','-KeyU'],true)
  sample('recatch',.38,['KeyG'],true)
  sample('cut',.21,['-KeyG','KeyD'],true)
  sample('change',.4,['KeyG'],true)
  sample('open',.6,['-KeyD','-KeyG','KeyU','-KeyU'],true)
  sample('descend',4,['KeyU','-KeyU'])
  sample('ground',.35,['KeyW'])
  sample('takeoff',.47,['KeyG'])
  sample('fly',.45,['-KeyG','KeyU','-KeyU'])
  sample('spell',.44,['Digit2','KeyJ'])
  sample('recover',.4,['-KeyJ'])
  window.framesQA=frames
  return log
 }
}
async function main(){
 const marker='\nreset()\nrenderFrame(1/60)\n'
 const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 .replace('<script>',()=>'<script>let qaSeed=233;Math.random=()=>((qaSeed=Math.imul(qaSeed,1664525)+1013904223>>>0)/4294967296);')
 .replace(marker,()=>'\n;('+probe.toString()+')()'+marker)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
 const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>route.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
 if(process.argv.includes('--launch')){
  for(const open of [false,true]){
   await page.goto('http://localhost/rainport/?world='+(open?'open':'classic')+'#swing')
   let top
   for(const fps of [60,30])for(const [key,run,cut] of [['KeyG',false,false],['Space',true,false],['KeyG',false,true]]){
    const data=await page.evaluate(arg=>window.launchProbe(arg),{fps,key,run,cut})
    const first=data.find(o=>o.hook),apex=data.reduce((a,b)=>a.y>=b.y?a:b)
    const low=data.find(o=>o.phase>0&&o.hook)
    const peak=data.reduce((a,b)=>a.beat>b.beat?a:b)
    console.log(open?'roof':'street',key,cut?'cut':'pull',fps,'anchor',first?.t,'apex',apex.y,apex.t,'peak',peak.beat,'pass',low?.t)
    if(fps===60&&!cut&&(!open||!run))console.log(data.filter((o,i)=>[1,4,7,10,15,19,26,42,65,81,96,127].includes(i)).map(o=>[o.t,o.y,o.v,o.vy,o.load,o.angle].join('/')).join(' '))
    if(!process.env.RAIN_BUILD){
     assert.ok(first&&peak.beat>.88&&peak.t<.28,'missing initial pull')
     if(cut){
      const coast=data.filter(o=>o.t>.12&&o.t<.33)
      assert.ok(coast.every((o,i)=>!o.hook&&!o.beat&&(!i||o.vy<coast[i-1].vy)),'pull after release')
     }else if(!run){
      const shot=data.find(o=>o.t>=.17)
      assert.ok(shot.vy>(open?7:18)&&shot.v>(open?25:15),'weak lift')
      if(top)assert.ok(Math.abs(top-shot.v)<.5,'unstable launch velocity')
      top=shot.v
     }
    }
    assert.deepEqual(errors,[])
   }
  }
  return
 }
 const review=process.argv.includes('--review'),film=review||process.argv.includes('--film')
 for(const fps of film?[60]:[60,30]){
  await page.goto('http://localhost/rainport/?world=open#swing')
  const rows=await page.evaluate(arg=>window.study(arg),{fps,film,review})
  assert.deepEqual(errors,[])
  console.log(fps+' Hz',rows.length+' frames')
  for(const label of new Set(rows.map(x=>x.label))){
   const group=rows.filter(x=>x.label===label),end=group.at(-1)
   const peaks=[0,1,2].map(i=>group.reduce((a,b)=>b.d[i]>a.d[i]?b:a))
   console.log(label,end.attached?'hook':end.swing?'loose':end.flight?'glide':'land',+end.y.toFixed(1),+end.v.toFixed(1),...peaks.map((r,i)=>r.d[i].toFixed(3)+'@'+r.n))
  }
  if(!process.env.RAIN_BUILD){
   assert.ok(rows.some(o=>o.label==='catch'&&o.attached&&o.v>38),'missing dive conversion')
   assert.ok(rows.some(o=>o.label==='recatch'&&o.attached),'no glider catch')
   assert.ok(rows.some(o=>o.label==='descend'&&!o.flight),'no landing')
   for(const {label,n,d} of rows)for(const [i,limit] of [18,14,22].entries())
    assert.ok(d[i]*fps<limit,'pose jump at '+label+' / '+n+' '+d)
  }
  if(process.argv.includes('--log'))fs.writeFileSync(path.join(out,'motion-'+fps+'.json'),JSON.stringify(rows))
  if(film){
   const count=await page.evaluate(()=>window.framesQA.length)
   for(let i=0;i<count;i++)fs.writeFileSync(path.join(out,(review?'weave-r':'weave-f')+String(i).padStart(3,'0')+'.jpg'),Buffer.from(await page.evaluate(i=>window.framesQA[i],i),'base64'))
   console.log('Captured '+count+(review?' samples':' frames at 30fps'))
  }
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
