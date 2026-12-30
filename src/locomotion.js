// Character-space locomotion. Feet, cloth and parasol consume the same
// frame of intent. No root displacement here: the battle owns position.
function weaverMotion(T){
 const {sin,cos,abs,exp,min,max,hypot,PI}=Math
 const sat=u=>min(1,max(0,u)),mix=(a,b,u)=>a+(b-a)*u
 const tilt=new T.Euler(),rotation=new T.Quaternion()
 let mx=0,mz=1,carry=0,start=0,brake=0,turn=0,pivot=0,air=0,fall=0,slide=0
 function sample(dt,s,speed,spin,hover){
  const dx=s.mx??s.strafe??0,dz=s.mz??s.forward??0
  const magnitude=hypot(dx,dz),v=sat(s.speed||0)
  const advance=k=>1-exp(-k*dt)
  if(s.study||dt>.2){
   mx=0;mz=1;carry=v;start=brake=turn=pivot=air=fall=slide=0
  }
  const abrupt=s.dash>0
  if(magnitude>.04){
   const r=advance(abrupt?55:26)
   const x=dx/magnitude,z=dz/magnitude
   // Never normalise a zero crossing into a random sideways step.
   if(x*mx+z*mz<-.68||speed<.04){mx=x;mz=z}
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
  const free=(1-speed)*(1-hover)*(1-air)*(1-slide)
  const target=Math.sign(spin)*sat((abs(spin)-.32)/2.6)*free
  turn=mix(turn,target,advance(14))
  if(abs(turn)>.012)pivot=(pivot+dt*(7+3*abs(turn)+.81*abs(spin)))%(2*PI)
  else pivot=0
  return {turn,pivot,mx,mz,jump:air,fall,vy:s.vy||0,land:sat(s.land||0),coil:sat(s.coil||0),
          start,brake,slide}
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
  blendArm(right.upper,.54-.082*swing,.1*mx,.46+.09*across+.055*back,run)
  blendArm(right.lower,2.06+.069*swing,.51,-.16,run)
  const airborne=jump*loose
  blendArm(right.upper,.93+.23*fall,.05,.67,airborne)
  blendArm(right.lower,1.68-.08*fall,.19,-.16,airborne)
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
  // The thumb lies on the handle axis. Solve the wrist, then the elbow
  // circle with an outward and downward pole so the two cuffs separate.
  dir.subVectors(left.upper.position,socket).normalize()
  side.crossVectors(across,dir).normalize()
  dir.crossVectors(side,across).normalize()
  palm.setFromRotationMatrix(basis.makeBasis(across,dir,side))
  target.copy(knuckle).applyQuaternion(palm).negate().add(socket)
  line.subVectors(target,left.upper.position)
  const distance=min(42.39,max(.3,line.length()))
  line.normalize()
  const along=(21.3*21.3-21.1*21.1+distance*distance)/(2*distance)
  pole.set(-.87,-1,.22)
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  elbow.copy(line).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,21.3*21.3-along*along)))
  bicep.setFromUnitVectors(down,u.copy(elbow).normalize())
  forearm.setFromUnitVectors(down,w.copy(line).multiplyScalar(distance).sub(elbow).normalize())
  wrist.copy(forearm).invert().multiply(palm)
  forearm.premultiply(palm.copy(bicep).invert())
  left.upper.quaternion.slerp(bicep,k)
  left.lower.quaternion.slerp(forearm,k)
  left.wrist.quaternion.slerp(wrist,k)
  left.fingers.rotation.x=mix(left.fingers.rotation.x,1.28,k)
 }
 return {sample,upper,support}
}
