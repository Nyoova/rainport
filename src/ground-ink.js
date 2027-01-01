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
  fire:  [0x261813,0xaf3712,0xffae39,0xfff3bd],
  ice:   [0x10252f,0x106582,0x68e3ef,0xf5fffb]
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
   uniforms:{grain:{value:streak}},vertexShader:`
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
    uniform sampler2D grain;
    varying vec2 v;
    varying vec4 pigment;
    void main(){
     float fiber=texture2D(grain,v).a;
     float k=abs(v.y*2.-1.);
     float fade=smoothstep(.01,.13,v.x)*(1.-smoothstep(.69,.98,v.x));
     float alpha=pigment.a*fiber*fade*(1.-smoothstep(.68,1.,k));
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
 const ink='#101d20', paper='#ffefd0',gilt='#ffcf71',scarlet='#cf280e'
 const border=sheet(1024,g=>{
  wash(g,455,-.36,5.7,52,ink,-21)
  wash(g,425,2.61,4,21,ink,31)
  wash(g,482,2,4.4,19,scarlet,-11)
  wash(g,432,5.7,5.9,9,paper,-24)
  for(let j=0;j<8;j++){
   g.save();g.rotate(j*PI/4)
   g.strokeStyle=gilt;g.lineWidth=7
   g.beginPath();g.arc(0,0,391,-.1,.45);g.stroke()
   for(let i=0;i<3;i++){
    const gap=(([7,3,5,1,0,4,2,6][j]>>i)&1)?0:11
    const y=-371+i*25
    for(const sign of [-1,1]){
     g.fillStyle=ink
     g.fillRect((gap-3)*sign,y-4,sign*(94-gap),22)
     g.fillStyle=j%2?paper:gilt;g.fillRect(gap*sign,y,sign*(89-gap),13)
    }
   }
   g.rotate(PI/8)
   g.fillStyle=scarlet;g.beginPath()
   g.moveTo(0,-406);g.lineTo(15,-345);g.lineTo(0,-302);g.lineTo(-15,-345);g.fill()
   g.restore()
  }
  wash(g,283,1,6.2,15,gilt)
  wash(g,282,4,2.7,13,ink,-15)
 })
 const splash=sheet(768,g=>{
  wash(g,355,.37,5.64,131,ink,-21)
  wash(g,315,4,3.7,80,ink,40)
  wash(g,288,.5,5.15,18,paper,39)
  wash(g,366,3.9,4.18,24,paper,-21)
  for(let i=0;i<195;i++){
   const d=184+rnd()*304, a=rnd()*tau
   g.fillStyle=i%11?ink:scarlet;g.globalAlpha=.38+.6*rnd()
   g.beginPath();g.ellipse(cos(a)*d,sin(a)*d,1+13*rnd()**3,1+9*rnd()**2,a+.44,0,tau);g.fill()
  }
 })
 const wheel=sheet(512,g=>{
  for(let j=0;j<2;j++){
   const c=j?paper:ink
   g.fillStyle=c
   g.beginPath();g.moveTo(0,-426)
   g.arc(0,0,426,-PI/2,PI/2)
   g.arc(0,213,213,PI/2,-PI/2)
   g.arc(0,-213,213,PI/2,-PI/2,true)
   g.fill()
   g.fillStyle=j?ink:scarlet
   g.beginPath();g.arc(0,211,52,0,tau);g.fill()
   g.rotate(PI)
  }
  wash(g,419,0,5.7,85,ink,-22)
  wash(g,461,3,4.5,38,gilt,-6)
 })
 const stamps={}
 for(const [kind,symbol] of Object.entries({void:'風',blood:'血',fire:'隕',ice:'冰'})){
  stamps[kind]=sheet(384,g=>{
   wash(g,407,-.22,5.71,112,ink,-9)
   wash(g,412,3.54,4.09,32,gilt,13)
   g.rotate(-.08)
   g.fillStyle=scarlet;g.fillRect(-283,-282,566,564)
   g.strokeStyle=paper;g.lineWidth=14;g.strokeRect(-260,-259,520,518)
   g.fillStyle=paper;g.textAlign='center';g.textBaseline='middle'
   g.font='bold 455px KaiTi, STKaiti, "Songti SC", serif'
   g.fillText(symbol,0,21,455)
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
 const pen=brush(4300,8)
 const up=V(0,1,0)
 function cast(s,mark,t,alpha,charge,snap,open,focus,range,r,floor){
  const [edge,body,light,core]=palette[s.element]
  const dir=s.dir
  const aim=s.target.clone().addScaledVector(up,.065)
  const normal=dir.clone().negate().addScaledVector(up,.25).normalize()
  const radius=(.29+.31*charge+.12*snap)*open
  const angle=.32*t+.92*snap
  const press=(center,axis,w,spin,texture,opacity)=>mark(center,axis,w,spin,texture,0xffffff,alpha*opacity)
  press(floor,up,r*1.02,angle,border,.92)
  press(floor,up,r*.54,-angle*1.6,wheel,.78)
  press(aim,up,range*1.09,-angle*.74,splash,.66)
  press(focus,normal,radius,-.12,stamps[s.element],1-snap*.96)
  for(let i=0;i<2;i++){
   const target=i?s.hand:s.tip,b=t*2.3+i*PI+1.13*snap
   const trace=(u,offset=0)=>{
    const a=b+u*4.66,h=u*(1.3+.65*charge)+.05+.18*sin(a)
    return point(s.hero,a,r*(.79+.18*sin(u*PI))+offset,h+offset).lerp(target,clamp((u-.49)/.51)**2)
   }
   pen.stroke(34,u=>trace(u),(.049+.053*charge)*open,i?body:edge,.86*alpha)
   pen.stroke(34,u=>trace(u,.052),.009+.012*charge,i?core:light,alpha,true)
   pen.stroke(36,u=>point(aim,b+u*3.12,range*(.93+.06*u),.028+u*u*.23),range*.015,i?light:body,.91*alpha)
  }
 }
 function flare(e,u,mark,grain,speck){
  const {o,r,kind,seed}=e,[edge,body,light,core]=palette[kind]
  const fire=kind==='fire',ice=kind==='ice',wind=kind==='void'
  const large=r>3.6, spread=ease(u*3.3),a=1-u
  // The impact must have volume on the very first hit-stop frame.
  if(fire&&large){
   const k=(1-u)**1.6,expansion=.32+ease(u*3.6)
   for(let j=0;j<14;j++){
    const b=j*2.4+seed,h=(.55+.96*grain(j+seed))*r
    const curl=(t,offset=0)=>{
     const y=k*h*(.5+.5*spread)*(t+.34*sin(PI*t))
     return point(o,b+(.4+.51*sin(j))*t*t,r*expansion*(.24+.67*t*t)+offset,y+.1)
    }
    const w=(.16+.13*grain(j*19))*r*k
    pen.stroke(14,t=>curl(t),w,edge,k)
    pen.stroke(14,t=>curl(t,w*.46),w*.75,j%4?body:light,k)
    pen.stroke(14,t=>curl(t,w*.74),w*.34,j%2?light:core,k)
   }
  }
  if(r>.76){
   mark(o.clone().addScaledVector(up,.035),up,r*(.34+.97*spread),seed+.78*spread,splash,0xffffff,.88*ease(a))
   // Low brush wipes expand sideways first. The higher tips follow the
   // shock so the front ring stays visible as the spires fall.
   for(let j=0;j<3;j++){
    const angle=seed+tau*j/3-.56*spread
    pen.stroke(22,v=>point(o,angle+v*2.66,r*(.85+.2*v)*spread,.018+r*(.035+.085*v)*a),
      .092*r*a*(.22+.78*spread),j===0?core:j===1?body:light,.96*a,j===0)
   }
  }
  const n=large?17:r>1?10:4
  for(let i=0;i<n;i++){
   const b=i*2.4+seed,z=grain(i+seed+17),v=grain(seed-i*5)
   const f=clamp((u-.073*v)/(.71+.26*z)),k=ease(f*5+.18*(1-u))*(1-f)
   if(!k)continue
   const length=r*(.69+.62*z),h=r*(.47+.87*v)*(wind?.78:1)
   const curl=wind?1.82:fire?.28:.09
   const tip=(s,offset=0)=>{
    const q=s*(.84+.16*v)
    const d=length*(wind?.84-.76*q:.23+.63*q*q)*spread
    return point(o,b+curl*(q+f*.8),d+offset,.04+h*(q+.24*f)*k)
   }
   const w=r*(.055+.12*z)*k
   pen.stroke(10,v=>tip(v),w,ice&&i%2?body:edge,.94*k,i%2===1)
   pen.stroke(10,v=>tip(v,w*.39),w*.53,i%3?light:body,.99*k)
   if(r>1.8)pen.stroke(10,v=>tip(v,w*.65),w*.18,core,k)
   if(r>.78&&i%3===0)speck(tip(1),w*.22,light,b)
  }
 }
 return {palette,brush,cast,flare,dryMarks,begin:pen.begin,end:pen.end}
}
