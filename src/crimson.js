// Concertina sleeves and tailored bodice. Rig and camera share the same
// floor origin as the original weaver, with motion carried by the hands.
function createWeaver(){
 const api=makeAtelier(),{T,joint,box,line,voxel,orb}=api
 const {sin,cos,PI,abs,min,max,sqrt}=Math
 const root=new T.Group(),frame=joint(root),hips=joint(frame,0,110,0),body=joint(hips),head=joint(body,0,33)
 const pet=joint(frame),shaft=joint(frame)
 frame.scale.setScalar(.0105)
 const skull=makeLocks(api,head),hem=makeSkirt(api,hips),umbrella=makeParasol(api,shaft,pet)
 const ink=0x1d1929,panel=0x44394f,edge=0x595269,black=0x241f2e,red=0xb31333,ruby=0xe52942,wine=0x761027,white=0xfff5ed,lace=0xcbc6d9,flesh=0xffe1cd
 function surface(o,y0,y1,pitch,point){
  const n=Math.ceil((y1-y0)/pitch*1.32)
  for(let i=0;i<=n;i++){
   const u=i/n,y=y0+u*(y1-y0)
   for(let a=0;a<PI*2;a+=.015){
    const f=sin(a),b=cos(a)
    const [rx,rz,c,m,dy=0,dz=0]=point(y,f,b,a,u)
    voxel(o,c,rx*f,y+dy,rz*b+dz,pitch,m)
    voxel(o,c,(rx-pitch*.72)*f,y+dy,(rz-pitch*.72)*b+dz,pitch,m)
   }
  }
 }
 // Drafted from the turnaround, with the high waist at y=110, clasp
 // at 136 and chin at 143. Front faces -Z; the cape has a distinct back.
 const jade=0x166460,nightJade=0x133a41,gilt=0xeaba68,celadon=0x88d3bc
 const shirt=.49
 surface(body,-3.6,27.5,shirt,(y,f,b,a,u)=>{
  const width=9.55+.24*max(y,0)-.7*max(0,y-20)+max(0,-y)*.68
  const d=7.46+max(0,1-((y-16)/15)**2)*2.42
  const bib=b<0&&abs(f)<(y-15)*.022
  // Crossover edging, sash and frogs follow the same fitted torso.
  const edge=Math.abs((y-13.5)*.88-f*width)
  let dye=bib?white:abs(f)>.78?nightJade:jade
  if(b<0&&edge<2.4&&y>6)dye=edge>1.8?gilt:edge>1.12?red:white
  if(y<3.14)dye=y<2.3&&y>-1.2?wine:gilt
  return [width,d,dye,'cloth']
 })
 orb(body,0xecaf94,0,30.72,.55,3.04,9.47,3.95,.47,'skin')
 surface(body,26,30.7,.4,(y,f,b,a,u)=>[5.3-.5*u,5-.3*u,abs(f)<.16?lace:white,'silk',-.55*abs(b)])
 for(const f of [-1,1]){
  line(body,ink,[.1*f,0,-7.89],[.33*f,13,-10.23],.5)
  line(body,ink,[.33*f,13,-10.23],[f*.62,26,-9.44],.5)
  for(let i=0;i<5;i++){
   const y=1.9+i*5.07,z=-7.64-max(0,1-((y-16)/15)**2)*2.42
   line(body,gilt,[f*.27,y,z-.2],[f*1.57,y+.16,z-.24],.62,'silk')
   orb(body,celadon,f*1.63,y+.18,z-.29,.67,.54,.44,.34,'silk')
  }
 }
 // Two hems of the capelet. Cut away over the cravat, longer on the back.
 for(const upper of [false,true]){
  const cape=joint(body)
  surface(cape,0,32,.53,(y,f,b,a,u)=>{
   const v=abs(f),front=b<0,fold=.45*cos(12*a)*(1-u)
   const end=upper?17+5*v:front?24-16*v:2.6+6.5*v
   const h=end+u*(28-end)
   const r=(1-u),w=7.25+(upper?9.5:15.6)*r**.71
   const z=7.5+(upper?6.1:5.46)*r**.7
   const delta=h-end
   let c=delta<.62?ink:delta<1.25?red:delta<1.62?0x907480:upper?0x363248:0x2a263d
   if(!upper&&cos(a*12)>.945)c=ink
   if(upper&&v>.84&&delta>1.25)c=0x40394f
   const scalloped=delta-1.62-1.17*(1+cos(a*(upper?8:12)))
   if(delta>.76)c=delta<1.52?gilt:scalloped<-.54?red:scalloped<.04?gilt:upper?jade:nightJade
   if(upper&&delta>1.57&&scalloped>.78&&abs(cos(a*4))<.18)c=celadon
   const motif=abs(sin(a*6))
   if(!upper&&scalloped>.32&&abs(motif*.92-abs(scalloped-2.6)*.36)<.112&&scalloped<5.8)c=gilt
   return [w+fold,z+fold*.66,c,'cloth',h-y]
  })
 }
 // Upturned, piped collar. The lower front leaves the chin clear.
 surface(body,26,34,.47,(y,f,b,a,u)=>[5.87+u*1.12,6.28+u*1.37,u>.88?0x564961:b<-.6?wine:0x282537,'silk',-u*(.35+3.43*max(0,-b)**1.9)])
 for(const f of [-1,1]){
  // Ruby appliqué edged with ivory on the outside of both shoulders.
  for(let j=-10;j<=10;j++)for(let k=-9;k<=9;k++){
   const d=max(min(2.8-abs(j*.32),.75-abs(k*.32)),min(.67-abs(j*.32),2.87-abs(k*.32+.84)))
   if(d<-.4)continue
   const y=21.95+k*.32,z=j*.32
   voxel(body,d<0?gilt:celadon,f*(16.89-k*.18-.14*abs(z)),y,z,.34,'silk')
  }
  for(const b of [-1,1]){
   line(body,red,[f*9.4,26.4,b*6.9],[f*14.13,24,b*6],.87,'silk')
   line(body,lace,[f*9.38,26.97,b*6.9],[f*14.07,24.5,b*6],.28,'silk')
  }
 }
 const streamers=[]
 function bow(parent,height,depth,back){
  const sign=back?1:-1,dx=back?9.65:6.74
  const clasp=joint(parent,0,height,depth)
  for(const f of [-1,1]){
   const wing=joint(clasp),tail=joint(clasp)
   streamers.push({tail,f,back})
   for(let j=0;j<=40;j++)for(let k=-24;k<=24;k++){
    const u=j/40,v=k/24,y=(1.95+3.52*u)*v+(back?.54*u:1.55*sin(PI*u)-1.91*u)
    const x=f*(1+(dx-.74)*u-.42*u**7*v*v)
    const z=sign*(.11+1.17*sin(u*PI)+abs(v)*.84+v*.5-.77*u**6)
    const c=abs(v)>.82||u>.89?gilt:abs(v)<.16+.18*u&&u<.55?0x99112b:v>.3?0xe02b45:0xbe1934
    for(const cut of [0,.36,.72])voxel(wing,c,x,y,z-sign*cut,.38,'silk')
   }
   for(let j=0;j<=76;j++)for(let k=-10;k<=10;k++){
    const u=j/76,v=k/10,w=back?3:2.03
    const x=f*(1.6+u*(back?8.1:5.2)+v*w)
    const y=-1-u*(back?16.4:20.55)+v*1.48*u
    const z=sign*((back?.54+.8*u:1.47)+u*(back?10.7:-2.37)+sin(u*PI)*.6-.36*v*v)
    for(const cut of [0,.39])voxel(tail,abs(v)>.83||j>72||j===66?gilt:v>.52?ruby:0xc21c38,x,y,z-sign*cut,.42,'silk')
   }
  }
  orb(clasp,gilt,0,0,sign*1.26,2.41,2.62,1.7,.39,'silk')
  orb(clasp,celadon,0,.27,sign*2.05,1.91,2.16,1.29,.39,'silk')
 }
 bow(body,27.56,-8.03,false)
 bow(hips,-1.35,10.12,true)
 const arms=[]
 for(const f of [-1,1]){
  const upper=joint(body,12.7*f,24,0),lower=joint(upper,0,-21.3,0),wrist=joint(lower,0,-21.1,0)
  arms.push({upper,lower,wrist})
  orb(upper,black,0,-1,0,4.4,4.69,4.48,.53)
  surface(upper,-22,0,.53,(y,x,z,a,u)=>[4.31+u*.07,4.56+u*.2,cos(5*a)>.84?ink:nightJade,'cloth'])
  orb(lower,ink,0,0,0,4.96,5.24,4.86,.52)
  surface(lower,-21,1,.5,(y,x,z,a,u)=>{
   const w=4.55+(1-u)**1.62*(5.32+sin(7*a)*.4)
   return [w,w*.96,u<.037?ink:u<.07?gilt:u<.175?red:u<.218?gilt:u<.47+.07*sin(7*a)?jade:u<.51+.07*sin(7*a)?gilt:nightJade,u<.24?'silk':'cloth',-1.4*z*(1-u)**2]
  })
  surface(lower,-24,-20.43,.475,(y,x,z,a,u)=>{
   const pleat=sin(19*a),w=9.2+.71*pleat
   return [w,w*.96,u<.15?gilt:pleat>-.23?white:lace,'cloth',-1.4*z+.51*pleat]
  })
  orb(wrist,flesh,0,-3.33,0,2.74,5.17,1.61,.395,'skin')
  const fingers=joint(wrist,0,-6.8,-.1)
  arms[arms.length-1].fingers=fingers
  for(let j=0;j<4;j++){
   const x=(j-1.5)*1.13,y=-4.83+abs(j-1.22)*.94
   line(fingers,flesh,[x,.54,0],[x*1.27,y,-.33],1.01,'skin')
   line(fingers,flesh,[x*1.27,y,-.33],[x*1.47,y-1.84,-1.02],.92,'skin')
  }
  line(wrist,flesh,[1.8*f,-3,0],[4.23*f,-7.72,-1.54],1.42,'skin')
 }
 const [left,right]=arms
 const supportGrip=joint(left.wrist,0,-6,-1.84),hand=joint(left.wrist,0,-12,-1.6),grasp=joint(right.wrist,0,-6,-2),tip=joint(shaft,0,123.68,0)
 api.bake()
 const flutter=makeSleeves(api,frame,arms),finish=dressLight(api,root)
 const canopy=.81,motion=weaverMotion(T)
 shaft.scale.setScalar(canopy)
 pet.scale.setScalar(.76)
 const local=new T.Vector3(),Y=new T.Vector3(0,1,0),axis=new T.Vector3(),canopyAim=new T.Vector3()
 const mix=(a,b,u)=>a+(b-a)*u,sat=x=>min(1,max(x,0))
 const eased=u=>{u=sat(u);return u*u*(3-2*u)}
 let staffRoll=0,staffPitch=0,cycle=0,speed=0,lean=0,direction=0,hover=0,raise=0,death=0,fold=0,stroke=0,drawn=0,spin=0,lastYaw=0
 let skim=0,exchange=0,load=0,drag=0,jolt=0,carryWaist=0,trailHand=0,recoverArm=0,catchWind=0
 let thread=0,shoulder=0,loft=0,kick=0,arc=0,tension=0,hookSide=0,hookBack=0,press=0,drop=0
 let hookAimX=0,hookY=1,hookAimZ=0,airspeed=0,liftSpeed=0
 function update(dt,s){
  const t=s.time||0,charge=s.charge||0,dash=s.dash||0,hurt=s.hurt||0,release=s.release||0
  const flight=s.study||s.dead?0:sat(s.flight||0)
  const swing=flight*sat(s.swing||0)
  const rite=s.study||s.dead?null:s.rite
  // Only the glider's share belongs to the board pose. A takeoff on a
  // line should not pass through half of a gliding crouch.
  const glider=swing===1?0:(flight-swing)/(1-swing)
  if(s.cut){
   spin=0;lastYaw=root.rotation.y
   airspeed=s.mps||0;liftSpeed=s.vy||0
   catchWind=swing?sat(s.catchWind||0):0
   skim=exchange=load=drag=jolt=carryWaist=trailHand=recoverArm=thread=shoulder=loft=kick=arc=tension=hookSide=hookBack=press=drop=0
   hookAimX=hookAimZ=0;hookY=1
  }
  airspeed=mix(airspeed,s.mps||0,1-Math.exp(-dt*19))
  liftSpeed=mix(liftSpeed,s.vy||0,1-Math.exp(-dt*24))
  const bank=flight?max(-.75,min(.75,s.bank||0)):0,burst=flight?sat(s.burst||0):0
  const flow=1-Math.exp(-11*dt),wind=sin(t*3.67)*(s.study?.12:1),breath=sin(t*2.44)*(s.study?.13:1)
  speed=mix(speed,sat(s.speed||0),flow);lean=mix(lean,s.strafe||0,flow)
  direction=mix(direction,s.forward||0,flow)
  raise=mix(raise,rite?0:s.casting?1:release,flow)
  hover=rite?rite.levitate:mix(hover,s.air?1:sat(charge*2),flow)
  death=mix(death,s.dead?1:0,flow)
  const shot=flight?eased(max(raise*1.35,stroke*1.17)):0
  const sailUp=flight?eased(s.sail||0)*(1-shot):0
  const dive=flight?eased((s.dive||0)*1.21)*(1-shot-sailUp):0
  const glide=flight?eased(max(airspeed/16,burst))*(1-shot-sailUp-dive):0
  // Keep the parasol open above the shoulder. Only gather its ribs to
  // pass through a dash, or turn it edge-on in a strong headwind.
  const gather=sat(.10*raise+.14*drawn+.19*stroke+.84*dash+.22*speed*(1-(s.jump||0)))
  const trim=.14*(1-sailUp-shot)+.86*dive-.072*glide
  const windTarget=swing?sat(s.catchWind||0)*(1-sat(s.tether||0))*(1-dive):0
  catchWind=swing?mix(catchWind,windTarget,1-Math.exp(-dt*(windTarget>catchWind?17:15))):0
  // Gather the ribs before sweeping behind the head. On the way back
  // let the handle come up past her shoulder before filling the canopy.
  const closing=s.lineActive??!!swing
  const tucked=closing?1:eased(swing/.39)
  const tuck=rite?max(gather,rite.ritual*(.16+.17*rite.open+.31*rite.unfurl+.12*rite.recoil)):gather
  const fabric=mix(mix(tuck,trim,flight),1-.61*eased((catchWind-.22)/.78),tucked)
  fold=s.cut?fabric:mix(fold,fabric,1-Math.exp(-dt*(closing&&fabric>fold?29:12+5*flight+6*swing)))
  drawn=mix(drawn,charge,1-Math.exp(-dt*(s.casting?18:6)))
  stroke=mix(stroke,rite?0:sat(release*1.85),1-Math.exp(-dt*(release>.48?29:11)))
  const push=stroke
  const yaw=root.rotation.y-lastYaw
  lastYaw=root.rotation.y
  const dy=Math.atan2(sin(yaw),cos(yaw))
  if(s.study||dt>.16||abs(dy)>1.3)spin=0
  else if(dt>0)spin=mix(spin,min(10,max(-10,dy/dt)),flow)
  const action=motion.sample(dt,s,speed,spin,hover)
  if(flight)Object.assign(action,{flight,bank,sail:sailUp,dive,burst,glide,shot})
  if(swing){
   const attached=sat(s.tether||0),slack=sat(s.tension||0),launch=sat(s.launch||0)*(1-attached)
   const climb=max(-1,min(1,liftSpeed/22)),rush=sat(airspeed/28)
   const travel=max(-1,min(1,s.phase??climb)),snap=sat(s.snap||0)*attached
   if(attached>.015){hookAimX=s.hookX||0;hookY=s.hookY??1;hookAimZ=s.hookZ||0}
   // A low cut sends the chest down the tangent. A high cut buys time
   // for the parasol to sweep forward. Reaching to the opposite facade
   // unwinds the shoulders before the pelvis has finished turning.
   const flatExit=1-eased(((s.exitRise||0)-2)/10)
   const swap=(s.recross||0)*sat(1-(s.hookAge||0)/.49)*(s.exitSide||0)
   // The grip takes load first, then the ribs, then the hips. A slack
   // cast still points at the chosen hook without lifting the whole body.
   // Substep the sequence together. One long frame can't move the shoulder,
   // ribs, pelvis and prop all the way to a freshly selected attachment.
   const period=min(.1,dt),steps=Math.ceil(period*120),h=period/(steps||1)
   const follow=(a,b,rate,limit=20)=>a+max(-limit*h,min(limit*h,(b-a)*(1-Math.exp(-rate*h))))
   for(let i=0;i<steps;i++){
    thread=follow(thread,attached,34,13)
    shoulder=follow(shoulder,thread,19)
    hookSide=follow(hookSide,hookAimX,17,7)
    hookBack=follow(hookBack,hookAimZ,17,7)
    tension=follow(tension,slack,25)
    jolt=follow(jolt,snap,snap>jolt?39:16)
    press=follow(press,jolt,24)
    arc=follow(arc,travel,28,9)
    load=follow(load,max(thread*eased(tension*1.54),jolt),17)
    drag=follow(drag,load,12)
    skim=follow(skim,launch*flatExit*rush,19,6)
    exchange=follow(exchange,swap*thread,21,5)
    const lift=launch*(1-.75*flatExit)
    loft=follow(loft,lift,lift>loft?16:11,6)
    drop=follow(drop,(1-shoulder)*(1-loft)*(1-catchWind)*max(dive,eased(.16-climb)),16,6)
    kick=follow(kick,eased((arc-.015)/.61)*sat(1.35*load)*thread,23,9)
    // Leave the prop at the hip for the first beat of the release.
    // The palm recovers before the tip, and the ribs open last.
    carryWaist=follow(carryWaist,kick,kick>carryWaist?23:8)
    trailHand=follow(trailHand,loft,16)
    recoverArm=follow(recoverArm,trailHand,13)
   }
   const tether=shoulder,yank=sat(press+.6*max(0,load-drag)),pull=sat(.8*load+.2*drag)
   const tuck=drag*(.51+.49*rush)*(1-eased(abs(arc)/.81))*(1-.56*yank)
   const plunge=sat(drop+.72*skim)
   const sweep=eased(recoverArm*1.97)*(1-tether)*(1-plunge)
   // launch in the ground controller means a new stride. The separate
   // loft envelope controls the release and the following free arc.
   Object.assign(action,{swing,heaving:s.heaving,hookAge:s.hookAge,exchange,skim,flick:s.flick||0,tether,thread,tension,loft,climb,rush,tuck,kick,plunge,pull,yank,arc,carryWaist,sweep,catchWind,
    hookX:hookSide,hookZ:hookBack,hookAimX,hookY,hookAimZ})
  }else skim=exchange=load=drag=jolt=carryWaist=trailHand=recoverArm=thread=shoulder=loft=kick=arc=tension=hookSide=hookBack=press=drop=0
  const {mx,mz,jump,fall,turn,pivot,start,brake,land,coil,brace,slide,walk,mps,driftX,driftZ,change}=action
  const step=abs(turn),bounce=land+.8*coil
  const drive=sat(speed+slide),gait=speed*(1-hover)*(1-jump)*(1-slide)*(1-.94*change)*(1-flight)
  const vault=jump*(1-raise)*(1-push)
  const carry=1-.79*raise
  const run=drive*(1-hover)*(1-jump)
  const heel=cos(pivot)*turn
  const anticipation=(start-.82*brake)*carry
  // The passing pose and the stride length follow the actual velocity.
  // At a standstill phase is held, never ticked by the idle clock.
  const lateral=1-max(0,mz)**2
  const tempo=mix(11-.5*lateral,6.08+1.42*lateral,walk)
  if(action.launch&&speed<.21)cycle=mx<-.2?PI:0
  cycle=(cycle+dt*tempo*sat(mps/(walk>.7?1.1:2.6))*(1-hover)*(1-slide)*(1-jump)*(1-flight))%(2*PI)
  const stride=-sin(cycle)*gait
  const rest=!!s.study,a=raise*(1-push)
  // Planted heel, trailing toe. A small pause at the end of the shift
  // keeps her gaze steady as the silk catches up to the hip.
  const still=rest?0:(1-drive)*(1-hover)*(1-jump)*(1-death)*(1-step)
  const phase=2*PI*t/2.64, sway=sin(phase-.24)+.16*sin(2*phase+.72)
  const lag=sin(phase-.82),tilt=sin(phase-1.23)
  const poise=still*(1-raise)*(1-push)
  const waist=rest?0:(1-death)*(1-.52*drive)*(1-.61*hover)*(1-.71*jump)*(1-.54*step)
  const drift=sin(phase*.5-.32)
  frame.rotation.x=1.47*death
  frame.position.y=death*.21
  const down=gait*mix(3.8+1.75*cos(2*cycle),5.65-1.63*cos(2*cycle-.26),walk)+1.76*brake+.75*start+5*slide+8*coil+(15.1-3.4*slide-2.2*gait)*land+step*(2.3+1.7*cos(2*pivot))
  hips.position.set(driftX+(1.58+.38*walk)*cos(cycle-.15)*gait+still*(3.1+.92*sway)+1.47*heel-.81*mx*brake,
    110-down+.34*breath-still*(1.46+.72*lag),.7*still+driftZ+.56*brake*mz+4.2*land)
  hips.rotation.set(-.046*run*mz*(1-.84*walk)-.067*slide*mz+.024*still-.082*bounce,
    .33*waist-.32*mx*run+(.15-.032*walk)*stride-.19*turn+.13*heel+.24*vault,
    .049*still+.015*lag*still-.066*mx*run-.075*slide*mx-(.044-.018*walk)*gait*cos(cycle-.27),'YXZ')
  const tipIn=.132*run*mz*(1-.94*walk)+.15*slide*mz+.113*anticipation*mz
  body.rotation.set(-tipIn+.104*a-.115*push+.19*hurt+.011*breath-.043*poise-.142*coil-(.30-.087*slide-.072*run)*brace+.1*vault*(1-1.4*fall),
    -.37*waist+.043*lag*poise+.24*a+.23*push+(.234-.08*walk)*gait*sin(cycle-.18)+.19*mx*run+.081*brace+.27*turn-.13*heel-.12*vault,
    +(.059-.026*walk)*gait*cos(cycle-.47)-.082*mx*run+.013*wind-.116*still+.03*tilt*poise+.097*a-.11*push-.18*slide*mx-.105*anticipation*mx+.045*turn,'YXZ')
  head.rotation.set((rest?0:.008)+.085*drawn-.062*push-.76*body.rotation.x-.056*brace-.08*poise+.11*vault*(1-1.8*fall),
    -.9*(hips.rotation.y+body.rotation.y)-.09*lean+.054*drift*poise+.29*turn+.29*(s.lookAhead||0),
    .016*breath-.63*body.rotation.z-.049*poise-.086*turn,'YXZ')
  if(rite)motion.chantSpine(rite,action,hips,body,head,breath)
  if(glider)motion.ride(action,hips,body,head,breath,push,s.lookAhead||0,glider)
  if(swing)motion.suspend(action,hips,body,head,breath)
  left.upper.position.set(-12.7,24,0)
  if(swing){
   const lift=swing*(action.pull+.6*action.yank)
   left.upper.position.set(-12.7-lift,24+lift*2.6,-lift*1.9)
  }
  shaft.visible=pet.visible=!rest
  for(const {tail,f,back} of streamers)tail.rotation.set((back?-1:1)*(.038+.024*wind+.13*drive+.115*raise+
    flight*(back?.19+.36*dive+.16*burst:.041)+(swing&&back?swing*(.53*action.rush+.24*action.tuck+.2*action.yank):0)),
    f*.052*wind,f*.025*breath+.051*lean+.19*bank*flight)
  // Support the handle from below. Lead with the elbow to unfold the
  // free arm, then open the palm and turn the shoulder through the cast.
  if(rest){
   left.upper.rotation.set(.04,-.05,-.44,'ZXY')
   left.lower.rotation.set(.094,0,0,'ZXY')
   left.wrist.rotation.set(.025,.15,.118)
   right.upper.rotation.set(.04,.036,.44,'ZXY')
   right.lower.rotation.set(.094,0,0,'ZXY')
   right.wrist.rotation.set(.025,-.15,-.118)
  }else{
   // Rest → hand over the heart → unfurl → let the wrist fall. Keep
   // the charge compact so the line of the casting arm reads at release.
   const lead=sat(.81*raise+.19*drawn),sweep=sin(PI*lead)
   const extend=push*push*(3-2*push)
   left.upper.rotation.set(mix(.37+.06*stride+.16*lead,1.53,extend),-.63-.14*lead+.91*extend,
    mix(-.46-.15*lead-.22*sweep-.08*drive,-.81,extend),'ZXY')
   left.lower.rotation.set(mix(1.96+.12*lead+.032*lag,.19,extend),-.47*lead+.39*extend,.1-.4*lead+.32*extend,'ZXY')
   left.wrist.rotation.set(-.23+.29*a-.13*push+.38*stroke*(1-extend),-.48+.89*lead-.54*push,.29-.46*a+.17*push)
   right.upper.rotation.set(.37-.067*stride-.17*a-.37*push,.015+.16*push,.48+.033*sway*still+.24*a+.38*push,'ZXY')
   right.lower.rotation.set(2.10+.037*lag*poise-.23*a-.28*push,.54-.34*a-.22*push,-.13+.17*a,'ZXY')
   right.wrist.rotation.set(-.6+.20*a-.14*push,.58-.29*a,-.19+.048*tilt*poise+.24*a+.3*push)
  }
  if(!rest)motion.upper(action,right,gait,cycle,raise,push)
  left.fingers.rotation.x=rest?0:.28*(1-raise)*(1-.66*run)-.14*push-.18*vault
  right.fingers.rotation.x=rest?0:1.27
  // Keep the canopy clear of the head and open to catch a descent.
  const sail=run*carry*(1-.58*walk)
  const gripFlow=1-Math.exp(-dt*13)
  staffRoll=mix(staffRoll,-.053*(1-.77*walk)*stride-.078*anticipation*mx+.093*turn,gripFlow)
  staffPitch=mix(staffPitch,.026*(1-.78*walk)*gait*sin(2*cycle-.77)+.057*anticipation*mz,gripFlow)
  axis.set(mix(.21+.08*walk*gait+staffRoll+.038*tilt*poise+.16*a+.12*push+sail*(.21-.18*mx)+.16*turn,.16+.05*mx,vault),
           mix(.98+.024*lag-.14*push-.115*sail-.28*slide,.99,vault),
           mix(.124+.108*walk*gait+staffPitch+.034*tilt*poise-.02*a+.23*push+sail*(.065+.046*mz)+.27*slide*mz,.28+.1*fall,vault)).normalize()
  if(brace){axis.x+=.118*brace;axis.z+=.237*brace;axis.normalize()}
  if(rite)motion.chantParasol(rite,hips,body,right,axis)
  if(flight)motion.steer(action,left,breath,push,glider)
  if(!rest)motion.carryProp(action,hips,body,right,axis)
  grasp.getWorldPosition(local);frame.worldToLocal(local)
  shaft.position.copy(local)
  shaft.quaternion.setFromUnitVectors(Y,axis)
  shaft.rotateY(mix(.23+.052*tilt-.58*a+.55*push-.1*drive-.51*turn+.34*vault,.21+.41*bank+.17*dive+.037*wind,flight))
  if(!rest){
   const free=sat(max(raise*1.42,push*1.7,flight*(sailUp+dive+shot)*2.4,swing*2.5))
   motion.support(left,shaft,body,1-free*free*(3-2*free))
   if(rite)motion.offer(rite,hips,body,left)
   if(swing)motion.reach(action,hips,body,left)
   motion.finishReach(left)
  }
  // Familiar guards the opposite shoulder. Offset its beat from the body.
  pet.position.set(-61-4*sin(t*2.34)-15*raise-11*push-17*mx*drive-8*vault,186+5*sin(t*3.17)-24*raise+18*push-25*vault*(1-1.8*fall),6+6*wind+24*drive+21*slide)
  pet.rotation.set(.1*breath,.37*sin(t*1.44)-.58,.14*sin(3*t+.5))
  if(flight){
   pet.position.lerp(canopyAim.set(-70-9*raise-11*push-12*bank,174+4*sin(t*3.17)-22*dive+10*sailUp,28+6*wind+36*dive+19*burst),flight)
   pet.rotation.z+=.36*bank*flight
  }
  if(rite){
   pet.position.x-=rite.ritual*(12+17*rite.open)
   pet.position.y+=rite.ritual*(8*rite.open-17*rite.recoil)
   pet.position.z+=rite.ritual*(26+10*rite.unfurl)
  }
  // Wind pressure follows travel speed, independent of the gait blend.
  const wake=mix(sat(speed*(1-.52*walk)+slide),sat(.22+.58*speed+.23*dive+.3*burst),flight)
  const pose={...action,...rite,cut:s.cut,asc:max(0,s.asc??root.position.y),t,dt,charge,hover,drive:wake,lean,dash,raise:rite?rite.open:raise,push:rite?rite.unfurl:push,wind,gait,cycle,direction,fold,study:rest,grip:local,axis,spin,still,lag,tilt,poise,canopy}
  skull(pose);hem(pose);umbrella(pose);flutter(pose);finish.charge(.8*charge+pose.push)
  api.castGlow.setRGB(.35*hurt+.013*charge,.033*hurt,.028*hurt+.018*charge)
 }
 update(0,{})
 return {root,tip,hand,shaft,grasp,supportGrip,finish,update,get spread(){return 1-fold}}
}
