// Airborne effects only. The wake stores the actual wing-tip positions,
// so banking or doubling back leaves a curve in the air instead of a fan.
const skyArt=(()=>{
 const root=new T.Group(),plate=new T.Group()
 root.name='Celestial navigation';root.visible=false
 plate.name='Compass rose';root.add(plate);scene.add(root)
 const fract=x=>x-Math.floor(x)
 const rand=i=>fract(sin(i*12.9898+79.13)*43758.5453)
 const gold=0xffbc41,pale=0xffefab,ice=0xcafcff,azure=0x39d9ff
 const glow=(hex,power)=>new T.Color(hex).multiplyScalar(power)
 const aqua=glow(azure,1.8),sunlight=glow(gold,2.05),snow=glow(ice,2.4)

 // Two soft vanes per wing. Time, rather than frame count, determines
 // the length of a trailing arc, including on a 30 Hz touch screen.
 function makeWake(){
  const n=52,history=Array.from({length:n},()=>({pos:V(),side:V(),lift:V(),at:0}))
  const pos=new T.BufferAttribute(new Float32Array(n*4*5*3),3)
  const hue=new T.BufferAttribute(new Float32Array(n*4*5*4),4)
  const index=[]
  for(let j=1;j<n;j++)for(let k=0;k<4;k++)for(let e=0;e<4;e++){
   const a=j*20+k*5+e
   index.push(a-20,a-19,a,a,a-19,a+1)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',hue.setUsage(T.DynamicDrawUsage))
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,fog:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.renderOrder=5;mesh.frustumCulled=false;mesh.visible=false;root.add(mesh)
  let head=0,count=0
  function reset(){count=0;mesh.visible=false}
  function draw(t,air,fuel){
   const latest=history[head]
   if(count&&(t<latest.at||t-latest.at>.2||latest.pos.distanceToSquared(plate.position)>16))reset()
   if(!count||t-latest.at>=1/110){head=(head+1)%n;count=min(count+1,n)}
   const item=history[head]
   item.pos.copy(plate.position);item.at=t
   item.side.set(plate.scale.x,0,0).applyQuaternion(plate.quaternion)
   item.lift.set(0,1,0).applyQuaternion(plate.quaternion)
   mesh.visible=count>=2&&fuel>.01
   if(!mesh.visible)return
   const {wind,burst}=air
   let used=0
   for(let j=0;j<count;j++){
    const {pos:p,side:s,lift:u,at}=history[(head-j+n)%n]
    const age=t-at,life=age/(.33+.19*burst)
    for(let k=0;k<4;k++){
     const sign=k<2?-1:1,thin=k%2,v=clamp(life*(thin?1.42:1))
     const fade=fuel*(1-v)*(1-v),phase=v*6.6-t*5+sign
     const x=sign*((thin?.935:1.18)+v*(.22+.14*sin(phase)))
     const y=-.07+v*(.31*sin(phase+thin*PI)-.25)
     const px=p.x+x*s.x+y*u.x+wind.x*age*.29,py=p.y+x*s.y+y*u.y+wind.y*age*.12
     const pz=p.z+x*s.z+y*u.z+wind.z*age*.29
     const width=(thin?.044:.116)*(1+.67*burst)*(1-.68*v)
     for(let e=0;e<5;e++){
      const w=width*(e===0?-1:e===1?-.23:e===2?0:e===3?.23:1)
      const b=j*20+k*5+e,c=thin?sunlight:e===2?snow:aqua
      pos.setXYZ(b,px+w*(s.x*.36+u.x),py+w*(s.y*.36+u.y),pz+w*(s.z*.36+u.z))
      hue.setXYZW(b,c.r,c.g,c.b,(e===0||e===4?0:e===2?.95:.42)*fade)
     }
    }
    used++
    if(life>=1)break
   }
   geo.setDrawRange(0,(used-1)*4*4*6)
   pos.needsUpdate=hue.needsUpdate=true
  }
  return {reset,draw}
 }

 // Share one helix mesh across every updraft. Each strand has an open
 // middle and a tapered end. Only the wind moves, never the collision area.
 function makeCurrents(capacity){
  const points=[],info=[],indices=[]
  function strip(kind,id,steps){
   for(let j=0;j<=steps;j++)for(let side=0;side<2;side++){
    const a=points.length/3
    points.push(j/steps,side-.5,kind)
    info.push(id,rand(id+17),rand(id+39))
    if(j&&side)indices.push(a-3,a-2,a-1,a-1,a-2,a)
   }
  }
  for(let i=0;i<5;i++)strip(0,i,90)
  for(let i=0;i<18;i++)strip(1,i,18)
  for(let i=0;i<3;i++)strip(2,i,96)
  for(let i=0;i<15;i++)strip(3,i,10)
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(info,3))
  const mat=new T.ShaderMaterial({
   uniforms:{clock:{value:0},fade:{value:0}},
   side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
    uniform float clock;
    attribute vec3 seed;
    varying vec3 light;
    varying float strength;
    varying float crosswind;
    void main(){
     float f=position.x,edge=position.y,id=seed.x;
     float t=clock+.31*instanceMatrix[3].x+.48*instanceMatrix[3].z;
     float a,r,y,o;
     float pi=3.14159265;
     float tail=sin(pi*f);
     float span=instanceMatrix[1].y;
     float size=instanceMatrix[0].x;
     light=vec3(.21,1.63,2.28);
     if(position.z<.5){
      // A translucent pressure sheet, broken into overlapping streamlines.
      a=id*1.256637+f*8.9-t*1.33+.22*sin(f*8.-t);
      r=.89-.24*sin(pi*f)+.045*sin(f*15.+id+t);
      y=f+edge*.065*tail;
      o=tail*(.13+.085*sin(31.*f-t*5.+id));
     }else if(position.z<1.5){
      float lead=fract(t*(.24+seed.z*.22)+seed.y);
      y=lead+.17*(f-.5);
      r=.99-.29*sin(pi*y)+.085*sin(14.*y+t+id);
      a=id*2.4+y*9.2-t*1.25;
      o=tail*smoothstep(0.,.08,y)*(1.-smoothstep(.88,1.,y));
      y+=edge*(.05+.12*seed.z)*tail/span;
      if(mod(id,5.)==0.)light=vec3(2.4,1.38,.32);
     }else if(position.z<2.5){
      // The boundary is a pair of ground rings and a rising pulse.
      float pulse=fract(t*.65);
      y=(.075+id*.04)/span;
      r=(id<.5?1.:.87)+edge*.038;
      a=6.2831853*f-t*.38;
      o=id<.5?.75:.38;
      if(id>1.5){
       y+=pulse*.28;
       r+=.16*pulse;
       o=.56*(1.-pulse);
      }else if(id<.5)light=vec3(1.19,2.37,2.58);
     }else{
      // Up-pointing strokes indicate direction from either side of the street.
      float lift=fract(t*.67+floor(id*.2)/3.);
      a=mod(id,5.)*1.256637+(f-.5)*.31-t*.54;
      r=.94-.09*lift;
      y=(.27+lift*2.6+size*(.18*(1.-abs(f*2.-1.))+.057*edge))/span;
      o=.77*sin(pi*lift);
      light=vec3(1.66,2.65,2.81);
     }
     vec4 world=instanceMatrix*vec4(r*sin(a),y,r*cos(a),1.);
     vec4 eye=modelViewMatrix*world;
     strength=o*smoothstep(.6,3.1,-eye.z)*(1.-smoothstep(40.,85.,-eye.z));
     crosswind=edge*2.;
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    uniform float fade;
    varying vec3 light;
    varying float strength;
    varying float crosswind;
    void main(){
     float coverage=1.-smoothstep(.12,1.,abs(crosswind));
     gl_FragColor=vec4(light,coverage*strength*fade);
     #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  const mesh=new T.InstancedMesh(geo,mat,capacity)
  mesh.frustumCulled=false;mesh.renderOrder=2;mesh.count=0
  if(openWorld)scene.add(mesh)
  else root.add(mesh)
  return mesh
 }

 // The engraved scale is drawn once. It counter-rotates below the fixed
 // compass points; the glass darkens under the soles to seat the figure.
 function engrave(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  c.translate(512,512);c.lineCap='round';c.lineJoin='round'
  const pearl='#d8ffff',honey='#ffd273',frost='#41e2ff',ink='#074854'
  function line(color,width,...xy){
   c.beginPath();c.moveTo(xy[0],xy[1])
   for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1])
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function ring(radius,width,color){
   c.beginPath();c.arc(0,0,radius,0,TAU);c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  const glass=c.createRadialGradient(0,0,0,0,0,490)
  for(const [p,color] of [[0,'#012033ef'],[.18,'#065266ed'],[.39,'#0eb9ceb5'],[.55,'#177889d1'],
   [.73,'#075c75ca'],[.88,'#07446edc'],[.95,'#116170c3'],[1,'#00ccff00']])glass.addColorStop(p,color)
  c.fillStyle=glass;c.fillRect(-512,-512,1024,1024)
  ring(222,26,'#028ec574');ring(407,73,'#098aacda')
  for(const r of [95,121,192,228,244,354,372,443,455]){
   ring(r,8,ink);ring(r,4,r===121||r===354||r===443?honey:frost)
  }
  ring(467,6,pearl)
  for(let i=0;i<96;i++){
   c.rotate(TAU/96)
   line(i%4?pearl:honey,i%4?3:6,0,-466,0,i%4?-477:-483)
   if(i%2===0)line(i%8?pearl:honey,i%8?3:5,0,-244,0,i%8?-254:-275)
  }
  for(let i=0;i<12;i++){
   c.rotate(TAU/12)
   line(frost,3,-89,-332,0,-275,89,-332)
   line(pearl,3,0,-345,-18,-308,0,-283,18,-308,0,-345)
   line(honey,5,0,-166,0,-209)
   line(pearl,3,-48,-186,0,-125,48,-186)
   line('#57d8e1a0',2,-157,-281,0,-65,157,-281)
  }
  // A small stroke alphabet rather than a fallback system font.
  const marks=[
   [0,22,0,-21,-14,-9,13,5],[0,-22,-13,0,0,19,13,0,0,-22,0,21],
   [-13,-18,0,-4,13,-18,0,-4,0,22],[12,-15,-12,-15,0,0,-12,16,12,16],
   [0,22,0,-22,14,-7,0,4,-12,-7],[11,20,-12,5,11,-7,-8,-20],
   [-12,18,-12,-17,12,17,12,-17],[0,-21,0,13,-15,-2,15,-2,0,21]]
  for(let i=0;i<44;i++){
   c.rotate(TAU/44);c.save();c.translate(0,-407)
   if(i%11===0){
    line(pearl,6,-22,0,22,0);line(honey,6,0,-23,0,23)
   }else line(i%7?pearl:honey,4.7,...marks[Math.floor(rand(i+34)*marks.length)])
   c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy())
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false})
  mat.forceSinglePass=true
  const dial=new T.Mesh(new T.PlaneGeometry(2.78,2.78),mat)
  dial.rotation.x=-PI/2;dial.position.y=-.012;dial.renderOrder=3;plate.add(dial)
  return dial
 }
 function metalwork(){
  const coords=[],colors=[]
  const brass=glow(0xa24e12,1.14),edge=glow(0xffd060,1.66),crown=glow(0xffedba,2.25)
  const marine=glow(0x054881,1.25),deep=glow(0x082236,.89)
  function triangle(a,b,c,tint){
   coords.push(...a,...b,...c)
   for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  function point(a,r,y,x=0){return [r*sin(a)+x*cos(a),y,-r*cos(a)+x*sin(a)]}
  function band(r1,r2,y1,y2,color,n=112,gaps=0){
   for(let i=0;i<n;i++){
    if(gaps&&i%gaps===0)continue
    const a=i*TAU/n,b=(i+1)*TAU/n
    const p=point(a,r1,y1),q=point(b,r1,y1),r=point(b,r2,y2),s=point(a,r2,y2)
    triangle(p,q,r,color);triangle(p,r,s,color)
   }
  }
  // Stagger the rings vertically so their distinct edges survive when
  // the camera is looking almost along the plane.
  band(1.292,1.314,-.016,-.018,edge)
  band(1.314,1.323,-.018,-.027,crown)
  band(1.323,1.323,-.027,-.042,brass)
  band(1.323,1.306,-.042,-.046,edge)
  band(1.294,1.277,-.046,-.05,deep)
  band(1.238,1.239,-.052,-.078,aqua,112,14)
  band(1.239,1.214,-.078,-.086,marine,112,14)
  band(1.117,1.116,-.10,-.112,snow,112,7)
  band(.53,.55,-.004,-.006,aqua)
  function kite(a,lo,mid,hi,w,y,peak,front,back,shine){
   const base=point(a,lo,y),tip=point(a,hi,y),ridge=point(a,mid,y+peak)
   const l=point(a,mid,y,-w),r=point(a,mid,y,w)
   triangle(l,base,ridge,back);triangle(base,r,ridge,front)
   triangle(tip,l,ridge,shine);triangle(r,tip,ridge,front)
  }
  for(let i=0;i<8;i++){
   const a=i*PI/4
   if(i%2===0){
    const length=i===0?1.69:1.59
    kite(a,.13,1.29,length,.083,.003,.039,edge,brass,crown)
    kite(a,.28,1.29,length-.07,.034,.026,.022,crown,edge,snow)
    kite(a,.18,.34,.50,.048,.011,.032,crown,edge,snow)
   }else{
    kite(a,.28,.62,.96,.036,.002,.022,aqua,marine,snow)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}))
  plate.add(mesh)
 }

 // A fine curled sheet rises around the rim, then sweeps behind the
 // compass as the rider accelerates. Faster streaks pass the lens at
 // different depths. The central half of the frame stays clear.
 function makeWisps(){
  const rows=50,steps=24
  const pos=new T.BufferAttribute(new Float32Array(rows*(steps+1)*9),3)
  const hue=new T.BufferAttribute(new Float32Array(rows*(steps+1)*12),4)
  const geo=new T.BufferGeometry(),idx=[]
  for(let i=0;i<rows;i++)for(let j=0;j<steps;j++){
   const a=(i*(steps+1)+j)*3
   idx.push(a,a+1,a+3,a+3,a+1,a+4,a+1,a+2,a+4,a+4,a+2,a+5)
  }
  geo.setIndex(idx)
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',hue.setUsage(T.DynamicDrawUsage))
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.renderOrder=6;root.add(mesh)
  const p=V(),w=V(),axis=V(),dir=V()
  let odometer=0
  function strip(i,j,tint,alpha){
   const a=3*(i*(steps+1)+j)
   for(let k=-1;k<=1;k++){
    pos.setXYZ(a+k+1,p.x+w.x*k,p.y+w.y*k,p.z+w.z*k)
    hue.setXYZW(a+k+1,tint.r,tint.g,tint.b,k===0?alpha:0)
   }
  }
  return (dt,t,h,air,fuel)=>{
   const {bank,updraft,burst,amount,speed}=air
   odometer+=dt*speed
   const rush=clamp((speed-7)/17+.3*burst)
   const vault=clamp((air.flare||0)/.42)
   const lift=1-.84*fuel+.75*updraft
   for(let i=0;i<16;i++){
    const s=i%2?-1:1,a=rand(i+43),b=rand(i+29)
    const start=.37+a*1.78+.23*sin(t*2.7+i*1.7)
    const spin=fract(t*(1.17+.47*b)+rand(i+77))
    const opacity=sin(spin*PI)**2*amount
    const pull=max(0,s*bank)
    for(let j=0;j<=steps;j++){
     const u=j/steps,q=(u+spin*.32),v=s*(start+q*(1.01+.56*pull))
     const r=1.25+q*(.1+.26*a+.4*pull+.34*vault)
     const y=q*lift*(.46+1.1*b)+fuel*.32*sin(q*4.2+i)+pull*.51*q*q-1.9*vault*q*q
     const z=-r*cos(v)+q*q*fuel*(.67+2.41*b+burst)
     p.set(r*sin(v),y,z).applyMatrix4(plate.matrix)
     const width=sin(PI*u)*(.013+.032*b)
     w.set(sin(v)*width,width*(q+.08),-cos(v)*width).applyQuaternion(plate.quaternion)
     strip(i,j,i%7===0?sunlight:i%3?snow:aqua,opacity*.83)
    }
   }
   const planes=camera.projectionMatrix.elements
   axis.set(0,0,1).applyQuaternion(camera.quaternion)
   dir.copy(h.v).normalize()
   const near=clamp(-dir.dot(axis))
   if(rush>0)for(let i=16;i<rows;i++){
    const s=i%2?-1:1,a=rand(i+103),b=rand(i+127),phase=fract(odometer*(.045+.015*b)+rand(i+75))
    const initial=6.1+9.6*a
    const extent=initial*(.12+.17*b)*(.55+.65*rush)
    const alpha=(.21+.67*b)*amount*rush*sin(PI*phase)*(.43+.57*near)
    const tint=i%8===0?sunlight:i%3===1?aqua:snow
    // Place the far end at the edge of the safe zone. The near end
    // naturally widens and leaves the frame under perspective.
    const x=(i%5===0?b*1.3-.65:s*(.64+.13*b))*initial/planes[0]
    const y=(i%5===0?s*.72:1.7*rand(i+62)-.85)*initial/planes[5]
    for(let j=0;j<=steps;j++){
     const u=j/steps,d=initial*(1-.55*phase)-u*extent
     const curl=.26*bank*(u+phase)**2
     p.set(x+curl,y-.05*u*u,-d).applyMatrix4(camera.matrixWorld)
     const width=(.01+.025*a)*sin(PI*u)
     w.set(y,-x,0).normalize().multiplyScalar(width).applyQuaternion(camera.quaternion)
     strip(i,j,tint,alpha)
    }
   }
   geo.setDrawRange(0,(rush>0?rows:16)*steps*12)
   pos.needsUpdate=hue.needsUpdate=true
  }
 }
 const tmp=new T.Matrix4(),tip=V()
 let dial,wake,flow,flakes,wisps
 function currents(air,t,amount){
  const columns=air.columns
  if(!columns?.length||(!air.active&&!openWorld)){
   if(flow)flow.visible=false
   return
  }
  if(!flow||columns.length>flow.instanceMatrix.count){
   if(flow){
    root.remove(flow);flow.geometry.dispose();flow.material.dispose();flow.dispose()
   }
   flow=makeCurrents(max(8,columns.length))
  }
  flow.visible=true;flow.count=0
  flow.material.uniforms.clock.value=t
  flow.material.uniforms.fade.value=amount
  for(let i=0;i<columns.length;i++){
   const column=columns[i]
   const {x,z,r}=column,base=column.base??.045,height=column.height??22
   if(openWorld&&(flat(column,player.p)>94||player.p.y>height+66))continue
   tmp.makeScale(r,height,r).setPosition(x,base,z)
   flow.setMatrixAt(flow.count++,tmp)
   if(openWorld&&(!air.active||air.swing))continue
   // An intermittent chain of glints races upwards along each air lane.
   for(let k=0;k<22;k++){
    const j=k+37*i,u=fract(t*(.36+.19*rand(j+83))+rand(j+32))
    const a=k*2.4+u*9.2-t*1.25,rad=r*(.71+.26*rand(j))
    const w=(.018+.05*rand(j+71))*sin(u*PI)*amount
    flakes.put(x+sin(a)*rad,base+u*height,z+cos(a)*rad,w,w*(1.5+rand(j+7)*4),w,
     k%6===0?pale:k%2===0?azure:ice,0,a,-.32)
   }
  }
  flow.instanceMatrix.needsUpdate=true
 }
 function clear(){
  root.visible=false
  wake?.reset()
  if(flakes)flakes.mesh.count=0
 }
 function draw(dt,t,h,air){
  if(openWorld&&(!air.active||air.swing)){
   if(root.visible)clear()
   currents(air,t,1)
   return
  }
  if(!air?.active||air.amount<.003){if(root.visible)clear();return}
  if(!dial){
   dial=engrave();metalwork()
   wake=makeWake();wisps=makeWisps()
   flakes=batch(448,true,false);flakes.mesh.material.color.setScalar(1.9)
   root.add(flakes.mesh)
  }
  root.visible=true
  const {amount,bank,dive,sail,burst,updraft,speed}=air
  const fuel=clamp((speed-1)/10+burst*.62)
  plate.position.copy(h.p)
  plate.rotation.set(-.27*dive+.095*sail,h.yaw,-bank,'YXZ')
  plate.scale.setScalar(smooth(amount)*(.91+.045*burst+.075*updraft))
  plate.updateMatrix()
  dial.rotation.z=t*.27+.14*sin(t*.93)+.34*bank
  dial.material.opacity=amount
  dial.material.color.setScalar(1.7+.18*sin(t*2.7)+.64*burst+.46*updraft)
  wake.draw(t,air,amount*fuel)
  wisps(dt,t,h,air,fuel)
  flakes.begin()
  const count=64
  for(let i=0;i<count;i++){
   const u=fract(t*(.85+.54*rand(i+19))+rand(i+63))
   const a=TAU*rand(i+24)+u*1.04,r=1.21+.17*rand(i)+.29*u*u
   const w=sin(PI*u)*(.007+.025*rand(i+87))*amount
   tip.set(sin(a)*r,-.02-u*.34+updraft*u*.82,cos(a)*r).applyMatrix4(plate.matrix)
   const drag=u*.071*fuel
   flakes.put(tip.x-h.v.x*drag,tip.y,tip.z-h.v.z*drag,w,w*(1+updraft*3),w*(1+fuel*2),
    i%3===0?gold:i%3===1?ice:azure,i+t,h.yaw,a)
  }
  currents(air,t,amount)
  flakes.end()
 }
 return {draw,clear}
})()
