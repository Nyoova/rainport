const player={p:V(0,0,12),v:V(),dashDir:V(),hand:V(),tip:V(),dest:V(0,0,-1)}
const options=[['特勤队员',102,1],['狙击手',92,.97],['防暴队长',180,1.23],['巡逻机',88,1],['天线术士',626,2.08]]
const waves=[
 [[0,0,-6],[0,-3,-3],[0,3,-2],[1,-7,-6],[0,6,-5],[3,4,-9],[3,-4,-10],[1,1,-11]],
 [[2,0,-11],[2,5,-8],[2,-6,-8],[3,-10,-13],[3,9,-13],[0,2,-9],[0,-9,-5],[1,0,-16],[0,8,-5],[1,-4,-15],[1,7,-16]],
 [[4,0,-14],[2,-5,-12],[2,5,-12],[1,-10,-17],[1,10,-17],[3,6,-9],[3,-6,-9],[0,-8,-10],[0,8,-10]]
]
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
   floating:0,jump:0,vy:0,coil:0,land:0,jumpBuffer:0,grounded:true,walk:0,moveX:0,moveZ:0,mps:0,lookAhead:0})
 time=elapsed=countdown=chain=combo=record=kills=damage=broken=stage=stageKills=casts=slow=halt=shake=slam=whiteout=age=look=0
 clearSpells();storm=forced=locked=null;rainWake.clear()
 keys.clear();joystick.set(0,0,0);fx.clear();wind.stop();WarAudio.cancel()
 layout();obstacles=[...district.blocks,...props]
 spawn();mode='ready';initCamera()
}
function spawn(){
 stageClear=false;stageKills=0;countdown=0;age=0;forced=null
 for(const [type,x,z] of waves[stage]){
  const [name,hp,size]=options[type],kind=['inf','gun','guard','drone','boss'][type]
  const p=V(x,kind==='drone'?3:0,z)
  if(stage&&flat(p,player.p)<7)p.z+=p.z<player.p.z?-8:8
  blockPush(p,.45*size)
  const e={p,name,hp,max:hp,size,kind,phase:random()*6,yaw:PI,walk:0,cd:1.5+random()*3,flinch:0,stagger:0,flash:0,tumble:0,stun:0,
    warn:0,aim:V(),deadT:0,dead:false,force:V(),shade:floorMark(softMap),mark:floorMark(warningMap),inner:floorMark(warningMap),tag:document.createElement('div')}
  e.tag.className='tag'+(type===4?' strong':'')
  e.tag.innerHTML='<span></span><div class="line"><b></b></div>'
  $('#tags').append(e.tag)
  foes.push(e)
 }
 locked=foes.find(e=>!e.dead)
 if(stage){message(stage===1?'防暴部队抵达':'天线术士降临',1.7);player.hp=min(120,player.hp+32)}
}
// The brass diamond is a soft suggestion. Only the player can ask for
// orbit movement. A spell in flight never owns either the next lock or input.
function aimHeight(e){return up(e.p,e.kind==='drone'?0:1.28*e.size)}
function canAim(e,wide=false){
 if(!e||e.dead||e.carried)return false
 const {d,ang}=heroThreat(e)
 if(d>35||abs(ang)>(wide?1.32:.76))return false
 const at=aimHeight(e),point=at.clone().project(camera)
 if(point.z<0||point.z>1||abs(point.x)>(wide?1:.91)||abs(point.y)>1)return false
 return !cameraOccluded(camera.position,at)
}
function preferredTarget(wide){
 let best=null,rank=Infinity
 for(const e of foes){
  if(!canAim(e,wide))continue
  const {d,ang}=heroThreat(e)
  const score=abs(ang)*3.8+min(32,d)*.048+(d<1.15?.8:0)-(e.kind==='boss'?.61:0)
    -(e.warn>0?.16:0)-(locked===e?(player.casting?.61:.27):0)
  if(score<rank){best=e;rank=score}
 }
 return best
}
function breakLock(){
 forced=null;lens.swap=lens.obscured=lens.lookSpeed=0
}
function setFocus(e){
 if(!e){breakLock();return}
 locked=forced=e
 lens.manual=lens.steer=lens.obscured=lens.recenter=0;lens.swap=.57
 lens.inputPitch=0;lens.lookSpeed=0
 SFX.play('select')
}
function toggleTarget(){
 begin()
 if(mode!=='play')return
 if(forced){breakLock();return}
 const e=preferredTarget(true)
 if(e)setFocus(e)
 else centerView()
}
function changeTarget(sign=1){
 begin()
 if(mode!=='play')return
 const a=foes.filter(e=>canAim(e,true)).sort((a,b)=>turn(look,heading(player.p,b.p))-turn(look,heading(player.p,a.p)))
 if(!a.length){centerView();return}
 const idx=a.indexOf(forced||locked)
 setFocus(idx<0?preferredTarget(true):a[(idx+sign+a.length)%a.length])
}
function target(dt=0){
 if(forced){
  if(forced.dead||forced.carried||flat(forced.p,player.p)>39)breakLock()
  else{
   lens.obscured=cameraOccluded(camera.position,aimHeight(forced))?lens.obscured+dt:0
   if(lens.obscured>.58)breakLock()
  }
 }
 if(stageClear){breakLock();locked=null}
 else locked=forced||preferredTarget(false)
 if(locked)return air.active?aimHeight(locked):ground(locked.p)
 // When the composition contains no suitable enemy the ground point
 // follows the view. Never cast at a foe behind the player's back.
 return ground(player.p).addScaledVector(front(look),clamp(14-lens.pitchOffset*19,4.5,24))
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
 player.casting=true;player.charge=0;player.release=0
 player.dest.copy(target())
 WarAudio.charge(spellAudio(spellBook[spellIndex]),2.19)
}
function releaseSpell(){
 if(!player.casting||mode!=='play')return
 const p=target()
 player.casting=false;player.release=1
 const q=player.charge,level=q>=.999?2:q>=.37?1:0,life=[2.25,3.9,6.15][level]
 player.dest.copy(p)
 p.x=clamp(p.x,-18,18);p.z=clamp(p.z,-31,19)
 const scale=[.39,.68,1][level]
 const spec=spellBook[spellIndex],dir=ground(p).sub(ground(player.p))
 if(dir.lengthSq()<.001)dir.copy(front(player.yaw))
 storm={spec,id:spec.id,dir:dir.normalize(),origin:player.p.clone(),level,scale,p,time:life,life,elapsed:0,arc:.5,held:[],radius:[5.6,9.4,14.8][level],tick:.38}
 casts++
 WarAudio.cast(spellAudio(spec),0)
 if(spec.art){
  spec.art.init(storm)
  fx.burst(spec.element,player.hand,.48*scale)
  rattle(.18*scale)
  return
 }
 wind.cue('lift',scale)
 fx.bolt(player.hand,p,'void',.04+.06*scale)
 fx.burst('void',p,2.7*scale)
 rainWake.plume(p,scale*2.7,scale*1.64,600);crack(p,scale*3.5);rattle(.3*scale)
}
function requestJump(){
 begin()
 if(mode==='play'&&!player.coil)player.jumpBuffer=.13
}
function updateLift(h,dt){
 // Keep the spell's lift independent of the jump. A cast started in
 // flight can catch the descent, without resetting vertical momentum.
 const targetLift=h.casting?(.14+1.38*smooth(h.charge)):storm?max(.22,1.32*clamp(1-storm.elapsed/1.42)):0
 h.floating=lerp(h.floating,targetLift+(targetLift>0?.078*sin(time*3):0),blend(5,dt))
 if(!targetLift&&h.floating<.025)h.floating=0
 h.land=max(0,h.land-dt*5.4)
 if(h.jumpBuffer>0&&!h.jump&&h.floating<.32){
  h.coil=.001;h.jumpBuffer=0
 }
 h.jumpBuffer=max(0,h.jumpBuffer-dt)
 if(h.coil>0){
  h.coil+=dt/.075
  if(h.coil>=1){
   h.jump=1;h.coil=0;h.vy=8.2;h.land=0
   if(h.p.y<.08)rainWake.plume(h.p,.14,.37,22,h.v.clone().normalize())
  }
 }
 // Height and velocity use the exact constant-gravity trajectory.
 if(h.jump){
  h.p.y+=dt*(h.vy-10.5*dt)
  h.vy-=21*dt
  if(h.vy<=0&&h.p.y<=h.floating){
   if(!h.floating)h.land=clamp(-h.vy/8.2)
   h.jump=0;h.vy=0
  }
 }
 if(!h.jump)h.p.y=h.floating+.17*sin(PI*h.dash/.32)
 h.grounded=!h.jump&&h.p.y<.04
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
 h.dashDir.copy(move).normalize();h.dash=.32;h.safe=.47;h.stacks--
 h.v.multiplyScalar(.3)
 fx.burst('dash',h.p,1.22);WarAudio.cast({form:'dash'},0)
 if(foes.some(e=>e.warn>0&&e.warn<.33&&flat(e.aim,h.p)<e.area+.6)){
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
function strike(e){
 const boss=e.kind==='boss',q=e.aim
 const p=up(e.p,e.kind==='drone'?.15:1.34*e.size)
 if(boss){
  fx.bolt(up(q,34),q,'enemy',.21)
  fx.burst('enemy',q,3.1);boom(.48,q,'fire');crack(q,3.1);wreck(q,3.5,47)
 }else{
  fx.trail(p,q,'enemy',.15);fx.burst('enemy',q,1.15)
  WarAudio.element('fire',0,true)
 }
 // Jumping clears low strikes. The boss lightning fills the column.
 if(flat(player.p,q)<=e.area&&player.safe<=0&&(boss||(air.active?abs(player.p.y-q.y)<1.8:!player.jump||player.p.y<.88))){
  const amount=boss?25:e.kind==='guard'?16:9
  player.hp=max(0,player.hp-amount);player.hurt=1;player.safe=.61;rattle(.4);WarAudio.hurt(0,amount)
  if(!player.hp)finish(false)
 }
}
function enemyStep(e,dt){
 e.flash=max(0,e.flash-dt);e.stun=max(0,e.stun-dt)
 e.flinch*=exp(-dt*7)
 if(e.dead){e.deadT+=dt;e.p.addScaledVector(e.force,dt);return}
 if(e.carried)return
 const boss=e.kind==='boss',guard=e.kind==='guard',drone=e.kind==='drone',gun=e.kind==='gun'
 const d=flat(e.p,player.p),a=heading(e.p,player.p)
 e.yaw+=turn(e.yaw,a)*blend(7,dt)
 if(drone)e.p.y=lerp(e.p.y,2.86+sin(time*1.9+e.phase)*.33+(air.active?max(0,player.p.y-2.3):0),blend(3.5,dt))
 if(mode!=='play')return
 e.phase+=dt*6
 if(e.force.lengthSq()>.01){e.p.addScaledVector(e.force,dt);e.force.multiplyScalar(exp(-dt*5))}
 if(e.stun>0||storm&&flat(e.p,storm.p)<storm.radius*.83&&boss&&storm.elapsed<1.2){e.walk=0;return}
 if(e.warn>0){
  e.warn-=dt;e.walk=0
  if(e.warn<=0)strike(e)
  return
 }
 const reach=boss?14:guard?2.3:gun?19:drone?12:8
 const go=d>reach?1:d<reach*.6?-.44:0
 const chase=drone&&(air.active||e.p.z<-32||e.p.z>20)
 const speed=guard?4.3:chase?lerp(5.5,17,ease((d-11)/21)):drone?3.5:boss?2.1:2.45
 e.walk=abs(go);e.p.addScaledVector(front(a),dt*speed*go)
 if(!guard)e.p.addScaledVector(side(a),dt*sin(time*.95+e.max+e.phase*.05+e.p.z*.2)*1.2)
 for(const other of foes)if(other!==e&&!other.dead&&!other.carried){
  const dist=flat(e.p,other.p)
  if(dist<2.3)e.p.addScaledVector(front(heading(other.p,e.p)),dt*(2.3-dist)*2.5)
 }
 if(chase){
  // A patrol drone can follow a rider past the cordon. When the rider
  // lands it flies back into combat instead of snapping to the boundary.
  e.p.x=clamp(e.p.x,-13.5,13.5);e.p.z=clamp(e.p.z,-265,78)
  if(abs(e.p.z-48)<6)e.p.y=e.p.y>7?max(e.p.y,11.7):min(5.2,e.p.y)
 }else blockPush(e.p,.36*e.size)
 e.cd-=dt
 if(e.cd<=0&&d<(guard?3.6:boss?40:32)&&foes.filter(x=>x.warn>0).length<3){
  e.aim.copy(ground(player.p))
  if(air.active&&!guard&&!boss){
   e.aim.addScaledVector(player.v,drone?.47:.32)
   e.aim.y=max(.06,player.p.y+player.vy*.23)
  }
  e.area=boss?4.9:guard?3.6:drone?2.18:1.9
  e.warn=e.windup=boss?1.28:guard?.86:1.02
  e.cd=boss?1.3:range(2,4.45);WarAudio.warning(!guard,0)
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
  h.charge=min(1,h.charge+dt/2.12)
  if(h.charge>=1&&prev<1){wind.cue('ready');WarAudio.proc('ward',0)}
 }
 if(silk.pending&&!air.active&&(silk.hold+=dt)>=.16)startSwing(false)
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
 // Brake first. Steering through zero in one long frame would instantly
 // swap the forward and trailing feet.
 if(reversing&&!h.jump&&h.v.lengthSq()>.14)h.v.multiplyScalar(exp(-25*dt))
 else h.v.lerp(desired,blend(h.jump?4.8:h.casting?9:!input?15:14,dt))
 if(h.dash>0){
  const prev=h.p.clone()
  h.p.addScaledVector(h.dashDir,dt*(12+14*h.dash/.32));h.dash=max(0,h.dash-dt)
  fx.trail(up(prev,1),up(h.p,1),'dash',.36)
 }else h.p.addScaledVector(h.v,dt)
 updateLift(h,dt)
 blockPush(h.p,.34,true)
 const aim=target(dt)
 h.dest.lerp(storm&&!forced?storm.p:aim,blend(14,dt))
 turnPlayer(h,dt)
}
function updateBattle(dt){
 if(storm){
  storm.elapsed+=dt;storm.time-=dt
  advanceSpell(storm,dt)
 }
 for(let i=foes.length-1;i>=0;i--){
  const e=foes[i]
  enemyStep(e,dt)
  if(e.deadT>.52){clearEnemy(e);foes.splice(i,1)}
 }
 chain=max(0,chain-dt);if(chain<=0)combo=0
 if(!stageClear&&!foes.length&&!storm){
  stageClear=true;countdown=stage===2?1.3:2
  if(stage!==2)message('封锁线突破',1.25)
 }
 if(stageClear&&(countdown-=dt)<=0){
  if(stage===2){
   if(!air.active)finish(true)
   else if(countdown>-1) {message('封锁解除　·　可继续飞行，降落后结算',3);countdown=-2}
  }
  else {stage++;spawn()}
 }
}
