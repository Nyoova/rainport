// Character-space locomotion. Feet, cloth and parasol consume the same
// frame of intent. No root displacement here: the battle owns position.
function weaverMotion(T){
 const {sin,cos,abs,exp,min,max,hypot,PI}=Math
 const sat=u=>min(1,max(0,u)),mix=(a,b,u)=>a+(b-a)*u
 const tilt=new T.Euler(),rotation=new T.Quaternion()
 let lastDrive=0,driftX=0,driftZ=0,change=0,walk=0,mx=0,mz=1,carry=0,start=0,brake=0,turn=0,pivot=0,air=0,fall=0,slide=0
 function sample(dt,s,speed,spin,hover){
  const dx=s.mx??s.strafe??0,dz=s.mz??s.forward??0
  const magnitude=hypot(dx,dz),v=sat(s.speed||0)
  const advance=k=>1-exp(-k*dt)
  if(s.study||dt>.2){
   mx=0;mz=1;lastDrive=0;walk=driftX=driftZ=change=0;carry=v;start=brake=turn=pivot=air=fall=slide=0
  }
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
  slide=mix(slide,abrupt?sat(s.dash*3):0,advance(abrupt?36:15))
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
  return {turn,pivot,mx,mz,jump:air,fall,vy:s.vy||0,land:sat(s.land||0),coil:sat(s.coil||0),
          start,brake,slide,walk,mps,change,launch,driftX,driftZ,grounded:s.grounded}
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
 function grip(arm,k,sign){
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
  pole.set(sign*.87,-1,.22)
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
 function ride(m,hips,body,head,breath,push,look){
  const {flight:k,bank,dive,sail,glide,shot}=m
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
 const aim=v()
 function steer(m,hips,body,left,right,axis,breath,push){
  const {flight:k,bank,dive,sail,glide,shot}=m
  // Sweep out round the shoulder before laying the folded canopy aft.
  // This keeps the crook outside the ribs in either transition direction.
  const arc=sin(PI*dive)
  aim.set(.264+.061*dive+.167*sail+.22*shot-.095*bank+.44*arc,
   1-.791*dive-.157*glide,.227+.836*dive-.948*glide+.178*shot).normalize()
  axis.lerp(aim,k).normalize()
  // The parasol axis lives in the mount frame. Transform it back into
  // shoulder space before turning the palm and solving the leading elbow.
  across.copy(axis).applyQuaternion(rotation.copy(hips.quaternion).multiply(body.quaternion).invert())
  socket.set(7.8+17*dive+24*sail+23*shot-1.3*glide+1.6*bank+18.5*arc,
   24.7-22*dive+31*sail+12.7*glide-2.7*shot+1.2*breath+1.5*push,
   -22.6+57.1*dive+14*sail+14*shot-13.5*glide+1.4*push)
  grip(right,k,1)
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
  const {swing:k,tether,tuck,climb,rush,loft,hookX,hookZ}=m
  const cross=min(.62,max(0,hookX))*tether,side=min(.56,max(-.39,hookX))*tether
  hips.position.lerp(target.set(-2.7*side,114.5+1.7*tether-3*tuck+.52*breath,-4*tuck+2.4*loft),k)
  blendArm(hips,.036+.134*tuck-.137*loft,.15-.18*side+.32*loft,-.092*side+.101*loft,k)
  blendArm(body,-.11*rush+.35*tether+.087*climb-.34*loft,
   -.16-.89*cross+.04*hookZ*tether-.6*loft,-.12*tether+.62*side-.2*loft,k)
  blendArm(head,.081*rush-.199*tether+.11*climb+.28*loft,
   .014+.27*cross+.22*loft,.092*side+.16*loft,k)
 }
 function stow(m,hips,body,right,axis){
  const {swing:k,tether,loft,tuck,rush,hookX}=m
  // Sweep the closed shaft out past the right elbow, clear of both
  // the hanging arm and the ribbon. Its origin still follows the palm.
  aim.set(.38+.24*loft+.086*hookX*tether,-.35+.38*rush+.18*loft,1).normalize()
  axis.lerp(aim,k).normalize()
  across.copy(axis).applyQuaternion(rotation.copy(hips.quaternion).multiply(body.quaternion).invert())
  socket.set(33+5*tether+5*loft,1.7+6*rush+6*loft,17+7*tuck+5*rush)
  grip(right,k,1)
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
  const {swing:k,tether:t,tension,loft,climb,hookX:x,hookY:y,hookZ:z}=m
  const cross=max(0,x),sweep=t*(1-t)
  // For a hook across the body, let the elbow lead in front of the
  // face. A little clearance leaves the line at the fingertips.
  dir.set(mix(-.8+.28*loft,x,t),mix(-.26+.14*climb+.45*loft,y,t)+1.36*sweep,
   mix(-.58-.21*loft,z,t)-.92*sweep-t*(.52*cross*(1-abs(z))+sat(x*5)*.44*max(0,z))).normalize()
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
   dir.addScaledVector(escape,.125*excess*excess).normalize()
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
  const d=mix(35.5+5*loft,38.6+3.55*tension-2.2*cross-5.5*excess,t)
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
 }
 return {sample,upper,support,ride,steer,suspend,stow,reach}
}
