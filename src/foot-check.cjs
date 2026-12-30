'use strict'
// node src/foot-check.cjs [fps]. Replay controlled trajectories against
// the character rig without starting a renderer or touching any save.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const Three=require('../runtime/three.cjs')
const fps=Number(process.argv[2]||60),dt=1/fps
const source=['atelier','skirt','locomotion','crimson'].map(name=>
 fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')).join('\n')
const stub=()=>()=>{},info={}
// Access foot joints on the QA copy only. Other secondary animation
// systems are downstream and need no art assets for this test.
const rig=Function('THREE','makeParasol','makeLocks','makeSleeves','dressLight','info',
 source.replace('const panels=draft()', 'const panels=[]')
 .replace('return function pose(state){','info.legs=legs;return function pose(state){')+
 '\nreturn createWeaver()')(Three,stub,stub,stub,()=>({charge(){}}),info)
const {abs,min,max,cos,sin,exp,hypot,atan2,PI}=Math
const V=(...args)=>new Three.Vector3(...args)
const soleVertices=[-12.22,3.38].flatMap(z=>[-.26,.26].map(x=>V(x,-13.26,z)))
const soles=info.legs.map(({foot})=>({
 foot,last:null,total:0,frames:0,steps:[],streak:0,delta:0
}))
let walk=false
const pathCode=fs.readFileSync(path.join(__dirname,'battle.js'),'utf8')
const limit=Function('hypot','lerp',pathCode.slice(pathCode.indexOf('function locomotionLimit'),pathCode.indexOf('function turnPlayer'))+';return locomotionLimit')(hypot,(a,b,t)=>a+(b-a)*t)
let speedX=0,speedZ=0,angle=0,clock=0
function frame(x,z,yaw,jumpTime){
 const jumping=jumpTime>=0&&jumpTime<16.4/21
 const yawGoal=yaw
 for(let remaining=dt;remaining>1e-8;remaining-=1/60){
  const h=min(1/60,remaining),k=1-exp(-(jumping?4.8:x||z?14:15)*h)
  const speed=limit(cos(angle)*x+sin(angle)*z,-sin(angle)*x+cos(angle)*z,+walk)
  if(!jumping&&speed*(x*speedX+z*speedZ)<-.05&&speedX**2+speedZ**2>.14){
   speedX*=exp(-25*h);speedZ*=exp(-25*h)
  }else{
   speedX+=(speed*x-speedX)*k;speedZ+=(speed*z-speedZ)*k
  }
  rig.root.position.x+=h*speedX;rig.root.position.z-=h*speedZ
  const dy=atan2(sin(yawGoal-angle),cos(yawGoal-angle))
  angle+=max(-8.5*h,min(8.5*h,dy*(1-exp(-11*h))))
 }
 const vy=jumping?8.2-21*jumpTime:0
 const land=jumpTime>=16.4/21?max(0,1-(jumpTime-16.4/21)*5.4):0
 rig.root.position.y=jumping?jumpTime*(8.2-10.5*jumpTime):0
 rig.root.rotation.y=angle
 const mx=(cos(angle)*speedX+sin(angle)*speedZ)
 const mz=(-sin(angle)*speedX+cos(angle)*speedZ)
 const mps=hypot(mx,mz),speed=min(1,mps/limit(mx,mz,+walk)),norm=speed/(mps||1)
 rig.update(dt,{time:clock+=dt,forward:mz*norm,strafe:mx*norm,mx:mx*norm,mz:mz*norm,speed,mps,walk:+walk,jump:+jumping,vy,land,grounded:!jumping})
 rig.root.updateMatrixWorld(true)
 return !jumping
}
function endContact(s){
 if(s.streak){s.steps.push(s.delta);s.streak=0;s.delta=0}
 s.last=null
}
function sample(label,time,pattern){
 for(const s of soles){s.steps=[];s.frames=s.total=0}
 let contact=0,ground=0,error=0,lowest=0,minKnee=Infinity,minFoot=Infinity
 for(let i=0;i<time*fps;i++){
  const [x,z,yaw=0,jumpTime=-1]=pattern(i*dt)
  const grounded=frame(x,z,yaw,jumpTime)
  if(grounded)ground++
  let closest=Infinity
  for(const s of soles){
   const low=soleVertices.map(v=>v.clone().applyMatrix4(s.foot.matrixWorld).multiplyScalar(100))
   const h=min(...low.map(v=>v.y))
   assert.ok(Number.isFinite(h));lowest=min(lowest,h)
   closest=min(closest,abs(h))
   if(!grounded||abs(h)>.65){endContact(s);continue}
   // Measure the material point that is in contact now against the same
   // point on the previous frame. Rolling a heel is not skating.
   const heel=low[2].y<low[0].y
   const mark=heel?low[2]:low[0]
   if(s.last){
    const old=heel?s.last[2]:s.last[0]
    const d=hypot(mark.x-old.x,mark.z-old.z)
    s.total+=d;s.delta+=d;s.streak++;s.frames++
   }
   s.last=low
  }
  const feet=info.legs.map(l=>l.foot.getWorldPosition(V()))
  minFoot=min(minFoot,feet[0].distanceTo(feet[1])*100)
  const knees=info.legs.map(l=>l.shin.getWorldPosition(V()))
  minKnee=min(minKnee,knees[0].distanceTo(knees[1])*100)
  if(grounded&&closest<=.65){contact++;error+=closest}
 }
 soles.forEach(endContact)
 const slide=soles[0].total+soles[1].total,steps=soles.flatMap(o=>o.steps)
 const duty=100*contact/ground
 const line=[label,steps.length,duty.toFixed(1),(error/contact).toFixed(3),lowest.toFixed(3),
  (slide/max(1,steps.length)).toFixed(2),max(0,...steps).toFixed(2),minKnee.toFixed(2),minFoot.toFixed(2)]
 console.log(line.join('\t'))
 if(fps===30||fps===60){
  const avg=slide/max(1,steps.length)
  assert.ok(steps.length&&minFoot>7&&minKnee>9,label+' missing contacts or overlapping feet')
  if(!['Accel','Pivot','Cut','Land'].includes(label)){
   if(walk)assert.equal(duty,100,label+' lost ground during a walking stride')
   assert.ok(avg<(walk?.25:3.5),label+' steady stride skates')
  }else if(label!=='Accel')assert.ok(avg<5,label+' excessive recovery slip')
 }
}
function settle(x=0,z=0){for(let i=0;i<fps;i++)frame(x,z,0,-1)}
console.log('cm @ '+fps+'fps. Contact within 0.65cm, consecutive samples only for slip.')
console.log('Action\tSteps\tDuty%\tGap\tMinY\tSlip\tWorst\tKnees\tFeet')
for(walk of [true,false]){
 console.log(walk?'Walk':'Run')
for(const [label,x,z] of [['Front',0,1],['Back',0,-1],['Left',-1,0],['Right',1,0],['Diag',.707,.707],['DiagL',-.707,.707],['RevR',.707,-.707],['RevL',-.707,-.707]]){
 settle(x,z);sample(label,4,()=>[x,z])
}
settle();sample('Accel',4,t=>[0,t%1<.48?1:0])
settle();sample('Pivot',4,t=>[0,0,t%1.25<.62?PI:0])
settle();sample('Cut',4,t=>[t%1<.5?1:-1,0,t%1<.5?0:PI*.8])
settle();sample('Land',4,t=>[0,.77,0,t%1.35-.18])
}
