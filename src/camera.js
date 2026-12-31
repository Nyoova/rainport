// Third-person combat rig. There is one uninterrupted camera and an
// independent movement heading. The effect never writes to the input yaw.
let cinema=true
const lens={at:V(),eye:V(),drag:null,dragged:false,lastX:0,lastY:0,delta:0}
const airCut={arm:V(),from:V(),axis:V(0,1,0),mode:-1,left:0}
function initCamera(){
 airCut.mode=-1;airCut.left=0
 Object.assign(lens,{flightPitch:undefined,airOrbit:false,airBank:0,airLength:5.7,arcFollow:0,pull:0,focus:0,boom:0,height:0,slide:0,follow:0,pitchOffset:0,inputPitch:0,
   recenter:0,centerYaw:0,obscured:0,dismissed:null,combat:0,range:13,lookSpeed:0,manual:0,steer:0,swap:0,safeDistance:1,impact:0,drag:null,dragged:false,delta:0,drive:0})
 lens.at.copy(player.p)
 lens.shoulderScale=1;lens.shoulderOffset=0;lens.clearanceLift=0;lens.clearWait=0
 camera.fov=52;camera.updateProjectionMatrix()
}
function toggleView(){
 cinema=!cinema
 $('#view').firstChild.textContent=cinema?'演出镜头 ':'战斗镜头 '
}
function centerView(){
 breakLock()
 lens.airOrbit=false
 if(air.swing)air.freeAim=false
 lens.recenter=.65;lens.centerYaw=player.yaw;lens.inputPitch=0
 lens.manual=lens.steer=0
}
function manualStart(e){
 if(mode==='end'||mode==='pause'||lens.drag!==null)return
 lens.drag=e.pointerId??'mouse';lens.dragged=false;lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta=0
 if(e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId)
}
function steerCamera(yaw,pitch){
 if(abs(yaw)+abs(pitch)<.00001)return
 breakLock()
 if(air.swing)air.freeAim=true
 lens.manual=1.4;lens.recenter=0
 lens.steer+=yaw
 lens.inputPitch=clamp(lens.inputPitch+pitch,air.swing?-.98:-.54,.67)
 if(storm)lens.dismissed=storm
}
function manualMove(e){
 if(mode==='pause'||mode==='end'||portrait.active)return
 const captured=document.pointerLockElement===canvas&&e.pointerId===undefined
 if(captured&&(!mouseLook.wanted||mouseLook.pending?.cancelled))return
 if(!captured&&lens.drag!==(e.pointerId??'mouse'))return
 const dx=captured?e.movementX:e.clientX-lens.lastX,dy=captured?e.movementY:e.clientY-lens.lastY
 lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta+=hypot(dx,dy)
 if(captured){
  if(lens.drag!==null&&lens.delta>5)lens.dragged=true
  // A small mouse tremor shouldn't break a deliberate target lock.
  if(forced&&lens.drag===null)return
  steerCamera(-dx*.00355,dy*.0029)
 }else{
  if(lens.delta<(e.pointerType==='touch'?7:4))return
  lens.dragged=true
  steerCamera(-dx*3.93/W,dy*1.92/H)
 }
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
function adjustHeading(dt,h){
 const key=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))
 const vkey=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
 if(key||vkey)steerCamera(key*dt*2.46,vkey*dt*1.23)
 const manual=lens.manual>0||lens.drag!==null&&lens.dragged
 if(air.active&&(manual||air.freeAim))lens.airOrbit=true
 const explicit=lens.swap>0||lens.recenter>0
 lens.manual=max(0,lens.manual-dt);lens.swap=max(0,lens.swap-dt)
 lens.pitchOffset=lerp(lens.pitchOffset,lens.inputPitch,blend(28,dt))
 const lateral=clamp(side(look).dot(h.v)/5.4,-1,1)
 let pressure=0
 for(const e of foes){
  if(!e.dead&&!e.carried&&(e.warn>0||flat(h.p,e.p)<4.3))pressure=max(pressure,e.warn>0?.84:.6)
 }
 // Free movement never yaws the view. An active spell assists during
 // charge only. The release has its own composition, not a tracking lock.
 const aim=forced?.p||(h.casting&&locked?h.dest:null)
 const d=aim?flat(h.p,aim):0
 const face=aim?turn(look,heading(h.p,aim)):0
 const zone=explicit?0:forced?.035:.12
 let diff=0
 if(lens.recenter>0)diff=turn(look,lens.centerYaw)
 else if(air.active&&!forced&&!manual&&!air.freeAim&&!lens.airOrbit){
  diff=turn(look,air.course+air.rate*.072)
  if(air.swing){
   // A turn in progress may lead the camera. Passing the apex backwards
   // or bouncing off a wall must not trigger a half-turn of the view.
   const follow=ease((air.speed-3)/11)*(1-ease((abs(diff)-1.23)/1.08))
   diff=Math.sign(diff)*max(0,abs(diff)-.074)*follow*.65
  }
 }
 else if(aim&&d>1.2&&(forced||abs(face)<.9)){
   const rate=forced?ease((d-1.2)/2.2):ease((d-1.55)/3.6)
   diff=rate*Math.sign(face)*max(0,abs(face)-zone)
 }
 lens.recenter=max(0,lens.recenter-dt)
 const maxSpeed=explicit?5.2:air.swing&&!forced?2.85:air.active?4.5:forced?3.35:1.4
 const goal=clamp((explicit?9:air.active?10.4:forced?6.4:3.35)*diff,-maxSpeed,maxSpeed)
 const steering=lens.steer*blend(52,dt)
 lens.steer-=steering
 lens.lookSpeed=manual||!diff?0:lerp(lens.lookSpeed,goal,blend(explicit?23:14,dt))
 look+=steering+clamp(lens.lookSpeed*dt,-abs(diff),abs(diff))
 lens.drive=look
 return {pressure,manual,lateral}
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
  if(!mode){lens.airOrbit=false;lens.airBank=0;lens.airLength=5.7}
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
 cut.look=look
 cut.arm.subVectors(camera.position,p).applyAxisAngle(cut.axis,-look)
}
function frameRig(dt){
 const h=player,p=h.p,a=storm
 const {pressure,manual,lateral}=adjustHeading(dt,h)
 if(air.active)return flightCamera(h,dt,manual)
 const walk=clamp(h.v.length()/5.4)
 if(!a)lens.dismissed=null
 if(a&&(movement.lengthSq()>.025||h.dash>0||manual||forced&&a.elapsed>.25))lens.dismissed=a
 const attention=forced||h.casting||h.release>.25||a&&lens.dismissed!==a
 lens.combat=lerp(lens.combat,attention?1:0,blend(attention?7.5:4.8,dt))
 lens.range=lerp(lens.range,attention?flat(forced?.p||h.dest,p):13,blend(6,dt))
 const distance=lens.range
 const progress=a?a.elapsed:0
 // Cast: settle, let the palm lead, briefly follow the strike, then reveal
 // the wind column from below. A dodge or a warning releases the shot.
 const take=cinema&&!manual&&(!a||a!==lens.dismissed)&&mode!=='end'
 const avoid=max(walk,movement.length()*.9,pressure*.75,h.dash>0?1:0)
 lens.follow=lerp(lens.follow,avoid,blend(avoid>lens.follow?10:3.8,dt))
 const room=ease((distance-3.7)/6.8)
 const high=a?.id==='ice'?.28:a?.id==='blood'?.71:a?.id==='meteor'?.89:1
 const reveal=take&&a?high*ease((progress-.11)/.66)*ease((a.time-.035)/1.09)*(1-ease((progress-3.35)/2.21))*(.26+.74*a.scale)*room:0
 const canClose=take&&h.casting?(.64+.36*ease(h.charge/.72))*(.2+.8*room):0
 lens.boom=lerp(lens.boom,reveal*(1-lens.follow*.98),blend(manual||avoid>.6?12:8,dt))
 lens.focus=lerp(lens.focus,canClose*(1-.78*lens.follow),blend(h.casting?4.15:6.4,dt))
 // A jump opens the frame once. Follow the broad arc, keeping boot
 // contact and takeoff compression out of the camera path.
 lens.arcFollow=lerp(lens.arcFollow,h.jump||h.coil>0?1:0,blend(h.jump?11:6,dt))
 const levelY=openWorld?h.floorY||0:0
 lens.height=lerp(lens.height,p.y-levelY,blend(6.8+2.4*lens.arcFollow,dt))
 const active=lens.boom,hold=lens.focus
 const near=lens.combat*(1-ease((distance-2.6)/6.2))
 const retreat=mode==='ready'?0:walk*.47+near*1.22+pressure*.45
 lens.pull=lerp(lens.pull,retreat,blend(4.25,dt))
 lens.slide=lerp(lens.slide,lateral*.27,blend(5.2,dt))
 lens.impact=lerp(lens.impact,slam,blend(13,dt))
 const width=clamp((aspect-1.1)/.66)
 const z=5.64+.72*(1-width)+lens.pull-hold*2.45-active*.89+lens.impact*.39+.63*lens.arcFollow
 const spread=rig.spread*(1-active)*(1-hold)
 const sway=(.54+lens.combat*(1.05+.48*spread)-.32*hold+.5*active)*(.72+.28*width)+lens.slide
 // Avoid a swinging camera on stop. Lateral motion leads slightly and
 // vertical bob from feet and animation never enters the boom pivot.
 const f=front(look),right=side(look)
 lens.at.lerp(p,blend(h.dash>0?18:25,dt))
 const pivot=V(lens.at.x,levelY+1.48+lens.height*.59,lens.at.z)
 const level=lerp(3.07+.65*spread+.79*lens.pull+lens.height*.53,2.28+lens.height*.91,hold)
 const height=levelY+lerp(level,1.06+max(0,lens.height-.24)*.27,active)
 const tilt=lens.pitchOffset
 const arm=(z*cos(tilt)-(height-pivot.y)*sin(tilt))
 const pos=pivot.clone().addScaledVector(f,-arm).addScaledVector(right,sway)
 pos.y=max(.42,pivot.y+z*sin(tilt)+(height-pivot.y)*cos(tilt))
 guardCamera(pivot,pos,right,sway,dt)
 const impact=lens.impact,burst=a&&take?sin(PI*clamp(a.elapsed/.42))*a.scale:0
 const fov=52+1.54*lens.arcFollow-3.6*hold+10.8*active+walk*1.26+2.9*h.dash/.32+impact*2.7+burst*2.8
 camera.fov=lerp(camera.fov,fov,blend(7.6,dt));camera.updateProjectionMatrix()
 const forwardArm=max(1.1,arm*lens.safeDistance)
 const bias=Math.atan2(lens.shoulderOffset,forwardArm+max(3.4,distance)*.78)
 const down=lerp(.175+.064*spread+.062*lens.pull-.026*lens.height,.116,hold)
 const pitch=lerp(down-.083*hold,-.249-.035*sin(progress*1.36),active)+tilt+Math.atan2(lens.clearanceLift,forwardArm+3)
 const amount=shake*.051
 camera.position.copy(lens.eye)
 camera.position.x+=amount*sin(time*103);camera.position.y+=amount*sin(time*131)
 camera.rotation.set(-pitch+amount*.095*cos(time*86)-burst*.047,look+bias,active*.009*sin(progress*2)+shake*.003*sin(time*125),'YXZ')
 camera.updateMatrixWorld();sky.position.copy(camera.position)
}
