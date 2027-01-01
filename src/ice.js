// A pressure front travels from the hand to the target, then breaks into
// parallel ridges. Both the contact tests and the render use this local frame.
const iceArt=(()=>{
 // A single seeded pigment sheet feeds the ridges, broken foam lines,
 // running water and mist. No canvas painting or random sampling per frame.
 function pigment(){
  const texels=new Uint8Array(128*128*4)
  let salt=61538
  for(let i=0;i<texels.length;i++)texels[i]=(salt=Math.imul(salt,1664525)+1013904223>>>0)>>>24
  const map=new T.DataTexture(texels,128,128)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return {value:map}
 }
 const fibre=pigment(),clock={value:0},wash={value:0}
 const ink=`
  uniform sampler2D fibre;uniform float clock,wash;
  vec3 dab(vec2 p){return texture2D(fibre,p*(1./128.)).rgb-.5;}
  vec3 azurite=vec3(.006,.33,.406),soot=vec3(.002,.014,.024),rime=vec3(.93,1.,.96);
 `
 const spark=batch(900,true),placement=new T.Object3D(),to=V(),from=V()
 // The four ragged shelves are wider below the waterline. Their facets
 // carry a pale leading edge and narrow, lengthwise strokes of broken ink.
 function quartz(){
  const pos=[],st=[],side=[],geo=new T.BufferGeometry()
  const rings=[[0,1.07],[.26,.80],[.32,.84],[.53,.55],[.59,.63],[.76,.34],[.81,.38],[1,0]]
  function point(i,j,edge,tone){
   const [h,r]=rings[j],a=i*TAU/7
   const ledge=(.079*sin(2*a+.45)+.044*cos(3*a-.72))*(j?1-h:0)
   const w=r*(.91+.15*cos(a*3+.43))
   pos.push(w*cos(a)+h*h*.12,h+ledge,w*sin(a)+h*h*.37)
   st.push(edge,h+ledge)
   side.push(tone)
  }
  for(let i=0;i<7;i++)for(let j=0;j<rings.length-1;j++){
   const tone=[.15,.63,.28,.11,.89,.54,.77][i]
   point(i,j,0,tone);point(i,j+1,0,tone);point(i+1,j,1,tone)
   point(i+1,j,1,tone);point(i,j+1,0,tone);point(i+1,j+1,1,tone)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  geo.setAttribute('tone',new T.Float32BufferAttribute(side,1))
  return new T.InstancedMesh(geo,new T.ShaderMaterial({
   uniforms:{fibre,wash},vertexShader:`
    attribute float tone;
    varying vec2 st;varying float plane,salt;
    void main(){
     st=uv;plane=tone;salt=fract(dot(instanceMatrix[3].xz,vec2(.079,.307)));
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:ink+`
    varying vec2 st;varying float plane,salt;
    void main(){
     vec2 p=st+vec2(salt*42.,salt*87.);
     float h=st.y,x=st.x;
     vec3 flood=dab(p*vec2(3.,9.));
     vec3 fibreMark=dab(p*vec2(36.,7.)+flood.xx*.9);
     vec3 scrape=dab(p*vec2(9.,62.));
     float cliff=plane+.21*flood.r+.36*fibreMark.y;
     float white=h+.39*(plane-.54)+.22*flood.x+.19*fibreMark.g+.08*scrape.r;
     float edge=1.-smoothstep(.0,.15,x+.08*scrape.b);
     vec3 blue=mix(soot,azurite,smoothstep(.01,.84,cliff+.20*h));
     blue=mix(blue,soot,.86*edge);
     blue=mix(blue,vec3(.061,.54,.64),.83*smoothstep(.37,.42,white));
     // Split tip and skip over grain in the dry stroke.
     float skip=smoothstep(.86,.98,x+.13*flood.b+.11*scrape.y);
     float frost=smoothstep(.637,.676,white+.17*skip+.32*wash);
     vec3 c=mix(blue,rime,max(skip*.71,frost)*(.93+.13*scrape.r));
     c=mix(c,rime,smoothstep(.79,.92,h));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`
  }),480)
 }
 const crystals=quartz()
 // Raised breaking waves curl back over themselves. Their silhouette
 // follows two hand-drawn curves, fluted across the breaker in depth.
 function breaker(){
  const pos=[],st=[],idx=[],geo=new T.BufferGeometry()
  const xy=(x,y)=>new T.Vector2(x,y)
  const face=new T.CubicBezierCurve(xy(-1.14,0),xy(-.33,.07),xy(-.58,1),xy(.16,.97))
  const lip=new T.CubicBezierCurve(xy(.16,.97),xy(.72,1.02),xy(.66,.32),xy(.31,.57))
  const pt=xy(),dir=xy()
  for(let i=0;i<=36;i++){
   const f=i/36,line=i<22?face:lip,t=i<22?i/22:(i-22)/14
   line.getPoint(t,pt);line.getTangent(t,dir)
   const w=.33*(1-.95*f)+.044*sin(PI*f)
   for(let j=0;j<=4;j++){
    const edge=j/4,k=2*edge-1,n=i*5+j
    pos.push(pt.x-k*w*dir.y,pt.y+k*w*dir.x,(.21*k+.14*(1-k*k))*(1.24-f))
    st.push(f,edge)
    if(i&&j)idx.push(n-6,n-1,n,n,n-5,n-6)
   }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));geo.setIndex(idx)
  const mat=new T.ShaderMaterial({
   uniforms:{fibre,clock,wash},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 st;varying float salt;
    void main(){
     st=uv;salt=fract(dot(instanceMatrix[3].xz,vec2(.113,.037)));
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:ink+`
    varying vec2 st;varying float salt;
    void main(){
     float f=st.x,y=st.y;
     vec2 p=vec2(f-clock*.37+salt,y);
     vec3 wide=dab(p*vec2(10.,6.)), dry=dab(p*vec2(49.,38.));
     float edge=y+.035*wide.x+.027*dry.r+.016*sin(31.*f+clock*7.);
     float foam=smoothstep(.74,.84,edge+.42*f+.24*wash);
     float line=.5+.5*cos(edge*22.+f*5.);
     float opacity=smoothstep(.0,.12,edge)*(1.-smoothstep(.82,.98,edge));
     opacity*=smoothstep(.0,.14,f)*(1.-smoothstep(.86,1.,f+dry.y*.20));
     vec3 c=mix(soot,azurite,.48+.59*wide.g);
     c=mix(c,rime,max(foam,.76*smoothstep(.69,.94,line)));
     gl_FragColor=vec4(c,opacity*(.82+.30*dry.g));
     #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  const m=new T.InstancedMesh(geo,mat,48)
  m.renderOrder=4
  return m
 }
 const foam=breaker()
 // A pool of layered, uneven sweeps replaces rectangular ground plates.
 // Its wave front is tied to the exact advancing contact radius.
 const pond=new T.Mesh(diskGeom,new T.ShaderMaterial({
  uniforms:{fibre,clock,wash,fade:{value:1}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:ink+`
   uniform float fade;varying vec2 st;
   void main(){
    vec3 tide=dab(st*5.7),dry=dab(st*85.);
    float r=length(st)+.047*tide.x+.02*dry.y;
    float edge=1.-smoothstep(.81,.95,r);
    float phase=29.*r-9.7*clock+1.4*tide.r;
    float rings=.5+.5*cos(phase);
    float trace=smoothstep(.76,.96,rings+.19*dry.r);
    vec3 water=mix(soot,azurite,.55+.44*tide.y-.28*r);
    water=mix(water,rime,.76*trace*(.64+.56*tide.z));
    gl_FragColor=vec4(water,edge*fade*(.72+.22*trace+.36*dry.g));
    #include <colorspace_fragment>
   }`
 }))
 pond.rotation.x=-PI/2;pond.renderOrder=1
 scene.add(pond)
 // A low veil of mist, sized in world units. Keep the eye-level space
 // clear between the large teeth so enemies and their damage read through.
 const haze=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  uniforms:{fibre,clock},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;varying float density;
   void main(){
    vec4 v=modelViewMatrix*instanceMatrix[3];
    v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    st=uv; density=instanceMatrix[2].z;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:ink+`varying vec2 st;varying float density;
   void main(){
    vec2 r=2.*st-1.;
    float f=max(0.,1.-dot(r,r));
    float wisps=.79+.63*dab(st*vec2(4.,9.)+vec2(clock,0.)).x+.31*dab(st*24.).y;
    gl_FragColor=vec4(rime,f*f*wisps*density);
    #include <colorspace_fragment>
   }`
 }),108)
 haze.renderOrder=3
 for(const m of [crystals,haze,foam]){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;scene.add(m)
 }
 const meshes=[spark.mesh,crystals,haze,foam]
 const seed=windSeed
 function clear(){
  pond.visible=false
  for(const m of meshes){m.visible=false;m.count=0}
 }
 clear()
 function spire(x,y,z,width,height,pitch,yaw,roll){
  if(width<.005||height<.015||crystals.count>=480)return
  placement.position.set(x,y,z)
  placement.scale.set(width,height,width*.82)
  placement.rotation.set(pitch,yaw,roll,'YXZ');placement.updateMatrix()
  crystals.setMatrixAt(crystals.count++,placement.matrix)
 }
 function curl(x,z,w,h,yaw,dir){
  if(h<.08||foam.count>=48)return
  placement.position.set(x,.05,z)
  placement.scale.set(-dir*w,h,w*.88)
  placement.rotation.set(.04,yaw,0,'YXZ');placement.updateMatrix()
  foam.setMatrixAt(foam.count++,placement.matrix)
 }
 function mist(x,y,z,r,alpha){
  if(alpha<.005||haze.count>=108)return
  placement.matrix.makeScale(r*1.6,r,alpha).setPosition(x,y,z)
  haze.setMatrixAt(haze.count++,placement.matrix)
 }
 function glint(p,q,w,color){
  const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,len=hypot(x,y,z)
  if(len<.0001)return
  spark.put(p.x+x*.5,p.y+y*.5,p.z+z*.5,len+.009,w,w,color,0,-Math.atan2(z,x),Math.asin(clamp(y/len,-1,1)))
 }
 function init(a){
  clear()
  // The wave is modelled on a local y=0 plane. Only the casting hand
  // and the victims arrive in world coordinates.
  for(const m of meshes)m.position.y=spellDeck(a.p)
  const d=flat(a.p,a.origin)
  a.ice={length:d,heading:Math.atan2(a.dir.x,a.dir.z),travel:clamp(d/48,.18,.56),
   pulse:0,touched:new Set(),impact:false,fracture:false}
  a.tick=a.ice.travel+.27
 }
 function reaches(a,p,pad=0){
  const {length,travel}=a.ice
  const x=p.x-a.origin.x,z=p.z-a.origin.z,along=x*a.dir.x+z*a.dir.z
  const side=abs(x*a.dir.z-z*a.dir.x)
  const crest=clamp(a.elapsed/travel)*length
  if(along>0&&along<crest+pad&&side<(.65+2.32*clamp(along/max(1,length)))*a.scale+pad)return true
  const r=smooth((a.elapsed-travel+.06)/.72)
  return r>0&&flat(p,a.p)<=a.radius*.87*r+pad
 }
 function step(a,dt){
  const {ice:b,p,scale:s,level:k}=a
  if(!b.impact&&a.elapsed>=b.travel){
   b.impact=true
   if(!spellDeck(p)){rainWake.plume(p,2.9*s,1.42,300,a.dir);crack(p,4*s,'ice')}
   fx.ground.burst('ice',p,2.8*s)
   WarAudio.element('ice',0);rattle(.29*s)
   flashLight.position.copy(up(p,1.3));flashLight.color.setHex(0x87dada);flashLight.intensity=95*s
  }
  if(!spellDeck(p))for(const o of props){
   if(o.hp<=0||o.carried||o.kind==='car'&&k===0||!reaches(a,o,.33))continue
   smash(o,a.origin)
  }
  a.tick-=dt
  const pulse=a.tick<=0&&a.time>.46
  if(pulse){
   a.tick+=.56
   b.pulse++
   if(b.pulse%2){
    WarAudio.element('ice',0,true)
    if(!spellDeck(p))rainWake.plume(p,1.5*s,.81,80,a.dir)
    rattle(.11*s)
   }
  }
  for(const e of foes){
   if(e.dead||e.carried||!reaches(a,e.p,.42*e.size)||!castTier(p,e.p))continue
   if(!b.touched.has(e)){
    b.touched.add(e);a.held.push(e)
    e.warn=0;e.cd=max(.8,e.cd)
    e.stun=max(e.stun,e.kind==='boss'?.63:1.15)
    fx.ground.burst('ice',up(e.p,.24),.93*e.size)
    hit(e,[10,16,22][k],false)
   }else if(pulse)hit(e,[5,7,10][k],false)
   if(e.kind!=='boss')e.stun=max(e.stun,.16)
  }
  if(!b.fracture&&a.time<.42){
   b.fracture=true
   WarAudio.element('ice',0);rattle(.29*s)
   flashLight.position.copy(up(p,2));flashLight.color.setHex(0xbcefe8);flashLight.intensity=115*s
  }
 }
 function draw(a,dt,t){
  const {ice:b,scale:s,p,dir,elapsed:u}=a
  const {length,travel,heading:yaw}=b
  const progress=clamp(u/travel),age=max(0,u-travel)
  const span=smooth((u-travel+.06)/.72),fade=ease(a.time/.36)
  const burst=1-ease(a.time/.54),front=span*a.radius*.87
  const dx=dir.x,dz=dir.z
  clock.value=u;wash.value=burst;pond.visible=false
  spark.begin();crystals.count=haze.count=foam.count=0
  // From the hand, three tapered strokes rush down the lane. A pair
  // of broken white brush lines climbs the crest on either side.
  const spill=ease((1.12-u)/.45)*fade
  if(spill>0){
   const palm=openWorld?up(player.hand,-spellDeck(p)):player.hand
   for(let k=0;k<3;k++){
    from.copy(palm)
    for(let j=1;j<=35;j++){
     const f=progress*j/35,tw=f*9-u*11+k*TAU/3
     const w=sin(f*PI)*s*(.32+1.08*f)
     to.set(lerp(palm.x,p.x,f)+dz*w*cos(tw),lerp(palm.y,.16,f)+w*(.84+sin(tw)),lerp(palm.z,p.z,f)-dx*w*cos(tw))
     glint(from,to,(.028+.22*sin(j*PI/36))*s*spill,k===0?0xf2ffff:k===1?0x279ea7:0x0b3742)
     from.copy(to)
    }
   }
  }
  for(let j=0;j<56;j++){
   const q=seed[j],f=(j+.5)/56
   if(f>progress)break
   const a0=u-f*travel,side=j%2?1:-1
   const w=s*(.65+f*2.32),x=a.origin.x+f*length*dx,z=a.origin.z+f*length*dz
   const attack=smooth(a0/.125)*(1-ease((a0-.25)/.48))
   const h=(attack*(.7+2.7*q.w)+.14*q.t)*fade*s
   const d=w*(.64+q.t*.48)*side
   spire(x+dz*d,0,z-dx*d,.14+h*.19,h,.32,yaw,-side*.48)
   if(j%4===0)mist(x,.37,z,1.7*w,.36*attack*fade)
   if(j%9<2)curl(x+dz*d,z-dx*d,h*.87,h*.84,yaw+.13*q.d,side)
  }
  if(front>.01){
   pond.visible=true
   pond.position.set(p.x,spellDeck(p)+.07,p.z)
   pond.scale.setScalar(front*2.16)
   pond.material.uniforms.fade.value=fade
   // Three banks of mountains rise successively with the pressure front.
   // The caster-facing mouth stays low. The backs carry frozen breakers.
   for(let i=0;i<132;i++){
    const q=seed[100+i],band=i%3,f=(band+.31+.68*q.d)/3
    const angle=q.a,cs=cos(angle),sn=sin(angle)
    const r=f*a.radius*.87,x=p.x+r*(dx*cs+dz*sn),z=p.z+r*(dz*cs-dx*sn)
    const open=smooth((front-r+.36)/(.94*s))
    if(!open)continue
    const phase=age*1.72-f*.74+.067*q.t
    const wave=phase-Math.floor(phase)
    const swell=smooth(wave/.20)*(1-ease((wave-.38)/.49))
    const tide=open*fade*(1+.39*burst)
    const gate=.011+.989*ease((cs+.88)/.99)
    const reach=(.18+f*.82)*gate*(.48+q.w*.77)*s
    const h=tide*(.08*s+reach*(1.44+swell*6.4+burst*3.4))
    const w=tide*(.20*s+reach*(.67+swell*.73))
    const slope=.06+.19*q.r+.44*burst,rot=yaw+angle
    spire(x,-.09,z,w,h,slope,rot,.19*sin(q.a*4))
    if(i%3!==0)spire(x+.37*w,-.03,z-.48*w,w*.75,h*.61,slope+.19,rot+.38,-.28)
    if(i%2===0)mist(x,.24+s*(.45+.81*swell)*q.r,z,s*(2.44+q.r*2.65),(.15+.24*swell)*open*fade)
   }
   // Overturning crests nearest the camera face inward. Separated pairs
   // break at different instants, letting the pale splashes silhouette.
   for(let j=0;j<10;j++){
    const q=seed[280+j],side=j%2?1:-1
    const ang=yaw+side*(.72+.30*Math.floor(j/2)+.12*q.d),r=front*(.54+.24*q.w)
    const x=p.x+sin(ang)*r,z=p.z+cos(ang)*r
    const wave=age*1.72+q.v*.37-.72*q.w
    const peak=.51+.49*(.5-.5*cos(TAU*wave))
    const h=fade*span*s*(2.55+q.r*2.95)*peak
    const tilt=yaw+side*(q.d-.5)*.83
    curl(x,z,h*1.17,h,tilt,side)
    curl(x+cos(tilt)*side*h*.44,z-sin(tilt)*side*h*.44,h*.64,h*.55,tilt-.08*side,side)
    for(let i=0;i<8;i++){
     const grain=seed[1410+8*j+i],v=(age*1.13+grain.r)%1
     const offset=-side*h*(.25+grain.w*v*1.23)
     const lx=x+cos(tilt)*offset,lz=z-sin(tilt)*offset
     const y=h*(.99+.44*grain.d*4*v*(1-v)-.87*v*v),k=h*.033*(1-v)
     spark.put(lx,y,lz,k,k*1.8,k,0xffffff,0,tilt,side*(1.58-v*1.4))
    }
   }
   // Splitting rime picks out broken veins along six branches.
   for(let j=0;j<6;j++){
    const ang=yaw+j*TAU/6,ux=sin(ang),uz=cos(ang)
    from.set(p.x,.114,p.z)
    for(let i=1;i<=15;i++){
     const v=i/15,r=v*front,edge=.026*fade*(1+burst*2.7)*s
     const kink=(seed[1050+15*j+i].r-.5)*front*.056
     to.set(p.x+r*ux+kink*uz,.117,p.z+r*uz-kink*ux)
     glint(from,to,edge*(2.5-v),0xe8fefa)
     if(i%3===0&&i<14)for(const sign of [-1,1]){
      from.set(to.x+front*.16*sin(ang+sign*.98),.12,to.z+front*.16*cos(ang+sign*.98))
      glint(to,from,edge*1.26,0x93cfca)
     }
     from.copy(to)
    }
   }
   for(let i=0;i<560;i++){
    const q=seed[400+i],v=(age*(.51+.55*q.v)+q.t)%1
    const ang=q.a+.36*v,r=front*(q.r+.14*v+burst*.27)
    const k=(.016+.077*q.w)*s*fade*sin(v*PI)*(1+burst*1.88)
    const y=.19+(4*q.d+.22+burst*4)*s*4*v*(1-v)
    const x=p.x+sin(ang)*r,z=p.z+cos(ang)*r
    if(i%5===0)spire(x,y,z,k*1.24,k*5.45,v*9,ang,v*4)
    else spark.put(x,y,z,k,k*(i%2?1.42:3.57),k*.73,i%3?0xf9ffff:i%4?0x267880:0x102d32,v*7,ang,v*3)
   }
  }
  // A hinged cage at each affected enemy reads as a freeze, not a stun.
  for(const e of b.touched){
   if(e.dead||!e.stun)continue
   for(let j=0;j<5;j++){
    const w=e.size*fade,ang=TAU*j/5+e.phase
    spire(e.p.x+.52*w*sin(ang),e.p.y-spellDeck(p),e.p.z+.52*w*cos(ang),.26*w,
     (1.1+.32*(j%3))*w,.12+.71*burst,ang,.06)
   }
  }
  spark.end()
  for(const mesh of [crystals,haze,foam])if(mesh.count){
   const matrix=mesh.instanceMatrix
   matrix.clearUpdateRanges();matrix.addUpdateRange(0,mesh.count*16);matrix.needsUpdate=true
  }
  for(const m of meshes)m.visible=m.count>0
 }
 function finish(a){
  const {p,scale:s}=a
  let n=0
  for(const e of foes)if(!e.dead&&(a.ice.touched.has(e)||flat(e.p,p)<a.radius)&&castTier(p,e.p)){
   e.force.copy(e.p).sub(p).setY(0).normalize().multiplyScalar(e.kind==='boss'?1:6)
   e.warn=0;e.stun=.54
   hit(e,[32,79,136][a.level],true)
   fx.ground.burst('ice',up(e.p,.38),1.24*e.size)
   n++
  }
  fx.ground.burst('ice',p,5.8*s)
  if(!spellDeck(p)){rainWake.plume(p,3.7*s,1.57*s,490);crack(p,6.6*s,'ice')}
  WarAudio.element('ice',0);boom(s,p,'ice')
  flashLight.color.setHex(0x88dede)
  slow=max(slow,.21);halt=max(halt,.048);slam=1
  if(n>1)message('碎冰  × '+n,1.2)
  clear()
 }
 return {init,step,draw,finish,clear}
})()
