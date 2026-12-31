'use strict'
// Run the real input, controllers and skeleton at a fixed timestep.
// --frames captures the cast against the street, looking back at the caster.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const file=process.env.RAIN_BUILD||path.join(__dirname,'../docs/index.html')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
function probe(){
 const paint=weather.draw.bind(weather),h=player
 weather.draw=()=>{}
 window.requestAnimationFrame=()=>{}
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
 window.testCast=({fps,hold,photos,slot=1,moving=false})=>{
  clearInput();reset()
  const dt=1/fps,rows=[],shots=[]
  const sampleTimes=[.12,.47,1.22,2.3,hold+.12,hold+.36,hold+.88,hold+1.5,hold+1.605,hold+1.88].map(t=>Math.round(t*fps))
  for(let i=0;i<fps*.4;i++)tick(dt)
  let level,top=0,lowest=0,last=null,peak=[0,0,0],peakStep=[0,0,0],contact=0
  key('Digit'+slot);key('Digit'+slot,false)
  if(moving)key('KeyA')
  key('KeyJ')
  const span=Math.round(hold*fps)
  for(let i=0;i<span+Math.round(fps*2);i++){
   if(i===span){
    key('KeyJ',false)
    level=storm?.level
    if(!storm||casts!==1)throw Error('Missing key-up release')
   }
   if(moving&&i===Math.floor(fps*.44))key('ShiftLeft')
   if(moving&&i===Math.floor(fps*.62)){key('ShiftLeft',false);key('KeyA',false)}
   tick(dt)
   top=Math.max(top,h.p.y);lowest=Math.max(lowest,h.rite?.settle||0)
   const offset=obj=>obj.getWorldPosition(V()).sub(h.p)
   const p=[offset(rig.hand),offset(rig.grasp),offset(rig.tip)]
   contact=Math.max(contact,p[1].distanceTo(offset(rig.shaft)))
   if(!Number.isFinite(h.p.y+camera.fov+contact+p[0].length()+p[2].length()))throw Error('Invalid pose')
   if(last)p.forEach((v,j)=>{const d=v.distanceTo(last[j]);if(d>peak[j]){peakStep[j]=i;peak[j]=d}})
   last=p
   if(sampleTimes.includes(i)){
    rows.push([i,h.p.y,...p[0].toArray(),...p[2].toArray()].map(x=>+x.toFixed(2)))
    if(photos){
     const v=V(-2.63,1.71,-3.76).applyQuaternion(rig.root.quaternion)
     camera.position.copy(h.p).add(v)
     camera.fov=43;camera.lookAt(up(h.p,1.29));camera.updateProjectionMatrix();camera.updateMatrixWorld()
     paint(time,0)
     shots.push(canvas.toDataURL('image/jpeg',.945).split(',')[1])
    }
   }
  }
  return {rows,shots,peak:peak.map(x=>+x.toFixed(3)),peakStep,contact,level,top,lowest,returned:!h.rite,h:h.p.y,casts}
 }
}
async function main(){
 const marker='\nreset()\nrenderFrame(1/60)\n'
 const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').replace('<script>',()=>'<script>let qaSeed=233;Math.random=()=>((qaSeed=Math.imul(qaSeed,1664525)+1013904223>>>0)/4294967296);')
 .replace(marker,()=>'\n;('+probe.toString()+')()'+marker)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-gpu-watchdog','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage({viewport:{width:768,height:432},deviceScaleFactor:1,offline:true}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent(html,{waitUntil:'domcontentloaded'})
  const photos=process.argv.includes('--frames')
  for(const [fps,hold,slot,moving] of (photos?[[60,2.48,1]]:[[60,2.48,1],[30,.08,2],[60,1.1,3],[30,2.48,4,true]])){
   const result=await page.evaluate(arg=>window.testCast(arg),{fps,hold,slot,moving,photos})
   const {rows,shots,peak,peakStep,contact,level,h,casts}=result
   assert.deepEqual(errors,[])
   console.log({fps,hold,slot,peak,peakStep,h,level,casts})
   if(photos){
    console.log(JSON.stringify(rows))
    shots.forEach((data,i)=>fs.writeFileSync(path.join(out,(process.env.RAIN_BUILD?'prior-':'ritual-')+i+'.jpg'),Buffer.from(data,'base64')))
   }
   assert.ok(contact<1e-5&&casts===1)
   assert.equal(level,hold<.2?0:hold<2?1:2)
   assert.ok(Math.abs(h)<.001 && result.returned,'cast did not settle')
   if(!moving&&hold>2){
    assert.ok(result.top>1.4 && result.lowest>.95,'missed full lift or weight transfer')
    assert.ok(peak[0]<.16 && peak[1]<.12 && peak[2]<.16,'discontinuous hand or canopy')
   }
   if(hold<.2)assert.ok(result.top<.16,'tap incorrectly levitated')
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
