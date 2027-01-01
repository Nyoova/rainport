const player={p:V(0,0,12),v:V(),dashDir:V(),hand:V(),tip:V(),dest:V(0,0,-1)}
let mode='ready',elapsed=0,time=0,countdown=0,combo=0,chain=0,record=0,kills=0,damage=0,broken=0,stage=0,stageKills=0,casts=0,obstacles=[],age=0
let slow=0,halt=0,shake=0,slam=0,whiteout=0,muted=false,lastMode='ready',look=0,locked=null,forced=null,stageClear=false
const movement=V(),keys=new Set(),joystick=V(),hits=[]
const music=new Audio('data:audio/mpeg;base64,'+soundtrack);music.loop=true;music.volume=.16
function unlock(){
 WarAudio.unlock();SFX.unlock();WarAudio.scene(true)
 if(music.paused&&!muted)music.play().catch(()=>{})
}
function begin(){
 if(mode!=='ready')return
 mode='play';unlock()
}
function clearEnemy(e){
 dropMesh(e.shade);dropMesh(e.inner);dropMesh(e.mark);e.tag.remove()
}
function reset(){
 resetAir()
 for(const e of foes)clearEnemy(e)
 foes.length=hits.length=0
 $('#numbers').replaceChildren();$('#panel').hidden=true
 player.p.set(0,0,12);player.v.set(0,0,0);player.dest.set(0,0,-6)
 player.dashDir.set(0,0,0);movement.set(0,0,0)
 Object.assign(player,{hp:120,yaw:0,casting:false,charge:0,release:0,dash:0,safe:0,stacks:2,hurt:0,recovery:0,
   chantAge:0,delivery:null,rite:null,floating:0,jump:0,vy:0,coast:0,coil:0,land:0,jumpBuffer:0,grounded:true,walk:0,moveX:0,moveZ:0,mps:0,lookAhead:0})
 time=elapsed=countdown=chain=combo=record=kills=damage=broken=stage=stageKills=casts=slow=halt=shake=slam=whiteout=age=look=0
 clearSpells();storm=forced=locked=null;rainWake.clear()
 keys.clear();joystick.set(0,0,0);fx.clear();wind.stop();WarAudio.cancel()
 layout();obstacles=[...district.blocks,...props]
 if(openWorld)openLaunch()
 stageClear=false;mode='ready';initCamera()
}
// Free traversal keeps the spell targets and destructible city, with no
// initial encounter, reinforcements or completion timer on an empty street.
function aimHeight(e){return up(e.p,e.kind==='drone'?0:1.28*e.size)}
function inCordon(p){return abs(p.x)<=18.6&&p.z>=-32&&p.z<=20}
// Stop a cast on the near side of a facade, never at a point found by
// pushing its end out through the opposite wall. Ground casts stay level.
function spellStop(from,p){
 const b=district.bounds
 p.x=clamp(p.x,b.minX,b.maxX);p.z=clamp(p.z,b.minZ,b.maxZ)
 if(streetBlocked(from,p)){
  const end=p.clone()
  let lo=0,hi=1
  for(let i=0;i<10;i++){
   const t=(lo+hi)*.5
   if(streetBlocked(from,p.lerpVectors(from,end,t)))hi=t
   else lo=t
  }
  p.lerpVectors(from,end,max(0,lo-.12/max(.12,from.distanceTo(end))))
 }
 resolveStreet(p,null,.12)
 return p
}
function breakLock(){forced=locked=null}
function target(){
 return castSurface(player.p).addScaledVector(front(look),clamp(14-lens.pitchOffset*19,4.5,24))
}
function castSurface(p){
 if(!openWorld)return ground(p)
 return V(p.x,(player.floorY||0)+.14,p.z)
}
function startSpell(){
 begin()
 if(mode!=='play'||player.casting)return
 if(air.active){fireSky();return}
 if(storm){
  if(storm.elapsed>.55&&storm.time>.62){storm.time=.59;storm.timerMax=.59;WarAudio.proc('repel',0)}
  return
 }
 if(player.recovery>0)return
 player.casting=true;player.charge=0;player.release=0;player.chantAge=0;player.delivery=null
 player.dest.copy(target())
 WarAudio.charge(spellAudio(spellBook[spellIndex]),2.19)
}
function releaseSpell(){
 if(!player.casting||mode!=='play')return
 const p=target()
 player.casting=false;player.release=1
 player.delivery={age:0,held:player.chantAge,power:player.charge,origin:player.floating}
 const q=player.charge,level=q>=.999?2:q>=.37?1:0,life=[2.25,3.9,6.15][level]
 spellStop(castSurface(player.p),p)
 player.dest.copy(p)
 const scale=[.39,.68,1][level]
 const spec=spellBook[spellIndex],dir=ground(p).sub(ground(player.p))
 if(dir.lengthSq()<.001)dir.copy(front(player.yaw))
 storm={spec,id:spec.id,dir:dir.normalize(),origin:player.p.clone(),level,scale,p,time:life,life,elapsed:0,arc:.5,held:[],radius:[5.6,9.4,14.8][level],tick:.38}
 casts++
 WarAudio.cast(spellAudio(spec),0)
 if(spec.art){
  spec.art.init(storm)
  fx.ground.burst(spec.element,player.hand,.48*scale)
  rattle(.18*scale)
  return
 }
 wind.cue('lift',scale)
 fx.ground.bolt(player.hand,p,'void',.04+.06*scale)
 fx.ground.burst('void',p,2.7*scale)
 rainWake.plume(p,scale*2.7,scale*1.64,600);crack(p,scale*3.5,'void');rattle(.3*scale)
}
function requestJump(){
 begin()
 if(mode==='play'&&!player.coil)player.jumpBuffer=.13
}
// Battle and the viewing booth sample the same gesture. The release clock
// starts on key-up. It belongs to the caster, not to the lifetime of a storm.
function chantPose(held,power,after=-1,origin=0){
 const casting=after<0,r=max(0,after),t=held+r
 const beat=(start,length)=>ease((r-start)/length)
 const prep=ease(t/.125)*(1-ease((t-.125)/.235))*(1-beat(0,.1))
 const gather=ease(power),weight=.4+.6*gather
 const unfurl=beat(0,.124)*(1-beat(.195,.37))
 const recoil=beat(.055,.177)*(1-beat(.232,.47))
 const landing=.46+1.04*gather
 const weightOnBoot=.35+.65*ease(origin/.94)
 const settle=weightOnBoot*beat(landing-.025,.12)*(1-beat(landing+.095,.265))
 const brace=weightOnBoot*beat(landing,.133)*(1-beat(landing+.133,.305))
 const heelLift=weightOnBoot*beat(landing-.16,.125)*(1-beat(landing,.14))
 const wave=(.125+1.405*smooth(power)+.042*sin(2.58*held))*ease((held-.11)/.48)
 // Rise on the breath, hang for the accent, then let the leading boot
 // find support. Even a tap can throw the arm without a full-body levitation.
 const height=casting?wave:
  (origin+(.045+.112*weight)*recoil)*(1-beat(.145,landing-.145))
 const levitate=ease(height/.37)
 const ritual=ease(t/.23+.62*unfurl)*(1-beat(landing+.12,.32))
 return {ritual,levitate,gather,unfurl,recoil,settle,brace,heelLift,prep,height,
  open:ease((held-.14)/.74)*(1-beat(.18,.57)),
  extend:beat(.023,.13)*(1-beat(.27,.39)),
  follow:beat(.12,.26)*(1-beat(.4,.52)),age:t}
}
function updateChant(h,dt){
 if(h.casting)h.rite=chantPose(h.chantAge,h.charge)
 else if(h.delivery){
  const d=h.delivery
  d.age+=dt
  h.rite=chantPose(d.held,d.power,d.age,d.origin)
  if(h.jump||h.coil||h.dash){
   const free=1-ease(max(h.coil,h.jump,h.dash/.18))
   h.rite.settle*=free;h.rite.heelLift*=free;h.rite.brace*=free
  }
  if(d.age>.25&&!h.rite.ritual)h.delivery=h.rite=null
 }else if(h.rite){
  // Cancelled by a pause, missed mouse-up or lost focus. Return without
  // mimicking a release or generating a second spell.
  const pose=h.rite
  pose.ritual=max(0,pose.ritual-dt*3.2)
  pose.height*=exp(-dt*10);pose.levitate=ease(pose.height/.37)
  if(!pose.ritual)h.rite=null
 }
 h.floating=h.rite?.height||0
}
function updateLift(h,dt){
 const floor=openWorld?h.floorY||0:0
 // Keep the spell's lift independent of the jump. A cast started in
 // flight can catch the descent, without resetting vertical momentum.
 updateChant(h,dt)
 h.land=max(0,h.land-dt*5.4)
 if(h.jumpBuffer>0&&!h.jump&&h.floating<.32){
  h.coil=.001;h.jumpBuffer=0;h.coast=0
 }
 h.jumpBuffer=max(0,h.jumpBuffer-dt)
 if(h.coil>0){
  h.coil+=dt/.075
  if(h.coil>=1){
   h.jump=1;h.coil=0;h.vy=8.2;h.land=0
   if(h.p.y-floor<.08)rainWake.plume(h.p,.14,.37,22,h.v.clone().normalize())
  }
 }
 // Height and velocity use the exact constant-gravity trajectory.
 if(h.jump){
  h.p.y+=dt*(h.vy-10.5*dt)
  h.vy-=21*dt
  if(h.vy<=0&&h.p.y<=floor+h.floating){
   if(!h.floating)h.land=clamp(-h.vy/8.2)
   h.jump=0;h.vy=0
  }
 }
 if(!h.jump)h.p.y=floor+h.floating+.17*sin(PI*h.dash/.32)
 h.grounded=!h.jump&&h.p.y-floor<.04
}
// Elliptical speed limits keep a diagonal input from stretching the stride.
function locomotionLimit(x,z,walk){
 const inv=1/(hypot(x,z)||1),sideways=x*inv,along=z*inv
 const walkRate=1/(hypot(sideways/1.2,along/(z<0?1.4:1.48))||1)
 const runRate=1/(hypot(sideways/4.1,along/(z<0?3.6:5.4))||1)
 return lerp(runRate,walkRate,walk)
}
function turnPlayer(h,dt){
 const active=h.casting||h.release>.38||!!forced
 const moving=movement.lengthSq()>.006
 let facing=h.yaw
 if(active){
  const point=forced?forced.p:storm&&h.release>.38?storm.p:h.dest
  if(flat(h.p,point)>1.12)facing=heading(h.p,point)
  else if(!forced)facing=look
 }else if(moving)facing=Math.atan2(-movement.x,-movement.z)
 else if(h.dash>0)facing=Math.atan2(-h.dashDir.x,-h.dashDir.z)
 const delta=turn(h.yaw,facing)
 const twist=clamp(delta,-.99,.99)
 h.lookAhead=lerp(h.lookAhead,twist,blend(19,dt))
 const limit=(active?9.8:h.jump?7.9:12.3)*dt
 h.yaw+=clamp(delta*blend(active?13:16,dt),-limit,limit)
}
function dash(){
 begin()
 if(air.active&&mode==='play'){kickAir();return}
 const h=player
 if(mode!=='play'||h.dash>.01||h.stacks<1)return
 keyMotion()
 const move=movement.lengthSq()>.002?movement:forced?front(look).negate():front(h.yaw)
 h.dashDir.copy(move).normalize();h.dash=.32;h.coast=0;h.safe=.47;h.stacks--
 h.v.multiplyScalar(.3)
 fx.burst('dash',h.p,1.22);WarAudio.cast({form:'dash'},0)
 if(foes.some(e=>e.warn>0&&e.warn<.33&&flat(e.aim,h.p)<e.area+.6&&(!openWorld||abs(e.aim.y-h.p.y)<2))){
  slow=.43;h.charge=h.casting?1:h.charge;message('完美瞬步',.78)
  WarAudio.proc('quicken',0)
 }
}
function rattle(q){shake=max(shake,q)}
function boom(k,p,element){
 flashLight.color.setHex(element==='fire'?0xff9035:element==='blood'?0xff3a61:element==='ice'?0x69deff:0xa894ff);flashLight.position.copy(up(p,2.3));flashLight.intensity=max(20,165*k)
 rattle(.3+.63*k);WarAudio.boom(k,0)
}
function hit(e,n,heavy){
 if(e.dead)return
 const d=min(n,e.hp);damage+=d
 e.hp-=d;e.flash=.082;e.flinch=heavy?.81:.37
 combo++;chain=2.6;record=max(record,combo)
 const at=up(e.p,e.kind==='drone'?.2:1.08*e.size)
 if(heavy||e===locked||e.kind==='boss'||!e.carried)number(at,d,heavy)
 if(!e.carried||heavy)fx.burst('hit',at,heavy?1:.38)
 WarAudio.hit(heavy?.98:.43,clamp((at.x-player.p.x)/20,-1,1),!e.hp,heavy,'dark')
 if(e.hp<=0){
  e.dead=true;e.warn=0;kills++;stageKills++
  for(let j=0;j<23;j++)fragment(at,pick([0x192138,0x566173,0xc59e70,0x392c34]),range(.07,.22),V(range(-6,6),range(.3,9),range(-6,6)),false,1.58)
  if(e.kind==='boss'){WarAudio.streak(combo,0,'boss');slow=.62;fx.burst('fire',at,3.3)}
 }
}
function step(dt){
 const h=player
 time+=dt
 if(mode==='ready')turnPlayer(h,dt)
 if(mode!=='play')return
 elapsed+=dt;age+=dt
 h.stacks=min(2,h.stacks+dt*.61);h.hurt=max(0,h.hurt-dt*2.8);h.safe-=dt
 h.recovery-=dt;h.release=max(0,h.release-dt*1.95)
 if(h.casting){
  const prev=h.charge
  h.chantAge+=dt
  h.charge=min(1,h.charge+dt/2.12)
  if(h.charge>=1&&prev<1){wind.cue('ready');WarAudio.proc('ward',0)}
 }
 if(silk.pending&&!air.active&&(silk.hold+=dt)>=silk.threshold)startSwing()
 if(air.active)stepFlight(h,dt)
 else groundTravel(h,dt)
 stepSkyCasts(dt)
 updateBattle(dt)
}
function groundTravel(h,dt){
 lens.flightPitch=undefined
 const raw=movement.length(),localX=side(h.yaw).dot(movement),localZ=front(h.yaw).dot(movement)
 const slowStep=keys.has('KeyX')?1:raw<.001?0:1-ease((raw-.42)/.43)
 h.walk=lerp(h.walk,slowStep,blend(13,dt))
 const speedLimit=locomotionLimit(localX,localZ,slowStep)
 const input=raw<.001?0:lerp(raw,min(1,raw*2),slowStep)
 const desired=movement.clone().multiplyScalar(input*speedLimit*(h.casting?.84:1)/(raw||1))
 const reversing=h.v.dot(desired)<-.05
 if(reversing||h.jumpBuffer||h.casting)h.coast=0
 // Brake first. Steering through zero in one long frame would instantly
 // swap the forward and trailing feet.
 if(h.coast>0&&!reversing&&!h.casting&&!h.jumpBuffer){
  // The ground takes speed progressively over a short sliding step.
  // Keep sideways input responsive throughout the plant.
  const remain=Math.max(0,1-dt/h.coast)
  h.v.lerp(desired,1-remain**1.6)
  h.coast=max(0,h.coast-dt)
  if(h.coast>.03&&h.v.lengthSq()>64&&h.coast% .045<dt)
   rainWake.plume(h.p,.21,.24,8,h.v.clone().normalize())
 }else if(reversing&&!h.jump&&h.v.lengthSq()>.14)h.v.multiplyScalar(exp(-25*dt))
 else h.v.lerp(desired,blend(h.jump?4.8:h.casting?9:!input?15:14,dt))
 if(h.dash>0){
  const prev=h.p.clone()
  h.p.addScaledVector(h.dashDir,dt*(12+14*h.dash/.32));h.dash=max(0,h.dash-dt)
  fx.trail(up(prev,1),up(h.p,1),'dash',.36)
 }else h.p.addScaledVector(h.v,dt)
 updateLift(h,dt)
 blockPush(h.p,.34,true)
 if(openWorld&&h.floorY>0&&underFoot(h.p,.25)<h.floorY-.01){
  // Step off a roof in free fall, carrying the last step or dash.
  if(h.dash>0)h.v.copy(h.dashDir).multiplyScalar(12+14*h.dash/.32)
  startSwing(true)
  return
 }
 const aim=target(dt)
 h.dest.lerp(storm&&!forced?storm.p:aim,blend(14,dt))
 turnPlayer(h,dt)
}
function updateBattle(dt){
 if(storm){
  storm.elapsed+=dt;storm.time-=dt
  advanceSpell(storm,dt)
 }
 chain=max(0,chain-dt);if(chain<=0)combo=0
}
