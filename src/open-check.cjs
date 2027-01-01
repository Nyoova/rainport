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
 const current=()=>({mode,p:h.p.toArray().map(x=>+x.toFixed(2)),vy:+h.vy.toFixed(2),speed:+h.v.length().toFixed(2),air:a.active,tied:!!a.anchor,ward:wardName(h.p.x,h.p.z),kills,count:foes.length,stageClear,casts})
 function emptyCity(){
  check(foes.length===0&&kills===0&&!stageClear,'Enemy or clear state in free roam')
  check(mode!=='end'&&h.hp===120,'Unexpected combat or result')
  check(!document.querySelector('#tags > *, .tag'),'Enemy label left on screen')
 }
 const wait=(seconds,fps=30)=>{
  emptyCity()
  for(let i=0;i<Math.round(seconds*fps);i++){
   tick(1/fps)
   emptyCity()
   if(!Number.isFinite(h.p.length()+camera.fov+camera.position.length())||h.p.y<-.05||roofAt(h.p.x,h.p.z,-.04)>h.p.y+.015)throw Error('City penetration '+JSON.stringify(current()))
  }
 }
 window.snapCity=()=>{draw(time,0);return canvas.toDataURL('image/jpeg',.93).split(',')[1]}
 window.testCity=name=>{
  if(name==='spawn'){
   wait(.3)
   check(mode==='ready'&&h.p.y>50&&a.swing&&!a.anchor,'Staging')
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
   for(let i=0;i<180&&h.p.y>9&&a.swing;i++)wait(1/60,60)
   check(a.swing&&h.p.y<=9,'Could not reach street')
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
   wait(31)
   check(h.p.z< -315&&a.active&&mode==='play','Blocked avenue')
  }else if(name==='roof'){
   clearInput();reset();begin()
   const b=district.buildings.find(o=>o.h>110&&o.w>15&&o.d>15&&o.z>200&&o.z<440&&abs(o.x)<128)
   h.p.set(b.x,b.h+9,b.z);h.v.set(0,0,0);h.vy=-8;initCamera()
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
  }else if(name==='street'){
   clearInput();reset();begin()
   h.p.set(-414,0,-315);h.v.set(0,0,0);landSilk(h,a);initCamera()
   wait(24)
   check(mode==='play'&&!a.active&&h.grounded,'Street should remain playable')
  }else if(name==='restart'){
   check((mode==='play'||mode==='ready')&&h.p.y>50&&a.swing&&!a.anchor,'Restart from the pause menu')
   wait(.2)
   press('KeyG');wait(.24,60)
   check(mode==='play'&&a.swing&&!!a.anchor,'Could not swing after restart')
   press('KeyG',false);wait(.1)
   check(!a.anchor&&a.active,'Swing release after restart')
  }else if(name==='sky-spells'){
   const before=casts
   for(let i=1;i<=4;i++){
    press('Digit'+i);press('KeyJ');press('KeyJ',false);wait(.18)
    check(casts===before+i&&a.active,'Aerial cast without targets '+i)
   }
   wait(1.5)
   check(mode==='play','Interrupted after casting')
  }
  emptyCity()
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
  assert.equal(await page.locator('#mapSwitch, #panelMapSwitch, #swap, #display, #view, #mouseView').count(),0)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#panel').isVisible())
  assert.deepEqual(await page.locator('.options > *').allTextContents(),['继续游戏','重新出发'])
  assert.doesNotMatch(await page.locator('#panel').innerText(),/换敌|锁定及解锁|切换鼠标跟随|击破|最高连击/)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#panel').isHidden())
  assert.deepEqual(errors,[])
  for(const label of ['spawn','dive','catch','skyline','route','roof','spell','edge','wind','street','restart','sky-spells']){
   if(label==='restart'){
    await page.keyboard.press('Escape')
    await page.locator('#retry').click()
    assert.ok(await page.locator('#panel').isHidden())
   }
   console.log(label,JSON.stringify(await page.evaluate(x=>window.testCity(x),label)))
   assert.doesNotMatch(await page.locator('#goal').innerText(),/击破|封锁线|增援|击败/)
   if(process.argv.includes('--render')&&['spawn','catch','skyline','route','roof'].includes(label)){
    fs.writeFileSync(path.join(out,'open-'+label+'.jpg'),Buffer.from(await page.evaluate(()=>window.snapCity()),'base64'))
   }
   assert.deepEqual(errors,[])
  }
  console.log('PASS open Rainport without patrols, waves or target switching')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
