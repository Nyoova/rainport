// Continuous encounters. The budget limits simultaneous actors, never
// the number encountered. No cleared waves or objective at the origin.
const openPatrol=(()=>{
 let refresh=0,groundIndex=0,wingIndex=0
 const walking=[0,1,0,2,0,1,2,0,1,0,2,4,1,0,2]
 function retire(i){
  const e=foes[i]
  if(forced===e)breakLock()
  if(locked===e)locked=null
  // Homing attacks may still have a reference. Retiring isn't a kill.
  e.dead=true;e.warn=0
  clearEnemy(e);foes.splice(i,1)
 }
 function road(lines,n){
  let best=lines[0]
  for(const line of lines)if(abs(line[0]-n)<abs(best[0]-n))best=line
  return best
 }
 function place(drone,first,forward){
  const h=player,b=district.bounds,fast=h.v.length()>12
  const flank=V(-forward.z,0,forward.x)
  for(let j=0;j<16;j++){
   // Pre-position patrols beyond the next swing. Side streets and rear
   // approaches replenish the pack when the player stops to fight.
   const ahead=j<6&&(fast||first||random()<.48)
   const dist=first?range(21,46):ahead?range(43,73):range(22,51)
   const p=h.p.clone().addScaledVector(ahead?forward:front(random()*TAU),dist)
   if(ahead)p.addScaledVector(flank,range(-11,11))
   if(drone){
    p.y=max(3.6,h.p.y+clamp(h.vy*.38,-11,9)+range(-5,4))
    if(roofAt(p.x,p.z,1.6)>p.y-1.4)continue
   }else{
    const [x,w]=road(district.avenues,p.x),[z,d]=road(district.crossings,p.z)
    if(abs(p.x-x)<abs(p.z-z))p.x=x+range(-w,w)*.72
    else p.z=z+range(-d,d)*.72
    p.y=0
    if(roofAt(p.x,p.z,1.8)||props.some(o=>o.hp>0&&flat(o,p)<3.4))continue
   }
   if(p.x<b.minX+2||p.x>b.maxX-2||p.z<b.minZ+2||p.z>b.maxZ-2||insideDeck(p,2.3))continue
   const radius=flat(p,h.p)
   if(radius<(first?16:20)||radius>85||foes.some(e=>!e.dead&&e.p.distanceToSquared(p)<27))continue
   // Don't materialize in front of the camera at fighting distance.
   if(!first&&radius<39&&abs(turn(look,heading(h.p,p)))<1.25&&!streetBlocked(up(h.p,1),up(p,1)))continue
   if(drone&&j<9&&streetBlocked(up(h.p,1),p))continue
   const type=drone?3:walking[groundIndex++%walking.length]
   const e=spawnFoe(type,p)
   e.yaw=heading(p,h.p)
   e.think=0;e.route=false;e.hidden=false
   e.wing=drone?wingIndex++%6:0
   e.cd=first?range(2.1,4.5):range(1,2.9)
   return true
  }
  return false
 }
 function stock(first){
  const h=player,speed=h.v.length(),flight=air.active||h.p.y>7
  const forward=speed>5?h.v.clone().normalize():front(look)
  let airCount=0,streetCount=0,frontCount=0
  for(let i=foes.length-1;i>=0;i--){
   const e=foes[i]
   if(e.dead)continue
   const d=flat(e.p,h.p),behind=(e.p.x-h.p.x)*forward.x+(e.p.z-h.p.z)*forward.z
   const drone=e.kind==='drone'
   const passed=behind< -45&&speed>9||drone&&speed>20&&behind< -15&&abs(turn(look,heading(h.p,e.p)))>1.57
   if(!first&&!e.carried&&e.warn<=0&&e!==forced&&e!==locked&&
      (d>113||passed||!drone&&h.p.y>35&&d>77)){
    retire(i);continue
   }
   if(drone){airCount++;if(behind>5)frontCount++}
   else streetCount++
  }
  // A fast pass can outrun the rear patrol. Keep two slots in front of
  // her so the next junction always offers targets along the flight path.
  let budget=first?16:4
  const skyLimit=(flight?6:3)+(speed>14&&frontCount<2?2:0)
  const streetLimit=h.p.y>32?5:flight?8:10
  while(budget>0&&airCount<skyLimit&&place(true,first,forward)){budget--;airCount++}
  while(budget>0&&streetCount<streetLimit&&place(false,first,forward)){budget--;streetCount++}
 }
 function start(){
  refresh=.32;groundIndex=wingIndex=0
  openPatrol.rescuePending=false
  stock(true)
 }
 function update(dt){
  if(openPatrol.rescuePending){
   for(let i=foes.length-1;i>=0;i--)retire(i)
   combo=chain=0
   openRescue();start()
   return
  }
  if((refresh-=dt)<=0){
   refresh=player.v.length()>14?.22:.44
   stock(false)
  }
 }
 // Feet stay on the road. Drones spend actual time climbing and can
 // only descend past a roof after clearing its edge.
 function settle(e,dt){
  const p=e.p
  if(e.kind!=='drone'){
   p.y=0;blockPush(p,.39*e.size);return
  }
  const floor=roofAt(p.x,p.z,1.03)
  const target=max(3.3,player.p.y+(e.wing%3-1)*2.4+1.35)+.4*sin(time*1.8+e.wing)
  const alt=p.y>=floor?max(target,floor+1.26):target
  p.y+=clamp((alt-p.y)*blend(3.6,dt),-21*dt,17*dt)
  resolveStreet(p,e.force,.72)
 }
 function move(e,dt){
  if(mode!=='play')return
  const h=player,p=e.p,drone=e.kind==='drone',guard=e.kind==='guard',boss=e.kind==='boss',gun=e.kind==='gun'
  const d=flat(p,h.p),yaw=heading(p,h.p),dy=h.p.y-p.y
  e.phase+=dt*6;e.walk=0
  e.yaw+=turn(e.yaw,yaw)*blend(8,dt)
  if(e.force.lengthSq()>.01){p.addScaledVector(e.force,dt);e.force.multiplyScalar(exp(-dt*5))}
  if(e.stun>0||e.warn>0||boss&&storm&&flat(p,storm.p)<storm.radius*.83&&storm.elapsed<1.2){
   settle(e,dt)
   if(e.stun<=0&&e.warn>0&&(e.warn-=dt)<=0){e.warn=0;strike(e)}
   return
  }
  if(!drone&&(d>61||dy>32)){settle(e,dt);return}
  if((e.think-=dt)<=0){
   e.think=range(.11,.22)
   e.hidden=streetBlocked(aimHeight(e),up(h.p,1))
   e.route=d>5&&d<66&&(drone||dy<6)&&cityRay(aimHeight(e),up(h.p,1),.97,false)<1
   if(e.route)e.detour=droneDetour(p)
  }
  const exit=drone&&insideDeck(p,2.5)&&(h.p.y>11?p.y<11.6:h.p.y<5&&p.y>5.8)
  const reach=guard?2.4:gun?20:boss?14:drone?12:8
  const route=e.route||exit
  const dir=exit?(p.z<48?0:PI):e.route?e.detour:yaw
  const go=route||d>reach?1:d<reach*.65?-.5:0
  const speed=guard?4.6:drone?lerp(6,25,ease((d-12)/29)):boss?2.2:2.8
  // A pair of skirmishers can fly alongside a moving caster. They have
  // a finite speed, so an energetic swing can still break pursuit.
  if(drone&&!route&&e.wing%3!==2&&h.v.lengthSq()>121){
   const lead=h.v.clone().normalize()
   const to=h.p.clone().sub(p).setY(0).addScaledVector(lead,12+e.wing*2)
   to.addScaledVector(V(-lead.z,0,lead.x),e.wing%2?6:-6)
   p.addScaledVector(to.multiplyScalar(1.6).add(h.v).clampLength(0,30),dt)
  }else{
   e.walk=abs(go)
   p.addScaledVector(front(dir),dt*speed*go)
   if(!guard&&!route)p.addScaledVector(side(yaw),dt*sin(time+e.phase*.18+p.z*.18)*(drone?3.8:1.14))
  }
  for(const peer of foes)if(peer!==e&&!peer.dead&&!peer.carried&&abs(p.y-peer.p.y)<2){
   const gap=flat(p,peer.p)
   if(gap<3.5)p.addScaledVector(front(heading(peer.p,p)),dt*(3.5-gap)*3)
  }
  settle(e,dt)
  e.cd-=dt
  if(e.cd>0||e.hidden||d>(guard?3.6:boss?37:drone?32:gun?34:20)||abs(dy)>(guard?2:drone?16:23))return
  if(foes.filter(peer=>peer.warn>0).length>=3)return
  e.aim.copy(h.p)
  if(!air.active||boss||guard)e.aim.y=(h.floorY||0)+.14
  else{
   e.aim.addScaledVector(h.v,drone?.55:.38)
   e.aim.y=max(.08,h.p.y+h.vy*.3)
  }
  if(streetBlocked(aimHeight(e),e.aim)){e.cd=.19;return}
  e.area=boss?4.9:guard?3.6:drone?2.22:1.95
  e.warn=e.windup=boss?1.25:guard?.86:drone?.77:1
  e.cd=boss?1.8:range(2.35,4.6)
  WarAudio.warning(!guard,0)
 }
 return {start,move,update,rescuePending:false}
})()
