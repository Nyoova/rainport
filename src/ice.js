// A pressure front travels from the hand to the target, then breaks into
// parallel ridges. Both the contact tests and the render use this local frame.
const iceArt=(()=>{
 const floes=batch(1050,true),spark=batch(1300,true)
 const placement=new T.Object3D(),to=V(),from=V(),tintIce=new T.Color()
 // Tapered, broken hexagonal prisms. Separate faces, pale bevels and dark
 // embedded striae retain contrast on wet streets and against the sky.
 function quartz(){
  const p=[],c=[],geo=new T.BufferGeometry(),shade=new T.Color()
  const rings=[[0,.68,0x174aa5],[.12,.93,0x2361be],[.49,1,0x37aceb],
   [.503,.965,0x95faff],[.519,.96,0x37a8e3],[.75,.73,0x57cef5],[.79,.67,0x88f5ff],[1,.008,0xeaffff]]
  function point(i,j,l){
   const [h,r,col]=rings[j],a=i*TAU/6
   const fault=sin(2*a+.7)*.063+cos(a-.72)*.057
   p.push(r*cos(a)+h*h*.21,h+(j?fault*r:0),r*sin(a))
   shade.setHex(col).multiplyScalar(l)
   if(j>1&&i%3===1)shade.lerp(white,j===6?.85:.20)
   c.push(shade.r,shade.g,shade.b)
  }
  const white=new T.Color(0xeaffff)
  for(let i=0;i<6;i++)for(let j=0;j<rings.length-1;j++){
   const v=[.47,1.38,.75,1.07,.42,.88][i]
   point(i,j,v);point(i,j+1,v);point(i+1,j,v*.79)
   point(i+1,j,v*.79);point(i,j+1,v);point(i+1,j+1,v*1.13)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true}),480)
 }
 const crystals=quartz()
 // A low veil of mist, sized in world units. Keep the eye-level space
 // clear between the large teeth so enemies and their damage read through.
 const haze=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;varying float density;
   void main(){
    vec4 v=modelViewMatrix*instanceMatrix[3];
    v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    st=uv; density=instanceMatrix[2].z;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`varying vec2 st;varying float density;
   void main(){
    vec2 r=2.*st-1.;
    float f=max(0.,1.-dot(r,r));
    float wisps=.88+.12*sin(r.x*8.+cos(11.*r.y))*cos(r.y*9.);
    gl_FragColor=vec4(.54,.88,1.,f*f*wisps*density);
    #include <colorspace_fragment>
   }`
 }),108)
 haze.renderOrder=3
 for(const m of [crystals,haze]){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;scene.add(m)
 }
 const meshes=[floes.mesh,spark.mesh,crystals,haze]
 const seed=windSeed
 function clear(){
  for(const m of meshes){m.visible=false;m.count=0}
 }
 clear()
 function spire(x,y,z,width,height,pitch,yaw,roll,light=1){
  if(width<.005||height<.015||crystals.count>=480)return
  placement.position.set(x,y,z)
  placement.scale.set(width,height,width*.82)
  placement.rotation.set(pitch,yaw,roll,'YXZ');placement.updateMatrix()
  crystals.setMatrixAt(crystals.count,placement.matrix)
  crystals.setColorAt(crystals.count++,tintIce.setRGB(light,light,1))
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
   fx.burst('ice',p,2.8*s)
   WarAudio.element('ice',0);rattle(.29*s)
   flashLight.position.copy(up(p,1.3));flashLight.color.setHex(0x66d6ff);flashLight.intensity=95*s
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
    fx.burst('ice',up(e.p,.24),.93*e.size)
    hit(e,[10,16,22][k],false)
   }else if(pulse)hit(e,[5,7,10][k],false)
   if(e.kind!=='boss')e.stun=max(e.stun,.16)
  }
  if(!b.fracture&&a.time<.42){
   b.fracture=true
   WarAudio.element('ice',0);rattle(.29*s)
   flashLight.position.copy(up(p,2));flashLight.color.setHex(0x8be8ff);flashLight.intensity=115*s
  }
 }
 function draw(a,dt,t){
  const {ice:b,scale:s,p,dir,elapsed:u}=a
  const {length,travel,heading:yaw}=b
  const progress=clamp(u/travel),age=max(0,u-travel)
  const span=smooth((u-travel+.06)/.72),fade=ease(a.time/.36)
  const burst=1-ease(a.time/.54),front=span*a.radius*.87
  const dx=dir.x,dz=dir.z
  floes.begin();spark.begin();crystals.count=haze.count=0
  // The three streams braid around the real casting hand, dip under
  // the first impacts and split the road into two rows of leaning shards.
  const spill=ease((1.12-u)/.45)*fade
  if(spill>0){
   const palm=openWorld?up(player.hand,-spellDeck(p)):player.hand
   for(let k=0;k<3;k++){
    from.copy(palm)
    for(let j=1;j<=32;j++){
     const f=progress*j/32,tw=f*12-u*16+k*TAU/3
     const w=sin(f*PI)*s*(.21+.42*f)
     to.set(lerp(palm.x,p.x,f)+dz*w*cos(tw),lerp(palm.y,.16,f)+w*(.54+sin(tw)),lerp(palm.z,p.z,f)-dx*w*cos(tw))
     glint(from,to,(.032+f*.078)*s*spill,k===0?0xedffff:k===1?0x50daff:0x2178df)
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
   floes.put(x,.073+q.d*.023,z,w*(1+.5*q.w)*fade,.048,length/36+.1,0x357db9,0,yaw+.16*q.t)
   spire(x+dz*d,0,z-dx*d,.14+h*.09,h,.43,yaw,-side*.52)
   if(j%3===0)mist(x,.37,z,1.7*w,.47*attack*fade)
  }
  // A horseshoe of successive breakers. Rear and side teeth are high,
  // the mouth toward the caster is a low broken shoreline.
  if(front>.01){
   for(let i=0;i<192;i++){
    const q=seed[100+i],band=i%4,f=(band+.38+.61*q.d)*.25
    const angle=q.a,cs=cos(angle),sn=sin(angle)
    const r=f*a.radius*.87,x=p.x+r*(dx*cs+dz*sn),z=p.z+r*(dz*cs-dx*sn)
    const open=smooth((front-r+.36)/(.94*s))
    if(!open)continue
    const phase=age*1.72-f*.74+.067*q.t
    const wave=phase-Math.floor(phase)
    const swell=smooth(wave/.20)*(1-ease((wave-.38)/.49))
    const tide=open*fade*(1+.39*burst)
    const gate=.16+.84*ease((cs+.9)/.98)
    const reach=(.18+f*.82)*gate*(.48+q.w*.77)*s
    const h=tide*(.23*s+reach*(1.18+swell*6.5+burst*3.4))
    const w=tide*(.19*s+reach*(.27+swell*.44))
    const slope=.12+.47*q.r+.48*burst,rot=yaw+angle
    spire(x,-.09,z,w,h,slope,rot,.26*sin(q.a*4),.79+.33*q.d+burst*.64)
    if(i%3===1)spire(x+.31*s,-.03,z-.2*s,w*.45,h*.66,slope+.27,rot+.38,-.19)
    // Crack the broad square plates into short, offset panes. Their
    // combined footprint stays within the original moving front.
    const slab=(1.43+q.w*1.7)*s*tide,depth=(.66+q.r*2.55)*s*tide
    const vx=cos(rot),vz=sin(rot),level=.078+q.v*.037
    for(let j=-1;j<=1;j++){
     const offset=j*slab*.33
     const tone=j===0?0x397dbb:j===1?0x57adc9:i%5?0x4296c7:0x85cfe8
     floes.put(x+vx*offset,level+.008*j,z-vz*offset,slab*.33,.057*tide,
      depth*(j===0?1:.61+.24*q.t),tone,.012*q.v,rot+j*.088,.02)
    }
    if(i%2===0)spark.put(x+vz*depth*.49,level+.028,z+vx*depth*.49,slab*.30,.019,.025,0xacfbff,0,rot)
    if(i%3===0){
     const fog=.09+.21*swell
     mist(x,.18+s*(.41+.81*swell)*q.r,z,s*(2.44+q.r*2.65),fog*open*fade)
    }
    if(i%2===0){
     const y=h*.55
     spark.put(x,.14,z,.06*tide,.04,s*1.7,0x94faff,0,rot)
     spark.put(x+sin(rot)*slope*y,y,z+cos(rot)*slope*y,.044*s,h*.83,.044*s,0xb1faff,slope,rot,.26*sin(q.a*4))
    }
   }
   // Six branching fractures chase one another across the frost.
   for(let j=0;j<6;j++){
    const ang=yaw+j*TAU/6,ux=sin(ang),uz=cos(ang)
    from.set(p.x,.182,p.z)
    for(let i=1;i<=15;i++){
     const v=i/15,r=v*front,edge=.029*fade*(1+burst*2.7)*s
     to.set(p.x+r*ux,.172+.01*cos(v*PI),p.z+r*uz)
     glint(from,to,edge*2,0xd2ffff)
     if(i%3===0&&i<14)for(const sign of [-1,1]){
      from.set(to.x+front*.16*sin(ang+sign*.98),.19,to.z+front*.16*cos(ang+sign*.98))
      glint(to,from,edge*1.29,0x7bffff)
     }
     from.copy(to)
    }
   }
   for(let i=0;i<625;i++){
    const q=seed[400+i],v=(age*(.51+.55*q.v)+q.t)%1
    const ang=q.a+.36*v,r=front*(q.r+.14*v+burst*.27)
    const k=(.018+.073*q.w)*s*fade*sin(v*PI)*(1+burst*1.88)
    const y=.19+(4*q.d+.22+burst*4)*s*4*v*(1-v)
    const x=p.x+sin(ang)*r,z=p.z+cos(ang)*r
    if(i%5===0)spire(x,y,z,k*1.24,k*5.45,v*9,ang,v*4,.84+.53*q.r)
    else{
     const flash=sin(v*24+ang)>.87
     spark.put(x,y,z,k,k*(i%2?1.52:4.12),k*.73,flash?0xffffff:i%3?0xaffaff:0x49bcff,v*7,ang,v*3)
    }
   }
  }
  // A hinged cage at each affected enemy reads as a freeze, not a stun.
  for(const e of b.touched){
   if(e.dead||!e.stun)continue
   for(let j=0;j<5;j++){
    const w=e.size*fade,ang=TAU*j/5+e.phase
    spire(e.p.x+.52*w*sin(ang),e.p.y-spellDeck(p),e.p.z+.52*w*cos(ang),.26*w,
     (1.1+.32*(j%3))*w,.12+.71*burst,ang,.06,1.32)
   }
  }
  floes.end();spark.end()
  for(const mesh of [crystals,haze])if(mesh.count){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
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
   fx.burst('ice',up(e.p,.38),1.24*e.size)
   n++
  }
  fx.burst('ice',p,5.8*s)
  if(!spellDeck(p)){rainWake.plume(p,3.7*s,1.57*s,490);crack(p,6.6*s,'ice')}
  WarAudio.element('ice',0);boom(s,p,'ice')
  flashLight.color.setHex(0x70dcff)
  slow=max(slow,.21);halt=max(halt,.048);slam=1
  if(n>1)message('碎冰  × '+n,1.2)
  clear()
 }
 return {init,step,draw,finish,clear}
})()
