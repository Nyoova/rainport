// One impression of the actual pose at departure. The mask only contains
// the weaver, evaluated with the live skeleton and parasol morph weights.
const inkStep=(()=>{
 const pen=fx.ground.brush(1720,10),wash=fx.ground.pool(280,9)
 const black=0x08131a,verm=0x9e2416,rice=0xfff6d9
 const surface=new T.WebGLRenderTarget(384,384,{depthBuffer:true})
 const mask=new T.Scene(),view=new T.OrthographicCamera(-2,2,2,-2,.1,12)
 mask.matrixWorldAutoUpdate=false
 mask.overrideMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
 // A render list only. Do not move the rig out of its normal parent.
 mask.children.push(rig.root)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{stamp:{value:surface.texture},pulp:{value:fx.ground.pulp},fade:{value:0},drift:{value:0}},
  vertexShader:`
   varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec2 v;
   uniform float fade,drift;
   uniform sampler2D stamp,pulp;
   void main(){
    vec3 paper=texture2D(pulp,v*1.25).rgb;
    float fibers=texture2D(pulp,v*vec2(.59,4.)+.023*paper.r).g;
    float salt=paper.b;
    vec2 st=v+fade*fade*vec2(drift*(.057*pow(fibers,3.)+.04*sin(v.y*33.)),.016*salt-.065);
    float mask=texture2D(stamp,st).r;
    float dry=clamp(.09+.22*fibers+.13*salt+.4*paper.r+v.y*.37-fade,0.,1.);
    float a=mask*smoothstep(.03,.29,dry)*(1.-fade);
    if(a<.01) discard;
    gl_FragColor=vec4(mix(vec3(.002,.008,.011),vec3(.17,.03,.01),pow(fibers,5.)),a*.92);
    #include <colorspace_fragment>
   }`})
 mat.forceSinglePass=true
 const ghost=new T.Mesh(new T.PlaneGeometry(4,4),mat)
 ghost.renderOrder=8;ghost.visible=false;scene.add(ghost)
 const held=new T.Color(),at=V(),across=V(),dir=V(),track=[]
 let age=0,duration=0,active=false,airborne=false
 function imprint(p){
  ghost.position.copy(p);ghost.position.y+=1.16
  ghost.quaternion.copy(camera.quaternion)
  view.quaternion.copy(camera.quaternion)
  view.position.copy(ghost.position).addScaledVector(camera.getWorldDirection(at),-5)
  const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  renderer.getClearColor(held)
  try{
   renderer.setRenderTarget(surface);renderer.setClearColor(0,0)
   renderer.clear();renderer.render(mask,view)
  }finally{
   renderer.setRenderTarget(prev);renderer.setClearColor(held,alpha)
  }
 }
 function start(h,sky=false){
  age=0;active=true;duration=sky?.25:.32;airborne=sky
  track.length=0;track.push(h.p.clone())
  dir.copy(sky?h.v:h.dashDir).setY(0)
  if(dir.lengthSq()<.001)dir.copy(front(h.yaw))
  dir.normalize();across.set(-dir.z,0,dir.x)
  mat.uniforms.drift.value=side(look).dot(dir)
  imprint(h.p)
 }
 function clear(){
  active=ghost.visible=false;track.length=0;pen.begin();wash.begin()
 }
 const hash=i=>{const n=sin(i*71.21+19)*3742.17;return n-Math.floor(n)}
 function splash(p,u,sign){
  if(u<0||u>=1)return
  const a=(1-u)**1.6,b=smooth(u*1.3)
  for(let i=0;i<54;i++){
   const t=i*2.4,z=hash(i),w=(i<10?.45:.043+.11*z*z)*(.56+a*.62)
   const q=p.clone().addScaledVector(across,sin(t)*(.1+.83*b)*(.4+z))
    .addScaledVector(dir,sign*b*(.14+1.18*hash(4*i)))
   q.y+=(airborne?.92:.07)+(.14+b)*(.24+hash(i+17)*1.04)*(1-u)
   wash.dab(q,w,w*(1.16+z),t,i%7?black:verm,a,i)
  }
  for(let i=0;i<7;i++){
   const turn=sin(i*2.4),h=hash(i+7)
   pen.stroke(16,t=>{
    const q=p.clone().addScaledVector(across,turn*(.1+.78*t)*(.32+b))
     .addScaledVector(dir,sign*(1.3*t-.36)*(.36+b))
    q.y+=(airborne?.9:.09)+t*t*h*(.35+b)+.21*sin(3*t)
    return q
   },i%3?.073:.02,i%3?black:rice,a)
  }
 }
 function update(h,dt){
  if(!active)return
  pen.begin();wash.begin()
  if(age<=duration&&track.length<96&&track.at(-1).distanceToSquared(h.p)>.0025)track.push(h.p.clone())
  age+=dt
  const fade=clamp((age-duration)/.39),f=clamp(age/duration)
  if(fade>=1){clear();return}
  mat.uniforms.fade.value=clamp(age/.42)
  ghost.visible=age<.42
  splash(track[0],age/.48,-1)
  splash(track.at(-1),(age-duration+.025)/.4,1)
  if(track.length>1){
   const span=t=>{
    const x=clamp(t)*(track.length-1),i=min(track.length-2,Math.floor(x))
    return track[i].clone().lerp(track[i+1],x-i)
   }
   const behind=1-.52*abs(dir.dot(front(look)))
   for(let j=0;j<12;j++){
    const phase=.26*sin(j*3.1)+PI*(j%2),r=.15+.43*hash(j+21)
    const trace=(v,y=0)=>{
     const t=lerp(.96-.09*hash(j),.07*hash(j)+.69*fade,v)
     const theta=phase+t*3.25+age*2.3
     const p=span(t).addScaledVector(across,r*cos(theta)+.16*sin(v*5))
     p.y+=.41+hash(j)*1.05+.24*sin(theta)+.16*v*v+.043*sin(8*t+j)+y
     return p
    }
    const k=(1-fade)**2*behind
    pen.stroke(26,t=>trace(t),(.052+.182*hash(j))*k,j%6?black:verm,k)
    if(j%3===0)pen.stroke(26,t=>trace(t,.05),.021*k,rice,k*.84,true)
    for(let m=0;m<8;m++){
     const l=hash(j*9+m),p=trace(l,.21*hash(m+12)+l*fade)
     const w=(m<2?.55:.022+.134*l)*k
     wash.dab(p,w*1.63,w,phase,m%7?black:verm,k*(m?.97:.72),j+m)
    }
   }
   if(!airborne)pen.stroke(32,t=>span(t).add(V(0,.042,0)),.19*f,black,(1-fade)*.71)
  }
  pen.end();wash.end()
 }
 return {start,update,clear,get active(){return active}}
})()
