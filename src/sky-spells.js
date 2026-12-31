// Airborne spells are independent of the ground ritual. Each live cast owns
// its trajectories, contact records and visual batch, including overlapping
// crescents. Return the batches to their pool when a cast ends.
const skyBook=(()=>{
 const jade=0x36f5bf,white=0xf6ffef,iris=0xc581ff,sun=0xffd45d,amber=0xff7b2b
 const noise=i=>{const k=sin(i*73.117+3.85)*3748.79;return k-Math.floor(k)}
 const floorAt=p=>V(p.x,.09,p.z)
 const spot=(c,angle,rise,r)=>V(c.x+r*cos(angle),c.y+rise,c.z+r*sin(angle))
 const alive=e=>e&&!e.dead&&!e.carried&&e.hp>0
 const upAxis=V(0,1,0),px=V(),py=V(),basisDir=V()
 const haloMaterial=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 tex; varying vec3 rgb;
   void main(){
    tex=uv*2.-1.;rgb=instanceColor*instanceMatrix[2].z;
    vec4 eye=modelViewMatrix*instanceMatrix[3];
    eye.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying vec2 tex; varying vec3 rgb;
   void main(){
    float d=dot(tex,tex);
    gl_FragColor=vec4(rgb,exp(-5.4*d)*max(0.,1.-d));
    #include <colorspace_fragment>
   }`
 })
 const plane=new T.PlaneGeometry()
 function layer(limit){
  const ink=batch(limit,true,false),halo=new T.InstancedMesh(plane,haloMaterial,78)
  const mat=new T.Matrix4(),tint=new T.Color()
  halo.instanceMatrix.setUsage(T.DynamicDrawUsage);halo.frustumCulled=false;halo.renderOrder=5
  scene.add(halo)
  function hide(){ink.mesh.visible=halo.visible=false;ink.begin();halo.count=0}
  function start(){ink.begin();halo.count=0}
  function end(){
   ink.end();ink.mesh.visible=ink.mesh.count>0
   halo.visible=halo.count>0
   if(halo.visible){halo.instanceMatrix.needsUpdate=true;halo.instanceColor.needsUpdate=true}
  }
  function glow(p,size,color,intensity=.65,ratio=1){
   if(size<.03||intensity<.005||halo.count>=78)return
   mat.makeScale(size,size*ratio,intensity).setPosition(p)
   halo.setMatrixAt(halo.count,mat);halo.setColorAt(halo.count++,tint.setHex(color))
  }
  function line(a,b,r,color){
   if(r<.003)return
   const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=hypot(x,y,z)
   if(d<.002)return
   ink.put(a.x+x*.5,a.y+y*.5,a.z+z*.5,d+r*.31,r,r,color,0,-Math.atan2(z,x),Math.asin(clamp(y/d,-1,1)))
  }
  function ring(p,r,w,color,n=48,start=0,arc=TAU,tilt=0){
   const ct=cos(tilt),st=sin(tilt)
   for(let i=0;i<=n;i++){
    const ang=start+arc*i/n,s=sin(ang)*r
    py.set(p.x+cos(ang)*r,p.y+s*st,p.z+s*ct)
    if(i)line(px,py,w,color)
    px.copy(py)
   }
  }
  function chip(p,r,c,t,stretch=1){ink.put(p.x,p.y,p.z,r,r*stretch,r*.76,c,t,t*.73,t*.41)}
  hide()
  return {hide,start,end,glow,line,ring,chip}
 }
 function art(limit,init,step,paint){
  const pool=[],live=new Map()
  function release(a){
   const g=live.get(a);if(!g)return
   g.hide();live.delete(a);pool.push(g)
  }
  return {
   init(a){
    if(a.target&&streetBlocked(a.origin,a.p))a.target=null
    spellStop(a.origin,a.p)
    live.set(a,pool.pop()||layer(limit));init(a)
   },
   step(a,dt){if(live.has(a))step(a,dt)},
   draw(a,dt,t){const g=live.get(a);if(!g)return;g.start();paint(a,g,t);g.end()},
   finish(a){release(a)},
   clear(a){if(a)release(a);else for(const cast of live.keys())release(cast)}
  }
 }
 function nearest(point,radius,ignore,origin=point){
  let best=null,score=radius
  for(const e of foes){
   if(!alive(e)||ignore?.has(e))continue
   const q=aimHeight(e),d=point.distanceTo(q)
   if(d<score&&!cameraOccluded(origin,q)&&!streetBlocked(origin,q)){best=e;score=d}
  }
  return best
 }
 function light(p,color,energy){
  flashLight.position.copy(p);flashLight.color.setHex(color)
  flashLight.intensity=max(flashLight.intensity,energy)
 }
 function strike(e,amount,force,seconds,heavy=false){
  if(!alive(e))return
  const boss=e.kind==='boss'
  if(seconds>0&&(!boss||heavy)){
   e.warn=0;e.stun=max(e.stun,seconds*(boss?.31:1))
  }
  e.force.addScaledVector(force,boss?.16:1)
  hit(e,Math.round(amount),heavy)
 }
 function breakStreet(c,r,amount){
  if(openWorld&&c.y>4)return
  for(const o of props){
   if(o.carried||o.hp<=0||flat(o,c)>r+.32*min(o.w,o.d))continue
   o.hp-=amount
   if(o.hp<=0)smash(o,c)
  }
 }
 // A curved approach, then a hard final turn. Contact is swept in 3D so
 // a fast blade can graze a drone en route to a target on the street.
 let hand=1
 const gale=art(540,a=>{
  a.mark=alive(a.target)?a.target:nearest(a.p,6,null,a.origin)
  const end=a.mark?aimHeight(a.mark):a.p.clone()
  const normal=end.clone().sub(a.origin).normalize()
  const side=V(-normal.z,0,normal.x).normalize()
  a.crescent={at:a.origin.clone(),trail:[a.origin.clone()],side,sign:hand,goal:end,
   travel:clamp(end.distanceTo(a.origin)/52,.14,.68),hitAt:-1}
  hand=-hand
 },a=>{
  const b=a.crescent
  if(b.hitAt>=0)return
  const prev=b.at.clone(),u=clamp(a.elapsed/b.travel)
  if(alive(a.mark))b.goal.copy(aimHeight(a.mark))
  else if(a.mark)a.mark=nearest(b.goal,6,null,prev)
  b.at.lerpVectors(a.origin,b.goal,u).addScaledVector(b.side,b.sign*sin(PI*u)*1.38)
  b.at.y+=sin(PI*u)*.91
  const blocked=streetBlocked(prev,b.at)
  if(blocked)spellStop(prev,b.at)
  if(prev.distanceToSquared(b.at)>.006){
   b.trail.push(b.at.clone())
   if(b.trail.length>14)b.trail.shift()
  }
  const path=b.at.clone().sub(prev),length=path.lengthSq()||1
  let best=null,first=2
  for(const e of foes){
   if(!alive(e))continue
   const q=aimHeight(e),k=clamp(q.clone().sub(prev).dot(path)/length)
   if(k<first&&q.distanceToSquared(prev.clone().addScaledVector(path,k))<(.56+.49*e.size)**2&&!streetBlocked(prev,q)){best=e;first=k}
  }
  if(!best&&!blocked&&u<1)return
  b.hitAt=a.elapsed
  if(best){
   b.at.copy(aimHeight(best))
   strike(best,28+16*a.scale,path.setY(0).normalize().multiplyScalar(3.5),.13)
  }
  if(b.at.y<2.32){
   breakStreet(b.at,1.9*a.scale,37)
   rainWake.plume(b.at,1.16,.57,43,a.dir)
  }
  fx.burst('dash',b.at,1.14*a.scale);rattle(.105);light(b.at,jade,23)
 },(a,g)=>{
  const b=a.crescent,p=b.at,s=a.scale,contact=b.hitAt>=0
  const age=contact?a.elapsed-b.hitAt:0,f=contact?1-ease(age/.25):1
  const dir=basisDir.subVectors(p,b.trail[max(0,b.trail.length-3)]).normalize()
  const cross=b.side.clone().setY(.54*b.sign).normalize()
  const span=s*(1+.85*smooth(a.elapsed/.2)+smooth(age/.21))
  for(let k=0;k<3;k++){
   let last=null
   for(let i=-23;i<=23;i++){
    const v=i/23,z=1-v*v,q=p.clone().addScaledVector(cross,span*v)
    q.addScaledVector(dir,-span*(.76*v*v+.125*k*z));q.y+=.045*k
    if(last)g.line(last,q,f*(.023+.077*z)*s,[white,jade,0x068eaa][k])
    last=q
   }
  }
  for(let i=1;i<b.trail.length;i++){
   const z=i/b.trail.length
   for(const off of [-1,0,1]){
    const v=off*span*.58
    g.line(b.trail[i-1].clone().addScaledVector(cross,v),b.trail[i].clone().addScaledVector(cross,v),f*z*.065,off?jade:white)
   }
  }
  g.glow(p,3.2*s,jade,.62*f);g.glow(p,1.26*s,white,.85*f)
  for(let i=0;i<37;i++){
   const t=noise(i)*TAU,r=contact?smooth(age/.23)*(1+1.5*noise(43+i)):span*noise(i+12)
   const q=spot(p,t,r*(noise(i+24)-.5),r)
   g.chip(q,.056*noise(62+i)*f,i%3?jade:white,t+a.elapsed*10,2.4)
  }
 })
 // Three initial prongs. Each contact emits one more branch, with no
 // duplicated target in a single cast. First and later strikes are distinct.
 const arc=art(1660,a=>{
  const used=new Set()
  a.links=[];a.used=used
  for(let i=0;i<3;i++){
   const target=i===0&&alive(a.target)?a.target:nearest(a.p,11,used,a.origin)
   if(!target)break
   used.add(target)
   a.links.push({start:a.origin.clone(),end:aimHeight(target),target,at:.052+i*.042,root:true})
  }
  // Preserve the three-prong silhouette even above an empty avenue. Loose
  // prongs strike the flanks and can still conduct into vehicles below.
  const side=V(-a.dir.z,0,a.dir.x)
  if(side.lengthSq()<.01)side.set(1,0,0)
  side.normalize()
  for(let i=a.links.length;i<3;i++){
   const end=a.p.clone().addScaledVector(side,[0,-4.1,4.1][i])
   if(i&&end.y<5)end.y=.16
   a.links.push({start:a.origin.clone(),end,at:.052+i*.042,root:true})
  }
 },a=>{
  for(const link of a.links){
   if(link.fired||a.elapsed<link.at)continue
   const e=link.target
   link.fired=true
   if(alive(e))link.end.copy(aimHeight(e))
   if(alive(e)&&!streetBlocked(link.start,link.end)){
    strike(e,(link.root?65:43)*(.66+.34*a.scale),a.dir.clone().setY(0).multiplyScalar(2.5),.63)
   }else spellStop(link.start,link.end)
   const p=link.end
   fx.burst('storm',p,1.06)
   if(p.y<3.45){breakStreet(p,2.34,46);rainWake.plume(p,1.56,.75,67)}
   if(link.root){rattle(.18);light(p,iris,55)}
   if(a.used.size<8){
    const next=nearest(p,7.2,a.used)
    if(next){a.used.add(next);a.links.push({start:p.clone(),end:aimHeight(next),target:next,at:link.at+.09})}
   }
  }
 },(a,g)=>{
  for(let k=0;k<a.links.length;k++){
   const link=a.links[k],u=a.elapsed-link.at
   if(!link.fired||u<0||u>.53)continue
   const f=(1-ease((u-.23)/.3))*ease(a.time/.15),o=link.start,p=link.end
   const len=p.distanceTo(o),n=min(33,Math.ceil(len*1.32)+5)
   const seed=181*k+Math.floor(u*17)*71
   let last=o
   for(let i=1;i<=n;i++){
    const q=i/n,w=sin(PI*q),r=w*min(1.27,.15*len)
    const at=o.clone().lerp(p,q).addScaledVector(V(noise(seed+i)-.5,noise(seed+i*5)-.28,noise(seed-i)-.5),r)
    const width=f*(link.root?.128:.083)*(.71+.42*noise(i))
    g.line(last,at,width,0x924dff)
    g.line(up(last,width*.55),up(at,width*.55),width*.51,white)
    if(i%4===1){
     const fork=spot(at,noise(i+seed+1)*TAU,noise(i)*r,.68*r)
     g.line(at,fork,width*.42,iris)
     g.line(fork,fork.clone().addScaledVector(V(noise(seed+i)-.32,-.7,noise(i)-.4),r),width*.23,white)
     g.glow(at,1.53*f,iris,.42)
    }
    last=at
   }
   g.glow(p,3.5*f,iris,.9)
   g.ring(p,(.43+1.45*smooth(u/.47))*a.scale,.042*f,iris,22,u*6,TAU*.8,.43)
   g.line(up(p,-.74*f),up(p,1.96*f),.078*f,white)
  }
 })
 // The line is anchored at release and follows actual planar velocity.
 // Steering away afterwards never drags the already marked impacts around.
 const dive=art(2580,a=>{
  const course=player.v.clone().setY(0)
  if(course.lengthSq()<.64)course.copy(a.dir).setY(0)
  if(course.lengthSq()<.001)course.copy(front(look))
  course.normalize()
  const right=V(-course.z,0,course.x)
  a.bombs=[];a.wounds=new Map()
  for(let i=0;i<9;i++){
   const last=i===8,side=last?0:i%2?1:-1,z=2.2+i*2.45
   const p=floorAt(a.origin).addScaledVector(course,z).addScaledVector(right,side*(1.1+.12*i))
   const origin=up(a.origin,1.05).addScaledVector(course,z*.42).addScaledVector(right,side*3.2)
   spellStop(a.origin,origin)
   if(openWorld){
    // Each bomb sees the first roof along its own descent.
    const roof=roofAt(p.x,p.z,.13)
    if(roof<origin.y)p.y=roof+.14
    spellStop(origin,p)
   }else spellStop(floorAt(a.origin),p)
   a.bombs.push({origin,p,start:.057*i,time:.32+.079*i,last,r:(last?6.4:4.25)*a.scale})
  }
 },a=>{
  for(const b of a.bombs){
   if(b.fired||a.elapsed<b.time)continue
   b.fired=true
   const {p,r,last}=b
   for(const e of foes){
    if(!alive(e)||flat(e.p,p)>r+.47*e.size||(openWorld?abs(e.p.y-p.y):e.p.y)>r+1||streetBlocked(p,aimHeight(e)))continue
    const old=a.wounds.get(e)||0
    const amount=min(155-old,(last?89:54)*(.76+.24*a.scale))
    if(amount<1)continue
    a.wounds.set(e,old+amount)
    strike(e,amount,e.p.clone().sub(p).setY(0).normalize().multiplyScalar(last?9:3.6),.31,last)
   }
   breakStreet(p,r,last?95:69)
   crack(p,r*.61);fx.burst('fire',p,r*.65)
   rainWake.plume(p,.53*r,last?1.4:.85,last?218:69)
   light(up(p,1.38),amber,last?115:57)
   if(last){boom(.62,p,'fire');wind.cue('slam',.72);slam=max(slam,.48)}
   else if(a.bombs.indexOf(b)%2===0){rattle(.14);wind.cue('crunch',.4)}
  }
 },(a,g)=>{
  for(const b of a.bombs){
   const {origin,p,start,last,r}=b,age=a.elapsed-b.time
   if(age>.47||a.elapsed<start)continue
   const u=clamp((a.elapsed-start)/(b.time-start)),pulse=1-ease(age/.47)
   const fade=pulse*ease(a.time/.18)
   g.ring(p,r*(age>0?.52+.48*smooth(age/.39):.24+.28*u),.051*fade,amber,32)
   if(age<0){
    const at=origin.clone().lerp(p,u*u);at.y+=1.14*sin(u*PI)
    const axis=origin.clone().sub(p).normalize(),x=V().crossVectors(axis,upAxis).normalize(),y=V().crossVectors(axis,x)
    const k=last?1.44:1
    for(let j=0;j<9;j++){
     const a0=j*TAU/9,len=k*(1.9+noise(j)*1.7)
     const off=V().addScaledVector(x,cos(a0)).addScaledVector(y,sin(a0))
     const rim=at.clone().addScaledVector(axis,k*.69).addScaledVector(off,.31*k)
     g.line(at,rim,.116*k,0xffeca1)
     g.line(rim,at.clone().addScaledVector(axis,len).addScaledVector(off,.18*k),.074*k,j%2?0xff5722:amber)
    }
    g.line(at,at.clone().addScaledVector(axis,3.7*k),.19*k,white)
    g.glow(at,3.56*k,amber,.92)
    g.ring(origin,k*.71*(1-u),.058,amber,18)
   }
   for(let j=0;j<43;j++){
    const seed=j+Math.floor(b.time*341),ang=2.4*j
    const q=age<0?origin.clone().lerp(p,clamp(u*u-noise(seed)*.38)):
     spot(p,ang,(.22+noise(seed+33)*r)*sin(age*PI*1.96),r*smooth(age/.52)*noise(seed))
    if(age<0){q.x+=.53*cos(ang);q.z+=.53*sin(ang);q.y+=sin(PI*u)*1.15}
    g.chip(q,fade*(.021+.08*noise(seed+12)),[0xb32e23,0xff6140,0xffc32d,0xfff7b6][j%4],ang+a.elapsed*12,j%4+1)
   }
  }
 })
 // The wind seals close from the outside in. Pull enemies toward the eye
 // before its expansion knocks them back through the collapsing sigils.
 const tempest=art(3700,a=>{
  if(openWorld){
   const center=a.p.clone()
   if(a.target?.kind==='drone')center.y=max(.14,center.y-2.5)
   else center.y=underFoot(center)+.14
   a.eye=spellStop(a.origin,center)
  }else a.eye=spellStop(floorAt(a.origin),floorAt(a.p))
  a.range=8.4+5.2*a.scale;a.pulses=0;a.flash=false
  fx.burst('dash',a.eye,2.1)
 },(a,dt)=>{
  const c=a.eye,r=a.range,burst=a.elapsed>=1.28
  if(a.flash)return
  const pulse=a.elapsed>=.24+.41*a.pulses&&a.pulses<3
  if(pulse){a.pulses++;rainWake.plume(c,r*.63,.84,138);rattle(.12);light(up(c,2),sun,93)}
  for(const e of foes){
   if(!alive(e)||flat(e.p,c)>r+.4*e.size||openWorld&&abs(e.p.y-c.y)>15||streetBlocked(c,aimHeight(e)))continue
   const dir=c.clone().sub(e.p).setY(0).normalize()
   if(burst){
    strike(e,82+55*a.scale,dir.multiplyScalar(-15),.83,true)
    continue
   }
   if(pulse)strike(e,11,dir.clone().multiplyScalar(4),.16)
   if(e.kind!=='boss'&&flat(e.p,c)>.94)e.force.addScaledVector(dir,dt*39)
  }
  if(!burst)return
  a.flash=true
  breakStreet(c,r*.9,90)
  crack(c,r*.72);fx.burst('void',c,r*.48)
  rainWake.plume(c,r*.73,1.95,510)
  for(let j=0;j<7;j++)fx.burst('dash',spot(c,j*TAU/7,.12,r*.54),2.12)
  wind.cue('slam',1);WarAudio.reaction('crush',0);boom(.93,c,'void')
  light(up(c,2.5),sun,210);slam=max(slam,.84)
 },(a,g)=>{
  const t=a.elapsed,c=a.eye,r=a.range,h=t-1.28
  const open=smooth(t/.43),burst=smooth(h/.63),fade=ease(a.time/.55)
  const spin=t*.82+t*t*.57,reach=r*open*(1-.14*ease(t/1.32)+.17*burst)
  const disk=up(c,.08+.28*sin(PI*clamp(t/1.28))+burst*.8)
  const crown=up(c,2.8+3.9*open+2.1*burst),w=.068*fade
  g.ring(disk,reach,w*1.5,0x23589c,94)
  g.ring(up(disk,.046),reach*.986,w,white,94)
  g.ring(disk,reach*.872,w,sun,94)
  g.ring(crown,reach*.68,w,0xffdc84,84)
  g.ring(crown,reach*.65,w*.6,white,84)
  for(let i=0;i<48;i++){
   const v=spin*.51+i*TAU/48,big=i%6===0
   const p=spot(disk,v,.05,reach*.93)
   if(big){
    // Compass points have slit centres, flanked by twelve smaller ticks.
    const head=spot(disk,v,.06,reach*1.05),tail=spot(disk,v,.06,reach*.49)
    for(const side of [-1,1]){
     const ear=spot(disk,v+side*.089,.06,reach*.81)
     g.line(head,ear,w*1.6,sun);g.line(ear,tail,w*1.2,sun)
     g.line(p,ear,w*.7,white)
    }
    g.glow(p,1.5,sun,.8*fade)
   }else g.line(p,spot(disk,v,.06,reach*(i%3?.968:.86)),w*.91,sun)
  }
  for(let i=0;i<8;i++){
   const q=spot(crown,i*TAU/8-spin,.01,reach*.66)
   g.line(up(q,-.81*fade),up(q,.81*fade),w*1.65,white);g.glow(q,2.8,sun,.7*fade)
   const y=1.16+i*.52
   g.ring(up(c,y),reach*(.36+.06*i),w,0x84efff,29,i*.94+spin*2,1.2,sin(i)*.12)
  }
  for(let i=0;i<5;i++){
   let last=null
   for(let j=0;j<=49;j++){
    const u=j/49,v=spin*1.5+u*4.8+i*TAU/5
    const range=reach*(.79-.68*sin(PI*u)+.21*burst)
    const q=spot(c,v,u*(7.5+5.2*burst),range)
    if(last){
     const broad=sin(PI*u)
     g.line(last,q,w*(.48+broad*2),0x1672cb)
     g.line(up(last,w*1.2),up(q,w*1.2),w*(.54+broad),i%2?white:0x71faff)
    }
    last=q
   }
  }
  for(let j=0;j<340;j++){
   const u=(noise(j+4)+.79*t)%1,v=2.4*j+spin+u*3.21
   const q=spot(c,v,u*(9+burst*4),reach*(.22+.72*noise(j+481))*(1-.65*sin(u*PI)+burst*.6))
   g.chip(q,fade*(.018+.103*noise(j+27)),j%5?0x91ecff:sun,v,j%3+1)
  }
  g.glow(up(c,1.6),9.2*open,0x29d5ff,fade*.65)
  if(h>0){
   g.ring(up(c,.31),r*burst,w*3,white,112)
   for(let j=0;j<14;j++){
    const q=spot(c,j*TAU/14,.1,r*.41*burst)
    g.line(q,up(q,fade*(6+10*noise(j))),w*2.3,j%2?sun:white)
   }
   g.glow(up(c,6),8.6,sun,.9*fade,3.1)
   g.glow(up(c,1.26),19*burst,white,.81*fade,.19)
  }
 })
 return [
  {id:'gale',name:'逐风月刃',hint:'长按连发 · 追踪',color:jade,element:'dash',finisher:'风切',tone:'wind',form:'arrow',
   air:true,duration:.94,cooldown:.4,art:gale,
   icon:'<path fill="currentColor" d="M55 9C44 7 14 12 8 37Q19 18 41 19Q37 42 10 52Q45 53 55 9M22 38Q37 27 36 23Q23 24 13 37L27 29Z"/>'},
  {id:'arc',name:'雷霆裂网',hint:'散射 · 连锁雷击',color:iris,element:'storm',finisher:'震击',tone:'lightning',form:'beam',
   air:true,duration:.86,cooldown:1.25,art:arc,
   icon:'<path fill="currentColor" d="M36 5L16 34H30L22 58L48 26H34L45 5ZM18 14L4 27H14L6 42L22 23H14ZM51 18L42 36H50L41 51L60 31H51Z"/>'},
  {id:'dive',name:'烬羽俯冲',hint:'沿移动方向轰炸',color:amber,element:'fire',finisher:'焦土',tone:'fire',form:'meteor',
   air:true,duration:1.47,cooldown:1.85,art:dive,
   icon:'<path fill="currentColor" d="M9 8L31 32L32 52L18 39L25 40L13 27L22 30ZM55 8L33 32L32 52L46 39L39 40L51 27L42 30ZM32 7L37 19L32 27L27 19ZM7 43L32 54L57 43L52 50L32 59L12 50Z"/>'},
  {id:'tempest',name:'天穹风印',hint:'风暴爆破 · 重获升力',color:sun,element:'void',finisher:'升天',tone:'dark',form:'wave',
   air:true,duration:2.2,cooldown:2.6,art:tempest,
   icon:'<path fill="currentColor" fill-rule="evenodd" d="M32 3L38 22L55 9L42 26L61 32L42 38L55 55L38 42L32 61L26 42L9 55L22 38L3 32L22 26L9 9L26 22ZM32 18L24 32L32 46L40 32Z"/><circle fill="none" stroke="currentColor" stroke-width="2" cx="32" cy="32" r="21"/>'}
 ]
})()
