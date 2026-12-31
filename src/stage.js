const T=THREE,$=s=>document.querySelector(s),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI,exp,min,max,abs,hypot,random,sqrt}=Math,TAU=2*PI,lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>max(a,min(b,x)),blend=(speed,dt)=>1-exp(-dt*speed)
const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z),front=a=>V(-sin(a),0,-cos(a)),side=a=>V(cos(a),0,-sin(a))
const ground=p=>V(p.x,.042,p.z),up=(p,y)=>V(p.x,p.y+y,p.z),flat=(p,q)=>hypot(p.x-q.x,p.z-q.z)
const range=(l,h)=>l+(h-l)*random(),pick=a=>a[Math.floor(random()*a.length)]
// Every public link, including the turntable exit, leads to the city.
// The isolated three-wave arena stays available for combat regression.
const requestedWorld=new URLSearchParams(location.search).get('world')
const openWorld=requestedWorld!=='classic'&&location.href!=='about:blank'
const game=$('#game'),canvas=$('#scene'),scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.07,openWorld?675:400)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.outputColorSpace=T.SRGBColorSpace
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.setClearColor(0xffdfc1)
let W=0,H=0,quality=1,aspect=1
function resize(){
 W=innerWidth;H=innerHeight;aspect=W/H
 camera.aspect=aspect;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(max(devicePixelRatio,1),2)*quality)
 renderer.setSize(W,H,false)
 document.body.style.setProperty('--k',min(W/1380,H/795,1.45))
}
resize()
addEventListener('resize',resize)
// Spend fewer pixels on the reflected city on high-DPI panels if the
// frame budget is consistently missed. Do not react to one shader upload.
let sampleTime=0,sampleFrames=0,spare=0
function frameBudget(dt){
 if(portrait.active||mode!=='play'||document.hidden){sampleTime=sampleFrames=spare=0;return}
 sampleTime+=dt;sampleFrames++
 if(sampleTime<1.45)return
 const mean=sampleTime/sampleFrames
 sampleTime=sampleFrames=0
 const dpr=min(max(devicePixelRatio,1),2)
 const minScale=min(1,max(.68/dpr,640/(H*dpr)))
 spare=mean<.0195?spare+1:0
 const next=mean>.031?max(minScale,quality*.84):spare>=4?min(1,quality/.84):quality
 if(abs(next-quality)>.004){quality=next;spare=0;resize()}
}
scene.fog=new T.FogExp2(0x9cb3c8,openWorld?.0055:.0117)
const sun=new T.DirectionalLight(0xffead0,2.12)
sun.position.set(-25,44,-72)
sun.target.position.set(0,0,-7)
sun.shadow.mapSize.set(3072,3072)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-35,right:35,top:37,bottom:-37,near:3,far:140})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.036;sun.shadow.bias=-.00022
const rim=new T.DirectionalLight(0xb4d7ff,.74);rim.position.set(1,.55,.2)
const handLight=new T.PointLight(0xffb32f,3.5,5,1.7),flashLight=new T.PointLight(0xff9b43,0,14,1.6)
scene.add(sun,sun.target,rim,new T.HemisphereLight(0xd6e6ff,0xa2aabd,1.56),handLight,flashLight)
const sky=new T.Mesh(new T.SphereGeometry(openWorld?590:290,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 d;void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;
 float h(vec2 p){return fract(sin(dot(p,vec2(17.47,41.37)))*4955.4);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){vec3 n=normalize(d);float v=max(n.y,0.);
 float light=dot(n,normalize(vec3(-.37,.34,-1.)));
 vec3 col=mix(vec3(.65,.8,.98),vec3(.19,.32,.49),smoothstep(.0,.55,v));col=mix(col,vec3(.052,.106,.18),v*v);
 vec2 p=floor(n.xz/(v+.06)*vec2(4.,6.)*23.)/23.;
 float sh=noise(p*.44)*.59+noise(p*1.3)*.27+noise(p*3.)*.14;
 col=mix(col,mix(vec3(.27,.35,.49),vec3(.71,.77,.85),smoothstep(.52,.76,sh)),smoothstep(.55,.61,sh)*smoothstep(.1,.25,v)*.85);
 col+=vec3(.36,.31,.22)*pow(max(0.,light),14.)+vec3(.84,.79,.66)*pow(max(0.,light),180.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
sky.renderOrder=1;scene.add(sky)
const district=createDistrict(scene,openWorld),rig=createWeaver(),fx=createRites(scene)
scene.add(rig.root)
const box=new T.BoxGeometry(),basis=new T.Object3D(),tint=new T.Color()
function batch(limit,unlit=false,shadow=true){
 const mesh=new T.InstancedMesh(box,unlit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),limit)
 mesh.frustumCulled=false;mesh.castShadow=!unlit&&shadow;mesh.receiveShadow=!unlit
 mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const matrix=new T.Matrix4()
 return {mesh,begin(){mesh.count=0},
  put(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,parent=null){
   if(mesh.count>=limit||w<=0||h<=0||d<=0)return
   basis.position.set(x,y,z);basis.scale.set(w,h,d);basis.rotation.set(rx,ry,rz,'YXZ');basis.updateMatrix()
   if(parent)matrix.multiplyMatrices(parent,basis.matrix)
   mesh.setMatrixAt(mesh.count,parent?matrix:basis.matrix)
   mesh.setColorAt(mesh.count++,tint.set(c))
  },
  end(){
   if(mesh.count){for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true}}
  }}
}
function rootMatrix(p,yaw,pitch=0,roll=0,scale=1){
 basis.position.copy(p);basis.rotation.set(pitch,yaw,roll,'YXZ');basis.scale.setScalar(scale)
 basis.updateMatrix()
 return basis.matrix.clone()
}
const dust=batch(260,true),motes=Array.from({length:215},()=>({x:range(-23,23),y:range(0,14),z:range(-31,27),a:range(0,6),k:range(.012,.05)}))
function drifting(t){
 dust.begin()
 for(const p of motes){
  const x=(p.x+23+t*.64)%46-23,y=(p.y+14+t*.23)%14
  dust.put(x,y+.3*sin(p.a+t),p.z+sin(t*.45+p.a),p.k,p.k*1.4,p.k*.6,p.a>3?0xffecac:0xffbc5f,p.a+t,p.a,t*.65)
 }
 dust.end()
}
const diskGeom=new T.PlaneGeometry(1,1)
function diskMap(style){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.translate(128,128)
 const g=ctx.createRadialGradient(0,0,.2,0,0,127)
 if(style==='soft'){
  g.addColorStop(0,'#170d24bd');g.addColorStop(.44,'#1a132695');g.addColorStop(.8,'#1a122135');g.addColorStop(1,'#19132900')
 }else{
  if(style==='tracer'){
   // Air warnings often overlap the rider. Keep their centre transparent
   // and reserve the shrinking rim for the incoming shot.
   g.addColorStop(0,'#ff241600');g.addColorStop(.78,'#ff241600')
   g.addColorStop(.945,'#ff301b70');g.addColorStop(.96,'#ff301b00')
   for(let j=0;j<4;j++){
    ctx.rotate(PI*.5);ctx.fillStyle='#ffe0ac'
    ctx.beginPath();ctx.moveTo(-7,113);ctx.lineTo(0,95);ctx.lineTo(7,113);ctx.fill()
   }
   ctx.setLineDash([38,9.9])
  }else{
   g.addColorStop(0,'#f50a1c38');g.addColorStop(.9,'#fa192865');g.addColorStop(.94,'#fa192892');g.addColorStop(.95,'#ff212100')
  }
  ctx.strokeStyle='#ff421e';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,122,0,TAU);ctx.stroke()
  ctx.strokeStyle='#ffb371';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,118,0,TAU);ctx.stroke()
  for(let i=0;i<16;i++){ctx.rotate(TAU/16);ctx.fillStyle='#ff6443';ctx.fillRect(-2,105,4,13)}
 }
 ctx.fillStyle=g;ctx.fillRect(-128,-128,256,256)
 const m=new T.CanvasTexture(canvas);m.colorSpace=T.SRGBColorSpace;return m
}
const softMap=diskMap('soft'),warningMap=diskMap('danger'),tracerMap=diskMap('tracer')
function floorMark(map){
 const m=new T.Mesh(diskGeom,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 m.rotation.x=-PI*.5;scene.add(m);return m
}
function dropMesh(m){scene.remove(m);m.material.dispose()}
const heroShade=floorMark(softMap)
