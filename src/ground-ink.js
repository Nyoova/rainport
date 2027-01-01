// Painted into the scene before the paper, reflection and depth passes.
// Only the four street spells use this press. Trails in flight have their
// own palette, even when a falling meteor outlives the switch to flight.
function createGroundInk(scene) {
 const T=THREE,{PI,sin,cos,min,max,sqrt,abs}=Math, tau=2*PI
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const clamp=x=>max(0,min(x,1)),ease=x=>1-(1-clamp(x))**3
 const point=(p,b,r,y)=>V(p.x+r*cos(b),p.y+y,p.z+r*sin(b))
 const palette={
  void:  [0x0e181e,0x233431,0xd6bd84,0xfff8df],
  blood: [0x260e0e,0xa81d11,0xf03716,0xffdfa6],
  fire:  [0x0a1315,0x73211b,0xd63914,0xfff2d6],
  ice:   [0x0a1c22,0x234852,0x78b9b8,0xf5fffb]
 }
 // Separate random stream. Painting more bristles must not change the
 // heading of a meteor or the spin of an object caught by the whirlwind.
 let seed=1962
 function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c);map.anisotropy=4
  return map
 }
 // Pigment and gaps follow the brush through space, not the camera.
 // A single stamp is shared by all moving strokes, mirrored on alternate swipes.
 const streak=texture(768,128,(g,w,h)=>{
  g.strokeStyle=g.fillStyle='#fff'
  for(let i=0;i<480;i++){
   const y=rnd()*2-1,x=(rnd()*.045+.024*y*y)*w
   const end=w*(.99-(.04+.42*y*y)*rnd()**2)
   const Y=h*.5+y*h*.46, bend=3*cos(y*6)
   g.globalAlpha=.25+.62*rnd()
   g.lineWidth=.44+2.75*rnd()*(1-abs(y)**2)
   g.beginPath();g.moveTo(x,Y)
   g.bezierCurveTo(.19*w,Y+bend,.74*w,Y-bend,end,Y+bend*1.25)
   g.stroke()
  }
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<197;i++){
   const v=rnd()**1.5,y=h*(.5+(i%2?1:-1)*.48*(1-v)),bend=3*cos(y*6/h)
   g.globalAlpha=.17+rnd()*.59
   g.lineWidth=.29+2.37*rnd()
   g.beginPath();g.moveTo(w*(v*.55+.24*rnd()),y)
   g.quadraticCurveTo(.65*w,y-bend,w,y+bend);g.stroke()
  }
  for(let i=0;i<4250;i++){g.globalAlpha=.14+rnd()*.45;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,rnd()*1.2)}
 })
 // Curve samples carry a tangent rather than a world-space normal. Both
 // the street reflection and the main camera expand the same brush rail.
 function brush(capacity,order){
  const geo=new T.BufferGeometry(),attr=(name,n)=>{
   const a=new T.BufferAttribute(new Float32Array(2*n*capacity),n)
   geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
   return a
  }
  const p=attr('position',3),axis=attr('nib',4),uv=attr('uv',2),rgb=attr('dye',4)
  const indices=new Uint16Array(capacity*6),tint=new T.Color()
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
   uniforms:{grain:{value:streak},tide:{value:pulp}},vertexShader:`
    attribute vec4 nib, dye;
    varying vec2 v;
    varying vec4 pigment;
    void main(){
     v=uv; pigment=dye;
     vec4 a=modelViewMatrix*vec4(position,1.);
     vec3 t=mat3(modelViewMatrix)*nib.xyz;
     vec2 d=t.xy*(-a.z)+a.xy*t.z;
     vec2 side=vec2(-d.y,d.x)/max(.000001,length(d));
     a.xy+=side*nib.w;
     gl_Position=projectionMatrix*a;
    }`,fragmentShader:`
    uniform sampler2D grain,tide;
    varying vec2 v;
    varying vec4 pigment;
    void main(){
     vec3 pulp=texture2D(tide,v*vec2(1.77,.44)).rgb;
     float drag=texture2D(tide,v*vec2(.48,1.77)).g;
     float k=abs(v.y*2.-1.)+.82*(pulp.r-.5);
     float fiber=texture2D(grain,v+vec2(.0,.22*(pulp.r-.5))).a;
     float fade=smoothstep(.01,.13,v.x)*(1.-smoothstep(.63,.98,v.x+.12*(drag-.51)));
     float cut=smoothstep(.21,.53,mix(pulp.g,drag,.69)+.12*(pulp.b-.5)-.125*(k+v.x)+.102);
     float alpha=pigment.a*fiber*fade*(.22+.78*cut)*(1.-smoothstep(.36,1.,k));
     if(alpha<.012)discard;
     gl_FragColor=vec4(pigment.rgb*(.81+.19*fiber),alpha);
     #include <colorspace_fragment>
    }`})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=mesh.visible=false;mesh.renderOrder=order
  scene.add(mesh)
  let head=0,size=0
  const sample=Array.from({length:97},()=>V()),delta=V()
  function stroke(steps,shape,width,color,alpha,reverse=false) {
   if(alpha<.007||width<.0005||head+steps+1>capacity)return
   steps=min(96,steps)
   tint.setHex(color)
   for(let j=0;j<=steps;j++)sample[j].copy(shape(j/steps))
   for(let j=0;j<=steps;j++){
    const i=2*head++, t=j/steps,m=sample[j]
    delta.subVectors(sample[min(j+1,steps)],sample[max(0,j-1)]).normalize()
    const r=width*(.015+sqrt(max(0,sin(PI*t)))*(1.64-1.42*t))*(1+.11*sin(t*21))
    p.setXYZ(i,m.x,m.y,m.z);p.setXYZ(i+1,m.x,m.y,m.z)
    axis.setXYZW(i,delta.x,delta.y,delta.z,r);axis.setXYZW(i+1,delta.x,delta.y,delta.z,-r)
    rgb.setXYZW(i,tint.r,tint.g,tint.b,alpha)
    rgb.setXYZW(i+1,tint.r,tint.g,tint.b,alpha)
    uv.setXY(i,t,reverse?1:0);uv.setXY(i+1,t,reverse?0:1)
    if(j){
     indices[size++]=i-2;indices[size++]=i-1;indices[size++]=i
     indices[size++]=i;indices[size++]=i-1;indices[size++]=i+1
    }
   }
  }
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(index)
  function begin(){mesh.visible=false;head=size=0}
  function end(){
   if(!size)return
   geo.setDrawRange(0,size)
   for(const a of [p,axis,uv,rgb,index]){
    a.clearUpdateRanges()
    a.addUpdateRange(0,a===index?size:head*2*a.itemSize)
    a.needsUpdate=true
   }
   mesh.visible=true
  }
  return {stroke,begin,end}
 }

 // Front and back of a curved stroke have a common tip but different
 // amounts of ink. Splitting into hairs gives the trailing edge feibai.
 function wash(g,r,start,arc,width,ink,turn=0) {
  g.strokeStyle=g.fillStyle=ink
  for(let j=0;j<58;j++){
   const off=(j/57-.5)*width, rate=.8+.18*rnd()-.25*(off/width)**2*rnd()
   g.lineWidth=(.036+.07*rnd())*width
   g.globalAlpha=.18+.67*rnd()
   g.beginPath()
   for(let k=0;k<=76;k++){
    const v=k/76*rate,a=start+v*arc
    const d=r+v*turn+off*(1.18-.9*v)+width*(.05*sin(a*6)+.018*rnd())
    g.lineTo(d*cos(a),d*sin(a))
   }
   g.stroke()
  }
  g.globalAlpha=.82
  for(let j=0;j<46;j++){
   const u=.12+.89*rnd(),a=start+arc*u,d=r+turn*u+(rnd()-.5)*width*2.5
   g.beginPath();g.ellipse(d*cos(a),d*sin(a),.6+width*rnd()*.075,.9+width*rnd()*.15,a,0,tau);g.fill()
  }
  g.globalAlpha=1
 }
 function sheet(res,fn){
  const m=texture(res,res,(g,w)=>{
   g.translate(w/2,w/2);g.scale(w/1024,w/1024);fn(g)
  })
  m.colorSpace=T.SRGBColorSpace
  return m
 }
 const ink='#101d20', paper='#ffefd0',scarlet='#cf280e'
 const splash=sheet(768,g=>{
  wash(g,318,.37,3.47,172,ink,67)
  wash(g,377,3.8,2.81,104,ink,-66)
  wash(g,282,.5,1.82,13,paper,44)
  wash(g,395,3.9,1.71,28,paper,-21)
  for(let j=0;j<85;j++){
   g.rotate(2.4)
   const d=153+239*rnd(),h=7+31*rnd()
   g.fillStyle=j%9?ink:scarlet;g.globalAlpha=.45+.46*rnd()
   g.beginPath();g.moveTo(38,-h);g.quadraticCurveTo(d*.77,-h*2,d+85,0);g.lineTo(d*.61,2);g.lineTo(52,h);g.fill()
   g.beginPath();g.ellipse(d,0,h*1.36,h*.63,.2,0,tau);g.fill()
  }
  for(let i=0;i<195;i++){
   const d=184+rnd()*304, a=rnd()*tau
   g.fillStyle=i%11?ink:scarlet;g.globalAlpha=.38+.6*rnd()
   g.beginPath();g.ellipse(cos(a)*d,sin(a)*d,1+13*rnd()**3,1+9*rnd()**2,a+.44,0,tau);g.fill()
  }
 })
 const stamps={}
 for(const [kind,symbol] of Object.entries({void:'風',blood:'血',fire:'隕',ice:'冰'})){
  stamps[kind]=sheet(384,g=>{
   wash(g,342,-.22,5.12,146,ink,-51)
   wash(g,399,2.76,3.35,37,scarlet,-42)
   g.rotate(-.17)
   g.fillStyle=paper;g.textAlign='center';g.textBaseline='middle'
   g.font='bold 526px KaiTi, STKaiti, "Songti SC", serif'
   g.strokeStyle=ink;g.lineWidth=26;g.strokeText(symbol,0,21,521)
   g.fillText(symbol,0,21,521)
   g.globalCompositeOperation='destination-out'
   for(let i=0;i<960;i++)g.fillRect(625*rnd()-315,625*rnd()-315,rnd()*9,2+rnd()*10)
  })
 }
 // The street holds diluted pigment after the hit. All thirty possible
 // splashes share one quad and a single texture, including through reset.
 const stain=sheet(512,g=>{
  const pool=g.createRadialGradient(0,0,10,0,0,420)
  pool.addColorStop(0,'rgba(255,255,255,.86)');pool.addColorStop(.55,'rgba(255,255,255,.34)');pool.addColorStop(1,'rgba(255,255,255,0)')
  g.fillStyle=pool;g.fillRect(-512,-512,1024,1024)
  wash(g,245,2,4.6,90,'#fff',23)
  wash(g,344,.15,2.8,35,'#fff',-26)
  for(let j=0;j<33;j++){
   g.rotate(2.4)
   const tip=285+181*rnd(),w=9+42*rnd()**2
   g.globalAlpha=.27+.69*rnd();g.fillStyle='#fff'
   g.beginPath();g.moveTo(0,w);g.quadraticCurveTo(205,w*2,tip,0);g.quadraticCurveTo(125,w*.42,45,-w*.8);g.fill()
   for(let i=0;i<8;i++){
    const size=1+13*rnd()**3
    g.beginPath();g.ellipse(138+330*rnd(),110*rnd()-55,size*1.53,size,0,0,tau);g.fill()
   }
  }
 })
 const card=new T.PlaneGeometry(1,1)
 const dry=new T.InstancedBufferAttribute(new Float32Array(30),1)
 card.setAttribute('density',dry.setUsage(T.DynamicDrawUsage))
 const prints=new T.InstancedMesh(card,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{paper:{value:stain}},
  vertexShader:`attribute float density;
   varying vec4 tone;varying vec2 coord;
   void main(){
    coord=uv;tone=vec4(instanceColor,density);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D paper;
   varying vec4 tone;varying vec2 coord;
   void main(){
    float ink=texture2D(paper,coord).a;
    gl_FragColor=vec4(tone.rgb,ink*tone.a);
    #include <colorspace_fragment>
   }`
 }),30)
 prints.visible=prints.frustumCulled=false;prints.renderOrder=1
 prints.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(prints)
 const pose=new T.Object3D(),color=new T.Color()
 function dryMarks(list){
  prints.count=0
  for(const s of list){
   if(!s.pigment||prints.count>=30)continue
   const i=prints.count++,age=9-s.time,r=s.r*(2+.51*ease(age*2))
   pose.position.set(s.x,.027,s.z);pose.rotation.set(-PI/2,0,s.marks[0][4]*42)
   pose.scale.set(r,r,1);pose.updateMatrix()
   prints.setMatrixAt(i,pose.matrix)
   const ice=s.pigment==='ice'
   prints.setColorAt(i,color.setHex(ice?0x42909a:s.pigment==='blood'?0x78100d:s.pigment==='fire'?0x30170d:0x071219))
   dry.setX(i,(ice?.61:.74)*clamp(s.time/4.3)**2*(.68+.32*Math.exp(-age*1.6)))
  }
  prints.visible=prints.count>0
  if(prints.visible)prints.instanceMatrix.needsUpdate=prints.instanceColor.needsUpdate=dry.needsUpdate=true
 }
 // A mottled wash is made once. The first two channels carry different
 // scales of wet pigment. The third deposits flecks at the drying edge.
 const pulp=(()=>{
  const n=256,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++)data[i*4+2]=rnd()*256
  for(let k=4;k<=128;k*=2){
   const grid=Array.from({length:k*k},()=>rnd()),w=k/n
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*w|0,y=j*w|0,a=i*w-x,b=j*w-y
    const l=a*a*(3-2*a),m=b*b*(3-2*b)
    const row=v=>grid[v*k+x]*(1-l)+grid[v*k+(x+1)%k]*l
    const noise=row(y)*(1-m)+row((y+1)%k)*m
    const p=(j*n+i)*4
    data[p]+=noise*([78,62,44,32,23,16][Math.log2(k)-2])
    data[p+1]+=noise*([0,0,72,75,62,46][Math.log2(k)-2])
    data[p+3]=255
   }
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
  return tex
 })()
 function pool(capacity,order){
  const g=new T.PlaneGeometry(1,1)
  const attr=name=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
   g.setAttribute(name,a.setUsage(T.DynamicDrawUsage));return a
  }
  const stamp=attr('brushTip'),dye=attr('dye')
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pulp:{value:pulp}},
   vertexShader:`
    attribute vec4 brushTip,dye;
    varying vec4 tone;
    varying vec2 pen,st;
    void main(){
     vec4 a=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     vec2 q=position.xy*brushTip.xy;
     float c=cos(brushTip.z),s=sin(brushTip.z);
     a.xy+=mat2(c,s,-s,c)*q;
     st=uv*2.-1.;pen=st*.27+fract(brushTip.w*vec2(.31,.57));
     tone=dye;
     gl_Position=projectionMatrix*a;
    }`,
   fragmentShader:`
    uniform sampler2D pulp;
    varying vec4 tone;
    varying vec2 pen,st;
    void main(){
     vec3 p=texture2D(pulp,pen).rgb;
     float edge=length(st)+.92*(p.r-.49)+.31*(p.g-.49)+.085*(p.b-.5);
     float wet=1.-smoothstep(.39,.79,edge);
     float rim=1.-smoothstep(.01,.063,abs(edge-.68));
     float splash=smoothstep(.68,.79,p.g+.12*(p.b-.5));
     float a=tone.a*(.42+.58*smoothstep(.12,.6,p.r))*
       min(1.,wet+.43*rim+.75*splash)*(1.-smoothstep(.77,1.,length(st)));
     if(a<.008)discard;
     gl_FragColor=vec4(tone.rgb*(1.-.46*rim+.31*(p.b-.5)),a);
     #include <colorspace_fragment>
    }`})
  const m=new T.InstancedMesh(g,mat,capacity),color=new T.Color(),matrix=new T.Matrix4()
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0
  m.renderOrder=order;m.visible=m.frustumCulled=false;scene.add(m)
  function dab(p,w,h,angle,tint,opacity,key){
   if(m.count>=capacity||opacity<.009||w<.001||h<.001)return
   const i=m.count++
   m.setMatrixAt(i,matrix.makeTranslation(p.x,p.y,p.z))
   stamp.setXYZW(i,w,h,angle,key)
   color.setHex(tint);dye.setXYZW(i,color.r,color.g,color.b,opacity)
  }
  function begin(){m.visible=false;m.count=0}
  function end(){
   if(!m.count)return
   for(const a of [m.instanceMatrix,stamp,dye]){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
   }
   m.visible=true
  }
  return {begin,dab,end}
 }
 const pen=brush(7200,8),mist=pool(640,7)
 const up=V(0,1,0)
 function cast(s,mark,t,alpha,charge,snap,open,focus,range,r,floor){
  const [edge,body,light,core]=palette[s.element]
  const dir=s.dir
  const aim=s.target.clone().addScaledVector(up,.065)
  const normal=dir.clone().negate().addScaledVector(up,.25).normalize()
  const radius=(.29+.31*charge+.12*snap)*open
  const angle=.32*t+.92*snap
  const press=(center,axis,w,spin,texture,opacity)=>mark(center,axis,w,spin,texture,0xffffff,alpha*opacity)
  press(floor,up,r*1.1,angle,splash,.86)
  for(let i=0;i<23;i++){
   const b=i*2.4+1.92*t,f=(t*.8+i*.331)%1
   const p=point(s.hero,b,r*(.94-.61*f),.07+(1+.82*charge)*f*f)
   const w=(i%5?.075:.34)*r
   mist.dab(p,w,w*1.46,b,i%5?edge:body,alpha*(1-f),b*.1+i)
  }
  press(aim,up,range*1.09,-angle*.74,splash,.66)
  press(focus,normal,radius,-.12,stamps[s.element],1-snap*.96)
  for(let i=0;i<2;i++){
   const target=i?s.hand:s.tip,b=t*2.3+i*PI+1.13*snap
   const trace=(u,offset=0)=>{
    const a=b+u*4.66,h=u*(1.3+.65*charge)+.05+.18*sin(a)
    return point(s.hero,a,r*(.79+.18*sin(u*PI))+offset,h+offset).lerp(target,clamp((u-.49)/.51)**2)
   }
   pen.stroke(34,u=>trace(u),(.066+.079*charge)*open,i?body:edge,.86*alpha)
   pen.stroke(34,u=>trace(u,.052),.009+.012*charge,i?core:light,alpha,true)
   pen.stroke(36,u=>point(aim,b+u*3.12,range*(.93+.06*u),.028+u*u*.23),range*.015,i?light:body,.91*alpha)
  }
 }
 // Faceted pieces of the falling stone and sheared-off ice catch a
 // sliver of white. They spin in world space above the softer blots.
 const chip=new T.OctahedronGeometry(1),vertices=chip.attributes.position
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
  vertices.setXYZ(i,x+.33*y,y+.26*z,z-.21*x)
 }
 chip.computeVertexNormals()
 const chips=new T.InstancedMesh(chip,new T.ShaderMaterial({
  vertexShader:`
   varying vec3 dye;
   void main(){
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    float l=dot(n,vec3(.52,.77,-.36));
    dye=mix(instanceColor*(.37+.63*max(l,0.)),vec3(.96,.94,.83),smoothstep(.64,.94,l));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 dye;
   void main(){
    gl_FragColor=vec4(dye,1.);
    #include <colorspace_fragment>
   }`
 }),210)
 chips.frustumCulled=chips.visible=false;chips.count=0
 chips.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(chips)
 function scatter(o,r,seed,u,grain,ice){
  for(let i=0;i<90&&chips.count<210;i++){
   const z=grain(i*13+seed),j=grain(i+seed),b=2.4*i+seed
   const t=clamp((u+.046*j)/(.5+.48*z))
   if(t>=1)continue
   const w=r*(.008+.046*j*j)*(1-t**3),d=r*(.19+j*.49+(.64+z)*t*(ice?1.32:.79))
   pose.position.copy(point(o,b,d,r*(.16+1.21*z)*4*t*(1-t)+w))
   pose.rotation.set(6*z+t*(2+j*5),b+4*t,b+7*t*j)
   pose.scale.set(w,w*(ice?2.56:1.15),w*.73);pose.updateMatrix()
   chips.setMatrixAt(chips.count,pose.matrix)
   chips.setColorAt(chips.count++,color.setHex(ice?(i%3?0xcbdad4:0x305057):i%7?0x131718:0xa22a13))
  }
 }
 function bolt(e,u){
  const [edge,,light,core]=palette[e.kind],a=1-u
  for(const path of [e.nodes,...e.branches]){
   const n=path.length-1
   if(n<1)continue
   const w=e.width*a*(path===e.nodes?1:.43)
   const curve=(v,y=0)=>{
    const t=v*n,i=min(n-1,Math.floor(t))
    return path[i].clone().lerp(path[i+1],t-i).addScaledVector(up,y)
   }
   pen.stroke(n*2,t=>curve(t),w*3.1,edge,.79*a)
   pen.stroke(n*2,t=>curve(t,w*.61),w*1.23,core,a)
   pen.stroke(n*2,t=>curve(t,w*1.42),w*.43,light,.88*a)
  }
 }
 // Heavy hits spread a broad low splash first, then shed high, thin
 // sprays. The grass-script hooks follow each element's direction.
 function flare(e,u,mark,grain){
  const {o,r,kind,seed}=e,[edge,body,light,core]=palette[kind]
  const fire=kind==='fire',ice=kind==='ice',wind=kind==='void'
  const large=r>3.6, spread=.36+.64*ease(u*3.5),a=1-u
  if(large&&(fire||ice))scatter(o,r,seed,u,grain,ice)
  if(wind&&large){
   for(let j=0;j<11;j++){
    const v=grain(seed+j),b=j*2.4+seed+u*3
    const sweep=(t,h)=>point(o,b+3.44*t,r*(.24+.94*spread)*(.67+.64*t),.13+r*(h+.75*v*(1-t)**2)*a)
    pen.stroke(32,t=>sweep(t,0),r*(.08+.16*v)*a,edge,a)
    pen.stroke(32,t=>sweep(t,.026),r*(.021+.04*v)*a,core,a)
    const p=sweep(.55,0)
    mist.dab(p,r*.81,r*.36,b,edge,.85*a,j)
   }
  }
  if(fire&&large){
   // Two pressure fronts travel down the street. A few streaks carry
   // pigment much further than the dense, low inner cloud.
   const push=ease(6*u),v=.67+.67*push,life=a*a
   for(let j=0;j<33;j++){
    const b=seed+j*2.4,z=grain(seed+j*3.37),d=grain(seed+j*.73)
    const k=r*(.63+.78*z)*(.43+.54*v)
    const p=point(o,b,r*(.19+.8*z)*v,r*(.04+.48*d)*v*life)
    mist.dab(p,k,k*(.42+d*.71),b,j%6?edge:body,life*.8,j)
    for(let i=0;i<5;i++){
     const t=grain(j*11+i),w=r*(.016+t*t*.12)*a
     const pos=point(o,b+t*.26,r*(.39+.7*z+t*.21)*v,
      r*(.1+.62*d+.24*t)*(.48+push)*life)
     mist.dab(pos,w*(1+z),w,b,j%7?edge:light,a,j*5+i)
    }
    const trail=(q,n)=>{
     const len=r*(.79+.96*z)*(.45+.55*push)
     return point(o,b+.24*sin(q*4+j),len*(.07+q*q)+n,
      .12+r*(.24+d)*(.63+.8*push)*life*q*(1+.63*sin(q*4.6)))
    }
    pen.stroke(17,q=>trail(q,0),r*(.05+.26*z)*a,edge,a)
    if(j%3)pen.stroke(17,q=>trail(q,.37),r*.078*a,j%5?body:core,a)
   }
  }
  if(r>.68){
   mark(o.clone().addScaledVector(up,.036),up,r*(.18+1.19*spread),seed,splash,0xffffff,.92*ease(a))
   for(let j=0;j<3;j++){
    const angle=seed+2*j
    pen.stroke(22,v=>point(o,angle+v*2.31,r*(.83+.3*v)*spread,.018+r*(.055+.13*v)*a),
      (.052+.15*(1-spread))*r*a,j===0?core:j===1?edge:body,.96*a,j===0)
   }
  }
  const n=large?(wind?10:23):r>1?11:5
  for(let i=0;i<n;i++){
   const b=i*2.4+seed,z=grain(i+seed+17),v=grain(seed-i*5)
   const f=clamp(u/(.61+.39*z)),k=1-f
   if(!k)continue
   const length=r*(.66+.88*z),h=r*(.22+1.43*v)*(wind?.61:ice?.98:1)
   const curl=wind?1.52:fire?.66:ice?.012:.29
   const tip=(q,offset=0)=>{
    const d=length*(wind?.84-.74*q:.12+q*(fire?.95:ice?1.29:.54))*spread
    return point(o,b+curl*(q+f*.8)+.06*sin(q*9+i),d+offset,.04+h*(q+.28*f)*k*(.51+.53*ease(5*f))*(1+.16*sin(q*6)))
   }
   const w=r*(.034+.136*z)*k
   pen.stroke(12,v=>tip(v),w,ice&&i%3?core:i%4?edge:body,k,i%2===1)
   if(!fire||i%3===0)pen.stroke(12,v=>tip(v,w*.47),w*.49,i%3?light:body,.99*k)
   if(r>1.8&&(!fire||i%4===0))pen.stroke(12,v=>tip(v,w*.68),w*.17,core,k)
   // Suspended dry drops and pooled ink behind the brush tip.
   const size=r*(.36+.57*z)*(.65+.68*f)
   mist.dab(tip(.36),size,size*(.85+v),b,ice?core:i%4?edge:light,.92*k*k,seed+i)
   for(let m=0;m<(large?7:3);m++){
    const l=grain(seed+i*7+m),s=r*(.017+.095*l*l)*k
    const p=point(o,b+m*.073,length*(.33+.86*l)*spread,
     .035+h*(.38+.71*l)*(.37+2.44*f)*k)
    mist.dab(p,s*(1+z),s,b,m%3?edge:m?core:light,k,seed-i-m)
   }
   if(!wind&&i%2===0&&u<.26&&r>.82){
    const shock=1-u/.26
    pen.stroke(7,q=>point(o,b,r*(.08+q*1.36)*(.6+.53*spread),.07+h*q*.67),
     r*(i%4?.031:.076)*shock,core,shock)
   }
  }
 }
 return {palette,brush,pool,pulp,cast,bolt,flare,dryMarks,
  begin(){pen.begin();mist.begin();chips.visible=false;chips.count=0},
  end(){
   mist.end();pen.end()
   if(chips.count)chips.visible=chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true
  }}
}
