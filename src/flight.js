// Flight has a heading and an inertial course. Neither follows a soft target.
// Rates are in metres and seconds; the ground controller is suspended until touchdown.
const air={
 active:false,landing:false,amount:0,speed:0,bank:0,dive:0,sail:0,burst:0,updraft:0,
 wind:V(),columns:[[0,-4,3.65],[-6,-37,4.7],[5,-67,4.6],[7,20,4.2],[-5,62,4.6]].map(([x,z,r])=>({x,z,r})),
 cd:[0,0,0,0],buffered:-1,groundSlot:0,airSlot:0
}
// Lead the fall by pitch, carry its energy through the bottom by FOV,
// then let the street slip away on the upswing. Neither changes aim yaw.
function flightCamera(h,dt,manual){
 const a=air,p=h.p,forward=front(look),right=side(look)
 const speed=h.v.length(),rush=ease((speed-5)/23)
 const fall=ease((-h.vy-2)/25),rise=ease((h.vy-2)/19)
 const low=1-ease((p.y-1.5)/5.4),skim=low*rush
 const arc=a.swing?clamp(a.glideRush||0):0
 const takeoff=a.swing?ease(a.liftAfter||0):0
 const orbit=manual||a.freeAim||lens.airOrbit
 const focus=forced||(a.swing||orbit?null:locked)
 const attention=manual?0:focus?(forced?1:.56):0
 lens.combat=lerp(lens.combat,attention,blend(5.5,dt))
 const range=focus?flat(focus.p,p):20
 lens.range=lerp(lens.range,range,blend(6.4,dt))
 lens.airBank=lerp(lens.airBank,a.bank*(orbit?.29:1),blend(11,dt))
 lens.slide=lerp(lens.slide,-lens.airBank*.77,blend(10,dt))
 lens.at.lerp(p,blend(20+16*rush,dt))
 lens.height=lerp(lens.height,p.y,blend(13+5*fall,dt))
 // Cap cross-track lag. Full follow lag at 45 m/s would otherwise put
 // the pivot beyond the player during a quick look backwards.
 const centre=up(p,1.10),delta=lens.at.clone().sub(p)
 const along=clamp(delta.dot(forward),-.52,.08)
 const across=clamp(delta.dot(right),-.17,.17)*(orbit?.28:1)
 const lift=clamp((lens.height-p.y)*.43,-.42,.56)
 const down=Math.atan2(max(0,p.y-(focus?.p.y||0)),max(5,lens.range))
 const reaching=a.swing&&a.anchor?1-ease((a.hookAge-.12)/.5):0
 const vista=openWorld?ease((p.y-14)/52):0
 const swing=.167+.246*fall+.10*a.dive-.143*rise-.112*reaching-.077*skim-.048*arc+vista*(.18+.115*fall)
 const glide=clamp(.17+.027*(openWorld?min(15,p.y):p.y)-.078*rush-.091*clamp(h.vy/10,-1,1)+.095*a.dive,.07,.78)
 const angle=lerp(orbit?.12:a.swing?swing:glide,clamp(down+.056,.08,.94),lens.combat)
 lens.flightPitch=lerp(lens.flightPitch??.22,angle,blend(orbit?13:8.6,dt))
 const armTilt=clamp(lens.flightPitch+lens.pitchOffset,a.swing?-.98:-.43,1.24)
 const sway=((a.swing?.18:.48)+lens.slide+1.16*lens.combat)*(.65+.35*clamp(aspect-1))
 const arm=a.swing?5.9-.78*rush-.28*skim+.22*a.tension-.25*a.snap+.20*rise+.46*takeoff:
  5.62-.92*rush+.45*low+1.08*lens.combat
 lens.airLength=lerp(lens.airLength,arm+.74*max(0,1.45-aspect),blend(11,dt))
 const length=lens.airLength,reach=length*cos(armTilt)
 const pos=centre.clone().addScaledVector(forward,along-reach).addScaledVector(right,sway+across)
 const extra=a.swing?.63-.32*rush-.19*skim-.15*arc:.68-.35*rush
 pos.y=max(.57,centre.y+lift+length*sin(armTilt)+extra)
 // Restrict the boom near a train by actual rider height. Smooth the
 // approach at both ends instead of switching on a discrete deck flag.
 const bridge=ease((16-abs(p.z-48))/7)*ease((29-abs(p.x))/5)
 if(bridge&&p.y<=3.54)pos.y=min(pos.y,lerp(14,5.46,bridge))
 if(bridge&&p.y>=11.7)pos.y=max(pos.y,lerp(0,11.65,bridge))
 // Sweep from the actual rider so even a clipped arm remains behind her.
 // Hold a compressed arm briefly when peeking around a sharp corner.
 const room=wallFraction(centre,pos,.29)
 if(room<lens.safeDistance){lens.safeDistance=room;lens.clearWait=.052}
 else if(lens.clearWait>0)lens.clearWait=max(0,lens.clearWait-dt)
 else lens.safeDistance=lerp(lens.safeDistance,room,blend(7.6,dt))
 lens.eye.lerpVectors(centre,pos,lens.safeDistance)
 camera.position.copy(lens.eye)
 const jolt=a.swing?.047*a.snap*sin(a.shakeAge*32):0
 camera.position.y+=lens.safeDistance*(shake*.025*sin(time*124)-jolt)
 const close=1-ease((lens.safeDistance-.29)/.52)
 const eyeAngle=Math.atan2(pos.y-centre.y,max(.01,flat(p,pos)))
 const basePitch=armTilt-(a.swing?.139:.092)+Math.atan2(extra,length+3)*.74
 // When the floor stops a steep upward orbit, spend the remaining
 // framing margin smoothly rather than losing the rider below the frame.
 const error=basePitch-eyeAngle
 const pitch=eyeAngle+error*cameraLimit(error,.0078*camera.fov,.27)*.76*(1-close)
 const bias=lerp(Math.atan2(sway,reach+7),turn(look,heading(pos,p)),close)
 const speedFov=ease((hypot(speed,.9*min(0,h.vy))-7)/33)
 const fov=a.swing?min(77,55+14.8*speedFov+2.1*fall+2.45*skim+3.6*arc+2.0*a.burst-1.15*rise+7.6*takeoff):
  54+12*rush+3.8*a.burst+3.4*skim+(cinema?3*a.dive:0)
 camera.fov=lerp(camera.fov,fov,blend(fov>camera.fov?8:5.4,dt))
 camera.rotation.set(-pitch,look+bias,-lens.airBank*(cinema?.107:.032),'YXZ')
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
  air.buffered=-1;air.landing=!air.landing
  if(air.landing){
   silkOff();breakLock();castId=null
   air.surge=air.flare=0
  }
  flightLabels(true)
  return
 }
 if(h.casting){h.casting=false;WarAudio.cancel()}
 castId=null
 Object.assign(h,{rite:null,delivery:null,chantAge:0,jumpBuffer:0,jump:0,land:0,coast:0,coil:0,floating:0,grounded:false,dash:0,charge:0,release:0,walk:0,lookAhead:0,
  vy:max(10,h.vy),safe:max(.42,h.safe)})
 const yaw=h.v.length()>1.2?Math.atan2(-h.v.x,-h.v.z):look
 Object.assign(air,{active:true,landing:false,age:0,yaw,course:yaw,rate:0,speed:max(10,h.v.length()),burst:.62,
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
 air.speed=max(air.speed,min(28,air.speed+11));air.burst=1;air.kick=.46
 h.vy=max(air.dive>.5?-5:3.2,h.vy+1.4)
 wind.cue('ready');fx.burst('dash',h.p,.85)
}
function fireSky(){
 const h=player,spec=skyBook[spellIndex]
 if(!air.active||air.landing||mode!=='play')return
 // A single deliberate press in the last 120 ms survives key-up.
 // A different spell or a cancelled input always invalidates it.
 if(air.cd[spellIndex]>1e-5){
  if(air.cd[spellIndex]<=.12)air.buffered=spellIndex
  return
 }
 air.buffered=-1
 // Follow the pose at the current simulation position, including
 // substeps between draws. The left hand still owns the blood line.
 const origin=(air.swing?rig.grasp:rig.hand).getWorldPosition(V()).sub(rig.root.position).add(h.p)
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
  // Lift through the arc. The player still owns the line after the cast.
  if(air.swing){
   h.v.addScaledVector(front(air.course),3).clampLength(0,silkLimit)
   air.speed=h.v.length()
  }else air.speed=max(air.speed,min(28,air.speed+3))
  h.vy=max(h.vy,12.6);air.surge=.74;air.burst=1
  wind.cue('lift',.63)
 }
 WarAudio.cast(spellAudio(spec),0)
}
function stepSkyCasts(dt){
 for(let i=0;i<4;i++)air.cd[i]=max(0,air.cd[i]-dt)
 if(air.active&&air.cd[spellIndex]<=1e-5&&(air.buffered===spellIndex||castId!==null&&spellIndex===0))fireSky()
 for(let i=skyCasts.length-1;i>=0;i--){
  const a=skyCasts[i]
  a.elapsed+=dt;a.time-=dt
  a.spec.art.step(a,dt)
  if(a.time<=0){a.spec.art.finish(a);skyCasts.splice(i,1)}
 }
}
function airCourse(h,dt,steer,throttle,brake){
 const a=air,p=h.p
 // A landing sheds the rider's actual momentum. No destination, heading
 // correction, or force towards the central battlefield is applied.
 let yawVel=-steer*(1.95+.85*a.sail+.42*brake)
 if(a.landing)yawVel=0
 else if(lens.manual>0&&throttle>.25&&abs(steer)<.1&&!forced)
  yawVel=clamp(turn(a.yaw,look)*4,-2.5,2.5)
 a.rate=lerp(a.rate,yawVel,blend(8,dt))
 a.yaw+=a.rate*dt
 const slip=turn(a.course,a.yaw)
 a.course+=slip*blend(6.6+3.9*a.sail,dt)
 const bank=clamp(-slip*2.1-a.rate*.095,-.76,.76)*clamp(a.speed/7)
 a.bank=lerp(a.bank,a.landing?0:bank+sin(time*3.25)*.035,blend(7.5,dt))
 if(a.landing){
  h.v.multiplyScalar(exp(-8*dt));a.speed=h.v.length()
 }else{
  h.v.copy(front(a.course)).multiplyScalar(a.speed)
  h.v.addScaledVector(a.wind,(.35+.44*a.sail)*(1-.75*brake))
 }
 p.addScaledVector(h.v,dt)
 resolveStreet(p,h.v,.62)
 h.yaw+=turn(h.yaw,a.yaw)*blend(12,dt)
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
 for(const c of a.columns)lift=max(lift,openWorld?(dive?0:thermalStrength(c,p)):1-ease((flat(c,p)/c.r-.42)/.64))
 if(lift>.51&&!a.inside&&!a.landing){
  a.inside=true;a.burst=max(.68,a.burst);a.speed=max(a.speed,min(28,a.speed+2.7))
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
  // Unfurling the parasol bleeds off excess swing speed over time.
  const limit=28+max(0,a.speed-28)*exp(-dt*1.8)
  a.speed=clamp(a.speed+dt*((drive-a.speed)*(a.kick>0?.17:drive>a.speed?1.95:.84)+
   .44*max(0,-h.vy)+3.1*lift),0,limit)
  a.speed*=exp(-dt*brake*8)
  if(brake>.9)a.speed=max(0,a.speed-19*dt)
 }
 airCourse(h,dt,steer,throttle,brake)
 const floor=openWorld?underFoot(p,.21):0,clearance=p.y-floor,ceiling=openWorld?176:19
 const skim=1-ease((clearance-1.2)/2.5)
 let desired=-2.6+.56*sin(time*3.15+p.x*.5)+1.14*sin(p.z*.36+time*.82)-abs(a.bank)*.87
 desired+=brake*(openWorld?2.6:(4.1-p.y)*1.5+2.6)+lift*(13+5*a.sail)+a.sail*(2.25+.37*a.speed)-a.dive*12
 if(openWorld)desired+=a.sail*(7.2+lift*13)+lift*6
 desired+=skim*(5+12*a.dive)
 if(a.surge>0)desired=max(desired,9*a.surge)
 if(a.landing)desired=-clamp(2.4+clearance*1.85,2.4,openWorld?28:13)
 // Reserve a flight corridor around the elevated railway and train.
 // Low passes stay below the deck. A high approach clears the roofs.
 const gap=abs(p.x)<24?abs(p.z-48):100
 const approaching=(p.z-48)*h.v.z<0
 if(gap>25||a.landing&&gap>5)a.bridge=0
 if(a.landing&&gap<5&&p.y>7){a.landing=false;flightLabels(true);message('先离开高架上方再降落',1)}
 if(gap<=25&&!(a.landing&&gap>5)&&(!a.bridge||gap>18&&approaching)){
  // Read the rider's intent again until the last safe point. Hysteresis
  // allows changing lanes while the deck is still a long way ahead.
  const arrival=p.y+clamp(h.vy*.27,-2.25,2.25)+(sail?2.4:dive?-2.4:0)
  const timeLeft=(gap-6)/max(30,a.speed+2)
  if(!a.bridge)a.bridge=arrival>6.55?1:-1
  if(arrival>7.3&&p.y+timeLeft*14>=11.85)a.bridge=1
  if(arrival<5.9&&p.y-timeLeft*14<=2.35)a.bridge=-1
 }
 desired=min(desired,max(-10,(ceiling-p.y)*3))
 h.vy=lerp(h.vy,desired,blend(a.age<.42||a.flare>0?1.15:dive?4.8:3.25,dt))
 // Spend the remaining vertical clearance at a bounded speed. Reserve
 // room for a late kick at 28 m/s plus tailwind. Constrain velocity, so
 // the animation, camera and dive energy all see the same displacement.
 if(a.bridge){
  // Let a turn back toward the bridge stay in the same lane until
  // there is enough room to change again, even during a hover.
  const horizon=max(0,(gap-6)/max(30,a.speed+2))
  const limit=((a.bridge>0?11.85:2.35)-p.y)/(dt+horizon)
  h.vy=a.bridge>0?max(h.vy,limit):min(h.vy,limit)
 }
 h.vy=clamp(h.vy,-clearance/dt,p.y>ceiling+.001?Infinity:(ceiling-p.y)/dt)
 p.y+=h.vy*dt
 // The ground solver would resolve a car under the landing circle in
 // one large sideways jump. Let the descending plate shatter it first.
 if(a.landing&&p.y<2.1){
  for(const o of props){
   if(o.hp<=0||o.carried||p.y>o.h+.25)continue
   if(abs(p.x-o.x)<o.w*.5+.48&&abs(p.z-o.z)<o.d*.5+.48)smash(o,p)
  }
 }
 if(a.landing&&p.y<floor+.08){
  a.active=a.landing=false;a.flash=0;castId=null;switchBook(false)
  h.land=.31+.69*ease((-h.vy-1.5)/9)
  h.v.clampLength(0,5);h.floorY=h.p.y=floor;h.vy=0;h.grounded=true;h.release=0
  blockPush(h.p,.34,true);rainWake.plume(h.p,.54,.42,44)
  a.amount=a.sail=a.dive=a.bank=a.burst=0
  skyArt.clear();wind.cue('crunch',.44)
  return
 }
 if(!a.landing){
  if(p.y<floor+1.08&&a.age>.28){
   if(h.vy<-4){a.skid=.28;a.burst=max(a.burst,.65);wind.cue('crunch',.49)}
   p.y=floor+1.08;h.vy=dive?1.4:4.8
  }
  if(p.y<2.1&&a.speed>10){
   for(const o of props)if(o.hp>0&&!o.carried&&p.y<o.h+.8&&flat(p,o)<2.3)smash(o,p)
   if(a.ride<=0){rainWake.plume(p,.36,.38,16,h.v.clone().normalize());a.ride=.071}
  }
  a.ride-=dt
 }
 h.dest.copy(target(dt))
}
