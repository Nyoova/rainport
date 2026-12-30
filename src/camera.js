// Third-person combat rig. There is one uninterrupted camera and an
// independent movement heading. The effect never writes to the input yaw.
let cinema=true
const lens={at:V(),eye:V(),drag:null,dragged:false,lastX:0,lastY:0,delta:0}
function initCamera(){
 Object.assign(lens,{arcFollow:0,pull:0,focus:0,boom:0,height:0,slide:0,follow:0,pitchOffset:0,inputPitch:0,
   lookSpeed:0,manual:0,steer:0,swap:0,safeDistance:1,impact:0,drag:null,dragged:false,delta:0,drive:0})
 lens.at.copy(player.p)
 camera.fov=52;camera.updateProjectionMatrix()
}
function toggleView(){
 cinema=!cinema
 $('#view').firstChild.textContent=cinema?'演出镜头 ':'战斗镜头 '
}
function manualStart(e){
 if(mode==='end'||mode==='pause'||lens.drag!==null)return
 lens.drag=e.pointerId;lens.dragged=false;lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta=0
 canvas.setPointerCapture(e.pointerId)
}
function manualMove(e){
 if(lens.drag!==e.pointerId)return
 const dx=e.clientX-lens.lastX,dy=e.clientY-lens.lastY
 lens.lastX=e.clientX;lens.lastY=e.clientY;lens.delta+=hypot(dx,dy)
 if(lens.delta<4)return
 lens.dragged=true
 lens.manual=2.15;lens.steer-=dx*3.93/W
 lens.inputPitch=clamp(lens.inputPitch+dy*1.92/H,-.63,.71)
 lens.lookSpeed=0;lens.swap=0;forced=null
}
function manualEnd(e){
 if(lens.drag!==e.pointerId)return
 lens.drag=null
 if(e.type!=='pointercancel'&&e.pointerType==='mouse'&&!lens.dragged)dash()
}
function heroThreat(e){
 const d=flat(player.p,e.p),ang=turn(look,heading(player.p,e.p))
 return {d,ang}
}
function adjustHeading(dt,h,t){
 const key=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))
 const vkey=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
 if(key||vkey){
  lens.steer+=key*dt*2.46;lens.inputPitch=clamp(lens.inputPitch+vkey*dt*1.23,-.63,.71)
  lens.manual=2.15;lens.swap=0;forced=null
 }
 const manual=lens.manual>0||lens.drag!==null
 const explicit=lens.swap>0
 lens.manual=max(0,lens.manual-dt);lens.swap=max(0,lens.swap-dt)
 if(!manual)lens.inputPitch*=exp(-dt*2.48)
 lens.pitchOffset=lerp(lens.pitchOffset,lens.inputPitch,blend(26,dt))
 const d=flat(h.p,h.dest),face=turn(look,heading(h.p,h.dest)),casting=h.casting||storm
 const lateral=side(look).dot(h.v)/7.8
 const strafe=max(abs(lateral),h.dash>0?abs(h.dashDir.dot(side(look))):0)
 let sum=0,weight=0,pressure=0
 for(const e of foes){
  if(e.dead||e.carried)continue
  const {ang,d}=heroThreat(e)
  if(e.warn>0||d<4.3)pressure=max(pressure,e.warn>0?.84:.6)
  // Screen-centred enemies and imminent attacks carry more weight.
  if(abs(ang)>1.45||d<1.7)continue
  const w=(e.warn>0?3.4:e.kind==='boss'?2.5:1)/(3+d)
  sum+=ang*w;weight+=w
 }
 const center=weight?sum/weight:0
 let diff=0
 if(explicit)diff=face
 else if(d>2.6&&(casting||forced||abs(face)<1.49||(!weight&&h.v.length()<.8))){
  const a=casting||forced?face:lerp(face,center,.39)
  const zone=casting?.038:forced?.078:lerp(.29,.115,clamp(strafe))
  diff=Math.sign(a)*max(0,abs(a)-zone)
 }else if(strafe>.42&&weight)diff=Math.sign(center)*max(0,abs(center)-.21)
 if(!explicit&&(d<2.7||h.dash>0&&strafe<.35||stageClear))diff=0
 const speed=explicit?4.32:casting?2.37:1.58
 const goal=clamp((explicit?6.7:casting?4.2:3.48)*diff,-speed,speed)
 const steering=lens.steer*blend(38,dt)
 lens.steer-=steering
 lens.lookSpeed=manual?0:lerp(lens.lookSpeed,goal,blend(explicit?17:11,dt))
 const automatic=clamp(lens.lookSpeed*dt,-abs(diff),abs(diff))
 look+=manual?steering:automatic+steering
 // Abrupt turnarounds do not reverse a held movement key.
 if(manual||!movement.lengthSq())lens.drive=look
 else lens.drive+=clamp(turn(lens.drive,look),-1.67*dt,1.67*dt)
 return {pressure,manual,strafe,lateral}
}
// Sweep a short camera boom, including its near-plane margin, against the
// static blocks. Approach obstructions immediately, ease back when clear.
function wallFraction(a,b){
 let stop=1
 for(const o of district.blocks){
  const dx=b.x-a.x,dz=b.z-a.z,rx=o.w*.5+.29,rz=o.d*.5+.29
  const x1=(o.x-rx-a.x)/(dx||1e-8),x2=(o.x+rx-a.x)/(dx||1e-8)
  const z1=(o.z-rz-a.z)/(dz||1e-8),z2=(o.z+rz-a.z)/(dz||1e-8)
  const near=max(min(x1,x2),min(z1,z2),0),far=min(max(x1,x2),max(z1,z2),1)
  if(near<=far&&near<stop&&lerp(a.y,b.y,near)<o.h+.35)stop=max(.24,near-.035)
 }
 return stop
}
function framing(dt){
 const h=player,p=h.p,a=storm
 const {pressure,manual,strafe,lateral}=adjustHeading(dt,h,time)
 const walk=clamp(h.v.length()/7.8),distance=flat(h.dest,p)
 const progress=a?a.elapsed:0
 // Cast: settle, let the palm lead, briefly follow the strike, then reveal
 // the wind column from below. A dodge or a warning releases the shot.
 const take=cinema&&!manual&&mode!=='end'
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
 lens.height=lerp(lens.height,p.y,blend(6.8+2.4*lens.arcFollow,dt))
 const active=lens.boom,hold=lens.focus
 const near=locked||a?1-ease((distance-2.6)/6.2):0
 const retreat=mode==='ready'?0:walk*.56+near*1.52+pressure*.38
 lens.pull=lerp(lens.pull,retreat,blend(4.25,dt))
 lens.slide=lerp(lens.slide,lateral*.31,blend(5.2,dt))
 lens.impact=lerp(lens.impact,slam,blend(13,dt))
 const width=clamp((aspect-1.1)/.66)
 const z=5.64+.72*(1-width)+lens.pull-hold*2.45-active*.89+lens.impact*.39+.63*lens.arcFollow
 const spread=rig.spread*(1-active)*(1-hold)
 const sway=(1.52+.88*spread-.71*hold+.49*active)*(.73+.27*width)+lens.slide
 // Avoid a swinging camera on stop. Lateral motion leads slightly and
 // vertical bob from feet and animation never enters the boom pivot.
 const f=front(look),right=side(look)
 lens.at.lerp(p,blend(h.dash>0?18:25,dt))
 const pivot=V(lens.at.x,1.48+lens.height*.59,lens.at.z)
 const level=lerp(3.07+.65*spread+.79*lens.pull+lens.height*.53,2.28+lens.height*.91,hold)
 const height=lerp(level,1.06+max(0,lens.height-.24)*.27,active)
 const tilt=lens.pitchOffset
 const arm=(z*cos(tilt)-(height-pivot.y)*sin(tilt))
 const pos=pivot.clone().addScaledVector(f,-arm).addScaledVector(right,sway)
 pos.y=max(.42,pivot.y+z*sin(tilt)+(height-pivot.y)*cos(tilt))
 pos.x=clamp(pos.x,-20.9,20.9);pos.z=clamp(pos.z,-36.5,23.5)
 for(const o of props){
  if(o.hp<=0||o.carried||o.h<1)continue
  const x=max(0,abs(pos.x-o.x)-o.w*.5),zz=max(0,abs(pos.z-o.z)-o.d*.5)
  pos.y+=max(0,o.h+.38-pos.y)*(1-ease(hypot(x,zz)/1.18))
 }
 const hit=wallFraction(pivot,pos)
 lens.safeDistance=min(hit,lerp(lens.safeDistance,hit,blend(5.8,dt)))
 lens.eye.lerpVectors(pivot,pos,lens.safeDistance)
 const impact=lens.impact,burst=a&&take?sin(PI*clamp(a.elapsed/.42))*a.scale:0
 const fov=52+1.54*lens.arcFollow-3.6*hold+10.8*active+walk*1.26+2.9*h.dash/.32+impact*2.7+burst*2.8
 camera.fov=lerp(camera.fov,fov,blend(7.6,dt));camera.updateProjectionMatrix()
 const bias=Math.atan(sway/(max(6,distance)+5))*1.56
 const down=lerp(.175+.064*spread+.062*lens.pull-.026*lens.height,.116,hold)
 const pitch=lerp(down-.083*hold,-.249-.035*sin(progress*1.36),active)+tilt
 const amount=shake*.051
 camera.position.copy(lens.eye)
 camera.position.x+=amount*sin(time*103);camera.position.y+=amount*sin(time*131)
 camera.rotation.set(-pitch+amount*.095*cos(time*86)-burst*.047,look+bias,active*.009*sin(progress*2)+shake*.003*sin(time*125),'YXZ')
 camera.updateMatrixWorld();sky.position.copy(camera.position)
}
