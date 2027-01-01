'use strict'
// The city normally switches to the aerial palette on spawn. Land first
// and exercise real key events, including early finish and late residue.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
function probe(){
 window.requestAnimationFrame=()=>{}
 const draw=weather.draw.bind(weather),gl=renderer.getContext(),press=(code,down=true)=>
  dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
 weather.draw=()=>{}
 function paint(){
  draw(time,storm?storm.scale*ease(storm.elapsed/.83)*ease(storm.time/.65):0)
  const error=gl.getError()
  if(error!==gl.NO_ERROR)throw Error('Failed to render, WebGL code '+error)
 }
 const wait=n=>{for(let i=0;i<n;i++)tick(1/30)}
 window.inkTest=({slot,level})=>{
  clearInput();reset();begin()
  player.p.set(0,0,250);player.v.set(0,0,0);landSilk(player,air);initCamera();wait(18)
  if(air.active||scars.length)throw Error('Incorrect initial state')
  press('Digit'+slot);press('Digit'+slot,false)
  press('KeyJ');wait([3,34,72][level]);paint()
  press('KeyJ',false)
  const id=storm?.id
  if(id!==groundBook[slot-1].id||storm.level!==level||casts!==1)throw Error('Unexpected release '+id)
  wait(24);paint()
  if(level===1){
   press('KeyJ');press('KeyJ',false)
   if(storm.time>.61)throw Error('Did not accept early finish')
  }
  let n=0
  while(storm&&n++<220)tick(1/30)
  if(storm||casts!==1)throw Error('Spell did not finish')
  wait(7);paint()
  if(!scars.some(s=>s.pigment===groundBook[slot-1].element))throw Error('Missing ground pigment '+id)
  wait(41);paint()
  if(!player.grounded||player.casting||player.release||player.p.y>.01)throw Error('Caster did not land')
  if(level===2){
   // Skip idle player simulation while advancing the street drying clock.
   for(let i=0;i<9;i++)rubble(1)
   if(scars.length)throw Error('Undried marks')
   paint()
  }
  return id
 }
}
async function run(){
 const src=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8').replace(/\r\n/g,'\n')
 const at='\nreset()\nrenderFrame(1/60)\n'
 assert.equal(src.split(at).length,2)
 const html=src.replace(at,()=>'\n;('+probe.toString()+')()'+at)
 const exe=process.env.RAIN_CHROMIUM
 const browser=await chromium.launch({...(exe?{executablePath:exe}:{channel:'msedge'}),
  headless:true,args:['--mute-audio','--disable-gpu-watchdog','--disable-background-networking','--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))})
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort())
  await page.goto('http://localhost/yunjing/')
  for(const slot of [1,2,3,4]){
   for(const level of [0,1,2]){
    const id=await page.evaluate(x=>window.inkTest(x),{slot,level})
    assert.deepEqual(errors,[])
    console.log('PASS',id,['tap','half + early finish','full + dry'][level])
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
