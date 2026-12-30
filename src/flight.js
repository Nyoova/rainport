// Flight has a heading and an inertial course. Neither follows a soft target.
// Rates are in metres and seconds; the ground controller is suspended until touchdown.
const air={
 active:false,landing:false,amount:0,speed:0,bank:0,dive:0,sail:0,burst:0,updraft:0,
 wind:V(),columns:[[0,-4,3.65],[-6,-37,4.7],[5,-67,4.6],[7,20,4.2],[-5,62,4.6]].map(([x,z,r])=>({x,z,r})),
 cd:[0,0,0,0],groundSlot:0,airSlot:0
}
// Keep the board low in frame, and accelerate the image at its edges.
// The boom glides over a change in climb rate but never over a missed turn.
function flightCamera(h,dt,manual){
 const a=air,p=h.p,forward=front(look),right=side(look)
 const rush=ease((h.v.length()-5)/21)
 const low=1-ease((p.y-1.4)/4),climb=clamp(h.vy/10,-1,1)
 const focus=forced||(a.swing?null:locked)
 const rail=a.bridge<0?ease((16-abs(p.z-48))/7):0
 const attention=manual?0:focus?(forced?1:.56):0
 lens.combat=lerp(lens.combat,attention,blend(5.5,dt))
 const range=focus?flat(focus.p,p):20
 lens.range=lerp(lens.range,range,blend(6.4,dt))
 const tilt=lens.pitchOffset
 lens.slide=lerp(lens.slide,-a.bank*.85,blend(8,dt))
 lens.at.lerp(p,blend(20+14*rush,dt))
 lens.height=lerp(lens.height,p.y,blend(10,dt))
 const pivot=V(lens.at.x,1.25+lerp(lens.height,p.y,.45),lens.at.z)
 const down=Math.atan2(max(0,p.y-(focus?.p.y||0)),max(5,lens.range))
 const reaching=a.swing&&a.anchor?1-ease((a.hookAge-.18)/.57):0
 const lead=a.swing?.12-.14*climb+.13*a.dive-.28*reaching:clamp(.17+.027*p.y-.078*rush-.091*climb+.095*a.dive,.07,.78)
 const angle=lerp(lead,clamp(down+.056,.08,.94),lens.combat)
 lens.flightPitch=lerp(lens.flightPitch??.22,angle,blend(7,dt))
 const armTilt=clamp(lens.flightPitch+tilt,-.37,1.24)
 const sway=((a.swing?.18: .48)+lens.slide+1.16*lens.combat)*(.65+.35*clamp(aspect-1))
 const length=a.swing?5.64-.78*rush+.31*a.tension+.7*max(0,1.45-aspect):5.62-.92*rush+.45*low+1.08*lens.combat+.75*max(0,1.45-aspect)
 const reach=length*cos(armTilt)
 const pos=pivot.clone().addScaledVector(forward,-reach).addScaledVector(right,sway)
 pos.y=max(.57,pivot.y+length*sin(armTilt)+.55-.35*rush)
 if(rail)pos.y=min(pos.y,lerp(14,5.37,rail))
 if(abs(pos.z-48)<4.3&&a.bridge>0)pos.y=max(11.6,pos.y)
 // The air route continues past the original 52-metre arena. Near a
 // facade retract along the camera arm. Retain vertical aim on closeups.
 // The sidewalk extends past the air lane. Starting there must not
 // collapse an otherwise clear, nearly parallel camera arm to zero.
 const limit=19.25-1.25*ease((-38-p.z)/7)-2.6*ease((-58-p.z)/9)-1.25*ease((p.z-42)/9)
 let room=cameraLimit(pos.x-pivot.x,limit-Math.sign(pos.x-pivot.x)*pivot.x,.46)
 for(const wall of cameraWalls)room=min(room,cameraHit(pivot,pos,wall,.4))
 lens.safeDistance=min(room,lerp(lens.safeDistance,room,blend(8,dt)))
 lens.eye.lerpVectors(pivot,pos,lens.safeDistance)
 camera.position.copy(lens.eye)
 camera.position.y+=shake*.028*sin(time*124)
 const basePitch=armTilt-(a.swing?.143:.092)+Math.atan2(pos.y-(pivot.y+length*sin(armTilt)),length+3)*.74
 const close=1-ease((lens.safeDistance-.36)/.44)
 const pitch=lerp(basePitch,Math.atan2(camera.position.y-p.y-1.18,max(.01,flat(p,camera.position))),close)
 const bias=lerp(Math.atan2(sway,reach+7),turn(look,heading(camera.position,p)),close)
 const fov=a.swing?56+16*ease((h.v.length()-9)/25)+3.4*a.burst+2.1*low:54+12*rush+3.8*a.burst+3.4*low*rush+(cinema?3*a.dive:0)
 camera.fov=lerp(camera.fov,fov,blend(7,dt))
 camera.rotation.set(-pitch,look+bias,-a.bank*(cinema?.116:.034),'YXZ')
 camera.updateProjectionMatrix();camera.updateMatrixWorld();sky.position.copy(camera.position)
}
const skyCasts=[]
function resetAir(){
 silkOff()
 if(air.active)switchBook(false)
 for(const spec of skyBook)spec.art.clear()
 skyArt.clear();skyCasts.length=0;air.cd.fill(0)
 Object.assign(air,{active:false,landing:false,amount:0,speed:0,bank:0,dive:0,sail:0,updraft:0,burst:0,airSlot:0,flash:0,kick:0})
}
function flyToggle(){
 if(mode==='pause'||mode==='end'||portrait.active)return
 begin()
 const h=player
 if(air.active){
  air.landing=!air.landing
  if(air.landing){
   silkOff();flightLabels(true);breakLock();castId=null
   lens.manual=lens.inputPitch=air.bend=air.surge=air.flare=0
  }
  nice($('#fly').firstChild,air.landing?'取消归航 ':'归航 ')
  return
 }
 if(h.casting){h.casting=false;WarAudio.cancel()}
 castId=null
 Object.assign(h,{jumpBuffer:0,jump:0,land:0,coil:0,floating:0,grounded:false,dash:0,charge:0,release:0,walk:0,lookAhead:0,
  vy:max(10,h.vy),safe:max(.42,h.safe)})
 const yaw=h.v.length()>1.2?Math.atan2(-h.v.x,-h.v.z):look
 Object.assign(air,{active:true,landing:false,age:0,yaw,course:yaw,rate:0,bend:0,speed:max(10,h.v.length()),burst:.62,
  sail:.52,dive:0,updraft:0,bank:0,flare:0,dropped:0,skid:0,kick:0,flash:0,surge:0,ride:0,inside:false,bridge:0})
 switchBook(true)
 if(!forced){lens.manual=0;lens.inputPitch=0}
 wind.cue('lift',.7);rainWake.plume(h.p,1.4,.9,72)
}
function kickAir(){
 const h=player
 if(air.landing||h.stacks<1||air.kick>.24)return
 h.stacks--;h.safe=max(h.safe,.33)
 if(air.swing){zipLine(h,air);return}
 air.speed=min(28,air.speed+11);air.burst=1;air.kick=.46
 h.vy=max(air.dive>.5?-5:3.2,h.vy+1.4)
 wind.cue('ready');fx.burst('dash',h.p,.85)
}
function fireSky(){
 const h=player,spec=skyBook[spellIndex]
 if(!air.active||air.landing||mode!=='play'||air.cd[spellIndex]>1e-5)return
 const origin=h.hand.clone()
 target()
 const e=locked
 const dir=camera.getWorldDirection(V())
 const p=e?aimHeight(e):origin.clone().addScaledVector(dir,clamp((origin.y-.1)/max(.05,-dir.y),10,30))
 p.y=max(.15,p.y)
 dir.subVectors(p,origin).normalize()
 const scale=.76+.24*clamp(air.speed/24+air.updraft*.6)
 const a={spec,id:spec.id,origin,dir,p,target:e,level:scale>.92?2:1,scale,time:spec.duration,life:spec.duration,elapsed:0}
 skyCasts.push(a);spec.art.init(a);casts++
 air.cd[spellIndex]=spec.cooldown
 h.dest.copy(p);h.release=1;air.flash=.28
 if(spec.id==='tempest'){
  if(air.swing){sever(true);h.v.addScaledVector(front(air.course),3)}
  h.vy=max(h.vy,12.6);air.surge=.74;air.burst=1;air.speed=min(28,air.speed+3)
  wind.cue('lift',.63)
 }
 WarAudio.cast(spellAudio(spec),0)
}
function stepSkyCasts(dt){
 for(let i=0;i<4;i++)air.cd[i]=max(0,air.cd[i]-dt)
 if(air.active&&castId!==null&&spellIndex===0)fireSky()
 for(let i=skyCasts.length-1;i>=0;i--){
  const a=skyCasts[i]
  a.elapsed+=dt;a.time-=dt
  a.spec.art.step(a,dt)
  if(a.time<=0){a.spec.art.finish(a);skyCasts.splice(i,1)}
 }
}
function airCourse(h,dt,steer,throttle,brake){
 const a=air,p=h.p
 // Carve a continuous U at each end. Commit to the inside line, even if
 // wind later carries us across the centre of the avenue.
 const north=cos(a.course)>0
 if(!a.bend&&!a.landing&&((north&&p.z<-64)||(!north&&p.z>56))){
  a.bend=north?1:-1
  a.turnSign=(abs(p.x)>1?Math.sign(p.x):1)*a.bend
  a.exitYaw=a.yaw+a.turnSign*PI+turn(a.yaw,north?0:PI)
 }
 const wall=Math.sign(p.x),room=max(0,13.2-abs(p.x))
 const outward=-sin(a.course)*wall
 const danger=ease(1-(room-abs(outward)*a.speed*.25)/5.5)
 let yawVel=-steer*(1.95+.85*a.sail+.42*brake)
 const home=V(clamp(p.x,-9,9),0,clamp(p.z,-28,16))
 const dist=flat(home,p)
 if(a.landing){
  yawVel=dist>1?clamp(turn(a.yaw,heading(p,home))*5,-4.6,4.6):0
  a.speed=lerp(a.speed,min(24,dist*1.9)*max(0,cos(turn(a.course,heading(p,home)))),blend(5,dt))
 }else if(a.bend){
  const left=a.turnSign*(a.exitYaw-a.yaw)
  yawVel=a.turnSign*min(3.32,max(1.9,a.speed/7.1),max(0,left*6))
  if(left<.13){a.bend=0;a.rate*=.4}
 }else if(lens.manual>0&&throttle>.25&&abs(steer)<.1&&!forced){
  yawVel=clamp(turn(a.yaw,look)*4,-2.5,2.5)
 }
 a.rate=lerp(a.rate,yawVel,blend(a.bend?12:8,dt))
 a.yaw+=a.rate*dt
 if(!a.landing&&danger>0&&outward>-.24){
  // If the rider is already carving across the lane, assist that turn
  // to the next tangent instead of straightening against the held key.
  const committed=!a.bend&&abs(steer)>.26&&outward>.62
  const along=committed?-wall*steer:cos(a.course)*(a.bend?-1:1)
  const tangent=(along>=0?0:PI)
  const correction=tangent+wall*(along>=0?1:-1)*(.14+.56*danger)
  const limit=dt*(committed?2.3:4.6)*danger
  a.yaw+=clamp(turn(a.yaw,correction),-limit,limit)
  if(a.bend&&danger>.85&&outward>.32)a.bend=0
 }
 const slip=turn(a.course,a.yaw)
 a.course+=slip*blend(6.6+3.9*a.sail+danger*6,dt)
 const rate=clamp(-slip*2.1-a.rate*.095,-.76,.76)
 a.bank=lerp(a.bank,rate*clamp(a.speed/7)+sin(time*3.25)*.035,blend(7.5,dt))
 // Crosswind is sampled in world space. In a fast turn the board slides
 // sideways until the sail bites. Drift always leaves authority to steer.
 const course=front(a.course)
 h.v.copy(course).multiplyScalar(a.speed).addScaledVector(a.wind,a.landing?0:(.35+.44*a.sail)*(1-.75*brake))
 if(abs(p.x)>11.3&&Math.sign(h.v.x)===wall)h.v.x*=clamp((13.6-abs(p.x))/2.3)
 // Pull a takeoff from the sidewalk into open air, including while
 // braking. Use sideways velocity, never a position snap.
 if(abs(p.x)>13.3&&!a.landing){
  const inward=min(6.2,(abs(p.x)-13.3)*3.2)*ease(a.age/.24)
  h.v.x=wall*min(-inward,h.v.x*wall)
 }
 const oldLimit=max(13.65,abs(p.x))
 p.addScaledVector(h.v,dt)
 p.x=clamp(p.x,-oldLimit,oldLimit)
 p.z=clamp(p.z,-265,78)
 h.yaw+=turn(h.yaw,a.yaw)*blend(12,dt)
 return dist
}
function stepFlight(h,dt){
 if(air.swing)return stepSwing(h,dt)
 const a=air,p=h.p
 const steer=clamp(+keys.has('KeyD')-keys.has('KeyA')+joystick.x,-1,1)
 const throttle=clamp(+keys.has('KeyW')-keys.has('KeyS')+joystick.z,-1,1)
 const brake=max(0,-throttle),dive=!a.landing&&keys.has('KeyX'),sail=!a.landing&&!dive&&keys.has('Space')
 a.age+=dt;a.amount=lerp(a.amount,1,blend(10,dt))
 a.burst=max(0,a.burst-1.78*dt);a.kick=max(0,a.kick-dt);a.surge=max(0,a.surge-dt)
 a.flash=max(0,a.flash-dt);a.flare=max(0,a.flare-dt);a.skid=max(0,a.skid-dt)
 a.sail=lerp(a.sail,sail?1:0,blend(9,dt));a.dive=lerp(a.dive,dive?1:0,blend(9,dt))
 a.wind.set(1.75*sin(.1*p.z+1.6*time)+.87*sin(time*2.26),0,1.64*cos(.28*p.x+time))
 let lift=0
 for(const c of a.columns)lift=max(lift,1-ease((flat(c,p)/c.r-.42)/.64))
 if(lift>.51&&!a.inside&&!a.landing){
  a.inside=true;a.burst=max(.68,a.burst);a.speed=min(28,a.speed+2.7)
  h.vy=max(h.vy,dive?1:sail?11.5:7.8);wind.cue('ready')
 }
 if(lift<.12)a.inside=false
 a.updraft=lerp(a.updraft,lift,blend(11,dt))
 // Store the real speed and height lost on the plunge. An immediate
 // opening converts the dive into a vault; tapping X on the spot cannot.
 if(dive)a.dropped=min(9,a.dropped+max(0,-h.vy)*dt)
 else if(sail&&a.dropped>1.1&&a.speed>10){
  const launch=clamp(a.dropped/6)*clamp(a.speed/21)
  h.vy=max(4+launch*10,h.vy);a.speed-=launch*3.6
  a.burst=max(a.burst,launch);a.flare=.42;a.dropped=0;wind.cue('lift',.48+.36*launch)
 }else a.dropped=max(0,a.dropped-9*dt)
 if(!a.landing){
  const loss=abs(a.bank)*1.95+a.sail*2.3
  const drive=8.7+max(0,throttle)*9.2+a.dive*8.7-loss
  a.speed=clamp(a.speed+dt*((drive-a.speed)*(a.kick>0?.17:drive>a.speed?1.95:.84)+
   .44*max(0,-h.vy)+3.1*lift),0,28)
  a.speed*=exp(-dt*brake*8)
  if(brake>.9)a.speed=max(0,a.speed-19*dt)
 }
 const distance=airCourse(h,dt,steer,throttle,brake)
 const skim=1-ease((p.y-1.2)/2.5)
 let desired=-2.6+.56*sin(time*3.15+p.x*.5)+1.14*sin(p.z*.36+time*.82)-abs(a.bank)*.87
 desired+=brake*((4.1-p.y)*1.5+2.6)+lift*(13+5*a.sail)+a.sail*(2.25+.37*a.speed)-a.dive*12
 desired+=skim*(5+12*a.dive)
 if(a.surge>0)desired=max(desired,9*a.surge)
 if(a.landing)desired=distance>2.7?clamp(5-p.y,-8,6):-clamp(2.4+p.y*1.85,2.4,13)
 // Reserve a flight corridor around the elevated railway and train.
 // Low passes stay below the deck. A high approach clears the roofs.
 const gap=abs(p.z-48)
 const approaching=(p.z-48)*h.v.z<0
 if(gap>25)a.bridge=0
 if(gap<=25&&(!a.bridge||gap>18&&approaching)){
  // Read the rider's intent again until the last safe point. Hysteresis
  // allows changing lanes while the deck is still a long way ahead.
  const arrival=p.y+clamp(h.vy*.27,-2.25,2.25)+(sail?2.4:dive?-2.4:0)
  const timeLeft=(gap-6)/30
  if(!a.bridge)a.bridge=arrival>6.55?1:-1
  if(arrival>7.3&&p.y+timeLeft*14>=11.85)a.bridge=1
  if(arrival<5.9&&p.y-timeLeft*14<=2.35)a.bridge=-1
 }
 desired=min(desired,(19-p.y)*3)
 h.vy=lerp(h.vy,desired,blend(a.age<.42||a.flare>0?1.15:dive?4.8:3.25,dt))
 // Spend the remaining vertical clearance at a bounded speed. Reserve
 // room for a late kick at 28 m/s plus tailwind. Constrain velocity, so
 // the animation, camera and dive energy all see the same displacement.
 if(a.bridge){
  // Let a turn back toward the bridge stay in the same lane until
  // there is enough room to change again, even during a hover.
  const horizon=max(0,(gap-6)/30)
  const limit=((a.bridge>0?11.85:2.35)-p.y)/(dt+horizon)
  h.vy=a.bridge>0?max(h.vy,limit):min(h.vy,limit)
 }
 h.vy=clamp(h.vy,-p.y/dt,max(-6,(19-p.y)/dt))
 p.y+=h.vy*dt
 // The ground solver would resolve a car under the landing circle in
 // one large sideways jump. Let the descending plate shatter it first.
 if(a.landing&&p.y<2.1){
  for(const o of props){
   if(o.hp<=0||o.carried||p.y>o.h+.25)continue
   if(abs(p.x-o.x)<o.w*.5+.48&&abs(p.z-o.z)<o.d*.5+.48)smash(o,p)
  }
 }
 if(a.landing&&distance<=2.7&&p.y<.08){
  a.recover=false;a.active=a.landing=false;a.flash=0;castId=null;switchBook(false)
  h.v.clampLength(0,5);h.p.y=h.vy=0;h.grounded=true;h.land=1;h.release=0
  blockPush(h.p,.34,true);rainWake.plume(h.p,.54,.42,44)
  a.amount=a.sail=a.dive=a.bank=a.burst=0
  skyArt.clear();wind.cue('crunch',.44)
  return
 }
 if(!a.landing||distance>2.7){
  if(p.y<1.08&&a.age>.28){
   if(h.vy<-4){a.skid=.28;a.burst=max(a.burst,.65);wind.cue('crunch',.49)}
   p.y=1.08;h.vy=dive?1.4:4.8
  }
  if(p.y<2.1&&a.speed>10){
   for(const o of props)if(o.hp>0&&!o.carried&&p.y<o.h+.8&&flat(p,o)<2.3)smash(o,p)
   if(a.ride<=0){rainWake.plume(p,.36,.38,16,h.v.clone().normalize());a.ride=.071}
  }
  a.ride-=dt
 }
 h.dest.copy(target(dt))
}
