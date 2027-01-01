// 墨云 · 朱雨. All paint is anchored in the scene, including the wet impressions.
// A separate pigment seed keeps the volley sequence independent of the brush.
const bloodArt=(()=>{
 const paper=0xfff5e5,scarlet=0xc32a12,ruby=0x7d160d,ink=0x091318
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
  // Slender broadhead, split silk and a sliver of unpainted steel.
  for(let j=0;j<4;j++){
   const angle=j*PI/2
   const p=(y,x,z=0)=>[x*cos(angle)-z*sin(angle),y,x*sin(angle)+z*cos(angle)]
   const tip=p(0,0),spine=p(.18,.20,.09),blade=p(.26,.62),heel=p(.232,.03)
   triangle(tip,spine,blade,j%2?ink:ruby)
   triangle(spine,blade,heel,ink)
   triangle(tip,p(.227,.476),blade,j%2?scarlet:paper)
   const shaft=[[.092,.091,ink],[.24,.137,ruby],[.28,.114,ink],[.724,.076,scarlet],[.748,.09,ink],[1,.031]]
   for(let k=0;k<shaft.length-1;k++){
    const [y,r,c]=shaft[k],[h,d]=shaft[k+1]
    triangle(p(y,r),p(y,0,r),p(h,d),c)
    triangle(p(y,0,r),p(h,0,d),p(h,d),c)
   }
   for(let k=0;k<3;k++){
    const y=.63+.064*k
    triangle(p(y,0),p(y+.27+.017*k,.51-.1*k),p(y+.156,.05),j%2&&k===0?ruby:ink)
   }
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
 // Tiled noise has independent washes at four scales. Distort the fibres
 // in cloud space so their edges bleed as the body of paint spreads.
 const grit=(()=>{
  const bytes=new Uint8Array(128*128*4)
  for(let i=0;i<bytes.length;i++)bytes[i]=rand(7913+i)*256
  const tex=new T.DataTexture(bytes,128,128)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
 })()
 function wash(count,pool,order){
  const g=new T.PlaneGeometry(),density=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
  g.setAttribute('charge',density.setUsage(T.DynamicDrawUsage))
  const m=instances(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   defines:{PUDDLE:pool?1:0},uniforms:{grit:{value:grit}},
   vertexShader:`attribute vec3 charge;
    varying vec2 coord;
    varying vec3 wet;
    void main(){
     wet=charge;coord=uv*2.-1.;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`uniform sampler2D grit;
    varying vec2 coord;
    varying vec3 wet;
    vec4 grain(vec2 p){return texture2D(grit,p*.0078125)-.5;}
    void main(){
     vec2 q=coord;
     float r=length(q);
     if(r>1.12)discard;
     vec2 off=vec2(wet.y*347.,wet.y*457.);
     vec4 lo=grain(off+q*3.);
     vec4 detail=grain(off+q*9.+lo.xy*1.5);
     vec4 lace=grain(off+q*31.+detail.zw*3.);
     float gritEdge=grain(off+q*90.).b;
     vec2 bleed=lo.rg*.36+detail.gb*.19+lace.zw*.112;
     float d=length(q+bleed)+gritEdge*.063;
     float k=1.-smoothstep(.165,.8,d);
     float rim=smoothstep(.013,.11,k)*(1.-smoothstep(.13,.28,k));
     float v=clamp(.17+.39*lo.a+.36*detail.x+.31*lace.y+.24*gritEdge,0.,1.);
     float strata=.36*floor(4.*v)*.25+.64*v;
     float red=wet.z;
     #if PUDDLE==1
      float fleck=step(.63,v)*smoothstep(.82,.83,1.-abs(d-.77));
      k=max(k,fleck);
      vec3 charcoal=mix(vec3(.003,.008,.009),vec3(.072,.086,.089),strata);
      vec3 cinnabar=mix(vec3(.108,.005,.003),vec3(.72,.041,.009),strata+.3);
      vec3 col=mix(charcoal,cinnabar,red*smoothstep(.24,.91,k+.85*detail.r));
      float alpha=(k*.93+rim*.49)*wet.x;
     #else
      float streak=grain(off+q*vec2(116.,2.3)).r;
      float trail=step(.345,streak)*(.46+detail.g)*smoothstep(.02,.55,k+.44*detail.z)*smoothstep(.10,.65,-q.y);
      vec3 charcoal=mix(vec3(.001,.003,.004),vec3(.37,.385,.352),strata*strata);
      vec3 cinnabar=mix(vec3(.085,.006,.003),vec3(.64,.05,.016),strata);
      vec3 col=mix(charcoal,cinnabar,red);
      float alpha=(k*(.97-.46*strata)+rim*.23+.6*trail)*wet.x;
     #endif
     alpha*=1.-smoothstep(.82,1.,r);
     if(alpha<.012)discard;
     gl_FragColor=vec4(col,clamp(alpha,0.,1.));
     #include <colorspace_fragment>
    }`
  }),count)
  m.renderOrder=order
  return m
 }
 const clouds=wash(22,false,2),pools=wash(192,true,1)
 function blot(m,seed,opacity,red){
  const i=m.count
  if(i>=m.instanceMatrix.count||opacity<.01)return
  m.setMatrixAt(i,matrix)
  m.geometry.attributes.charge.setXYZ(i,opacity,seed,red)
  m.count++
 }
 // Each stroke includes a dense dragging heel, a split brush point and
 // tiny droplets beyond the leading edge. Paint once at module creation.
 function nib(){
  const c=document.createElement('canvas')
  c.width=192;c.height=512
  const g=c.getContext('2d')
  g.strokeStyle=g.fillStyle='#fff'
  for(let i=0;i<96;i++){
   const hair=rand(i+112)-.5,bend=rand(i)*8,tip=.36+.62*rand(i+44)
   g.lineWidth=i<22?8:1+4*rand(i+58)
   g.globalAlpha=.13+.67*rand(i+59)
   g.beginPath()
   for(let n=0;n<=24;n++){
    const t=n/24*tip
    const x=97+hair*(.32+sin(PI*sqrt(t))*.9)*(1-t*.66)*109+14*sin(t*3+bend)+2*rand(n+i)
    g.lineTo(x,497-t*491-16*rand(i))
   }
   g.stroke()
  }
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<64;i++){
   const x=96+(rand(i+84)-.5)*104
   g.globalAlpha=.3+.7*rand(i+57)
   g.lineWidth=.3+rand(i+9)*2
   g.beginPath();g.moveTo(x,79);g.quadraticCurveTo(x+12,256,x*.85+16,494);g.stroke()
  }
  g.globalCompositeOperation='source-over'
  for(let j=0;j<110;j++){
   const r=.42+4.8*rand(j+33)**5
   g.globalAlpha=.3+.7*rand(j+38)
   g.beginPath();g.ellipse(12+168*rand(j+442),10+491*rand(j+771),r,r*(1+rand(j)),.1,0,TAU);g.fill()
  }
  return new T.CanvasTexture(c)
 }
 const brush=instances(new T.PlaneGeometry().translate(0,.5,0),new T.MeshBasicMaterial({
  map:nib(),side:T.DoubleSide,transparent:true,depthWrite:false
 }),1100)
 brush.renderOrder=5
 const tint=new T.Color()
 const axisX=V(),axisY=V(),axisZ=V()
 function flick(p,q,w,c){
  if(w<.001||brush.count>=brush.instanceMatrix.count)return
  axisY.subVectors(q,p);axisZ.subVectors(camera.position,p)
  axisX.crossVectors(axisY,axisZ)
  if(axisX.lengthSq()<1e-7)return
  axisX.normalize().multiplyScalar(w)
  axisZ.crossVectors(axisX,axisY).normalize()
  matrix.makeBasis(axisX,axisY,axisZ);matrix.setPosition(p)
  brush.setColorAt(brush.count,tint.setHex(c))
  brush.setMatrixAt(brush.count++,matrix)
 }
 // The broken ends of brush strokes shed a few ink drops, drawn in one
 // batch. Vary the axis of the nib with the impact instead of the frame.
 const flecks=(()=>{
  const c=document.createElement('canvas');c.width=c.height=128
  const g=c.getContext('2d');g.fillStyle='#fff';g.translate(64,64)
  for(let j=0;j<80;j++){
   const angle=rand(978+j)*TAU,r=rand(44+j)**2
   g.globalAlpha=.45+rand(213+j)*.55
   g.beginPath();g.arc(cos(angle)*r*58,sin(angle)*r*58,1+19*(1-r)**6*rand(302+j),0,TAU);g.fill()
  }
  const m=instances(diskGeom,new T.MeshBasicMaterial({
   map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide
  }),480)
  m.renderOrder=6;return m
 })()
 function speck(p,angle,r,red){
  if(r<.004||flecks.count>=flecks.instanceMatrix.count)return
  matrix.makeRotationFromQuaternion(camera.quaternion)
  matrix.multiply(flatten.makeRotationZ(angle))
  matrix.scale(scale.set(r,r*1.26,1));matrix.setPosition(p)
  flecks.setMatrixAt(flecks.count,matrix)
  flecks.setColorAt(flecks.count++,tint.setHex(red?scarlet:ink))
 }
 const layers=[arrows,brush,pools,clouds,flecks]
 function clear(){
  for(const m of layers){m.visible=false;m.count=0}
 }
 function init(a){
  clear()
  const count=[3,7,12][a.level],height=3.6+7.9*a.scale
  const axis=a.dir.clone().setY(0).normalize()
  if(!axis.lengthSq())axis.set(0,0,-1)
  const side=V(-axis.z,0,axis.x)
  const center=up(a.p,height).addScaledVector(side,-height*.42).addScaledVector(axis,height*.16)
  const north=axis.clone().multiplyScalar(.87).setY(-.493).normalize()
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
  a.blood={count,center,side,axis,shots,volleyTime,index:0}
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
 // Multiple banks drift at different heights. The centre stays thin above
 // the target, with the near edge hanging low in the standard follow camera.
 function ceiling(a,b,open){
  const {elapsed:u,scale:s,radius:r}=a
  const beat=1-ease(((u+b.volleyTime-.12)%b.volleyTime)/.34)
  for(let j=0;j<19;j++){
   const f=(j*.618)%1,wide=.74+.55*rand(j+84),red=j===6||j===14||j===17||j===18
   const d=(2*f-1)*r*(.81+.12*open)+r*.085*sin(u*.66+j)
   at.copy(a.p).addScaledVector(b.side,d-r*.2)
   at.addScaledVector(b.axis,r*(rand(j+2)-.36)*.71)
   at.y+=(b.center.y-a.p.y)*(.59+.34*rand(j+20))+.33*sin(j+u*1.75)*s
   // Face the lens at each depth while retaining a vertical falloff.
   matrix.makeRotationY(Math.atan2(camera.position.x-at.x,camera.position.z-at.z))
   matrix.multiply(flatten.makeRotationZ(.1*sin(j*3+u*.75)-.17))
   matrix.scale(scale.set(r*1.08*wide*(.4+.6*open),r*(red?.27:.48)*wide*(.76+.23*open+.05*beat),1))
   matrix.setPosition(at)
   blot(clouds,rand(j+10),open*(red?.72+.27*beat:.78),red?1:0)
  }
 }
 const flatten=new T.Matrix4()
 function shower(a,b,open){
  for(let j=0;j<326;j++){
   const v=(rand(j+556)+a.elapsed*(1.2+rand(j+68)*1.02))%1
   const angle=TAU*rand(j+91),radius=a.radius*sqrt(rand(j+643))
   const dx=radius*sin(angle),dz=radius*cos(angle)
   at.copy(b.center).addScaledVector(b.side,dx*.92).addScaledVector(b.axis,dz*.83)
   at.y-=a.scale*2.28
   low.copy(a.p).addScaledVector(b.side,dx).addScaledVector(b.axis,dz)
   const f=.1*v+.9*v*v
   top.lerpVectors(at,low,max(0,f-.12-.41*rand(j+34)))
   low.lerpVectors(at,low,f)
   const k=open*sin(PI*v)**.5
   const w=(.028+.14*rand(j+26)**4)*k*(.55+.45*a.scale)
   flick(low,top,w,j%11===0?scarlet:j%3===0?paper:ink)
  }
 }
 function pool(p,w,alpha,seed,red){
  matrix.makeRotationY(seed);matrix.multiply(deckRotation);matrix.scale(scale.set(w,.84*w,1))
  matrix.setPosition(p.x,spellDeck(p)+.052,p.z)
  blot(pools,rand(seed),alpha,red)
 }
 function upload(m){
  m.visible=m.count!==0
  if(!m.visible)return
  m.instanceMatrix.clearUpdateRanges()
  m.instanceMatrix.addUpdateRange(0,m.count*16)
  m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
  if(m.geometry.attributes.charge)m.geometry.attributes.charge.needsUpdate=true
 }
 function draw(a){
  if(!a||!a.blood){clear();return}
  const {elapsed:u,time:left,scale:s,radius:r,blood:b}=a
  const fade=ease(left/.39),open=smooth(u/.51)*fade
  for(const m of layers)m.count=0
  ceiling(a,b,open);shower(a,b,open)
  for(const q of b.shots){
   const v=u-q.impact
   if(v< -q.dur||v>.74)continue
   const w=q.size*(.52+.48*s)*fade,red=q.seed%5===0
   if(v<0){
    const f=1+v/q.dur,k=smooth(f*4)
    low.lerpVectors(q.from,q.to,f*(.49+.51*f))
    top.subVectors(q.from,q.to).normalize().multiplyScalar(q.length*k).add(low)
    spear(low,top,w*1.43)
    at.lerpVectors(low,top,.12)
    top.lerpVectors(low,q.from,.93)
    if(top.distanceToSquared(low)>at.distanceToSquared(low)){
     flick(at,top,w*4.2*k,red?ruby:ink)
     flick(at,top,w*1.41*k,red?scarlet:q.seed%3?ink:paper)
     top.addScaledVector(b.side,.22*s)
     flick(low,top,w*.41*k,q.seed%3===0?scarlet:paper)
    }
   }else{
    // On contact the shaft breaks into bristles and soaks into the deck.
    const k=ease((.34-v)/.18),depth=smooth(v/.058)
    top.subVectors(q.from,q.to).normalize().multiplyScalar(q.length*(1-.58*depth)*k).add(q.to)
    spear(q.to,top,w*k*(1.08-.14*depth))
    const f=v/.74,d=(3.1+rand(q.seed+23)*2.2)*s*smooth(v/.31)
    if(d>.01)pool(q.to,d,ease(1-f)*fade,q.seed,red?1:.18)
    if(v<.39){
     const age=v/.39,lift=sin(PI*age)
     for(let j=0;j<3;j++){
      const ang=q.seed+j*2.1,d=age*(.52+rand(q.seed+j)*2.7)*s
      at.set(q.to.x,spellDeck(q.to)+.062,q.to.z)
      top.set(q.to.x+d*sin(ang),at.y+lift*(.38+1.16*rand(q.seed-j))*s,q.to.z+d*cos(ang))
      const clearance=ease((at.distanceTo(camera.position)-3.5)/4)*ease((at.distanceTo(player.p)-.8)/1.65)
      flick(at,top,(.29+.53*rand(q.seed+j))*lift*s*clearance*fade,(q.seed+j)%6===1?scarlet:ink)
      low.lerpVectors(at,top,1.18+rand(q.seed+91+j)*.54)
      speck(low,ang,(.13+.45*rand(q.seed-j+41))*lift*s*clearance*fade,(q.seed+j)%6===1)
     }
    }
   }
  }
  // The last blade starts as one broad, wet stroke, then unravels into
  // threads of red pigment climbing the torn edges of the stroke.
  if(left<.61){
   const f=clamp(1-left/.61),rise=smooth(f*1.78),k=ease(left/.16)
   top.copy(b.center);low.lerpVectors(top,a.p,rise)
   spear(low,top,1.83*s*k)
   at.lerpVectors(low,top,.1)
   flick(at,top,4.72*s*k,ink)
   flick(at,top,1.7*s*k,scarlet)
   for(let j=0;j<22;j++){
    const off=(rand(j+66)-.5)*s
    at.copy(low).addScaledVector(b.side,off*2*k)
    top.copy(b.center).addScaledVector(b.side,off*7.53)
    top.y+=s*(rand(j+71)-.5)*5.4
    flick(at,top,(.064+rand(j+82)*.73)*s*k,j%4?ink:j%3?scarlet:paper)
   }
   const out=clamp((f-.33)/.67)
   pool(a.p,r*1.81*smooth(out),sin(PI*out)**.5,43,.93)
   for(let j=0;j<45;j++){
    const v=TAU*rand(j+51),d=smooth(out)*r*(.17+.6*rand(j+22))
    at.copy(a.p);at.y+=.042
    top.set(at.x+d*sin(v),at.y+sin(PI*out)*r*(.07+.36*rand(j+7)),at.z+d*cos(v))
    flick(at,top,(.53+1.3*rand(j+75))*s*sin(PI*out),j%3?ink:scarlet)
    low.lerpVectors(at,top,1.08+rand(j+33)*.64)
    speck(low,v,(.28+.72*rand(j+18))*s*sin(PI*out),j%3===0)
   }
  }
  for(const m of layers)upload(m)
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
