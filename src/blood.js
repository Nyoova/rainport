// 朱羽令. The aperture, trails and flying ink share the original volley clock.
// A brush follows the shaft through space, leaving an imprint on the deck.
const bloodArt=(()=>{
 const gold=0xffde92,scarlet=0xf33c15,ruby=0x9d1713,ink=0x11171b
 const rand=n=>{const k=sin(172.38*n+.32)*5927.73;return k-Math.floor(k)}
 const dir=V(),at=V(),top=V(),low=V(),yAxis=V(0,1,0),quat=new T.Quaternion()
 const scale=V(),matrix=new T.Matrix4()
 function instances(g,m,count){
  const mesh=new T.InstancedMesh(g,m,count)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.material.forceSinglePass=true;mesh.visible=false;mesh.count=0
  scene.add(mesh)
  return mesh
 }
 function quiver(){
  const g=new T.BufferGeometry(),pos=[],col=[],c=new T.Color()
  function triangle(a,b,d,hex){
   c.set(hex);pos.push(...a,...b,...d)
   for(let k=0;k<3;k++)col.push(c.r,c.g,c.b)
  }
  // Pierced swallowtail blade, bamboo shaft, chased brass bindings.
  // Both cutting edges and split feathers are modelled in the round.
  for(let j=0;j<4;j++){
   const angle=j*PI/2
   const p=(y,x,z=0)=>[x*cos(angle)-z*sin(angle),y,x*sin(angle)+z*cos(angle)]
   const tip=p(0,0),wing=p(.306,1.1),ridge=p(.185,.04,.24),heel=p(.228,0)
   triangle(tip,ridge,wing,j%2?ruby:scarlet)
   triangle(wing,ridge,heel,ink)
   triangle(tip,wing,p(.22,.89),j%2?gold:ink)
   const shaft=[[.11,.18,ink],[.218,.24,gold],[.242,.22,ruby],[.292,.14,ink],
    [.692,.115,scarlet],[.74,.17,gold],[.757,.16,ink],[.972,.12,scarlet],[1,.16]]
   for(let k=0;k<shaft.length-1;k++){
    const [y,r,c]=shaft[k],[h,d]=shaft[k+1]
    triangle(p(y,r),p(y,0,r),p(h,d),c)
    triangle(p(y,0,r),p(h,0,d),p(h,d),c)
   }
   const wingA=p(.72,.07),wingB=p(1.04,.95),wingC=p(.937,.08)
   triangle(wingA,wingB,wingC,j%2?ink:0x331713)
   triangle(wingA,p(.89,.71),wingB,ink)
   triangle(wingA,p(.92,.58),p(.81,.39),scarlet)
   triangle(wingC,p(1.07,.77),p(.985,.62),ruby)
   triangle(wingC,p(1.05,.42),p(1.02,.49),ink)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  return instances(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),224)
 }
 const arrows=quiver()
 function spear(tip,tail,r){
  dir.subVectors(tail,tip)
  const len=dir.length()
  if(len<.01||r<.002||arrows.count>=arrows.instanceMatrix.count)return
  quat.setFromUnitVectors(yAxis,dir.multiplyScalar(1/len))
  matrix.compose(tip,quat,scale.set(r,len,r))
  arrows.setMatrixAt(arrows.count++,matrix)
 }
 // Pigments are laid once on transparent paper, without touching the game's RNG.
 const soot='#10181b',red='#ed3013',rust='#8c1811',paper='#fff2c5'
 function pigment(size,paint){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  c.translate(size/2,size/2);c.scale(size/1024,size/1024)
  c.lineJoin=c.lineCap='round'
  function dot(x,y,r,h,color,a=1){
   c.fillStyle=color;c.globalAlpha=a;c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);c.fill();c.globalAlpha=1
  }
  function line(color,width,path,a=1){
   c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=a;c.stroke(new Path2D(path));c.globalAlpha=1
  }
  paint(c,dot,line)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return map
 }
 function brushCircle(c,dot,line){
  // Each pass starts wet, then fans out into dry, broken bristles.
  function stroke(angle,length,r,width,color,seed){
   for(let j=0;j<44;j++){
    const rib=rand(seed+j)-.5,span=length*(.59+.43*rand(seed+51+j))
    c.globalAlpha=j===0?.57:.21+rand(seed+41+j)*.58
    c.strokeStyle=color;c.lineWidth=j===0?width*.48:1+rand(seed+79+j)*width*.138
    c.beginPath()
    for(let i=0;i<=64;i++){
     const t=i/64,a=angle+span*t+rib*.046
     const d=r+15*sin(4*a+seed)+25*t*t+width*(
      rib*(.79+.25*sin(13*t)+.6*t)+.023*sin(6*i+seed+j)+.041*cos(22*t+j))
     const x=d*cos(a),y=d*sin(a)
     if(i===0||t>.75&&rand(i+seed+j)>.85)c.moveTo(x,y)
     else c.lineTo(x,y)
    }
    c.stroke()
   }
   c.globalAlpha=1
  }
  stroke(-.65,4.06,424,72,soot,43)
  stroke(2.34,3.62,409,62,red,15)
  stroke(-.29,3.54,265,36,red,18)
  stroke(2.52,3.78,265,37,soot,62)
  for(let j=0;j<480;j++){
   const a=TAU*rand(j+290),r=223+rand(j+2)*274
   const w=.7+7*rand(j+73)**5
   dot(cos(a)*r,sin(a)*r,w,w*(.5+rand(j+6)),j%3?soot:red,.4+rand(j+1)*.6)
  }
  // Dry gaps in the heavy stroke leave the paper showing through.
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<117;i++){
   const r=(i%3?425:258)+73*(rand(i+4)-.5)
   const a=TAU*rand(i+31)
   c.beginPath();c.arc(0,0,r,a,a+.16+.81*rand(i+48))
   c.lineWidth=.45+2.54*rand(i);c.strokeStyle='rgba(0,0,0,.59)';c.stroke()
  }
  c.globalCompositeOperation='source-over'
  // Nested auspicious clouds, alternating red lacquer and ivory.
  for(let i=0;i<8;i++){
   c.rotate(PI/4);c.save();c.translate(0,-331)
   const cloud='M-116 9 Q-75 7 -59 -11 C-45 -26 -31 -29 -20 -18 C-20 -48 29 -49 40 -17 C60 -28 79 -5 65 8 Q75 17 108 17 Q83 29 43 20 C17 10 3 40 -25 19 Q-52 4 -116 9'
   line(soot,17,cloud);line(i%2?paper:red,10,cloud)
   line(i%2?red:soot,9,'M-13 5 C-27 -15 10 -29 20 -8 Q24 7 6 2')
   c.restore()
  }
 }
 function command(c,dot,line){
  // Carved 雨 seal. Its face stays upright as the brush circle turns.
  const rim='M-310 -320 L-37 -311 L184 -326 L319 -330 L327 -83 L314 282 L303 320 L212 324 L-45 314 L-324 312 L-327 242 L-319 64 L-328 -247 Z'
  c.fillStyle=red;c.fill(new Path2D(rim));line(rust,43,rim);line(paper,16,rim)
  line(paper,41,'M-231 -219 Q-62 -214 228 -237 M-226 221 Q-213 51 -218 -106 Q-22 -124 212 -130 Q219 -24 212 199 Q209 219 143 212 M-6 -212 Q5 -53 -3 226')
  for(let i of [-1,1])for(let y of [-46,79]){
   c.beginPath();c.moveTo(i*109-37,y+7);c.quadraticCurveTo(i*109,y+24,i*109+39,y+31);c.lineWidth=44;c.stroke()
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<850;i++){
   const r=2+rand(i)*20
   dot(rand(i+151)*680-340,rand(i+947)*680-340,r,.32*r,soot,.61)
  }
 }
 function dryTip(c,dot){
  // The root of the mark swells under pressure, then fans out and
  // breaks into individual hairs as the brush lifts away.
  for(let i=0;i<75;i++){
   const f=rand(i+96)-.5,s=rand(i+699)
   c.strokeStyle=i>69?paper:i<29?soot:i<38?rust:red
   c.globalAlpha=.3+.66*s;c.lineWidth=i<19?52:i<65?6+15*s:2+7*s
   c.beginPath()
   const n=10+Math.floor(17*rand(i+73))
   for(let k=0;k<=n;k++){
    const t=k/27
    const spread=545*(.45+sin(PI*t)**.53*.62)*(1-.92*t)
    const x=spread*f+346*t*t-111+11*rand(k+77*i)
    c.lineTo(x,427-828*t+72*rand(i+77))
   }
   c.stroke()
  }
  for(let i=0;i<85;i++){
   const r=3+37*rand(i+4)**4
   dot(838*rand(i+64)-402,866*rand(i+73)-441,r,r*(.7+rand(i+2)),i%2?soot:red)
  }
 }
 function splat(c,dot){
  for(let i=0;i<180;i++){
   const t=rand(i+19),x=(rand(i+156)-.5)*110,y=(rand(i+325)-.5)*150
   c.rotate(rand(i+73)*TAU)
   const col=i%3===1?red:i%4?soot:rust
   dot(x,y,33+85*t,62+134*t,col,.28+.42*rand(i))
   dot(0,184+242*t,4+26*rand(i+18)**3,6+38*rand(i+88)**3,col,.73)
   if(i%5)continue
   c.strokeStyle=col;c.lineWidth=3+24*t;c.beginPath();c.moveTo(0,42)
   c.lineTo(0,234+108*t);c.stroke()
  }
 }
 let sigil,stamp,brush,pools,waves
 function artwork(){
  function wash(map){
   return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
  }
  function sheet(map,order){
   const m=new T.Mesh(diskGeom,wash(map))
   m.material.forceSinglePass=true;m.renderOrder=order;m.visible=false;scene.add(m)
   return m
  }
  const ring=pigment(1024,brushCircle)
  sigil=sheet(ring,3)
  stamp=sheet(pigment(256,command),4)
  waves=Array.from({length:4},()=>sheet(ring,2))
  brush=instances(new T.PlaneGeometry().translate(0,.5,0),wash(pigment(256,dryTip)),512)
  pools=instances(diskGeom,wash(pigment(256,splat)),160)
  brush.renderOrder=4;pools.renderOrder=1
 }
 function clear(){
  arrows.count=0;arrows.visible=false
  if(!sigil)return
  sigil.visible=stamp.visible=brush.visible=pools.visible=false
  for(const m of waves)m.visible=false
  brush.count=pools.count=0
 }
 // A calligraphic taper on a plane along the flight or splash trajectory.
 const warm=new T.Color(0xffffff),smoke=new T.Color(0x25393b)
 const axisX=V(),axisY=V(),axisZ=V()
 function flick(p,q,w,black=false){
  if(w<.005||brush.count>=brush.instanceMatrix.count)return
  axisY.subVectors(q,p);axisZ.subVectors(camera.position,p)
  axisX.crossVectors(axisY,axisZ)
  if(axisX.lengthSq()<1e-7)return
  axisX.normalize().multiplyScalar(w)
  axisZ.crossVectors(axisX,axisY).normalize()
  matrix.makeBasis(axisX,axisY,axisZ);matrix.setPosition(p)
  brush.setColorAt(brush.count,black?smoke:warm)
  brush.setMatrixAt(brush.count++,matrix)
 }
 function init(a){
  if(!sigil)artwork()
  clear()
  const count=[3,7,12][a.level],height=3.6+7.9*a.scale
  const axis=a.dir.clone().setY(0).normalize()
  if(!axis.lengthSq())axis.set(0,0,-1)
  const side=V(-axis.z,0,axis.x)
  const center=up(a.p,height).addScaledVector(side,-height*.42).addScaledVector(axis,height*.16)
  const north=axis.clone().multiplyScalar(.87).setY(-.493).normalize()
  const plane=new T.Matrix4().makeBasis(side,north,V().crossVectors(side,north))
  const shots=[]
  const volleyTime=(a.life-1.18)/(count-1)
  for(let k=0;k<count;k++){
   const n=13+13*a.level
   for(let j=0;j<n;j++){
    const seed=k*81+j,t=TAU*rand(seed+3),d=j===0?0:sqrt((j+.4)/n)*a.radius
    const dur=.29+rand(seed+9)*.12
    const to=a.p.clone().addScaledVector(side,d*cos(t)).addScaledVector(axis,d*sin(t))
    const from=center.clone().addScaledVector(side,.68*d*cos(t)).addScaledVector(north,.68*d*sin(t))
    shots.push({from,to,dur,impact:.54+k*volleyTime+(j===0?0:rand(seed+123)*.21),seed,
     length:(j===0?5.8:2+1.85*rand(seed+11))*(.45+.55*a.scale),size:j===0?.56:.14+.11*rand(seed+2)})
   }
  }
  a.blood={count,center,rotation:new T.Quaternion().setFromRotationMatrix(plane),shots,volleyTime,index:0}
  wind.cue('lift',.53*a.scale)
 }
 function strikeRing(a,last){
  const {p,radius:r,level,scale:s,blood:b}=a
  const heavy=last||b.index%3===0
  const dmg=last?[31,66,94][level]:[8,11,13][level]
  for(const e of foes){
   if(e.dead||flat(e.p,p)>r*(last?1.13:1)||!castTier(p,e.p))continue
   if(heavy){
    e.warn=0;e.stun=last?.82:.21
    e.force.subVectors(e.p,p).setY(0).normalize().multiplyScalar((last?9:1.6)*(e.kind==='boss'?.21:1))
   }
   hit(e,dmg,heavy)
  }
  // Break street furniture in an expanding front, spreading fragmentation
  // over several beats instead of rebuilding every vehicle on the first.
  const limit=r*(last?1:.31+.71*(b.index+1)/b.count)
  if(!spellDeck(p))for(const o of props)if(o.hp>0&&!o.carried&&flat(o,p)<limit&&(level||o.kind!=='car'))smash(o,p)
  if(!last){
   if(!spellDeck(p))rainWake.plume(p,s*.45,s*.79,38)
   wind.cue('crunch',s*(heavy?.85:.49))
   rattle((heavy?.22:.095)*s)
   flashLight.position.copy(up(p,1.7));flashLight.color.setHex(scarlet);flashLight.intensity=max(flashLight.intensity,42*s)
   if(heavy&&!spellDeck(p))crack(p,1.8*s,'blood')
  }
 }
 function step(a,dt){
  const b=a.blood
  while(b.index<b.count&&a.time>.44&&a.elapsed>=.54+b.index*b.volleyTime){
   strikeRing(a,false);b.index++
  }
 }
 const deckRotation=new T.Matrix4().makeRotationX(-PI/2)
 function crown(m,p,r,v,w,seed,full=false){
  if(v<=0||v>=1)return
  const lift=sin(PI*v),size=r*(.18+.82*smooth(v)),floor=spellDeck(p)
  m.visible=true;m.position.set(p.x,floor+.06,p.z);m.rotation.set(-PI/2,0,seed-.57*v)
  m.scale.setScalar(2.36*size);m.material.opacity=.78*lift
  const n=full?29:17
  for(let j=0;j<n;j++){
   const a=TAU*(j+rand(seed+j)*.83)/n+.19*v,x=sin(a),z=cos(a),tr=rand(j+19+seed)
   const d=size*(.84+.16*rand(j+7)),h=w*lift*(.13+tr*1.5)
   at.set(p.x+x*d,floor+.07,p.z+z*d)
   // Leave space for the caster when a full-size wave catches up.
   const clearance=ease((at.distanceTo(camera.position)-5.6)/5.1)*ease((at.distanceTo(player.p)-1.45)/2.45)
   top.set(at.x+(x*.58+z*.36)*h,at.y+h,at.z+(z*.58-x*.36)*h)
   top.lerp(at,1-clearance)
   flick(at,top,w*(.155+tr*.28)*lift*clearance,j%3===0)
  }
 }
 function upload(m){
  m.visible=m.count!==0
  if(!m.visible)return
  m.instanceMatrix.clearUpdateRanges()
  m.instanceMatrix.addUpdateRange(0,m.count*16)
  m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
 function draw(a){
  if(!a||!a.blood){clear();return}
  const {elapsed:u,time:left,scale:s,radius:r,blood:b}=a
  const fade=ease(left/.39),open=smooth(u/.51)*fade
  const beat=1-smooth(((u+.05)%b.volleyTime)/.22)
  sigil.visible=true;sigil.position.copy(b.center)
  sigil.scale.setScalar(r*(1.94+.04*beat)*open);sigil.material.opacity=.97*open
  sigil.quaternion.copy(b.rotation);sigil.rotateZ(-u*.43)
  stamp.visible=true;stamp.position.copy(b.center);stamp.position.y-=r*.32
  stamp.quaternion.setFromAxisAngle(yAxis,Math.atan2(-a.dir.x,-a.dir.z));stamp.rotateZ(.056)
  stamp.scale.setScalar(r*(.372+.033*beat)*open);stamp.material.opacity=.99*open
  arrows.count=brush.count=pools.count=0
  for(const m of waves)m.visible=false
  for(const q of b.shots){
   const v=u-q.impact
   if(v< -q.dur||v>.58)continue
   const w=q.size*(.52+.48*s)*fade
   if(v<0){
    const f=1+v/q.dur,k=smooth(f*4)
    low.lerpVectors(q.from,q.to,f*(.49+.51*f))
    top.subVectors(q.from,q.to).normalize().multiplyScalar(q.length*k).add(low)
    spear(low,top,w*1.28)
    // Never paint beyond the overhead stroke, including the first frame.
    const from=at.lerpVectors(low,top,.32)
    top.lerpVectors(low,q.from,.88)
    if(top.distanceToSquared(low)>from.distanceToSquared(low))flick(from,top,w*3.17*k,q.seed%4===2)
   }else{
    // The point stops first. Let the nock follow it into the ground
    // before the planted shaft sinks into the ink.
    const k=ease((.58-v)/.34),depth=smooth(v/.062)
    top.subVectors(q.from,q.to).normalize().multiplyScalar(q.length*(1-.39*depth)*k).add(q.to)
    spear(q.to,top,w*k*(1.28-.19*depth))
    const f=v/.58,d=(2.5+rand(q.seed+23))*s*smooth(v/.175)*ease(1-f*f)
    if(d>.01&&pools.count<pools.instanceMatrix.count){
     matrix.makeRotationY(q.seed);matrix.multiply(deckRotation);matrix.scale(scale.set(d,d,1))
     matrix.setPosition(q.to.x,spellDeck(q.to)+.052,q.to.z)
     pools.setMatrixAt(pools.count++,matrix)
    }
    if(v<.34){
     const age=v/.34,lift=sin(PI*age)
     for(let j=0;j<2;j++){
      const ang=q.seed+j*2.1,d=age*(.62+rand(q.seed+j)*1.85)*s
      at.set(q.to.x,spellDeck(q.to)+.062,q.to.z)
      top.set(q.to.x+d*sin(ang),at.y+lift*(.44+1.38*rand(q.seed-j))*s,q.to.z+d*cos(ang))
      flick(at,top,(.33+.62*rand(q.seed+j))*lift*s,(q.seed+j)%3===1)
     }
    }
   }
  }
  // The descending blades drift opposite to the gate before each volley.
  for(let j=0;j<12;j++){
   const angle=j*TAU/12+u*.42
   at.set(cos(angle),sin(angle),0).applyQuaternion(b.rotation).multiplyScalar(.76*open*r).add(b.center)
   top.copy(at);top.y+=.42*s*open
   low.copy(at);low.y-=(j%3?.78:1.62)*s*open
   spear(low,top,.21*s*open)
  }
  for(let j=max(0,b.index-2);j<b.index;j++){
   const age=u-.54-j*b.volleyTime
   crown(waves[j%2],a.p,r,age/.69,(j%3?.78:1.48)*s*fade,j)
  }
  if(left<.61){
   const f=clamp(1-left/.61)
   top.copy(b.center);low.lerpVectors(top,a.p,smooth(f*1.78))
   spear(low,top,1.31*s*ease(left/.15))
   at.lerpVectors(low,top,.28)
   flick(at,top,2.1*s*ease(left/.15))
   crown(waves[2],a.p,r*1.1,(f-.32)/.76,3.8*s,32,true)
   crown(waves[3],a.p,r*.81,(f-.47)/.62,2.54*s,47,true)
  }
  upload(arrows);upload(brush);upload(pools)
 }
 function finish(a){
  const {p,scale:s}=a
  strikeRing(a,true)
  if(!spellDeck(p)){crack(p,s*6.6,'blood');rainWake.plume(p,s*3.27,1.52*s,468)}
  fx.ground.burst('blood',p,6.8*s,yAxis)
  wind.cue('slam',s);boom(s,p,'fire');flashLight.color.setHex(scarlet)
  WarAudio.reaction('crush',0)
  slow=.2;halt=.045;slam=.94
  clear()
 }
 return {init,step,draw,finish,clear}
})()
