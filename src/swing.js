// Blood silk • fixed world-space latches. Positions are metres and velocities
// are m/s. The free trajectory and the tether share the same velocity.
const silk={hold:0,pending:false}
const silkNorth=-238,silkSouth=57
function swingInput(down){
 if(!down){
  silk.pending=false;keys.delete('Space')
  if(air.swing&&!air.landing&&mode==='play'){
   air.auto=false
   sever(false)
  }
  return
 }
 if(mode==='end'||mode==='pause'||portrait.active)return
 keys.add('Space')
 if(!air.active){
  silk.hold=0;silk.pending=true;requestJump()
 }else if(air.recover&&!air.landing){startSwing(false)}
 else if(air.swing&&!air.landing){
  air.auto=false;air.reach=0
  if(!air.anchor&&!air.bend)throwLine()
 }
}
function swingToggle(){
 if(air.active){flyToggle();return}
 startSwing(true)
}
function startSwing(auto){
 if(mode==='end'||mode==='pause'||portrait.active)return
 silk.pending=false
 const a=air,h=player
 if(!a.active)flyToggle()
 else wind.cue('lift',.57)
 if(!a.active)return
 breakLock()
 skyArt.clear()
 const sign=cos(look)>=0?1:-1
 const steer=clamp(-sin(look),-.48,.48)
 const yaw=(sign<0?PI:0)-sign*steer
 Object.assign(a,{swing:true,recover:false,auto,landing:false,course:yaw,yaw,age:0,speed:16,rate:0,
  anchor:null,tether:0,tension:0,launch:0,reach:0,hookAge:0,rope:0,
  bend:0,chain:0,lastSide:0,low:false,taut:false,sail:0,burst:.64,bridge:0,
  hookDir:V(0,1,0),flare:0,kick:0})
 h.v.copy(front(yaw)).multiplyScalar(a.speed)
 h.vy=max(h.vy,24)
 lens.manual=lens.inputPitch=0
 flightLabels(true)
 throwLine()
}
function openGlider(recover){
 const a=air,h=player
 silkOff()
 a.recover=recover;a.speed=min(28,h.v.length());a.burst=.5
 a.dropped=a.bend=a.rate=0
 a.yaw=a.course
 flightLabels(true)
}
function silkOff(){
 const a=air
 a.swing=a.auto=a.recover=false;a.tension=a.launch=a.tether=0;a.anchor=null
 silk.hold=0;silk.pending=false
 threadArt.clear()
}
// Pick a window on the nearest street-facing wall. Score distance along
// the street and favour the outside of the intended turn. No sky hooks.
function findWindow(h,a,steer,dir){
 const p=h.p
 const desired=abs(steer)>.18?Math.sign(steer)*dir:abs(p.x)>5?-Math.sign(p.x):-(a.lastSide||1)
 const lead=clamp(19+.16*a.speed+max(0,h.vy)*.51,18,34)
 const wishZ=p.z-dir*lead
 let best=Infinity,chosen=null
 for(const b of district.facades){
  const side=Math.sign(b.x),wall=b.x-side*(b.w/2+.24)
  if(abs(wall)>23||abs(wall)<12||b.h<p.y+9)continue
  const z=clamp(wishZ,b.z-b.d*.5+1.12,b.z+b.d*.5-1.12)
  const ahead=(p.z-z)*dir
  if(ahead<5||ahead>47)continue
  const y=min(b.h-1.25,clamp(31+.12*a.speed+2*sin(.071*z)+max(0,p.y-10)*.76,24,50))
  const score=abs(z-wishZ)+(side===desired?0:20)+max(0,29-y)*.6+.086*abs(wall-p.x)
  if(score<best){chosen=V(wall,y,z);best=score}
 }
 return chosen
}
function throwLine(){
 const a=air,h=player
 if(!a.swing||a.anchor||a.bend||a.landing||keys.has('KeyX')||a.bridge<0)return
 const steer=+keys.has('KeyD')-keys.has('KeyA')+joystick.x
 const dir=h.v.z>0?-1:1
 const anchor=findWindow(h,a,steer,dir)
 if(!anchor){a.reach=.06;return}
 a.anchor=anchor;a.hookAge=0;a.low=false;a.taut=false
 a.lastSide=Math.sign(anchor.x);a.sign=dir;a.rope=anchor.distanceTo(up(h.p,1.23));a.reach=0
 a.chain++
 wind.cue('lash',.89)
}
// A manual cut never snaps the velocity onto the forward axis. Early cuts
// go long and low. On the climb a tight line can loft the rider over traffic.
function sever(assist){
 const a=air
 if(!a.anchor)return
 a.anchor=null
 a.launch=1;a.reach=assist?.28:.07
 a.burst=max(a.burst,.24+.45*a.tension)
 wind.cue('cut',.6+.32*a.tension)
}
function zipLine(h,a){
 const dir=a.anchor?a.anchor.clone().sub(up(h.p,1.23)).normalize():front(a.course)
 const dv=max(0,36-a.speed)
 h.v.addScaledVector(front(a.course),min(7,dv)).addScaledVector(V(dir.x,0,dir.z),4).clampLength(0,36)
 h.vy=min(22,max(4,h.vy+5+6*dir.y))
 a.burst=1;a.kick=.48
 wind.cue('zip',1);fx.burst('dash',h.p,.85)
}
// A one-sided rope constraint, with the umbrella resisting movement across
// the avenue. Remove outward radial motion only. The spool takes up slack as
// we fall toward the wall, then locks until the rope starts paying out.
function constrainSilk(h,a,dt){
 const p=h.p,q=a.anchor
 a.hookAge+=dt
 a.hookDir.subVectors(q,up(p,1.23)).normalize()
 if(a.hookAge<.1){a.rope=q.distanceTo(up(p,1.23));return}
 const x=p.x-q.x,y=p.y+1.23-q.y,z=p.z-q.z
 const len=hypot(x,y,z)
 a.rope=min(a.rope,len)
 // A brief low-altitude wind-up allows the next arc to regain height.
 const weight=.23,denom=x*x*weight+y*y+z*z
 const along=x*h.v.x+y*h.vy+z*h.v.z
 const reel=4.5*ease((9-p.y)/6)*ease((10-a.sign*z)/9)+8*ease(a.kick/.45)
 const impulse=max(0,(along+len*reel)/denom)
 if(impulse>0){
  h.v.x-=x*weight*impulse;h.v.z-=z*impulse;h.vy-=y*impulse
  const shift=(len-a.rope)*len/denom
  p.x-=x*weight*shift;p.z-=z*shift;p.y-=y*shift
  if(!a.taut&&a.hookAge>.14){
   a.taut=true;wind.cue('taut',.8)
  }
 }
 const load=clamp(impulse*len/(48*dt))
 a.tension=lerp(a.tension,load,blend(14,dt))
 const past=-a.sign*z
 if(!a.low&&past>=0){
  a.low=true;a.burst=max(a.burst,.52)
  if(p.y<4.2)rainWake.plume(p,.73,.54,30,h.v.clone().normalize())
 }
 // At cruising speed, cut on a rising tangent. A short catch never
 // deadlocks if the player brakes under a sill.
 if((past>clamp(19.4-.53*(p.y-4),11,18)&&h.vy>6)||past>19||a.hookAge>2.9)sever(true)
}
// The two ends of this demo street have no adjoining playable blocks.
// Bank through an open, semicircular return instead of hitting a boundary.
function swingTurn(h,a,dt){
 const p=h.p
 if(!a.bend){
  if(!(p.z<silkNorth&&h.v.z<0||p.z>silkSouth&&h.v.z>0))return false
  a.bend=h.v.z<0?1:-1
  a.turnSign=(Math.sign(p.x)||1)*a.bend
  a.exitYaw=a.course+turn(a.course,a.bend>0?0:PI)+a.turnSign*PI
  a.turnRadius=clamp(5.6+abs(p.x)*.48,5.6,10.4)
  sever(true);h.vy=max(h.vy,9)
 }
 const left=(a.exitYaw-a.course)*a.turnSign
 const speed=lerp(a.speed,18,blend(6,dt))
 a.course+=a.turnSign*min(left,dt*min(3.5,speed/a.turnRadius))
 h.v.copy(front(a.course)).multiplyScalar(speed)
 h.vy=lerp(h.vy,clamp((10-p.y)*2,-3,10),blend(4,dt))
 if(left<.08){a.bend=0;a.reach=0}
 return true
}
function swingDeck(h,a,dt){
 const p=h.p,gap=abs(p.z-48)
 if(gap>26||(p.z<39&&h.v.z<0&&!a.bend)){a.bridge=0;return}
 if(!a.bridge){
  a.bridge=p.y>7.6||p.y+max(0,h.vy)*.35>9.8?1:-1
  if(a.bridge<0)sever(true)
 }
 // Even high-speed dives pass below the train or above its roof, and
 // never cast a line upward through the track.
 const horizon=max(0,(gap-6)/37)
 if(a.bridge<0)h.vy=min(h.vy,(2.2-p.y)/(dt+horizon))
 else h.vy=max(h.vy,(12.1-p.y)/(dt+horizon))
}
function stepSwing(h,dt){
 const a=air,p=h.p
 const steer=clamp(+keys.has('KeyD')-keys.has('KeyA')+joystick.x,-1,1)
 const throttle=clamp(+keys.has('KeyW')-keys.has('KeyS')+joystick.z,-1,1)
 const dive=keys.has('KeyX'),held=a.auto||keys.has('Space')
 const prevCourse=a.course
 a.age+=dt;a.amount=lerp(a.amount,1,blend(12,dt))
 for(const k of ['reach','kick','flash','surge','flare','skid'])a[k]=max(0,a[k]-dt)
 a.burst=max(0,a.burst-1.69*dt);a.launch=max(0,a.launch-1.72*dt)
 a.dive=lerp(a.dive,dive?1:0,blend(9,dt))
 if(dive||!held)sever(false)
 const turning=swingTurn(h,a,dt)
 if(!turning){
  const dir=h.v.z>0?-1:1
  if(!a.anchor&&held&&!dive&&a.reach<=0&&(h.vy<1.3||p.y<3))throwLine()
  // Gravity plus a modest tangential pump. Downhill acceleration comes
  // from the drop, not from an animation curve or an imposed travel time.
  h.vy=max(dive?-34:-27,h.vy-dt*(dive?52:28))
  const drive=(a.anchor?7.8:1.6)+max(0,throttle)*5.7+min(0,throttle)*19+(dive?7:0)
  const drag=.0077*h.v.z*h.v.z
  h.v.z=-dir*clamp(abs(h.v.z)+dt*(drive-drag),9,36)
  const influence=clamp(-sin(look)*.95,-.78,.78)
  const lateral=abs(steer)<.1&&lens.manual>0&&throttle>0?influence:dir*steer
  const bias=a.anchor?clamp((a.anchor.x-p.x)*.18,-4.4,4.4):0
  const vx=lateral*12+bias-(abs(lateral)<.18?.65:.15)*p.x
  h.v.x=lerp(h.v.x,vx,blend(2.85,dt))
  if(abs(p.x)>8.9){
   const wall=Math.sign(p.x),t=ease((abs(p.x)-8.9)/4.5)
   h.v.x=wall*lerp(h.v.x*wall,min(-2,h.v.x*wall),blend(16*t,dt))
  }
 }
 const oldLimit=max(abs(p.x),13.35)
 p.addScaledVector(h.v,dt)
 swingDeck(h,a,dt)
 p.y+=h.vy*dt
 p.x=clamp(p.x,-oldLimit,oldLimit)
 if(a.anchor)constrainSilk(h,a,dt)
 else a.tension*=exp(-11*dt)
 // Obstacles and track clearance take precedence over the cable.
 if(a.bridge>0&&abs(p.z-48)<6&&p.y<12.1){p.y=12.1;h.vy=max(0,h.vy)}
 if(p.y>24){p.y=24;h.vy=min(0,h.vy)}
 if(p.y<1.4&&h.vy<0){
  if(!held&&!a.bend&&p.z>-31&&p.z<19){
   silkOff();flyToggle();return
  }
  // Catch the boot on a single sigil before hitting the road. Outside
  // the combat district glide to a stop until the next throw or recall.
  if(!held&&!a.bend){
   h.vy=0;openGlider(true)
   wind.cue('crunch',.48);rainWake.plume(p,.52,.48,42)
   return
  }
  if(!a.skid){wind.cue('crunch',.48);a.skid=.38;a.burst=max(a.burst,.55)}
  p.y=1.4;h.vy=dive||a.bridge<0?0:a.anchor?3.8:10.8
  if(!a.anchor)a.reach=0
 }
 if(p.y<2.5){
  for(const o of props)if(o.hp>0&&!o.carried&&p.y<o.h+.7&&flat(p,o)<2.25)smash(o,p)
  if(a.ride<=0){rainWake.plume(p,.38,.24,12,h.v.clone().normalize());a.ride=.083}
  a.ride-=dt
 }
 a.tether=lerp(a.tether,a.anchor?1:0,blend(a.anchor?23:13,dt))
 a.speed=h.v.length()
 if(!turning)a.course+=turn(a.course,Math.atan2(-h.v.x,-h.v.z))
 a.rate=lerp(a.rate,clamp(turn(prevCourse,a.course)/dt,-4,4),blend(7,dt))
 a.yaw=a.course
 const bank=clamp(-a.rate*.16+(a.anchor?a.sign*a.lastSide*(.11+.15*a.tension):0),-.65,.65)
 a.bank=lerp(a.bank,bank,blend(8,dt))
 h.yaw+=turn(h.yaw,a.course)*blend(12,dt)
 h.dest.copy(target(dt))
}
