// The scarlet thread. A single strip batch carries the heart, two twisted
// filaments, a recoiling end and a pair of short wakes. All lengths are metres.
const threadArt=(()=>{
 const root=new T.Group()
 root.name='Scarlet thread';root.visible=false;scene.add(root)
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const red=new T.Color(0xff5571),pearl=new T.Color(0xffede0)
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
     vec3 wine=vec3(.18,.001,.018);
     vec3 ruby=vec3(1.28,.008,.05);
     vec3 col;
     if(vInk.w<.5){
      float glint=1.-smoothstep(.048,.17+.06*p,u);
      col=mix(ruby,wine,smoothstep(.16,.40,u));
      col=mix(col,vec3(1.85,1.16,1.03)*(1.+p*.58),glint);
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
 const ruby=new T.Color(0xe00229),cherry=new T.Color(0x870727)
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
 // One engraved, pierced rose repeated only at the launch point, the
 // gripping hand and on the facade. Leave the centre free of solid ink.
 function rose(){
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d')
  g.translate(256,256)
  const line=(w,color,...coords)=>{
   g.beginPath();g.moveTo(coords[0],coords[1])
   for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1])
   g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  const ring=(r,w,color,arc=TAU)=>{
   g.beginPath();g.arc(0,0,r,0,arc);g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  const white='#ffe3c7',pink='#ff244b',dark='#650423'
  ring(181,15,dark);ring(181,8,pink);ring(178,2,white)
  ring(110,7,pink);ring(108,2,white)
  for(let i=0;i<8;i++){
   ring(201,4,pink,.65)
   for(let j=0;j<6;j++){
    g.rotate(PI/24)
    line(4,pink,188,0,197,0)
   }
   const len=i%2?206:249
   line(13,dark,49,0,132,-27,len,0,132,27,49,0)
   line(7,pink,49,0,132,-27,len,0,132,27,49,0)
   line(4,white,86,0,138,-6,len-24,0,138,6,86,0)
   g.rotate(PI/8)
   line(6,pink,84,0,136,-13,153,0,136,13,84,0)
   g.rotate(-PI/8)
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry()
  return ()=>{
   const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide})
   mat.forceSinglePass=true;mat.color.multiplyScalar(1.65)
   const m=new T.Mesh(geo,mat)
   m.visible=false;m.renderOrder=5;root.add(m)
   return m
  }
 }
 const seal=rose(),stamp=seal(),palm=seal(),wall=seal()
 const zAxis=V(0,0,1)
 function mark(m,at,n,size,spin,alpha){
  m.visible=alpha>.01
  if(!m.visible)return
  m.position.copy(at)
  m.quaternion.setFromUnitVectors(zAxis,n);m.rotateZ(spin)
  m.scale.setScalar(size);m.material.opacity=alpha
 }

 // Curl away from the straight line only where there is slack. Tension
 // sends one white pulse from the attachment back to the caster's hand.
 function strand(from,to,t,pull,slack,opacity,pulse,recoil=false){
  axis.subVectors(to,from)
  const length=axis.length()
  if(length<.04)return
  axis.multiplyScalar(1/length)
  across.crossVectors(axis,abs(axis.y)>.98?zAxis:upAxis).normalize()
  lift.crossVectors(across,axis)
  const n=min(100,24+Math.floor(length*2.1)),sag=min(1.12,length*.054)*slack
  for(let i=0;i<(recoil?1:3);i++){
   for(let j=0;j<=n;j++){
    const u=j/n,k=sin(PI*u),f=u*(1-u)*4
    const curl=sin(u*9-t*13)*sag*.29*k
    const hit=max(0,1-abs(pulse-u)*8)
    const hot=hit*hit+.28*pull
    point.lerpVectors(from,to,u).addScaledVector(across,curl)
    point.y-=sag*f
    if(i){
     const angle=t*3+u*min(22,length*.69)+i*PI
     const radius=(.03+(.092+.13*slack)*k)*(1-.57*pull)
     point.addScaledVector(across,radius*sin(angle)*k).addScaledVector(lift,radius*cos(angle)*k)
    }
    const w=i?.019*(1-.65*u):(.048-.014*u+.01*hot)*(recoil?.72:1)
    lines.knot(!j,point,w,hot,opacity*(i?.81*k:1),i?1:0)
   }
  }
 }
 // Sample real motion rather than drawing straight speed lines in screen
 // space. Pause and very fast displays must not consume the history.
 const history=Array.from({length:48},()=>({at:0,p:V(),right:V()}))
 let count=0,index=0
 function trails(t,h,a){
  const rush=smooth((a.speed-9)/13),flow=clamp(.67*rush+.34*a.burst+.16*(a.launch||0))
  const last=history[index]
  if(count&&(last.p.distanceToSquared(h.p)>20||t-last.at>.2||t<last.at))count=0
  if(!count||t-last.at>=1/100){index=(index+1)%history.length;count=min(count+1,history.length)}
  const entry=history[index]
  entry.at=t;entry.p.copy(h.p)
  entry.right.set(cos(h.yaw)*cos(a.bank),-sin(a.bank),-sin(h.yaw)*cos(a.bank))
  if(flow<.025||count<2)return
  for(let s=-1;s<=1;s+=2)for(let j=0;j<count;j++){
   const sample=history[(index-j+history.length)%history.length]
   const u=clamp((t-sample.at)/(.16+.086*flow))
   point.copy(sample.p).addScaledVector(sample.right,s*(.49+u*.27))
   point.y+=.49+.13*sin(u*4+s)+.23*a.dive
   lines.knot(!j,point,.049*(1-.77*u),.67*flow,.83*flow*(1-u)*smooth(u*6),2)
   if(u>=1)break
  }
 }
 const origin=V(),sever=V(),reel=V()
 let prev=null,cut=1,first=true,impact=false,taut=false,lastKick=0,pulse=1,flash=1,grip=1
 function clear(){
  root.visible=wall.visible=stamp.visible=palm.visible=false
  prev=null;first=true;impact=taut=false;count=lastKick=drops.count=0
  cut=pulse=flash=grip=1
  for(const b of bits)b.life=0
 }
 function draw(dt,t,h,a){
  const hook=a.swing?a.anchor:null
  if(!a.swing&&!root.visible)return
  root.visible=true;lines.start();drops.count=0
  stamp.visible=wall.visible=palm.visible=false
  cut+=dt;pulse+=dt;flash+=dt;grip+=dt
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
    sever.copy(tip);cut=0
    axis.subVectors(tip,h.hand).normalize()
    spray(tip,h.hand,15)
   }
   prev=hook;impact=taut=false;pulse=1
  }
  if(cut<.175){
   const u=cut/.175
   reel.lerpVectors(sever,h.hand,u*(1.55-.55*u))
   strand(h.hand,reel,t,0,1.16,.93*(1-u*u),u,true)
   bead(reel,axis,.039*(1-u),.16*(1-u),ruby)
  }
  if(a.swing&&a.kick>lastKick)pulse=grip=0
  if(hook){
   const age=a.hookAge,reach=clamp(age/.1),pull=clamp(a.tension)
   tip.lerpVectors(h.hand,hook,reach)
   axis.subVectors(tip,h.hand).normalize()
   if(reach===1&&!impact){impact=true;pulse=0;spray(tip,tip,8)}
   if(!taut&&(a.taut||pull>.42)){
    taut=true
    if(pulse>.16)pulse=0
   }
   const spark=1-smooth(pulse/.25)
   const slack=(1-pull)*.31+.49*(1-smooth(age/.18))
   strand(h.hand,tip,t,pull,slack,1,1-pulse/.235)
   bead(tip,axis,.058+.046*spark,reach<1?.29:.11,pearl)
   if(impact){
    normal.set(-Math.sign(hook.x)||1,0,0)
    point.copy(hook).addScaledVector(normal,.05)
    mark(wall,point,normal,1.02+.64*spark,t*.61,.73+.26*spark)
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
