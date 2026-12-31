// Blood silk. A press owns one cast and one fixed attachment. A cut
// returns the same world-space velocity to the ballistic controller.
const silk={hold:0,threshold:.12,pending:false,buffer:0,grips:new Set()}
const silkLimit=openWorld?66:53
function swingInput(down,id='Space'){
 const a=air
 if(!down){
  if(id==='Space')keys.delete('Space')
  if(!silk.grips.delete(id)||silk.grips.size)return
  silk.pending=false;silk.buffer=0
  if(a.swing)sever()
  return
 }
 if(mode==='end'||mode==='pause'||portrait.active)return
 if(openWorld&&a.active)begin()
 if(id==='Space')keys.add('Space')
 if(a.active&&!a.swing&&id==='Space')return // classic glider sail
 if(silk.grips.has(id))return
 silk.grips.add(id)
 if(!a.active&&id==='Space'&&player.coast<=0){
  // A tap during a normal jump still belongs to the foot controller,
  // including its pre-landing buffer. A held second press catches
  // almost immediately. G and re-grabs during flight have no delay.
  silk.threshold=player.jump?.04:.12
  silk.hold=0;silk.pending=true;requestJump()
 }else if(!a.swing)startSwing()
 else if(!a.anchor){
  // Only a *new* press can request a re-grab. A grip that was held
  // through a dive never fires again by itself.
  silk.buffer=.155
  if(!keys.has('KeyX'))throwLine()
 }
}
function resetGrip(){
 silk.pending=false;silk.hold=silk.buffer=0;silk.grips.clear()
 if(air.swing)sever(true)
}
function startSwing(free=false){
 if(!free&&(mode==='end'||mode==='pause'||portrait.active||!silk.grips.size))return
 silk.pending=false
 const a=air,h=player,takeoff=!a.active
 const jump=h.jump,fromFloor=h.p.y-(h.floorY||0)
 const prior=h.vy,tilt=lens.inputPitch,manual=lens.manual
 if(takeoff)flyToggle()
 if(!a.active)return
 breakLock();skyArt.clear()
 lens.manual=manual;lens.inputPitch=tilt
 keyMotion()
 const direction=h.v.length()>2?h.v.clone().normalize():movement.length()>.1?movement.clone().normalize():front(look)
 const yaw=Math.atan2(-direction.x,-direction.z)
 Object.assign(a,{swing:true,landing:false,course:yaw,yaw,age:0,rate:0,speed:h.v.length(),
  anchor:null,nextHook:null,tether:0,tension:0,launch:0,glideRush:0,fallStart:h.p.y,fallSpeed:0,hookAge:0,rope:0,phase:-1,snap:0,catchWind:0,released:10,exitRise:0,exitSide:0,recross:0,
  groundPull:false,skyPull:false,liftBeat:0,liftAfter:0,heave:null,
  chain:0,lastPin:null,lastNormal:null,taut:false,sail:0,burst:0,dive:0,bridge:0,hookDir:V(0,1,0),flare:0,kick:0,
  wasLow:false,probe:0,freeAim:manual>0||abs(turn(look,yaw))>.72,skim:0,shakeAge:2,wall:0})
 h.coast=0;h.vy=prior;h.floorY=0
 // Push off just enough to clear the pavement. Reserve the main impulse
 // for a successful pin, including a jump started on a high roof.
 if(!free&&takeoff&&(!jump||fromFloor<1.65)){
  a.groundPull=true
  h.vy=max(prior,11.5)
  h.v.addScaledVector(direction,max(0,7.3-h.v.length()))
 }
 a.speed=h.v.length()
 flightLabels(true)
 if(free){silk.buffer=0;return}
 silk.buffer=.12
 throwLine()
}
function openGlider(){
 if(openWorld)begin()
 const a=air,h=player
 silkOff()
 a.speed=h.v.length();a.burst=.5
 a.dropped=a.rate=0
 a.yaw=a.course
 flightLabels(true)
}
function silkOff(){
 const a=air
 a.groundPull=a.skyPull=false;a.liftBeat=a.liftAfter=0;a.heave=null
 a.swing=false;a.glideRush=0;a.tension=a.launch=a.tether=a.snap=a.phase=0;a.anchor=a.nextHook=null
 a.hookNormal=a.nextNormal=a.corner=null;a.catchWind=0;a.freeAim=false
 resetGrip();threadArt.clear()
}
// Continuously sample four real facade planes, not a lattice of pins.
// Aiming high or low adjusts the vertical attachment. A side input
// influences the cast immediately, even before the body has turned.
function findWindow(h,a){
 const p=up(h.p,1.28),speed=h.v.length(),view=front(look),right=side(look)
 const aim=a.freeAim||lens.manual>0
 const move=movement.clone(),across=move.dot(right)
 const heading=aim?view.clone():view.clone().multiplyScalar(.62).addScaledVector(h.v,.38/max(1,speed))
 if(move.lengthSq()>.01)heading.addScaledVector(move,aim?.32:.94)
 if(heading.lengthSq()<.01)heading.copy(view)
 heading.normalize()
 const sideway=V(-heading.z,0,heading.x)
 // Lead the pin by the intended departure, not the short preparatory hop.
 const pace=a.groundPull?max(speed,16):speed
 const upSpeed=a.groundPull?max(h.vy,23):max(0,h.vy)
 const ahead=clamp(12+.43*pace+upSpeed*.63+min(0,h.vy)*.24,11,36)
 const rise=clamp(21+.22*pace-31*lens.pitchOffset+.21*upSpeed,10,45)
 const last=a.lastNormal
 const candidates=[]
 const ray=aim&&lens.pitchOffset<-.15?camera.getWorldDirection(V()):null
 for(const b of district.buildings){
  const dx=p.x-b.x,dz=p.z-b.z,hw=b.w*.5,hd=b.d*.5
  if(abs(dx)>hw+54||abs(dz)>hd+54||b.h<p.y+5)continue
  for(const alongX of [true,false]){
   const delta=alongX?dx:dz,extent=alongX?hw:hd
   if(abs(delta)<extent+.32)continue
   const normal=Math.sign(delta)
   const axis=alongX?'x':'z',other=alongX?'z':'x'
   const wall=b[axis]+normal*(extent+.26),half=(alongX?hd:hw)-.72
   const minEdge=b[other]-half,maxEdge=b[other]+half
   const d=wall-p[axis],facing=heading[axis]*normal
   if(ray&&ray[axis]*normal<-.05){
    const t=(wall-camera.position[axis])/ray[axis]
    const point=camera.position.clone().addScaledVector(ray,t)
    if(t>2&&t<63&&point.y>p.y+5&&point.y<b.h-.6&&point[other]>=minEdge&&point[other]<=maxEdge){
     const n=V();n[axis]=normal
     candidates.push({q:point,n,cost:-100+t})
    }
   }
   const direct=facing<-.15?p[other]+heading[other]*d/heading[axis]:Infinity
   // A ray aimed at a face wins over corner assistance when looking up.
   const tip=p[other]+heading[other]*ahead
   const sight=aim&&facing<-.15&&direct>minEdge-2&&direct<maxEdge+2
   for(const pin of [tip,sight?direct:tip+heading[other]*6]){
    const lateral=clamp(pin,minEdge,maxEdge)
    const q=V();q[axis]=wall;q[other]=lateral
    const rx=q.x-p.x,rz=q.z-p.z,dist=hypot(rx,rz)
    if(dist>52||dist<3)continue
    const lead=rx*heading.x+rz*heading.z
    const off=rx*sideway.x+rz*sideway.z
    if(lead<2.2||lead<dist*.16)continue
    const dh=rise+.19*(dist-24)
    q.y=clamp(p.y+dh,min(10,b.h-1),b.h-1)
    const cross=rx*right.x+rz*right.z
    // Prefer a grazing wall when travelling down a street. A wall
    // directly across the trajectory would hide the pin after passing it.
    let cost=(aim?0:9)*abs(facing)+abs(ahead-lead)*.94+abs(abs(off)-12)*.33+abs(dh-(q.y-p.y))*.85
    if(aim)cost+=abs(cross)*.92+(sight?-7:0)
    if(abs(across)>.14)cost-=clamp(cross*across*.65,-14,14)
    if(last&&last[axis]===normal)cost+=1.1
    // Faster departures leave the rider closer to the previous wall.
    // A neutral handover can still cross the street. Aimed shots and
    // explicit lateral inputs always keep their original priority.
    if(last&&!aim&&abs(across)<.14&&a.exitSide*off>0)
     cost+=5.8*(1-ease((a.released-.67)/1.1))
    if(a.lastPin&&q.distanceToSquared(a.lastPin)<20)cost+=6
    const n=V();n[axis]=normal
    candidates.push({q,n,cost})
   }
  }
 }
 candidates.sort((x,y)=>x.cost-y.cost)
 return candidates.find(c=>!streetBlocked(p,c.q))
}
function throwLine(){
 const a=air,h=player
 if(!a.swing||a.anchor||a.landing||keys.has('KeyX'))return
 keyMotion()
 const hit=findWindow(h,a)
 if(!hit)return
 silk.buffer=0
 // A quick cross-street handover carries the last lean into the next pull.
 const sideNow=side(a.course).dot(hit.q.clone().sub(h.p).normalize())
 a.recross=(a.exitSide*sideNow<0?1:0)*(1-ease((a.released-.18)/1.27))*clamp(abs(a.exitSide)*2)
 a.corner=null;a.anchor=hit.q;a.hookNormal=hit.n;a.nextHook=null;a.nextNormal=null
 a.catchTime=.10-.055*ease((-h.vy-14)/28)
 a.hookAge=0;a.brakeArc=0;a.taut=false;a.wasLow=false;a.phase=-1
 const q=up(h.p,1.23)
 a.rope=a.anchor.distanceTo(q)
 a.hookDir.subVectors(a.anchor,q).normalize()
 // The opening free fall has one assisted catch. Give it up on a dive:
 // re-grabs and glider swaps cannot mint free uphill momentum.
 const sky=a.skyPull?(1-ease((-h.vy-3)/10))*(1-ease((h.v.length()-21)/8)):0
 if(a.groundPull||sky>0){
  const ground=a.groundPull,weight=ground?1:sky
  const forward=front(a.course),n=a.hookDir
  const run=ground?clamp(movement.dot(forward)):0
  const steer=.37-.19*run
  const tangent=forward.multiplyScalar(1-steer).addScaledVector(V(n.x,0,n.z),steer).normalize()
  const extra=ground?max(0,16.6-1.12*run-h.v.length()):7.3
  // A running start carries more of the pull down the street, while
  // a stationary cast can take the steeper arc.
  const lift=ground?max(0,24+2.7*n.y-3.2*run-h.vy):10.5+5*n.y
  a.heave=tangent.multiplyScalar(extra)
  a.heave.y=lift
  a.heave.multiplyScalar(weight)
  a.catchTime=.05
 }
 a.groundPull=a.skyPull=false
 a.chain++;a.launch=0;a.tension=0
 a.lastPin=a.anchor;a.lastNormal=a.hookNormal
 wind.cue('lash',.9)
}
function sever(quiet=false){
 const a=air
 if(!a.anchor)return
 a.heave=null;a.liftBeat=0
 a.exitSide=side(a.course).dot(a.hookDir)
 a.anchor=null;a.corner=null;a.probe=0;a.released=0;a.exitRise=player.vy
 if(quiet)return
 a.launch=1;a.burst=max(a.burst,.18+.5*a.tension)
 wind.cue('cut',.52+.46*a.tension)
}
function zipLine(h,a){
 const dir=a.anchor?a.hookDir.clone():front(look)
 h.v.addScaledVector(V(dir.x,0,dir.z),a.anchor?8:10).clampLength(0,silkLimit)
 h.vy=min(24,h.vy+2+dir.y*8)
 a.burst=1;a.kick=.42
 wind.cue('zip',1);fx.burst('dash',h.p,.68)
}
// Attachment acts only in tension. The spool can take up slack while
// approaching. Once loaded we project out ONLY the outward component,
// and damp sideways drift when the player pushes away from the building.
// When passing the edge of a building keep the pin fixed. The red cord
// touches the nearest visible vertical edge, then unrolls as sight returns.
function silkPath(chest,a){
 const q=a.anchor
 if(!streetBlocked(chest,q)){a.corner=null;return 0}
 let corner=null,shortest=Infinity
 for(const b of district.buildings){
  if(cameraHit(chest,q,b,.06)>=.9999)continue
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const r=V(b.x+sx*(b.w*.5+.26),0,b.z+sz*(b.d*.5+.26))
   const first=flat(chest,r),end=flat(r,q)
   if(first+end>shortest||first<.28)continue
   r.y=lerp(chest.y,q.y,first/(first+end))
   if(r.y>b.h||streetBlocked(chest,r)||streetBlocked(r,q))continue
   corner=r;shortest=first+end
  }
  break
 }
 a.corner=corner
 return corner?corner.distanceTo(q):-1
}
function constrainSilk(h,a,dt,steer){
 const p=h.p,q=a.anchor,chest=up(p,1.23)
 a.hookAge+=dt
 const tail=silkPath(chest,a)
 if(tail<0){sever();return}
 const n=a.hookDir.subVectors(a.corner||q,chest),arm=max(.001,n.length())
 const len=arm+tail
 n.divideScalar(arm)
 const moving=h.v.length(),side=V(cos(a.course),0,-sin(a.course))
 const forward=front(a.course)
 const off=side.dot(n),ahead=forward.dot(n)
 a.phase=clamp(-ahead*1.75,-1,1)
 if(a.hookAge<a.catchTime){a.rope=len;return}
 // Integrate the exact fraction of the pull crossing this physics step.
 // No delayed push survives a cut. Keep the later pendulum catch separate.
 if(a.heave){
  const elapsed=a.hookAge-a.catchTime,u=clamp(elapsed/.105),prior=clamp((elapsed-dt)/.105)
  const stroke=ease(u)-ease(prior)
  if(!prior&&stroke>0){
   a.snap=.93;a.shakeAge=0
   wind.cue('taut',1)
   if(h.p.y-(openWorld?underFoot(h.p):0)<1.6)rainWake.plume(h.p,.76,.64,42)
  }
  const rope=a.heave
  h.v.x+=stroke*rope.x;h.v.z+=stroke*rope.z;h.vy+=stroke*rope.y
  a.liftBeat=4*u*(1-u)*clamp(rope.length()/12)
  a.liftAfter=max(a.liftAfter,a.liftBeat)
  a.burst=max(a.burst,.83*a.liftBeat)
  if(u>=1)a.heave=null
 }
 const descent=max(0,-h.vy),entrySq=h.v.lengthSq()+descent*descent
 const closing=h.v.dot(n)+n.y*h.vy
 const winch=13*ease(a.kick/.36)+ease((5.6-p.y)/4.2)*ease((.81-ahead)/.52)*3.6
 const along=clamp(.29+steer*off*.5,.14,.84)
 // A short amount of compliance spreads a hard catch across a few
 // physics steps. No change to the direction of gravity in free flight.
 const pull=n.clone().addScaledVector(side,-off*(1-along))
 const denom=max(.15,n.dot(pull))
 const stretch=max(0,len-a.rope)
 const impulse=clamp((winch-closing+stretch*9)/denom,0,dt*172)
 a.rope=min(len,a.rope)
 if(impulse>0){
  h.v.x+=pull.x*impulse;h.v.z+=pull.z*impulse;h.vy+=pull.y*impulse
  // A slack catch normally throws away radial velocity. Bend part of
  // the lost falling energy into travel, never beyond the entry speed.
  // Do this on the way down only. Uphill the tether still costs speed.
  if(descent>0&&moving>4&&ahead>-.5){
   const lost=min(entrySq-h.v.lengthSq()-h.vy*h.vy,descent*descent-h.vy*h.vy)
   if(lost>0)bankDrop(h,a,lost,.77*ease((ahead+.5)/.52))
  }
  const fix=min(.125,stretch*.49/denom)
  p.addScaledVector(pull,fix)
  if(!a.taut&&a.hookAge>=a.catchTime&&impulse>dt*6){
   a.taut=true;a.snap=1;a.shakeAge=0
   wind.cue('taut',clamp(.47+moving/58))
  }
 }
 const load=max(a.liftBeat,clamp(impulse/(dt*48)))
 a.tension=lerp(a.tension,load,blend(load>a.tension?24:10,dt))
 if(a.taut&&!a.wasLow&&a.phase>=0){
  a.wasLow=true;a.burst=max(a.burst,.22+.42*clamp(moving/35))
  if(p.y<3.8)rainWake.plume(p,.73,.54,30,h.v.clone().normalize())
 }
}
// Redirect a fraction of *lost* vertical speed squared. A short
// horizontal swing at constant altitude has no extra energy to spend.
function bankDrop(h,a,energy,fraction){
 const v=h.v,speed=v.length()
 if(speed<4||energy<=0)return
 const carry=ease((a.fallStart-h.p.y-.35)/5.8)
 const gain=min(silkLimit,sqrt(speed*speed+energy*fraction*carry))
 if(gain>speed)v.multiplyScalar(gain/speed)
}
function landSilk(h,a,floor=0){
 const along=h.v.length(),hard=ease((-h.vy-6)/29)
 h.p.y=h.floorY=floor;h.vy=0;h.grounded=true;h.land=.26+.58*hard;h.release=0
 // Let the leading boot skim through the spray. A backward input,
 // jump, cast, or dash can break this carry immediately.
 h.coast=(.17+.095*ease((along-5)/28))*(1-.21*hard)*ease((along-6)/8)
 h.v.multiplyScalar(1-.13*hard).clampLength(0,36)
 castId=null;silkOff();a.active=a.landing=false
 a.amount=a.burst=a.dive=a.bank=a.sail=0
 switchBook(false);wind.cue('crunch',.5);rainWake.plume(h.p,.63,.43,42)
 blockPush(h.p,.34,true)
}
// Sweep the rider's root through the same clearance used by resolveStreet.
// An end-point height test alone can move a side impact several metres
// onto the roof or under the bridge. Keep motion tangent to the first face.
function sweepSilkDeck(h,x,y,z,r){
 const p=h.p,w=24+r,lo=48-(3.36+r),hi=48+(3.36+r),bottom=3.54,top=11.7
 if(max(z,p.z)<=lo||min(z,p.z)>=hi||max(y,p.y)<=bottom||min(y,p.y)>=top||
    max(x,p.x)<=-w||min(x,p.x)>=w)return false
 let enter=-Infinity,exit=1,axis,edge,normal
 function slab(key,from,to,l,u){
  const delta=to-from
  if(abs(delta)<1e-10)return
  const face=delta>0?l:u,near=(face-from)/delta
  if(near>enter){
   enter=near;axis=key;edge=face;normal=delta>0?-1:1
  }
  exit=min(exit,((delta>0?u:l)-from)/delta)
 }
 slab('x',x,p.x,-w,w);slab('z',z,p.z,lo,hi);slab('y',y,p.y,bottom,top)
 if(enter>=exit||exit<=0)return false
 if(enter<0){
  // Switching from the smaller glider hull right at an edge can start
  // inside the padding. Let an outward crossing finish unimpeded.
  if(!insideDeck(p,r)||p.y<=bottom||p.y>=top)return false
  axis=w-abs(x)<min(z-lo,hi-z)?'x':'z'
  normal=axis==='x'?Math.sign(x):z<48?-1:1
  edge=axis==='x'?normal*w:normal<0?lo:hi
 }
 const speed=normal*(axis==='y'?h.vy:h.v[axis])
 p[axis]=edge+(axis==='y'?0:normal*.001)
 if(speed<0){
  if(axis==='y')h.vy=0
  else h.v[axis]=0
 }
 return speed< -3
}
// Only direct player input does work in the horizontal plane. Hold one
// line through the apex and she will slow, hang and swing back.
function stepSwing(h,dt){
 const a=air,p=h.p
 const dive=keys.has('KeyX'),v=h.v
 const steer=movement.dot(side(a.course))
 const pump=movement.dot(front(a.course))
 a.age+=dt;a.released+=dt;a.shakeAge+=dt;a.amount=lerp(a.amount,1,blend(13,dt))
 for(const k of ['kick','flash','surge','flare','skid','wall'])a[k]=max(0,a[k]-dt)
 a.burst=max(0,a.burst-1.78*dt);a.launch=max(0,a.launch-1.56*dt)
 a.snap=max(0,a.snap-5.1*dt);a.liftAfter=max(0,a.liftAfter-dt*3.5)
 if(dive||a.age>.28)a.skyPull=false
 if(a.age>.16)a.groundPull=false
 a.dive=lerp(a.dive,dive?1:0,blend(10,dt))
 a.glideRush=max(0,a.glideRush-dt*2.45)
 if(h.vy>=0){a.fallStart=p.y;a.fallSpeed=0;a.brakeArc=0}
 else a.fallSpeed=max(a.fallSpeed,-h.vy)
 if(dive||!silk.grips.size)sever()
 if(silk.buffer>0&&silk.grips.size&&!a.anchor){
  if(!dive)throwLine()
  if(silk.buffer>0){
   silk.buffer=max(0,silk.buffer-dt)
   if(!silk.buffer&&!dive)message('前方无挂点 · 转向楼面',.65)
  }
 }
 // The parasol catches wind only after the throw. A dive or a fresh
 // press folds it immediately. There is lift from airflow, never thrust.
 const catchAir=a.anchor||dive||a.exitRise<1?0:ease((a.released-.24)/.34)*ease((12-h.vy)/10)*ease((1.6-a.released)/.46)
 a.catchWind=lerp(a.catchWind,catchAir,blend(catchAir>0?13:25,dt))
 const drag=exp(-dt*(.033+.0012*v.length()+.058*a.catchWind))
 v.multiplyScalar(drag)
 const left=v.length()
 if(movement.lengthSq()>.001){
  // Turning is quicker into the attached side. Carry speed around the
  // bend by rotating the velocity, without forcing a heading on release.
  const inward=a.anchor?steer*side(a.course).dot(a.hookDir):0
  const omega=(a.anchor?2.05+.62*inward:1.91)*lerp(1,.81,ease((left-27)/22))
  const phi=steer*dt*omega*clamp(left/8)
  const x=v.x,z=v.z
  v.x=x*cos(phi)-z*sin(phi);v.z=x*sin(phi)+z*cos(phi)
  // Stop pumping above cruise speed. Extra speed has to come from
  // spending altitude or explicitly reeling in.
  const throttle=1-ease((left-26)/13)*max(0,pump)
  v.addScaledVector(movement,dt*(a.anchor?12.6:7.7)*(pump<-.1?1.75:throttle))
 }
 // Full gravity on the swing. Only the open canopy buys extra hang
 // time. The high ceiling softens after a deliberate upward release.
 const g=dive?56:27+4*ease((-h.vy-7)/18)-a.catchWind*min(13,v.length()*.48)
 const oldVy=h.vy
 // Keep the deeper skyline dives useful past the old ceiling. Bleed
 // surplus airspeed gradually rather than discarding it on key-up.
 const terminal=openWorld?54:42,plunge=openWorld?68:49
 h.vy=!dive&&h.vy<-terminal?-terminal+(h.vy+terminal)*exp(-dt*1.1):max(dive?-plunge:-terminal,h.vy-dt*g)
 const ceiling=openWorld?169:34
 if(p.y>ceiling&&h.vy>0)h.vy*=exp(-dt*(p.y-ceiling)*.31)
 v.clampLength(0,silkLimit)
 const x0=p.x,y0=p.y,z0=p.z,r=.78
 p.addScaledVector(v,dt);p.y+=h.vy*dt
 if(a.anchor)constrainSilk(h,a,dt,steer)
 else{
  a.tension*=exp(-12*dt)
  a.probe-=dt
  if(!dive&&a.probe<=0){
   const hit=findWindow(h,a)
   a.nextHook=hit?.q;a.nextNormal=hit?.n;a.probe=.032
  }
  if(dive)a.nextHook=null
 }
 // Round out a last-second low catch over a short braking distance.
 // An unhooked dive must still land. Don't pull the rider up from below.
 if(a.anchor&&h.vy<0&&p.y>1.02&&a.hookAge>=a.catchTime){
  // Adapt the radius once, as the hand takes the incoming dive. Carry
  // the boot just above the street and sweep out the remaining fall.
  if(!a.brakeArc)a.brakeArc=clamp(h.vy*h.vy/(2*(p.y-1.02)),94,340)
  const floorVy=-sqrt(2*a.brakeArc*(p.y-1.02))
  if(h.vy<floorVy){
   bankDrop(h,a,h.vy*h.vy-floorVy*floorVy,.83)
   h.vy=floorVy
  }
 }
 // Skim close to the ground only while physically attached. The instant
 // the hand opens, landing is possible anywhere in the street network.
 if(a.anchor&&p.y<1.02&&h.vy<=0){
  const falling=-h.vy
  if(!a.skid&&falling>2){wind.cue('crunch',.43);a.skid=.33}
  bankDrop(h,a,falling*falling,.80)
  p.y=max(p.y,min(1.02,y0));h.vy=0
  a.rope=min(a.rope,(a.corner||a.anchor).distanceTo(up(p,1.23))+(a.corner?a.corner.distanceTo(a.anchor):0))
 }
 if(p.y<2.5){
  for(const o of props)if(o.hp>0&&!o.carried&&p.y<o.h+.7&&flat(p,o)<2.25)smash(o,p)
  if(a.ride<=0&&v.length()>9){rainWake.plume(p,.38,.24,12,v.clone().normalize());a.ride=.083}
  a.ride-=dt
 }
 if(a.anchor&&a.fallSpeed>3&&oldVy<0&&h.vy>oldVy){
  const fast=ease((v.length()-16)/24),fall=ease((a.fallStart-p.y)/13)
  const rounded=1-ease((-h.vy-1)/12)
  a.glideRush=max(a.glideRush,rounded*fall*(.26+.74*fast))
 }
 if(openWorld&&h.vy<=0){
  const roof=roofAt(p.x,p.z,.24)
  if(roof>0&&y0>=roof-.005){
   if(!a.anchor&&p.y<=roof){landSilk(h,a,roof);return}
   if(a.anchor&&p.y<roof+1.02){
    bankDrop(h,a,h.vy*h.vy,.78)
    p.y=max(roof,min(roof+1.02,y0));h.vy=0
   }
  }
 }
 const deck=sweepSilkDeck(h,x0,y0,z0,r),y=p.y
 const wall=resolveStreet(p,v,r)
 if((wall||deck)&&a.wall<=0){a.wall=.34;wind.cue('crunch',.32)}
 a.bridge=abs(p.x)<24&&abs(p.z-48)<16?(p.y<=3.54?-1:p.y>=11.7?1:0):0
 if(p.y!==y)h.vy=0
 if(p.y<=0&&!a.anchor){landSilk(h,a);return}
 a.tether=lerp(a.tether,a.anchor?1:0,blend(a.anchor?21:11,dt))
 a.speed=v.length()
 const prev=a.course
 if(a.speed>.85)a.course+=turn(a.course,Math.atan2(-v.x,-v.z))
 a.rate=lerp(a.rate,clamp(turn(prev,a.course)/dt,-3,3),blend(7,dt))
 a.yaw=a.course
 const force=a.anchor?side(a.course).dot(a.hookDir):0
 const bank=clamp(-a.rate*.115+.13*steer*ease(a.speed/9)+force*(.15+.35*a.tension),-.63,.63)
 a.bank=lerp(a.bank,bank,blend(11,dt))
 h.yaw+=clamp(turn(h.yaw,a.course)*blend(13,dt),-8.5*dt,8.5*dt)
 h.dest.copy(target(dt))
}
