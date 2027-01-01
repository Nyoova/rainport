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
  vec3 soot=vec3(.002,.014,.024),rime=vec3(.93,1.,.96);
 `
 // Each crag is a continuous two-sided relief. Register its high ridge
 // and broken snow ledges to the same offscreen brushwork. The scroll is
 // fixed to the ice, including while it rises and tips over.
 let salt=734917
 function rand(){return (salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296}
 const spark=batch(840,true),placement=new T.Object3D()
 const river=fx.ground.brush(2900,5)
 function ridge(index){
  const W=768,H=512,cols=128,rows=8,points=[],uv=[],indices=[]
  const sheet=document.createElement('canvas');sheet.width=W;sheet.height=H
  const g=sheet.getContext('2d')
  const peaks=[
   [[.18,.44,.11],[.36,.52,.07],[.52,.99,.15],[.59,.78,.07],[.76,.47,.09]],
   [[.14,.27,.08],[.29,.82,.11],[.34,.74,.12],[.48,.46,.09],[.64,.92,.086],[.72,.58,.12],[.83,.35,.085]],
   [[.15,.31,.06],[.25,.55,.09],[.4,.89,.13],[.52,.62,.13],[.65,.45,.15],[.79,.31,.12]],
   [[.23,.56,.15],[.31,.68,.08],[.42,.49,.13],[.63,.93,.15],[.71,.66,.13],[.88,.37,.055]]
  ][index]
  const curve=new Float32Array(cols+1)
  const at=x=>{
   const a=clamp(x/W)*cols,i=Math.floor(a)
   return lerp(curve[i],curve[min(cols,i+1)],a-i)
  }
  for(let i=0;i<=cols;i++){
   const v=i/cols,u=v+.009*sin(61*v)+.006*sin(117*v+index)+.004*rand()
   let y=.066
   for(const [x,h,d] of peaks)y=max(y,h*exp(-Math.pow(abs(u-x)/d,1.26)))
   curve[i]=H*(1-min(.988,(y+.032*sin(u*63)+.028*sin(u*121)+.078*rand())*ease(min(v,1-v)*8)))
  }
  const shadow=g.createLinearGradient(0,0,0,H)
  shadow.addColorStop(0,'#f7f8ed');shadow.addColorStop(.38,'#eff3ee');shadow.addColorStop(.7,'#99b7b7');shadow.addColorStop(1,'#edf4ec')
  g.fillStyle=shadow;g.fillRect(0,0,W,H)
  function pen(x,y,len,w,slope,c,a){
   g.globalAlpha=a;g.fillStyle=c
   const dx=slope*len,dy=rand()*w
   g.beginPath();g.moveTo(x-w,y)
   g.quadraticCurveTo(x+dx*.46+w*.22,y+len*.41,x+dx,y+len)
   g.quadraticCurveTo(x+dx*.56+w,y+len*.48,x+w*.27,y+dy);g.fill()
  }
  // Dry strokes run downhill in grouped bristles. The shaded flank
  // takes dense pine soot, the opposite face is reserved paper.
  for(let pass=0;pass<3;pass++)for(let j=0;j<146;j++){
   const x=W*rand(),side=at(x+21)-at(x-17),y=at(x)
   const lit=side<0,down=clamp(side*.005,-.47,.47)+.12*sin(x*.045)
   const len=(H-y)*(.14+.87*rand()),width=5+rand()*30
   const c=pass===0?'#317375':pass===1?'#081c21':'#fffef4'
   const t=pass===2?.35:lit?.07:.35
   const dy=pass===2?-6:(lit?14+rand()*90:rand()*37)
   pen(x,y+dy,len,width,down,c,t*.77)
   for(let k=0;k<9;k++){
    const b=x+width*(rand()-.48),l=len*(.24+.76*rand())
    pen(b,max(y,at(b)-12)+dy+rand()*18,l,.6+rand()*5,down+rand()*.058,c,t*(.36+rand()))
   }
  }
  // Broken marks beneath the cornices. Cluster the stipple, preserving
  // gaps of ice and a paper-white crest at the uppermost edge.
  for(let j=0;j<86;j++){
   const x=rand()*W,h=H-at(x),y=rand()*h*.49+14
   for(let k=0;k<15;k++){
    const b=x+rand()*28,w=rand()**2*3.9
    g.globalAlpha=.45+.46*rand();g.fillStyle=k%5?'#061921':'#fffef4'
    g.beginPath();g.ellipse(b,at(b)+y+rand()*9,w,w*(1+rand()),rand()*.52,0,TAU);g.fill()
   }
  }
  g.strokeStyle='#12252a'
  for(let j=0;j<42;j++){
   const x=rand()*W
   g.lineWidth=1+rand()*5;g.globalAlpha=.26+.5*rand()
   g.beginPath()
   for(let k=0;k<10;k++)g.lineTo(x+k*4,at(x+k*4)+rand()*4+3)
   g.stroke()
  }
  g.globalAlpha=1
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  for(let i=0;i<=cols;i++){
   const x=i/cols,h=1-curve[i]/H
   for(let j=-rows;j<=rows;j++){
    const f=1-abs(j)/rows,l=j/rows
    const y=f*h-.10*(1-f)
    // Lean into the flow, and leave a deep, asymmetric slab below.
    const d=l*(.28+h*.26)*(.85+.18*sin(28*x)+.13*sin(59*x+index))+.092*sin(14*x)+.052*cos(29*x+f*5)+.065*rand()
    points.push(x*2-1+.044*h*f,y,d-.13*f*f)
    uv.push(x,y)
    const n=i*(2*rows+1)+j+rows,k=n-2*rows-1
    if(i&&j>-rows)indices.push(k-1,k,n,n,n-1,k-1)
   }
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,forceSinglePass:true,uniforms:{fibre,clock,wash,mural:{value:map}},
   vertexShader:`
    varying vec2 st;varying float relief;
    void main(){
     st=uv;relief=position.z;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:ink+`
    uniform sampler2D mural;
    varying vec2 st;varying float relief;
    void main(){
     vec3 wide=dab(st*vec2(13.,7.));
     vec3 grain=dab(st*vec2(197.,124.));
     vec3 c=texture2D(mural,st+.004*grain.xy+.004*wide.zx).rgb;
     float mist=1.-smoothstep(.08,.36,st.y+.14*wide.x+.032*grain.z);
     float dry=clamp(.7+.85*grain.g+.32*wide.r,.0,1.);
     c*=clamp(.89+relief*.27+.15*dry,.5,1.08);
     vec3 ice=dab(st*vec2(97.,7.));
     float shade=1.-smoothstep(.012,.62,c.r);
     c+=vec3(0.,.13,.21)*shade*(.5+.53*wide.z+.41*ice.x);
     c=mix(c,rime,.68*mist+.27*wash);
     float shore=smoothstep(.01,.24,st.y+.21*wide.y+.09*grain.r);
     if(shore<.025)discard;
     gl_FragColor=vec4(c,shore);
     #include <colorspace_fragment>
    }`
  })
  return new T.InstancedMesh(geo,mat,16)
 }
 const ridges=Array.from({length:4},(_,i)=>ridge(i))
 // Angular fragments streak off the tops. Their irregular facets are
 // limited to small shards so the snow fields read as one broad wash.
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial(),420)
 const tone=new T.Color()
 shards.setColorAt(0,tone);shards.instanceColor.setUsage(T.DynamicDrawUsage)
 const pond=new T.Mesh(diskGeom,new T.ShaderMaterial({
  uniforms:{fibre,clock,wash,fade:{value:1}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:ink+`
   uniform float fade;varying vec2 st;
   void main(){
    vec3 heavy=dab(st*4.),grit=dab(st*vec2(27.,112.));
    vec2 xy=st+heavy.yz*.19+grit.xy*.017;
    float d=length(xy);
    vec3 sweep=dab(xy*vec2(5.,22.)-vec2(0.,clock*1.42));
    float ink=.56*sweep.x+.35*grit.y+.84*heavy.r;
    float edge=1.-smoothstep(.51,.97,d+.12*ink);
    vec3 c=mix(soot,vec3(.10,.37,.38),smoothstep(-.52,.27,ink));
    c=mix(c,rime,smoothstep(.1,.56,ink+abs(xy.x)*.32+wash*.25));
    gl_FragColor=vec4(c,edge*fade*clamp(.78+.48*heavy.g+.30*grit.b,.1,1.));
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
 const solids=[shards,haze,...ridges]
 for(const m of solids){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;scene.add(m)
 }
 const meshes=[spark.mesh,...solids]
 const seed=windSeed
 function clear(){
  pond.visible=false
  river.begin()
  for(const m of meshes){m.visible=false;m.count=0}
 }
 clear()
 function crag(m,x,y,z,w,h,d,pitch,yaw,roll){
  if(w<.01||h<.05||m.count>=m.instanceMatrix.count)return
  placement.position.set(x,y,z);placement.scale.set(w,h,d)
  placement.rotation.set(pitch,yaw,roll,'YXZ');placement.updateMatrix()
  m.setMatrixAt(m.count++,placement.matrix)
 }
 function spire(x,y,z,width,height,pitch,yaw,roll,c=0xe7faf9){
  if(width<.002||shards.count>=420)return
  placement.position.set(x,y+height*.34,z)
  placement.scale.set(width,height*.61,width*.72)
  placement.rotation.set(pitch,yaw,roll,'YXZ');placement.updateMatrix()
  shards.setColorAt(shards.count,tone.setHex(c))
  shards.setMatrixAt(shards.count++,placement.matrix)
 }
 function mist(x,y,z,r,alpha){
  if(alpha<.005||haze.count>=108)return
  placement.matrix.makeScale(r*2.28,r*.87,alpha).setPosition(x,y,z)
  haze.setMatrixAt(haze.count++,placement.matrix)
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
 const banks=[
  // lateral, forward, half-width, height, folds, pitch, angle
  [.02,.82,.63,.58,2,.1,-.17],[-.35,.62,.54,.57,1,.18,.08],[.51,.51,.59,.88,0,.22,.49],
  [-.69,.31,.43,.73,3,.18,-.51],[.67,.18,.44,.75,1,.22,.62],
  [-.37,.27,.39,.36,2,.06,-.54],[.25,.35,.44,.41,3,.16,.25],
  [.79,-.16,.35,.39,2,.08,.65],[-.72,-.15,.42,.54,0,.09,-.56],
  [.32,-.11,.28,.22,1,.12,.43],[-.42,-.12,.34,.26,3,.2,-.24],
  [-.13,.16,.29,.27,1,.12,.01],[.55,-.34,.38,.29,2,.19,.51],[-.62,-.35,.35,.31,0,.15,-.33]
 ]
 function draw(a,dt,t){
  const {ice:b,scale:s,p,dir,elapsed:u}=a
  const {length,travel,heading:yaw}=b
  const progress=clamp(u/travel),age=max(0,u-travel)
  const span=smooth((u-travel+.06)/.72),fade=ease(a.time/.36)
  const burst=1-ease(a.time/.54),reach=a.radius*.87,front=span*reach
  const dx=dir.x,dz=dir.z,deck=spellDeck(p)
  clock.value=u;wash.value=burst;pond.visible=false
  spark.begin();river.begin()
  for(const m of solids)m.count=0
  // Lay a wet, broken river from the lifted hand along the original
  // damage corridor, letting the paper-white stream overtake its ink shadow.
  const spill=ease((1.12-u)/.57)*fade
  if(spill>0){
   const palm=player.hand
   for(let k=0;k<4;k++){
    const stream=(q,delta=0)=>{
     const f=progress*q,tw=f*7.4-u*8+k*TAU/4
     const w=sin(f*PI)*s*(.26+1.49*f)
     const offset=w*(cos(tw)+delta)
     return V(lerp(palm.x,p.x,f)+dz*offset,lerp(palm.y,deck+.19,f)+w*(1.13+.73*sin(tw)+delta),lerp(palm.z,p.z,f)-dx*offset)
    }
    river.stroke(30,q=>stream(q),.39*s*spill,k%2?0x16373a:0x265762,.95*spill)
    river.stroke(30,q=>stream(q,.15),.19*s*spill,0xf9fff8,spill,true)
   }
  }
  for(let j=0;j<54;j++){
   const q=seed[j],f=(j+.5)/54
   if(f>progress)break
   const a0=u-f*travel,side=j%2?1:-1
   const w=s*(.65+f*2.32),x=a.origin.x+f*length*dx,z=a.origin.z+f*length*dz
   const attack=smooth(a0/.125)*(1-ease((a0-.25)/.48))
   const h=(attack*(.47+2.1*q.w)+.12*q.t)*fade*s
   const d=w*(.64+q.t*.48)*side
   spire(x+dz*d,0,z-dx*d,.15*h,h,.32,yaw,-side*.48,j%3?0xefefe7:0x508383)
   if(j%4===0)mist(x,.37,z,1.21*w,.47*attack*fade)
  }
  if(front>.01){
   pond.visible=true
   pond.position.set(p.x,deck+.065,p.z);pond.rotation.z=yaw
   pond.scale.setScalar(front*2.28);pond.material.uniforms.fade.value=fade
   // Irregular banks and deep passes like a handscroll. A pulse travels
   // outward through them in time with each contact. The high, wide
   // flanks frame the centre; the foreground remains open to the caster.
   for(let i=0;i<banks.length;i++){
    const [l,f,w,h,index,pitch,ang]=banks[i],q=seed[i+780]
    const d=hypot(l,f)
    const open=smooth((span-d+.12)/.27)
    if(!open)continue
    const wave=age/.56-.89*d+.21*q.w
    const run=wave-Math.floor(wave)
    const strike=smooth(run/.22)*(1-ease((run-.31)/.68))
    const swell=.5+.5*cos(age*3.6-2.7*d+q.t)
    const speed=open*fade*(1+.22*burst)
    const level=speed*h*s*(4.44+2.96*swell+2.51*strike+2.5*burst)
    const push=reach*(.86+.14*open+.08*strike+.17*burst)
    const x=p.x+push*(dz*l+dx*f),z=p.z+push*(dz*f-dx*l)
    crag(ridges[index],x,-.03,z,reach*w*speed,level,reach*(w*.72)*speed,
     pitch*.54+.035*strike,yaw+ang,-l*(.045+.08*burst))
    for(let j=0;j<4;j++){
     const g=seed[400+4*i+j],off=reach*w*(1.8*g.w-.9)
     const breeze=s*sin(age*1.53+g.a)
     mist(x+dz*(off+breeze)-1.56*s*dx,level*(.06+.28*g.d),z-dx*(off+breeze)-1.56*s*dz,
      (.27+.72*g.v)*reach*w+.77*s,(.43+.22*strike)*speed)
    }
   }
   // Each ink tongue has a broad wet root, a torn middle, then a few
   // bristles lifted into spray. Two fronts cross the valley at different
   // heights on alternating pulses. No circles or copied wave symbols.
   for(let j=0;j<12;j++){
    const q=seed[165+j],side=j%2?1:-1
    const run=age*(.89+.07*q.t)+q.d*.35+j*.21
    const wave=run-Math.floor(run)
    const k=span*fade*smooth(wave/.14)*ease((1-wave)/.38)
    const height=s*(2.62+q.r*4.5)*(.62+.38*wave)
    const speed=smooth(wave/.93)
    const root=front*side*(.68-.19*q.t)
    const base=front*(.40-.154*Math.floor(j/2))
    function water(v,slip=0,drop=0){
     const x=root-side*s*(1.8+4.5*q.d)*(v*v*speed+.18*v)+slip*side
     const z=base+front*(.11*sin(v*5+q.a)-.31*v-.13*speed)
     const h=height*(v*1.98-v*v*(1.1+.67*speed)+.088*sin(v*5.7+q.a)*v)
     return V(p.x+x*dz+z*dx,deck+.036+h*k-drop+.23*slip,p.z+z*dz-x*dx)
    }
    const w=(.42+.52*q.v)*k*s
    river.stroke(24,v=>water(v),w,j%3?0x031a22:0x123947,.93*k)
    river.stroke(24,v=>water(v,w*.23),w*.86,j%3?0x428693:0x96c2c2,.76*k)
    river.stroke(24,v=>water(v,-w*.35,-w*.22),w*.54,0xfffdf3,k,true)
    river.stroke(24,v=>water(v,w*.76,-w*.71),w*.20,0xf4fff7,k,true)
    for(let i=0;i<19;i++){
     const g=seed[980+19*j+i],v=(age*1.48+g.t)%1
     const at=water(.57+g.r*.41,(g.w-.71)*w*2,w*(1.7*v*v-v*(.7+3.78*g.d)))
     const x=at.x-dz*v*side*g.v*4*w,z=at.z+dx*v*side*g.v*4*w
     const size=w*(.024+.132*g.r)*sin(PI*v)
     spark.put(x,at.y-deck,z,size,size*(1+g.d*2.3),size,i%4?0xfffdf8:0x0c2023,0,yaw,(1-2*v)*side)
    }
   }
   for(let i=0;i<452;i++){
    const q=seed[400+i],v=(age*(.51+.55*q.v)+q.t)%1
    const ang=q.a+.36*v,r=front*(q.r+.14*v+burst*.27)
    const k=(.016+.069*q.w)*s*fade*sin(v*PI)*(1+burst*1.88)
    const y=.19+(5*q.d+.22+burst*4)*s*4*v*(1-v)
    const x=p.x+sin(ang)*r,z=p.z+cos(ang)*r
    if(i%4===0)spire(x,y,z,k*1.57,k*6.96,v*9,ang,v*4,i%12?0xfffef4:0x326364)
    else spark.put(x,y,z,k,k*(i%2?1.42:2.57),k*.73,i%3?0xf9ffff:i%4?0x267880:0x102d32,v*7,ang,v*3)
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
  spark.end();river.end()
  if(shards.count)shards.instanceColor.needsUpdate=true
  for(const mesh of solids)if(mesh.count){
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
