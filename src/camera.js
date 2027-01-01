// Movement follows this heading. Only mouse or touch input can steer it.
const lens={at:V(),eye:V(),drag:null,dragged:false,lastX:0,lastY:0,delta:0}
const airCut={arm:V(),from:V(),axis:V(0,1,0),mode:-1,left:0}
// Recoil is a short, real-time impulse, entirely downstream of input
// and aiming. Smaller impacts cannot restart a larger recoil in progress.
const recoil={age:1,power:0,side:0,point:V()}
function thump(point,strength){
 const d=point.distanceTo(player.p),power=strength*clamp(27/max(1,d),.16,1)
 if(power<recoil.power*exp(-recoil.age*11))return
 recoil.power=power;recoil.age=0;recoil.point.copy(point)
 recoil.side=clamp(side(look).dot(point.clone().sub(player.p))*.14,-1,1)
}
function initCamera(){
 recoil.power=lens.summon=0;recoil.age=1
 airCut.mode=-1;airCut.left=0
 Object.assign(lens,{airBank:0,airLength:5.7,arcFollow:0,pull:0,height:0,slide:0,pitchOffset:0,inputPitch:0,
   combat:0,range:13,aimed:false,manual:0,steer:0,safeDistance:1,impact:0,drag:null,dragged:false,delta:0,drive:0})
 lens.at.copy(player.p)
 lens.shoulderScale=1;lens.shoulderOffset=0;lens.clearanceLift=0;lens.clearWait=0
 camera.fov=52;camera.updateProjectionMatrix()
}
function manualStart(e){
 if(mode==='end'||mode==='pause'||lens.drag!==null)return
 lens.drag=e.pointerId??'mouse';lens.dragged=false;lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta=0
 if(e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId)
}
function steerCamera(yaw,pitch){
 if(abs(yaw)+abs(pitch)<.00001)return
 lens.aimed=true;lens.manual=1.4
 lens.steer+=yaw
 lens.inputPitch=clamp(lens.inputPitch+pitch,air.swing?-.98:-.54,.67)
}
function manualMove(e){
 if(mode==='pause'||mode==='end'||portrait.active)return
 if(e.pointerId===undefined){
  if(e.sourceCapabilities?.firesTouchEvents||mouseLook.pending?.cancelled||document.hidden)return
  if(!mouseLook.active){
   if(e.target!==canvas||!document.hasFocus()){mouseLook.inside=false;return}
   // Ignore the warp back from another tab or an OS cursor recenter.
   if(!mouseLook.inside){mouseLook.inside=true;return}
  }
  const dx=e.movementX,dy=e.movementY
  if(lens.drag==='mouse'&&(lens.delta+=hypot(dx,dy))>5)lens.dragged=true
  steerCamera(-dx*.00355,dy*.0029)
  return
 }
 if(lens.drag!==e.pointerId)return
 const dx=e.clientX-lens.lastX,dy=e.clientY-lens.lastY
 lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta+=hypot(dx,dy)
 if(lens.delta<(e.pointerType==='touch'?7:4))return
 lens.dragged=true
 steerCamera(-dx*3.93/W,dy*1.92/H)
}
function manualEnd(e){
 if(lens.drag!==(e.pointerId??'mouse'))return
 lens.drag=null
 if(e.type==='mouseup'&&e.button===2&&!lens.dragged)dash()
}
function heroThreat(e){
 const d=flat(player.p,e.p),ang=turn(look,heading(player.p,e.p))
 return {d,ang}
}
function adjustHeading(dt){
 lens.manual=max(0,lens.manual-dt)
 lens.pitchOffset=lerp(lens.pitchOffset,lens.inputPitch,blend(28,dt))
 const steering=lens.steer*blend(52,dt)
 lens.steer-=steering
 look+=steering
 lens.drive=look
}
const cameraWalls=streetSolids.map(o=>({...o,w:o.w+.5,d:o.d+.5}))
// Segment / expanded oriented box. Clip all three slabs, including a
// descending shot that enters the top rather than a side of an obstacle.
function cameraHit(a,b,o,pad=0){
 const car=o.kind==='car',bar=o.kind==='block',yaw=o.yaw||0,c=cos(yaw),s=sin(yaw)
 const x=a.x-o.x,z=a.z-o.z,dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
 const u=x*c-z*s,v=x*s+z*c,du=dx*c-dz*s||1e-10,dv=dx*s+dz*c||1e-10
 const rx=(car?1:bar?1.5:o.w*.5)+pad,rz=(car?2.26:bar?.34:o.d*.5)+pad
 const a1=(-rx-u)/du,a2=(rx-u)/du,b1=(-rz-v)/dv,b2=(rz-v)/dv
 let enter=max(0,min(a1,a2),min(b1,b2)),exit=min(1,max(a1,a2),max(b1,b2))
 if(enter>exit)return 1
 const top=o.h+pad
 if(dy<0)enter=max(enter,(top-a.y)/dy)
 else if(a.y>top)return 1
 else if(dy>0)exit=min(exit,(top-a.y)/dy)
 return enter<=exit?enter:1
}
function cameraOccluded(from,to){
 if(deckRay(from,to)<1)return true
 if(openWorld){if(cityRay(from,to,0,true)<1)return true}
 else for(const o of cameraWalls)if(cameraHit(from,to,o)<1)return true
 for(const o of district.blocks)if(o.w>=.8&&cameraHit(from,to,o)<1)return true
 for(const o of props){
  if(o.carried||o.hp<=0||o.h<1.2)continue
  if(cameraHit(from,to,o)<1)return true
 }
 return false
}
function cameraLimit(delta,room,band){
 const x=abs(delta)/max(.01,room)
 // Smooth max(1,x) around contact. Preserve the full travel in open space.
 return x<=1-band?1:x>=1+band?1/x:1/(1+(x-1+band)**2/(4*band))
}
function wallFraction(a,b,pad=.21){
 let stop=deckRay(a,b,pad)
 if(openWorld)return min(stop,cityRay(a,b,pad,true))
 for(const o of cameraWalls)stop=min(stop,cameraHit(a,b,o,pad))
 return stop
}
function poleFraction(a,b){
 // Only the end of the boom reacts to a narrow pole. Retreat gradually
 // before the near plane reaches it to avoid a one-frame jump.
 const dx=b.x-a.x,dz=b.z-a.z,arm=hypot(dx,dz)||1e-10
 let stop=1
 for(const o of district.blocks){
  if(o.h<2||b.y>o.h+.21)continue
  const dist=hypot(b.x-o.x,b.z-o.z)
  if(dist>2.08)continue
  const along=((o.x-a.x)*dx+(o.z-a.z)*dz)/arm
  stop=min(stop,lerp(clamp((along-.60)/arm),1,ease((dist-.59)/1.49)))
 }
 return stop
}
const cameraProbe=V()
function guardCamera(pivot,pos,right,sway,dt){
 // First spend shoulder room. Look ahead with a wider probe so the camera
 // can slide back inboard before the actual near plane meets a corner.
 const wide=wallFraction(pivot,pos,.54)
 let scale=1
 if(wide<1){
  cameraProbe.copy(pos).addScaledVector(right,-sway)
  const center=wallFraction(pivot,cameraProbe,.54)
  if(center>wide)scale=1-ease((center-wide)/.35)
 }
 lens.shoulderScale+=clamp((scale-lens.shoulderScale)*blend(scale<lens.shoulderScale?15:5,dt),-3.3*dt,2.2*dt)
 pos.addScaledVector(right,sway*(lens.shoulderScale-1))
 const room=wallFraction(pivot,pos)
 cameraProbe.lerpVectors(pivot,pos,room)
 const hit=room*poleFraction(pivot,cameraProbe)
 if(hit<lens.safeDistance){lens.safeDistance=hit;lens.clearWait=.075}
 else if(lens.clearWait>0)lens.clearWait=max(0,lens.clearWait-dt)
 else lens.safeDistance=lerp(lens.safeDistance,hit,blend(6.8,dt))
 lens.eye.lerpVectors(pivot,pos,lens.safeDistance)
 const eye=lens.eye
 // A recovering boom can be shorter than the intended shot, in which
 // case protect the actual endpoint as well as the desired one.
 for(const o of district.blocks){
  if(o.h<2||abs(eye.x-o.x)>o.w*.5+.19||abs(eye.z-o.z)>o.d*.5+.19)continue
  lens.safeDistance*=cameraHit(pivot,eye,o,.19)
  eye.lerpVectors(pivot,pos,lens.safeDistance)
 }
 lens.shoulderOffset=(eye.x-pivot.x)*right.x+(eye.z-pivot.z)*right.z
 // At low pitch ride gently over nearby roofs instead of pushing the camera
 // forward or adding several overlapping bumps. Ignore debris and cones.
 let lift=0,floor=0
 if(eye.y<2.1)for(const o of obstacles){
  if(o.carried||o.hp<=0||o.h<1||o.h>=2)continue
  const x=eye.x-o.x,z=eye.z-o.z,car=o.kind==='car',bar=o.kind==='block'
  const c=cos(o.yaw||0),s=sin(o.yaw||0)
  const u=max(0,abs(x*c-z*s)-(car?1:bar?1.5:o.w*.5))
  const v=max(0,abs(x*s+z*c)-(car?2.26:bar?.34:o.d*.5))
  const d=hypot(u,v),gap=max(0,o.h+.24-eye.y)
  lift=max(lift,gap*(1-ease((d-.29)/1.75)))
  floor=max(floor,gap*(1-ease((d-.18)/.66)))
 }
 lens.clearanceLift=max(floor,lerp(lens.clearanceLift,lift,blend(lift>lens.clearanceLift?18:8,dt)))
 eye.y+=lens.clearanceLift
}
function framing(dt){
 // Carry only the old *relative* boom across a mode switch. A world-space
 // blend would pin the camera behind takeoff and delay manual yaw.
 const cut=airCut,p=player.p,mode=air.active?(air.swing?2:1):0
 if(mode!==cut.mode){
  if(cut.mode!==-1){
   cut.from.copy(cut.arm)
   cut.duration=mode===0?.23:mode===2?.14:.17
   cut.left=cut.duration
   cut.pitch=camera.rotation.x;cut.roll=camera.rotation.z
   cut.yaw=turn(cut.look,camera.rotation.y)
  }
  cut.mode=mode
  lens.at.copy(p);lens.height=mode||!openWorld?p.y:p.y-(player.floorY||0);lens.clearanceLift=lens.clearWait=0
  if(!mode){lens.airBank=0;lens.airLength=5.7}
 }
 frameRig(dt)
 if(cut.left>0){
  cut.left=max(0,cut.left-dt)
  // Do not carry a ground shoulder through a wall behind a takeoff.
  const alpha=ease(cut.left/cut.duration)*(mode?ease((lens.safeDistance-.16)/.37):1)
  cameraProbe.copy(cut.from).applyAxisAngle(cut.axis,look).add(p)
  const pos=camera.position.lerp(cameraProbe,alpha)
  const center=up(p,1.2),stop=wallFraction(center,pos,.2)
  if(stop<1)pos.lerpVectors(center,pos,stop)
  const r=camera.rotation
  r.set(lerp(r.x,cut.pitch,alpha),r.y+turn(r.y,look+cut.yaw)*alpha,lerp(r.z,cut.roll,alpha),'YXZ')
  camera.updateMatrixWorld();sky.position.copy(pos)
 }
 if(recoil.age<.39){
  const t=recoil.age,p=recoil.power*exp(-t*11.5)*(1-ease((t-.28)/.11))
  const r=camera.rotation
  r.set(r.x-.042*p*cos(t*52),r.y+.011*p*sin(t*67+.37)*(.64+recoil.side),
   r.z+.008*p*sin(t*43-.8)*(recoil.side-.62),'YXZ')
  camera.updateMatrixWorld()
  recoil.age+=dt
 }
 cut.look=look
 cut.arm.subVectors(camera.position,p).applyAxisAngle(cut.axis,-look)
}
function frameRig(dt){
 const h=player,p=h.p
 adjustHeading(dt)
 if(air.active){lens.summon=0;return flightCamera(h,dt)}
 // Make room for the descending stroke in the top third. Never change
 // manual pitch, the picked point, or the heading for the next cast.
 const rain=storm?.id==='meteor'?ease(storm.time/.27):h.casting&&spellBook[spellIndex].id==='meteor'?1:0
 lens.summon=lerp(lens.summon,rain,blend(rain?6:8,dt))
 const walk=clamp(h.v.length()/5.4),lateral=clamp(side(look).dot(h.v)/5.4,-1,1)
 const attention=h.casting||h.release>.25
 lens.combat=lerp(lens.combat,attention?1:0,blend(attention?7.5:4.8,dt))
 lens.range=lerp(lens.range,attention?flat(h.dest,p):13,blend(6,dt))
 const distance=lens.range
 // A jump opens the frame once. Follow the broad arc, keeping boot
 // contact and takeoff compression out of the camera path.
 lens.arcFollow=lerp(lens.arcFollow,h.jump||h.coil>0?1:0,blend(h.jump?11:6,dt))
 const levelY=openWorld?h.floorY||0:0
 lens.height=lerp(lens.height,p.y-levelY,blend(6.8+2.4*lens.arcFollow,dt))
 const near=lens.combat*(1-ease((distance-2.6)/6.2))
 const retreat=mode==='ready'?0:walk*.47+near*1.22
 lens.pull=lerp(lens.pull,retreat,blend(4.25,dt))
 lens.slide=lerp(lens.slide,lateral*.27,blend(5.2,dt))
 lens.impact=lerp(lens.impact,slam,blend(13,dt))
 const width=clamp((aspect-1.1)/.66)
 const z=5.64+.72*(1-width)+lens.pull+lens.impact*.39+.63*lens.arcFollow
 const spread=rig.spread
 const sway=(.54+lens.combat*(1.05+.48*spread))*(.72+.28*width)+lens.slide
 // Avoid a swinging camera on stop. Lateral motion leads slightly and
 // vertical bob from feet and animation never enters the boom pivot.
 const f=front(look),right=side(look)
 lens.at.lerp(p,blend(h.dash>0?18:25,dt))
 const pivot=V(lens.at.x,levelY+1.48+lens.height*.59,lens.at.z)
 const height=levelY+3.07+.65*spread+.79*lens.pull+lens.height*.53
 const tilt=lens.pitchOffset
 const arm=(z*cos(tilt)-(height-pivot.y)*sin(tilt))
 const pos=pivot.clone().addScaledVector(f,-arm).addScaledVector(right,sway)
 pos.y=max(.42,pivot.y+z*sin(tilt)+(height-pivot.y)*cos(tilt))
 guardCamera(pivot,pos,right,sway,dt)
 const fov=52+5.6*lens.summon+1.54*lens.arcFollow+walk*1.26+2.9*h.dash/.32+lens.impact*2.7
 camera.fov=lerp(camera.fov,fov,blend(7.6,dt));camera.updateProjectionMatrix()
 const forwardArm=max(1.1,arm*lens.safeDistance)
 const bias=Math.atan2(lens.shoulderOffset,forwardArm+max(3.4,distance)*.78)
 const pitch=.175-.125*lens.summon+.064*spread+.062*lens.pull-.026*lens.height+tilt+Math.atan2(lens.clearanceLift,forwardArm+3)
 const amount=shake*.051
 camera.position.copy(lens.eye)
 camera.position.x+=amount*sin(time*103);camera.position.y+=amount*sin(time*131)
 camera.rotation.set(-pitch+amount*.095*cos(time*86),look+bias,shake*.003*sin(time*125),'YXZ')
 camera.updateMatrixWorld();sky.position.copy(camera.position)
}
