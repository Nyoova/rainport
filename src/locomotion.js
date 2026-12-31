// Character-space locomotion. Feet, cloth and parasol consume the same
// frame of intent. No root displacement here: the battle owns position.
function weaverMotion(T){
 const {sin,cos,abs,exp,min,max,hypot,PI}=Math
 const sat=u=>min(1,max(0,u)),mix=(a,b,u)=>a+(b-a)*u
 const tilt=new T.Euler(),rotation=new T.Quaternion()
 let lastDrive=0,driftX=0,driftZ=0,change=0,walk=0,mx=0,mz=1,carry=0,start=0,brake=0,turn=0,pivot=0,air=0,fall=0,slide=0
 let prevLand=0,impact=0,impactAge=0,coil=0
 function sample(dt,s,speed,spin,hover){
  if(!s.swing||!s.flight||s.study||s.dead||s.cut||dt>.2)tracing=false
  seconds=min(.1,dt)
  if(s.cut||s.study||s.dead||dt>.2){remember=false;carryTime=0}
  else if(s.flight||s.rite?.ritual)carryTime=.32
  else carryTime=max(0,carryTime-dt)
  const dx=s.mx??s.strafe??0,dz=s.mz??s.forward??0
  const magnitude=hypot(dx,dz),v=sat(s.speed||0)
  const advance=k=>1-exp(-k*dt)
  if(s.study||s.cut||dt>.2){
   mx=0;mz=1;lastDrive=0;walk=driftX=driftZ=change=0;carry=v;start=brake=turn=pivot=air=fall=slide=0
   prevLand=impact=impactAge=coil=0
  }
  // The controller reports an impulse on contact. Let the knees yield
  // over the next few frames and extend through take-off. A buffered
  // second jump reuses the same compression instead of doubling it.
  const impulse=sat(s.land||0)
  if(impulse>prevLand){impact=.42+.58*impulse;impactAge=0}
  else if(impact)impactAge+=dt
  prevLand=impulse
  if(s.jump||s.air||s.dead||s.flight&&!s.grounded||impactAge>=.445)impact=0
  // Heel closes first. The pelvis compresses a frame or two before the
  // shoulders; the parasol is the last mass to reverse direction.
  const pulse=(x,d)=>{const a=sat(x/d);return a*a*(3-2*a)}
  const weight=impact*(1-.48*sat(s.dash||0))
  const heelLift=weight*(1-pulse(impactAge,.14))
  const brace=weight*pulse(impactAge-.018,.121)*(1-pulse(impactAge-.139,.306))
  coil=max(sat(s.coil||0),coil>.0001?coil*exp(-24*dt):0)
  const land=max(0,weight*pulse(impactAge+.012,.117)*(1-pulse(impactAge-.105,.295))-.54*coil)
  const abrupt=s.dash>0
  if(magnitude>.04){
   const r=advance(abrupt?55:26)
   const x=dx/magnitude,z=dz/magnitude
   // Never normalise a zero crossing into a random sideways step.
   if(x*mx+z*mz<-.68||speed<.04){
    if(speed>.057&&!abrupt)change=1
    mx=x;mz=z
   }
   else{
    mx=mix(mx,x,r);mz=mix(mz,z,r)
    const unit=hypot(mx,mz)||1;mx/=unit;mz/=unit
   }
  }
  carry=mix(carry,v,advance(4.3))
  start=mix(start,sat((v-carry)*2.8),advance(17))
  brake=mix(brake,sat((carry-v)*2.8),advance(19))
  slide=mix(slide,abrupt?sat(s.dash*3):sat((s.coast||0)/.12),advance(abrupt||s.coast?36:15))
  air=mix(air,s.jump?1:0,advance(s.jump?29:21))
  fall=mix(fall,sat(.48-(s.vy||0)*.105),advance(16))
  change=max(0,change-dt*6.3)
  const mps=max(0,s.mps??v*5.4)
  const low=sat(1-(mps-1.8)/1.53)
  walk=mix(walk,max(low,s.walk||0),advance(15))
  const launch=v>.04&&lastDrive<=.04
  lastDrive=v
  // Inertial compression on starts, stops and trajectory reversals.
  // The collision body keeps its immediate controls. The pelvis can lag
  // by no more than a few centimetres, and recentres during the plant.
  const load=(brake-start)*3.6-change*2.2
  driftX=mix(driftX,load*mx,advance(16))
  driftZ=mix(driftZ,-load*mz,advance(16))
  const free=(1-speed)*(1-hover)*(1-air)*(1-slide)
  const target=Math.sign(spin)*sat((abs(spin)-.32)/2.6)*free
  turn=mix(turn,target,advance(14))
  if(abs(turn)>.012)pivot=(pivot+dt*(7+3*abs(turn)+.81*abs(spin)))%(2*PI)
  else pivot=0
  return {turn,pivot,mx,mz,jump:air,fall,vy:s.vy||0,land,coil,brace,heelLift,
          start,brake,slide,walk,mps,change,launch,driftX,driftZ,landing:s.landing,asc:s.asc,grounded:s.grounded}
 }
 function blendArm(obj,x,y,z,k){
  if(k>.0001)obj.quaternion.slerp(rotation.setFromEuler(tilt.set(x,y,z,obj.rotation.order)),sat(k))
 }
 function upper(m,right,gait,cycle,raise,push){
  const {slide,jump,fall,mx,mz}=m
  const loose=(1-raise)*(1-push),run=gait*loose
  const across=abs(mx),back=max(0,-mz),swing=sin(cycle+.38)
  // Only the lead hand animates the prop. Its partner reaches a socket
  // on the handle AFTER the entire body pose and parasol tilt are known.
  // The parasol rests against the shoulder. Keep the elbow close to
  // the ribs during the passing pose, hands just under the collar.
  const quiet=m.walk,pendulum=1-.78*quiet
  blendArm(right.upper,.54-.075*quiet-.069*pendulum*swing,.065*mx,.38-.12*quiet+.05*across+.03*back,run)
  blendArm(right.lower,2.09+.15*quiet+pendulum*(.05*swing-.026*cos(2*cycle-.54)),.44-.09*quiet,-.13,run)
  blendArm(right.wrist,-.56,.42,-.12,run)
  const airborne=jump*loose
  blendArm(right.upper,.72+.095*fall,.04,.35,airborne)
  blendArm(right.lower,1.94+.04*fall,.32,-.16,airborne)
  blendArm(right.wrist,-.42,.24,.09,airborne)
  const rush=slide*loose
  blendArm(right.upper,.65-.13*mx,.08,.56+.08*mx,rush)
  blendArm(right.lower,1.88,.54,-.11,rush)
  const cushion=m.brace*loose
  blendArm(right.upper,.67,.025,.58,cushion)
  blendArm(right.lower,1.74,.47,-.19,cushion)
  blendArm(right.wrist,-.44,.38,-.13,cushion)
 }
 const v=()=>new T.Vector3(),q=()=>new T.Quaternion()
 const pole=v(),target=v(),line=v(),dir=v(),elbow=v(),w=v(),u=v(),side=v(),across=v()
 const palm=q(),bicep=q(),forearm=q(),wrist=q(),basis=new T.Matrix4()
 const down=v().set(0,-1,0),socket=v(),knuckle=v().set(0,-6,-1.84)
 function support(left,shaft,body,k){
  if(k<=.0001)return
  shaft.updateWorldMatrix(true,false)
  basis.copy(body.matrixWorld).invert().multiply(shaft.matrixWorld)
  socket.set(0,-11.7,0).applyMatrix4(basis)
  across.set(0,1,0).transformDirection(basis)
  grip(left,k,-1)
 }
 function grip(arm,k,sign,hang=0){
  // The thumb lies on the handle axis. Solve the wrist, then the elbow
  // circle with an outward and downward pole so the two cuffs separate.
  knuckle.z=sign>0?-2:-1.84
  dir.subVectors(arm.upper.position,socket).normalize()
  side.crossVectors(across,dir).normalize()
  dir.crossVectors(side,across).normalize()
  palm.setFromRotationMatrix(basis.makeBasis(across,dir,side))
  target.copy(knuckle).applyQuaternion(palm).negate().add(socket)
  line.subVectors(target,arm.upper.position)
  const distance=min(42.39,max(.3,line.length()))
  line.normalize()
  const along=(21.3*21.3-21.1*21.1+distance*distance)/(2*distance)
  pole.set(sign*.87,-1,.22-.75*hang)
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  elbow.copy(line).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,21.3*21.3-along*along)))
  bicep.setFromUnitVectors(down,u.copy(elbow).normalize())
  forearm.setFromUnitVectors(down,w.copy(line).multiplyScalar(distance).sub(elbow).normalize())
  wrist.copy(forearm).invert().multiply(palm)
  forearm.premultiply(palm.copy(bicep).invert())
  arm.upper.quaternion.slerp(bicep,k)
  arm.lower.quaternion.slerp(forearm,k)
  arm.wrist.quaternion.slerp(wrist,k)
  arm.fingers.rotation.x=mix(arm.fingers.rotation.x,1.28,k)
 }
 // The root already includes the board's pitch and bank. Load the rear
 // foot into a dive, then let the arms reach up as the ribs catch air.
 function ride(m,hips,body,head,breath,push,look,k){
  const {bank,dive,sail,glide,shot}=m
  hips.position.lerp(target.set(1.1+3.6*bank,102.3-11*dive-12.6*glide-4*shot+1.3*sail+.53*breath,
   1.1+5.4*dive-3.3*glide-1.7*sail+1.5*push),k)
  blendArm(hips,-.021-.115*dive-.064*glide+.037*sail,.38-.21*dive-.17*shot-.1*bank,.045-.056*bank,k)
  blendArm(body,-.026-.486*dive-.227*glide+.211*sail+.043*shot+.055*push+.012*breath,
   -.411+.219*dive-.031*shot+.18*bank,.025+.104*bank-.071*push-.068*sail,k)
  // Look out along the flight line, independent of the grip. The upper
  // neck absorbs most of the crouch, but only part of the banking angle.
  blendArm(head,.017+.627*dive+.213*glide-.161*sail-.018*shot,
   .031+.21*shot-.099*bank+.27*look,.25*bank-.036+.013*breath,k)
 }
 const aim=v(),sailAxis=v(),sailGrip=v()
 function steer(m,left,breath,push,k){
  const {bank,dive,sail,glide,shot}=m
  // Sweep out round the shoulder before laying the folded canopy aft.
  // This keeps the crook outside the ribs in either transition direction.
  const arc=sin(PI*dive)
  aim.set(.264+.061*dive+.167*sail+.22*shot-.095*bank+.44*arc,
   1-.791*dive-.157*glide,.227+.836*dive-.948*glide+.178*shot).normalize()
  sailAxis.copy(aim)
  sailGrip.set(7.8+17*dive+24*sail+23*shot-1.3*glide+1.6*bank+18.5*arc,
   24.7-22*dive+31*sail+12.7*glide-2.7*shot+1.2*breath+1.5*push,
   -22.6+57.1*dive+14*sail+14*shot-13.5*glide+1.4*push)
  // The left hand steers against the wind. It releases first to balance
  // a dive or a climb, and reaches out through the shot on cast.
  const guide=sat(1.9*(sail+dive+shot)),extend=shot*(.42+.58*push)
  blendArm(left.upper,1.065+1.1*dive+.37*extend,-.18+.64*dive+.5*shot,-.75+1.33*dive+.39*shot,k*guide)
  blendArm(left.lower,.39+.78*shot*(1-push)-.21*extend,-.13,.08,k*guide)
  blendArm(left.wrist,.19-.26*push,-.24+.44*shot,.24+.26*dive,k*guide)
  left.fingers.rotation.x=mix(left.fingers.rotation.x,.043-.2*push,k*guide)
 }
 // Load the left shoulder while the hips swing ahead of it. The root
 // supplies travel and banking, so this is only the relative body arc.
 function suspend(m,hips,body,head,breath){
  const {swing:k,tether,tuck,climb,rush,loft,hookX,hookZ,pull,yank,kick,plunge,catchWind}=m
  const cross=max(0,hookX)*tether,side=hookX*tether,reach=tether*(1-pull)
  const exchange=m.exchange||0,skim=m.skim||0,flick=m.flick||0
  const lag=6*yank+3*reach
  hips.position.lerp(target.set(-(4*pull+lag)*side,113+5*pull-6*tuck-4*yank+2*loft+.67*breath,
    -5*tuck-8*kick+4*loft-lag*hookZ),k)
  blendArm(hips,-.19*reach-.13*yank+.2*tuck+.27*kick-.11*loft-.27*plunge+.13*catchWind,
   .14*tether+.043*tuck-.13*side-.36*loft+.24*plunge+.24*exchange,
   .13*pull-.12*side+.17*loft,k)
  // Opposing rotations sell the long diagonal from the hook to the
  // trailing heel. Open the chest through the rise, then fold into a dive.
  blendArm(body,-.23*reach+.24*yank+.25*pull-.14*tuck-.15*kick-.17*loft-.39*plunge+.04*catchWind,
   -.66*tether-.37*cross-.27*yank+.21*kick+.72*loft-.28*plunge-.56*exchange+.12*flick,
   -.26*tether-.12*pull-.19*yank+.32*side+.22*loft-.11*plunge+.18*exchange,k)
  blendArm(head,.16*reach-.14*pull+.11*climb+.24*loft+.46*plunge+.11*skim,
   .24*tether-.21*side-.31*loft-.2*exchange,.17*pull-.11*side-.16*loft,k)
 }
 const reachLast=v(),tipLast=v(),path=q(),zero=q()
 let tracing=false,remember=false,seconds=0,carryTime=0
 const lastAxis=v(),leftAim=[q(),q(),q()],rightAim=[q(),q(),q()]
 function carryThrough(arm,prior){
  // Limit axial roll too: a fast side swap can change the elbow pole
  // even while the hand itself is moving only a short distance.
  function solve(part,i,rate){
   const a=prior[i],b=part.quaternion
   if(!remember||!carryTime)a.copy(b)
   else b.copy(a.rotateTowards(b,rate*seconds))
  }
  solve(arm.upper,0,11)
  solve(arm.lower,1,13)
  solve(arm.wrist,2,14)
 }
 // A new building can be on the opposite side of the street. Carry
 // the wrist through an arc rather than lerping through a zero vector.
 function followDirection(last,goal,rate,limit){
  if(!tracing){last.copy(goal);return}
  const angle=last.angleTo(goal)
  path.setFromUnitVectors(last,goal)
  last.applyQuaternion(zero.identity().slerp(path,min(1-exp(-rate*seconds),limit*seconds/max(.00001,angle)))).normalize()
  goal.copy(last)
 }
 function stow(m,right,arcIn){
  const {tether,tuck,rush,hookX,yank,pull,carryWaist:waist,sweep,catchWind:open,plunge}=m
  // Sweep the closed shaft out past the right elbow, clear of both
  // the hanging arm and the ribbon. Its origin still follows the palm.
  const arc=sin(PI*sweep),flick=m.flick||0
  aim.set(.29-.13*pull+.07*hookX*tether,
   -.42+.32*rush-.15*yank+.6*plunge+.14*tuck-.06*waist,1)
  aim.lerp(target.set(.29,.49,-1),sweep)
  aim.x+=.83*arc+.17*flick
  aim.lerp(target.set(.34,1,.44),open).normalize()
  followDirection(tipLast,aim,25,10.6)
  sailAxis.lerp(aim,arcIn)
  sailAxis.x+=.64*sin(PI*arcIn)
  sailAxis.normalize()
  socket.set(27-6*pull,-23+8*rush-6*yank+18*plunge,17+8*rush+10*pull+3*yank)
   .normalize().multiplyScalar(37+6*pull+4*yank)
  socket.lerp(target.set(13,-23,8),waist)
  socket.lerp(target.set(23,-11,-25),sweep)
  socket.x+=6*arc
  socket.lerp(target.set(20,7,-11),open)
  // Flick the wrist outwards without disturbing the loaded left shoulder.
  socket.x+=5*flick;socket.z-=9*flick;socket.y+=3*flick
  socket.applyQuaternion(rotation).add(right.upper.position)
  // Keep the crook clear of her ribs when changing shoulders. A single
  // wrist target gives the elbow one plane to bend in across both poses.
  sailGrip.lerp(socket,arcIn)
  sailGrip.x+=16*sin(PI*arcIn)
 }
 function carryProp(m,hips,body,right,axis){
  const flight=m.flight||0,hang=flight?(m.swing||0)/flight:0
  if(flight){
   rotation.copy(hips.quaternion).multiply(body.quaternion).invert()
   if(hang)stow(m,right,hang)
   axis.lerp(sailAxis,flight).normalize()
  }
  // Carry the tip around the grip even when a spell or a new hook
  // interrupts the previous sweep. The hand remains the shaft origin.
  if(remember&&carryTime){
   const angle=lastAxis.angleTo(axis)
   if(angle>1e-6){
    path.setFromUnitVectors(lastAxis,axis)
    const u=min(1,9.6*seconds/angle,1-exp(-48*seconds)+.009/angle)
    axis.copy(lastAxis).applyQuaternion(zero.identity().slerp(path,u)).normalize()
   }
  }
  lastAxis.copy(axis)
  if(flight){
   across.copy(axis).applyQuaternion(rotation)
   socket.copy(sailGrip)
   grip(right,flight,1,hang)
  }
  carryThrough(right,rightAim)
 }
 function finishReach(left){
  carryThrough(left,leftAim)
  remember=true
 }
 // A basis around the elbow plane has no up-vector flip at the
 // bottom of the arc, even if the attached line points straight up.
 const bendAxis=v(),armY=v(),armZ=v()
 function along(q,vector){
  armY.copy(vector).normalize().negate()
  armZ.crossVectors(bendAxis,armY).normalize()
  q.setFromRotationMatrix(basis.makeBasis(bendAxis,armY,armZ))
 }
 function reach(m,hips,body,left){
  const {swing,thread,tension,loft,climb,hookAimX:x,hookY:y,hookAimZ:z,yank,plunge,catchWind:open}=m
  // A launch starts with the palm by the chest, already facing the pin.
  // Reach before the shoulder loads, without swinging down to the hip.
  const t=m.heaving?.82+.18*thread:thread
  const lead=m.heaving?sat(m.hookAge/.105):0
  const k=max(lead*lead*(3-2*lead),swing+(.74+.26*t)*swing*(1-swing))
  const cross=max(0,x),sweep=t*(1-t)
  // For a hook across the body, let the elbow lead in front of the
  // face. A little clearance leaves the line at the fingertips.
  dir.set(mix(-.8+.26*plunge,x,t),mix(-.28+.14*climb+.83*loft-.17*plunge,y,t)+1.36*sweep,
   mix(-.58+1.01*loft-.41*plunge,z,t)-.92*sweep-t*(.52*cross*(1-abs(z))+sat(x*5)*.44*max(0,z)))
  dir.lerp(target.set(-.45,.32,-1),open).normalize()
  if(dir.lengthSq()<.00001)dir.set(0,1,0)
  followDirection(reachLast,dir,36,10)
  pole.set(-.64,-.95,-.87-.82*cross*t)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  rotation.copy(hips.quaternion).multiply(body.quaternion).invert()
  dir.applyQuaternion(rotation);pole.applyQuaternion(rotation)
  // Reserve space around the head on cross-body swings. Soften the
  // elbow first, then redirect the hand only for a near collision.
  const head=w.set(12.7,21,0).normalize()
  const excess=t*t*sat((head.dot(dir)-.67)/.3)
  if(excess>0){
   const escape=u.copy(dir).multiplyScalar(head.dot(dir)).sub(head)
   if(escape.lengthSq()<.0004)escape.set(0,0,-1)
   escape.normalize()
   dir.addScaledVector(escape,.214*excess*excess).normalize()
   pole.lerp(escape,excess).addScaledVector(dir,-pole.dot(dir)).normalize()
  }
  if(dir.lengthSq()<1e-8)dir.set(0,1,0)
  bendAxis.crossVectors(dir,pole)
  if(bendAxis.lengthSq()<1e-8){
   pole.set(1,0,0)
   if(abs(dir.x)>.8)pole.set(0,0,-1)
   pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   bendAxis.crossVectors(dir,pole)
  }
  bendAxis.normalize()
  // The two bone lengths are fixed. Pay the slack with elbow flexion,
  // then extend just short of full lock as the line takes her weight.
  const d=mix(34+7*max(loft,open)+6*plunge,31+11.22*sat(tension*1.4+yank)-1.4*cross-8.5*excess,t)
  const a=(21.3*21.3-21.1*21.1+d*d)/(2*d)
  elbow.copy(dir).multiplyScalar(a).addScaledVector(pole,Math.sqrt(max(0,21.3*21.3-a*a)))
  along(bicep,elbow)
  along(forearm,line.copy(dir).multiplyScalar(d).sub(elbow))
  along(palm,dir)
  palm.multiply(rotation.setFromAxisAngle(u.set(1,0,0),-Math.atan2(1.6,12)))
  wrist.copy(forearm).invert().multiply(palm)
  forearm.premultiply(rotation.copy(bicep).invert())
  left.upper.quaternion.slerp(bicep,k)
  left.lower.quaternion.slerp(forearm,k)
  left.wrist.quaternion.slerp(wrist,k)
  left.fingers.rotation.x=mix(left.fingers.rotation.x,.15*t-.098*loft,k)
  tracing=true
 }
 // Keep the shoulders on opposing arcs. The weight transfer starts at
 // the belt, the shoulder opens to cast and the sleeve follows the wrist.
 function chantSpine(c,m,hips,body,head,breath){
  const {ritual:k,levitate:lift,prep,open,gather,unfurl,settle,recoil,follow,age}=c
  const windup=open*gather,turn=(.24*open+.20*windup)*(1-unfurl)
  const accent=.48+.52*gather,wave=sin(age*2.9-.36)
  const release=accent*unfurl
  const lower=k*(1-m.jump)*(1-m.slide)
  hips.position.x+=lower*(1.8*open+1.28*lift*wave-3.2*release)
  hips.position.y+=lower*(1.81*lift-4.75*prep-11.7*settle+1.1*recoil)
  hips.position.z+=lower*(3.2*turn+1.7*prep-4.7*release+2.2*recoil+4.1*settle)
  blendArm(hips,.024+.05*lift-.082*release-.081*settle,
    .31-.24*open-.31*release-.21*recoil+.12*follow,
    .033+.049*open-.105*release-.032*recoil,lower)
  const trunk=k*(1-.72*m.slide)
  blendArm(body,-.143*prep+.084*open+.052*windup-.284*release+.045*recoil-.259*c.brace+.019*breath,
    -.32+.22*open+turn-.33*release+.078*follow,
    -.04-.10*open+.15*release-.051*recoil+.025*lift*wave,trunk)
  // Her eyes stay on the point of impact as the shoulders reverse.
  blendArm(head,-.12*prep-.076*open+.086*windup+.048*release-.04*settle-.61*body.rotation.x,
    -.8*(hips.rotation.y+body.rotation.y)+.065*open-.072*unfurl,
    .037*open-.105*release-.49*body.rotation.z,trunk)
 }
 function chantParasol(c,hips,body,right,axis){
  const {ritual:k,open,gather,unfurl,recoil,follow,settle,age}=c
  const rise=gather*open,arc=sin(age*2.69-.71)
  // Angle the canopy out to her right. It trails the turn and catches
  // air during descent, leaving the hand and silhouette visible from behind.
  aim.set(.32+.33*open+.14*rise+.22*recoil+.14*follow+.19*c.brace,
   1-.27*open-.18*rise-.39*recoil+.05*settle,
   .15+.32*open+.15*rise+.26*recoil+.054*arc+.23*c.brace).normalize()
  axis.lerp(aim,k).normalize()
  across.copy(axis).applyQuaternion(rotation.copy(hips.quaternion).multiply(body.quaternion).invert())
  socket.set(11+16*open+7*rise+8*unfurl+13*follow,
   23-9*open+9*rise-9*recoil+6*follow+2*arc-5*c.brace,
   -23+13*open+10*rise+14*recoil+6*follow)
  grip(right,k,1)
 }
 // Two-link reach in the facing frame. The palm first cradles the seal,
 // unfolds in the direction of fire and closes only as the arm returns.
 function offer(c,hips,body,left){
  const {ritual:k,open,gather,extend,recoil,follow,levitate,settle,age}=c
  const draw=open*gather,lift=sin(age*2.95-.31)
  rotation.copy(hips.quaternion).multiply(body.quaternion).invert()
  line.set(9-34*open-3*draw,-5+6*open+17*draw+1.45*lift*levitate,-19-2*open+6*draw)
  line.lerp(target.set(-2,4-2*gather,-41.3),extend)
  line.lerp(target.set(-23,-17,-21),follow*(1-extend))
  const balance=levitate*(1-open)*(1-extend)*(1-follow)
  line.x-=24*balance+19*c.brace
  line.y-=9*balance+10*c.brace
  const span=min(41.95,line.length())
  dir.copy(line).normalize()
  pole.set(-.94,-1,.13+.38*draw)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  dir.applyQuaternion(rotation);pole.applyQuaternion(rotation)
  bendAxis.crossVectors(pole,dir).normalize()
  const d=(21.3*21.3-21.1*21.1+span*span)/(2*span)
  elbow.copy(dir).multiplyScalar(d).addScaledVector(pole,Math.sqrt(max(0,21.3*21.3-d*d)))
  along(bicep,elbow)
  along(forearm,line.copy(dir).multiplyScalar(span).sub(elbow))
  // Ease the palm's bend relative to the forearm, keeping finger tips
  // in front of the cuff even when the elbow is nearly straight.
  palm.copy(forearm).multiply(rotation.setFromEuler(tilt.set(-.27-.52*open+.58*extend+.27*follow,
    -.29-.57*draw+.68*extend,.18-.21*open+.2*recoil,'ZXY')))
  wrist.copy(forearm).invert().multiply(palm)
  forearm.premultiply(rotation.copy(bicep).invert())
  left.upper.quaternion.slerp(bicep,k)
  left.lower.quaternion.slerp(forearm,k)
  left.wrist.quaternion.slerp(wrist,k)
  left.fingers.rotation.x=mix(left.fingers.rotation.x,.65-.37*open-.53*extend+.16*follow,k)
 }
 return {sample,upper,support,ride,steer,suspend,carryProp,reach,finishReach,chantSpine,chantParasol,offer}
}
