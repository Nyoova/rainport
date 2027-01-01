// The scarlet thread. A single strip batch carries the heart, two twisted
// filaments, a recoiling end and a pair of short wakes. All lengths are metres.
const threadArt=(()=>{
 const root=new T.Group()
 root.name='Scarlet thread';root.visible=false;scene.add(root)
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const red=new T.Color(0xcf462b),pearl=new T.Color(0xffede0)
 const upAxis=V(0,1,0),normal=V(0,0,1),axis=V(),across=V(),lift=V(),point=V(),tip=V()

 function ribbons(){
  const n=1024,g=new T.BufferGeometry(),idx=new T.BufferAttribute(new Uint16Array(n*6),1)
  const attribute=(key,size)=>{
   const b=new T.BufferAttribute(new Float32Array(n*2*size),size).setUsage(T.DynamicDrawUsage)
   g.setAttribute(key,b)
   return b
  }
  const pos=attribute('position',3),dir=attribute('tangentLine',3),ink=attribute('ink',4)
  g.setIndex(idx.setUsage(T.DynamicDrawUsage))
  // Extrude in view space. Even in a distant shot the pearl core covers
  // at least one pixel. The same world curve works in the reflected pass.
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    attribute vec3 tangentLine;
    attribute vec4 ink;
    varying vec4 vInk;
    void main(){
     vec4 eye=modelViewMatrix*vec4(position,1.);
     vec3 slope=mat3(modelViewMatrix)*tangentLine;
     vec2 d=slope.xy*(-eye.z)+slope.z*eye.xy;
     vec2 edge=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),.0000001));
     float halfWidth=max(abs(ink.x),-eye.z*(ink.w < .5 ? .0044 : .0014));
     eye.xy+=edge*sign(ink.x)*halfWidth;
     vInk=vec4(sign(ink.x),ink.y,ink.z*smoothstep(.55,1.68,-eye.z),ink.w);
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    varying vec4 vInk;
    void main(){
     float u=abs(vInk.x),p=vInk.y,a=vInk.z;
     vec3 wine=vec3(.12,.004,.002);
     vec3 ruby=vec3(.92,.027,.006);
     vec3 col;
     if(vInk.w<.5){
      float glint=1.-smoothstep(.048,.17+.06*p,u);
      col=mix(ruby,wine,smoothstep(.16,.40,u));
      col=mix(col,vec3(1.58,1.14,.69)*(1.+p*.58),glint);
      float edge=1.-smoothstep(.36,.55,u);
      col=mix(ruby,col,edge);
      a*=edge+.17*(1.-edge)*(1.-smoothstep(.46,1.,u));
     }else if(vInk.w<1.5){
      col=mix(wine,ruby,clamp(.58+.3*vInk.x+.49*p,0.,1.));
      a*=1.-smoothstep(.51,1.,u);
     }else{
      col=mix(ruby,vec3(1.65,.33,.28),p*(1.-smoothstep(.01,.27,u)));
      a*=(1.-smoothstep(.1,1.,u))*(.36+.64*(1.-smoothstep(.0,.32,u)));
     }
     gl_FragColor=vec4(col,a);
     #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false;mesh.renderOrder=6;root.add(mesh)
  let rows=0,used=0
  function knot(first,p,width,pulse,alpha,type){
   const i=rows++*2
   for(let b=0;b<2;b++){
    pos.setXYZ(i+b,p.x,p.y,p.z)
    ink.setXYZW(i+b,b?width:-width,pulse,alpha,type)
   }
   if(first){dir.setXYZ(i,0,0,0);dir.setXYZ(i+1,0,0,0);return}
   const dx=p.x-pos.getX(i-2),dy=p.y-pos.getY(i-2),dz=p.z-pos.getZ(i-2)
   // Average the incoming and outgoing tangent for a seamless bend.
   for(let k=0;k<2;k++){
    dir.setXYZ(i+k,dx,dy,dz)
    const j=i+k-2
    dir.setXYZ(j,dx+dir.getX(j),dy+dir.getY(j),dz+dir.getZ(j))
   }
   idx.array[used++]=i-2;idx.array[used++]=i-1;idx.array[used++]=i
   idx.array[used++]=i;idx.array[used++]=i-1;idx.array[used++]=i+1
  }
  function start(){rows=used=0}
  function finish(){
   g.setDrawRange(0,used)
   mesh.visible=used>0
   if(!used)return
   for(const b of [pos,dir,ink,idx]){
    b.clearUpdateRanges();b.addUpdateRange(0,b===idx?used:rows*2*b.itemSize);b.needsUpdate=true
   }
  }
  return {start,knot,finish}
 }
 const lines=ribbons()
 // Cut-glass droplets, including the sharpened leading end of the cast.
 const drops=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({fog:false}),64)
 const matrix=new T.Matrix4(),q=new T.Quaternion(),scale=V(),direction=V()
 const bits=Array.from({length:48},()=>({p:V(),v:V(),life:0}))
 let next=0
 drops.frustumCulled=false;drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 drops.count=0;root.add(drops)
 function bead(p,d,w,l,c){
  q.setFromUnitVectors(upAxis,direction.copy(d).normalize())
  matrix.compose(p,q,scale.set(w,l,w))
  drops.setMatrixAt(drops.count,matrix);drops.setColorAt(drops.count++,c)
 }
 const ruby=new T.Color(0xca210d),cherry=new T.Color(0x7a1d16)
 function spray(from,to,n){
  for(let i=0;i<n;i++){
   const b=bits[next++%bits.length],u=(i+.36)/n,s=next*2.4
   b.p.lerpVectors(from,to,u)
   b.v.set(2.4*sin(s),1.2+2.7*cos(s*3.7),2.4*cos(s)).addScaledVector(axis,-2.9)
   b.life=.24+.15*u
  }
 }
 function glints(dt){
  for(let i=0;i<bits.length;i++){
   const b=bits[i]
   if(b.life<=0)continue
   b.life-=dt;b.v.y-=13*dt;b.p.addScaledVector(b.v,dt)
   if(b.life<=0||b.p.y<.02)continue
   const w=(.021+.008*(i%3))*smooth(b.life/.19)
   bead(b.p,b.v,w,3*w,i%5===0?red:i%2?ruby:cherry)
  }
  if(drops.count){drops.instanceMatrix.needsUpdate=drops.instanceColor.needsUpdate=true}
 }
 // Draw a seal with broken, tapering strokes. Reuse it on the hand,
 // the launch point and the anchor without changing any movement timings.
 function threadSeal(){
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d')
  g.translate(256,256)
  const ink='#281d1b',vermilion='#b52713',gold='#f5dc99'
  function stroke(r,start,span,w,colour){
   g.fillStyle=colour;g.beginPath()
   for(let sign of [-1,1])for(let i=0;i<=117;i++){
    const u=sign<0?i/117:1-i/117
    const a=start+u*span
    const taper=.86*Math.pow(sin(u*PI),.42)+.15
    const v=r+sign*w*(.65+.35*cos(a+1.57)+.036*sin(a*91))*taper+1.4*sin(a*5)
    g.lineTo(v*cos(a),v*sin(a))
   }
   g.closePath();g.fill()
  }
  stroke(206,-.75,5.91,18,ink)
  stroke(210,-1.41,6.11,13,vermilion)
  stroke(227,-1.67,3.97,4,vermilion)
  stroke(198,2.87,3.71,4,gold)
  stroke(219,1.31,2.76,4,ink)
  stroke(109,.1,6.1,11,ink)
  stroke(102,-1.81,6.26,6,vermilion)
  for(let k=0;k<8;k++){
   g.rotate(PI/4)
   for(let j=0;j<3;j++){
    const r=132+j*18
    g.fillStyle=j===2?ink:vermilion
    if(([0,1,5,3,7,6,2,4][k]>>j)&1){
     g.fillRect(-36,r,30,12);g.fillRect(6,r,30,12)
    }else g.fillRect(-36,r,72,12)
   }
   g.fillStyle=vermilion
   g.beginPath();g.moveTo(0,176);g.lineTo(9,188);g.lineTo(0,198);g.lineTo(-9,188);g.fill()
  }
  g.beginPath();g.arc(0,0,87,-PI/2,PI/2);g.arc(0,43.5,43.5,PI/2,-PI/2);g.arc(0,-43.5,43.5,PI/2,-PI/2,true)
  g.fillStyle=vermilion;g.fill()
  for(const s of [-1,1]){g.beginPath();g.arc(0,s*43.5,14,0,TAU);g.fillStyle=s<0?ink:gold;g.fill()}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry()
  return ()=>{
   const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide})
   mat.forceSinglePass=true;mat.color.multiplyScalar(1.18)
   const m=new T.Mesh(geo,mat)
   m.visible=false;m.renderOrder=5;root.add(m)
   return m
  }
 }
 const seal=threadSeal(),stamp=seal(),palm=seal(),wall=seal()
 const zAxis=V(0,0,1)
 function mark(m,at,n,size,spin,alpha){
  m.visible=alpha>.01
  if(!m.visible)return
  m.position.copy(at)
  m.quaternion.setFromUnitVectors(zAxis,n);m.rotateZ(spin)
  m.scale.setScalar(size);m.material.opacity=alpha
 }

 // An open garnet setting over the actual window, never a HUD target.
 // The wine under-stroke keeps the thin light edge readable in bright glass.
 function setting(){
  const c=document.createElement('canvas');c.width=c.height=192
  const g=c.getContext('2d')
  g.translate(96,96);g.lineJoin=g.lineCap='round'
  function stroke(width,color){g.lineWidth=width;g.strokeStyle=color;g.stroke()}
  g.beginPath()
  for(let i=0;i<4;i++){
   const a=i*PI/2+.37
   g.moveTo(79*cos(a),79*sin(a));g.arc(0,0,79,a,(i+1)*PI/2-.37)
  }
  stroke(14,'#241917');stroke(6,'#efd7a4')
  g.beginPath();g.moveTo(0,-73);g.lineTo(59,0);g.lineTo(0,73);g.lineTo(-59,0);g.closePath()
  stroke(26,'#3a0319');stroke(16,'#b42716');stroke(5,'#f2dfc6')
  g.beginPath();g.arc(0,0,27,0,TAU);g.fillStyle='#450119';g.fill()
  g.beginPath();g.arc(0,0,17,0,TAU);g.fillStyle='#fff1d5';g.fill()
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:tex,transparent:true,depthWrite:false,fog:false
  }))
  m.name='Next thread anchor';m.visible=false;m.renderOrder=5;root.add(m)
  return m
 }
 const preview=setting(),eye=V()
 function face(n,at,hand){
  if(n&&n.lengthSq()>.0001)return normal.copy(n).normalize()
  const x=hand.x-at.x,z=hand.z-at.z
  return abs(x)>abs(z)?normal.set(Math.sign(x),0,0):normal.set(0,0,Math.sign(z)||1)
 }
 function hint(t,h,a){
  const at=a.nextHook,n=face(a.nextNormal,at,h.hand)
  const depth=-eye.copy(at).applyMatrix4(camera.matrixWorldInverse).z
  if(depth<.2)return
  eye.subVectors(camera.position,at).normalize()
  const incidence=eye.dot(n)
  if(incidence<=0)return
  // Keep the rim about 18 CSS pixels across. A tiny faceted pin projects
  // out of the wall so the centre stays legible even at grazing angles.
  const size=min(2.45,2*depth*clamp(H*.025,17,25)/(H*camera.projectionMatrix.elements[5]))
  point.copy(at).addScaledVector(n,.055)
  mark(preview,point,n,size*(1+.035*sin(4*t)),0,.94)
  preview.scale.x*=1+.58*(1-incidence)
  point.addScaledVector(n,size*.055)
  bead(point,upAxis,.087*size,.12*size,pearl)
 }

 // Curl away from the straight line only where there is slack. Tension
 // sends one white pulse from the attachment back to the caster's hand.
 const twist=V()
 function strand(from,to,t,pull,slack,opacity,pulse,recoil=false,stress=0){
  axis.subVectors(to,from)
  const length=axis.length()
  if(length<.04)return
  axis.multiplyScalar(1/length)
  // Carry the twist frame along the moving thread. A world-up cross alone
  // flips both strands as the caster swings directly beneath the anchor.
  across.copy(twist).addScaledVector(axis,-twist.dot(axis))
  if(across.lengthSq()<.001)across.crossVectors(axis,abs(axis.y)>.98?zAxis:upAxis)
  across.normalize()
  if(!recoil)twist.copy(across)
  lift.crossVectors(across,axis)
  const n=min(100,24+Math.floor(length*2.1)),sag=min(1.45,length*.071)*slack
  for(let i=0;i<(recoil?1:3);i++){
   for(let j=0;j<=n;j++){
    const u=j/n,k=sin(PI*u),f=u*(1-u)*4
    const hit=max(0,1-abs(pulse-u)*8)
    const curl=sin(u*9-t*13)*sag*.24*k+.052*hit*pull*k
    const hot=hit*hit+.22*pull+stress*(.47+.62*(1-u)**3)
    point.lerpVectors(from,to,u).addScaledVector(across,curl)
    point.addScaledVector(axis,axis.y*sag*f)
    point.y-=sag*f
    if(i){
     const angle=t*3+u*min(22,length*.69)+i*PI
     const radius=(.03+(.092+.13*slack)*k)*(1-.79*pull)*(1-.36*hit)
     point.addScaledVector(across,radius*sin(angle)*k).addScaledVector(lift,radius*cos(angle)*k)
    }
    const w=i?.019*(1-.65*u):(.041-.012*u+.024*hit+.007*pull+.014*stress)*(recoil?.72:1)
    lines.knot(!j,point,w,hot,opacity*(i?(.83-.44*pull)*k:1),i?1:0)
   }
  }
 }
 // Sample real motion rather than drawing straight speed lines in screen
 // space. Pause and very fast displays must not consume the history.
 const history=Array.from({length:48},()=>({at:0,p:V(),right:V()}))
 let count=0,index=0,sampled=0
 function trails(t,h,a){
  // An upward throw trades speed for height. Don't draw the same full
  // length wake all the way to the apex or on a slow, nearly vertical grab.
  const falling=max(0,-h.vy),speed=hypot(h.v.length(),.84*falling)
  const rush=smooth((speed-8)/31),carry=clamp(a.glideRush||0)
  const flow=clamp((.76*rush+.22*carry+.16*a.burst+.13*(a.launch||0))*smooth(speed/13))
  const last=history[index]
  if(count&&(last.p.distanceToSquared(h.p)>20||t-last.at>.2||t<last.at))count=0
  // Compare to the last *committed* sample. At 120/144 Hz the most recent
  // point follows the hand every render, so its timestamp never ages.
  if(!count||t-sampled>=1/100){
   sampled=t;index=(index+1)%history.length;count=min(count+1,history.length)
  }
  const entry=history[index]
  entry.at=t;entry.p.copy(h.p)
  entry.right.set(cos(h.yaw)*cos(a.bank),-sin(a.bank),-sin(h.yaw)*cos(a.bank))
  if(flow<.025||count<2)return
  for(let s=-1;s<=1;s+=2)for(let j=0;j<count;j++){
   const sample=history[(index-j+history.length)%history.length]
   const u=clamp((t-sample.at)/(.112+.166*flow))
   point.copy(sample.p).addScaledVector(sample.right,s*(.48+u*(.19+.21*flow)))
   point.y+=.49+.13*sin(u*4+s)+.23*a.dive
   lines.knot(!j,point,(.032+.019*flow)*(1-.77*u),.76*flow,.79*flow*(1-u)*smooth(u*6),2)
   if(u>=1)break
  }
 }
 const origin=V(),sever=V(),reel=V()
 let prev=null,cut=1,first=true,impact=false,taut=false,lastKick=0,pulse=1,flash=1,grip=1,pull=0
 let passed=false,passAge=1,tightAge=1,letGo=0
 function clear(){
  root.visible=preview.visible=wall.visible=stamp.visible=palm.visible=false
  prev=null;first=true;impact=taut=false;count=lastKick=drops.count=0
  cut=pulse=flash=grip=passAge=tightAge=1;passed=false;pull=letGo=0;twist.set(0,0,0)
  for(const b of bits)b.life=0
 }
 function draw(dt,t,h,a){
  const hook=a.swing?a.anchor:null
  if(!a.swing&&!root.visible)return
  root.visible=true;lines.start();drops.count=0
  preview.visible=stamp.visible=wall.visible=palm.visible=false
  if(a.swing&&!hook&&a.nextHook)hint(t,h,a)
  cut+=dt;pulse+=dt;flash+=dt;grip+=dt;tightAge+=dt;passAge+=dt
  if(first&&a.swing){
   first=false
   if(a.age<.35){origin.copy(h.p);origin.y=max(.078,h.p.y-.11);flash=a.age}
  }
  if(flash<.35){
   const f=flash/.35
   mark(stamp,origin,upAxis,1.14+1.33*smooth(f),f*.54,.93*(1-smooth((f-.18)*1.22)))
  }
  if(prev!==hook){
   if(prev){
    sever.copy(tip);cut=0;letGo=pull
    axis.subVectors(tip,h.hand).normalize()
    spray(tip,h.hand,4+Math.round(6*pull))
   }
   prev=hook;impact=taut=passed=false;pulse=passAge=tightAge=1;pull=0
   if(hook)twist.set(0,0,0)
  }
  // A loaded cut recoils sharply. A slack miss curls and fades.
  const life=.18-.072*letGo
  if(cut<life){
   const u=cut/life
   reel.lerpVectors(sever,h.hand,u*(1+(.27+.55*letGo)*(1-u)))
   strand(h.hand,reel,t,0,1.12-.79*letGo,.94*(1-u*u),1-u,true,letGo*(1-u))
   bead(reel,axis,.043*(1-u),.18*(1-u),letGo>.66?pearl:ruby)
  }
  if(a.swing&&a.kick>lastKick)pulse=grip=0
  if(hook){
   const age=a.hookAge,travel=a.catchTime||.1,reach=clamp(age/travel),load=clamp(a.tension)
   tip.lerpVectors(h.hand,hook,reach)
   axis.subVectors(tip,h.hand).normalize()
   if(reach===1&&!impact){
    impact=true;pulse=0;spray(tip,tip,6)
    wind.cue('pin',.89)
   }
   if(impact&&!taut&&(a.taut||load>.42)){
    taut=true;tightAge=pulse=0
   }
   if(taut&&a.wasLow&&!passed){
    passed=true
    // Ignore a static line, or a hook grabbed behind us during ascent.
    if(a.phase<.48&&a.speed>10){
     passAge=0
     wind.cue('pass',clamp(.13+.63*smooth((a.speed-10)/26)+.24*(a.glideRush||0)),a.bank)
    }
   }
   // The free end bows while the winch is unloaded. Take up the slack
   // rapidly at the first impulse, then let the visible tension decay gently.
   const snap=1-smooth(tightAge/.16),sweep=1-smooth(passAge/.17)
   const approaching=!passed&&taut?smooth(1+a.phase/.32)*smooth((a.speed-10)/18):0
   // First takeoff only. Wait for contact, then let the launch impulse
   // pull the braid straight without a second layer of visual latency.
   const pickup=impact?clamp(a.liftBeat||0):0
   const stress=max(snap,.79*sweep,.67*approaching,1-smooth(grip/.18),pickup)
   const demand=impact?max(a.taut?.29:0,sqrt(load),stress):0
   pull=max(pickup,lerp(pull,demand,blend(demand>pull?36:9,dt)))
   const spark=1-smooth(pulse/.25)
   const slack=.68*(1-pull)*(1-pull)+.31*(1-smooth(age/(travel+.08)))*(1-pickup)
   // Carry one highlight through a wrapped corner. At the wrist it
   // settles just in time for an upward throw; zip sends it back out.
   const crest=grip<.14?grip/.14:1-pulse/(taut?.135:.2)
   if(a.corner&&impact){
    const near=h.hand.distanceTo(a.corner),far=a.corner.distanceTo(tip)
    const along=crest*(near+far)
    strand(a.corner,tip,t,pull,.025,.84,(along-near)/max(.01,far),true,stress)
    bead(a.corner,axis,.065,.09,pearl)
    strand(h.hand,a.corner,t,pull,slack,1,along/max(.01,near),false,stress)
   }else strand(h.hand,tip,t,pull,slack,1,crest,false,stress)
   if(stress>.04){
    point.copy(h.hand).addScaledVector(axis,.168)
    bead(point,axis,.046*stress+.012*pickup,.078+.106*stress+.078*pickup,pearl)
    // Cinch the existing wrist seal around the loaded strand. A manual
    // zip keeps its own expanding seal and always takes precedence.
    if(pickup>.04&&grip>=.24){
     const cinch=smooth((age-travel)/.10)
     mark(palm,point,axis,.54-.32*cinch,-.48*cinch,.76*pickup)
    }
   }
   bead(tip,axis,.058+.046*spark,reach<1?.29:.11,pearl)
   if(impact){
    face(a.hookNormal,hook,h.hand)
    point.copy(hook).addScaledVector(normal,.05)
    mark(wall,point,normal,1.08+.64*spark-.18*pull,t*.61,.73+.26*spark)
   }
  }
  if(grip<.24){
   if(!hook)axis.set(-sin(h.yaw),.14,-cos(h.yaw)).normalize()
   point.copy(h.hand).addScaledVector(axis,.14)
   const u=smooth(grip/.24)
   mark(palm,point,axis,.38+.3*u,grip*7,.89*(1-u))
  }
  lastKick=a.kick||0
  if(a.swing)trails(t,h,a)
  glints(dt);lines.finish()
  if(!a.swing&&cut>.45&&flash>.35)clear()
 }
 return {draw,clear}
})()
