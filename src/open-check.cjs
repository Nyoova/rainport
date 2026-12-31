'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const out=process.env.RAIN_QA||require('node:os').tmpdir()
const file=path.join(__dirname,'../docs/index.html')
function probe(){
 window.requestAnimationFrame=()=>{}
 const draw=weather.draw.bind(weather)
 weather.draw=()=>{}
 const h=player,a=air
 const press=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
 const check=(ok,name)=>{if(!ok)throw Error(name+' '+JSON.stringify(current()))}
 const current=()=>({mode,p:h.p.toArray().map(x=>+x.toFixed(2)),vy:+h.vy.toFixed(2),speed:+h.v.length().toFixed(2),air:a.active,tied:!!a.anchor,ward:wardName(h.p.x,h.p.z),kills,count:foes.length})
 const wait=(seconds,fps=30)=>{
  for(let i=0;i<Math.round(seconds*fps);i++){
   tick(1/fps)
   if(!Number.isFinite(h.p.length()+camera.fov+camera.position.length())||h.p.y<-.05||roofAt(h.p.x,h.p.z,-.04)>h.p.y+.015)throw Error('City penetration '+JSON.stringify(current()))
  }
 }
 window.snapCity=()=>{draw(time,0);return canvas.toDataURL('image/jpeg',.93).split(',')[1]}
 window.testCity=name=>{
  if(name==='spawn'){
   wait(.3)
   check(mode==='ready'&&h.p.y>50&&a.swing&&!a.anchor,'Staging')
   check(foes.length>4&&foes.some(e=>e.p.y>40),'No aerial patrol')
   const heights=district.buildings.map(b=>b.h)
   const b=district.bounds
   check(max(...heights)>125&&min(...heights)<14&&(b.maxX-b.minX)*(b.maxZ-b.minZ)>1e6,'Scale')
   return {...current(),city:[heights.length,min(...heights),max(...heights)],currents:a.columns.length}
  }
  if(name==='dive'){
   press('KeyX')
   wait(1.38,60)
   check(h.vy< -40&&h.p.y>10,'Dive')
  }else if(name==='catch'){
   while(h.p.y>9&&a.swing)wait(1/60,60)
   press('KeyX',false);press('KeyG')
   check(!!a.anchor,'no catch')
   wait(.31,60)
   check(a.swing&&h.v.length()>38,'converted speed')
  }else if(name==='skyline'){
   clearInput();reset();press('KeyU');press('Space');press('KeyW')
   wait(6)
   check(h.p.y>115,'Unreachable skyline')
  }else if(name==='route'){
   press('Space',false)
   h.safe=120
   wait(31)
   check(h.p.z< -315&&foes.length>=6&&mode==='play','Blocked avenue')
   check(foes.some(e=>!e.dead&&flat(e.p,h.p)<60),'No patrol after flight')
  }else if(name==='roof'){
   clearInput();reset();begin()
   const b=district.buildings.find(o=>o.h>110&&o.w>15&&o.d>15&&o.z>200&&o.z<440&&abs(o.x)<128)
   h.p.set(b.x,b.h+9,b.z);h.v.set(0,0,0);h.vy=-8;h.safe=30;initCamera()
   wait(1.2)
   check(!a.active&&abs(h.p.y-b.h)<.01&&h.grounded&&camera.position.y>b.h,'Roof landing')
   press('Space');press('Space',false);wait(.35)
   check(h.p.y>b.h+1,'Roof jump')
   wait(.7);check(abs(h.p.y-b.h)<.02,'Roof return')
  }else if(name==='spell'){
   const floor=h.floorY
   for(let i=1;i<=4;i++){
    press('Digit'+i);press('KeyJ');wait(.17);press('KeyJ',false)
    check(!!storm&&abs(storm.p.y-floor)<.22,'Wrong cast plane '+i)
    wait(3.3)
    check(!storm&&h.grounded&&abs(h.p.y-floor)<.02,'Failed to settle '+i)
   }
  }else if(name==='edge'){
   h.p.z= h.p.z-(district.buildings.find(b=>b.x===h.p.x&&b.z===h.p.z).d/2-1)
   press('KeyW');wait(.64)
   check(a.swing&&!a.anchor&&h.vy< -3,'Roof walk-off')
  }else if(name==='wind'){
   clearInput();reset();press('KeyU')
   const c=a.columns.find(o=>o.height>100)
   h.p.set(c.x,5,c.z);h.v.set(0,0,0);a.speed=0;h.vy=0
   press('KeyS');press('Space');wait(2)
   check(h.p.y>47,'Wind ascent')
  }else if(name==='endless'){
   clearInput();reset();begin()
   h.p.set(-414,0,-315);landSilk(h,a);initCamera();h.safe=200
   wait(1.1)
   for(let pass=0;pass<7;pass++){
    for(const e of foes)if(!e.dead)hit(e,99999,true)
    wait(3.1)
    check(mode==='play'&&foes.some(e=>!e.dead)&&!stageClear,'Stopped spawning')
    check(document.querySelectorAll('#tags > *').length===foes.length,'Leaking HUD')
   }
   check(kills>40&&foes.length<30,'Endless count')
  }else if(name==='rescue'){
   const before=kills
   const attacker=foes.find(e=>!e.dead)
   attacker.p.copy(h.p);attacker.aim.copy(h.p);attacker.area=3
   h.hp=1;h.safe=0
   strike(attacker);wait(.1)
   check(mode==='play'&&h.hp===120&&h.p.y>45&&kills===before&&foes.length>3,'Rescue')
  }else if(name==='combat'){
   clearInput();reset();begin()
   for(let i=1;i<=4;i++){
    press('Digit'+i);press('KeyJ');press('KeyJ',false);wait(.18)
   }
   wait(1.5)
   check(casts>=4&&damage>0,'Aerial casts')
  }
  return current()
 }
}
async function run(){
 const mark='\nreset()\nrenderFrame(1/60)\n'
 const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 assert.equal(source.split(mark).length,2)
 const html=source.replace(mark,()=>'\n;('+probe.toString()+')()'+mark)
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--use-angle=swiftshader','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await b.newPage({viewport:{width:1024,height:576}}),errors=[]
  await page.addInitScript(()=>{let n=716;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)})
  page.on('pageerror',e=>errors.push(e.stack.slice(0,500)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
  await page.route('**/*',route=>route.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
  await page.goto('http://localhost/rainport/')
  assert.match(await page.title(),/开放世界/)
  assert.equal(await page.locator('#mapSwitch, #panelMapSwitch').count(),0)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#panel').isVisible())
  assert.deepEqual(await page.locator('.options > *').allTextContents(),['继续战斗','重新出发'])
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#panel').isHidden())
  assert.deepEqual(errors,[])
  for(const label of ['spawn','dive','catch','skyline','route','roof','spell','edge','wind','endless','rescue','combat']){
   console.log(label,JSON.stringify(await page.evaluate(x=>window.testCity(x),label)))
   if(process.argv.includes('--render')&&['spawn','catch','skyline','route','roof'].includes(label)){
    fs.writeFileSync(path.join(out,'open-'+label+'.jpg'),Buffer.from(await page.evaluate(()=>window.snapCity()),'base64'))
   }
   assert.deepEqual(errors,[])
  }
  console.log('PASS open Rainport')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
