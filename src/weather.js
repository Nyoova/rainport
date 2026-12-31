// Rainport. Light is kept linear until the final film pass. The reflection
// is rendered from below the asphalt and clipped at the water line.
const weather=(()=>{
 const mirrorRig=makeMirrorRig(rig.root)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const ramp=()=>new T.WebGLRenderTarget(4,4,{type,depthBuffer:false})
 const reflected=new T.WebGLRenderTarget(4,4,{type})
 const color=new T.WebGLRenderTarget(4,4,{type,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),samples:hdr?4:0})
 const high=ramp(),glow=ramp(),aura=ramp(),scatter=ramp()
 const view=new T.PerspectiveCamera(),projection=new T.Matrix4()
 const street=scene.getObjectByName('street')||scene.children.find(m=>m.geometry?.parameters?.width===80&&m.material.map)
 const seaClock={value:0},suction={value:new T.Vector4()}
 const worldPlane=new T.Plane(V(0,1,0),-.053)
 function grainMap(){
  let seed=18432
  const pixels=new Uint8Array(512*512*4)
  for(let i=0;i<pixels.length;i++)pixels[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
  const t=new T.DataTexture(pixels,512,512,T.RGBAFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
  return t
 }
 const grain=grainMap()
 const water=new T.MeshStandardMaterial({map:street.material.map,color:0xffffff,roughness:.87,metalness:.08})
 water.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{reflection:{value:reflected.texture},projectedView:{value:projection},clockRain:seaClock,wakes:{value:rainWake.rings},suction,pebbles:{value:grain}})
  sh.vertexShader='varying vec4 vWet; varying vec3 vPaving; uniform mat4 projectedView;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 wx=modelMatrix*vec4(transformed,1.);
   vWet=projectedView*wx;vPaving=wx.xyz;`)
  sh.fragmentShader=`
   varying vec4 vWet; varying vec3 vPaving;uniform sampler2D reflection,pebbles;uniform float clockRain;uniform vec4 wakes[16],suction;
   vec2 ripple(vec2 p) {
    vec2 cell=floor(p);
    vec3 seeds=texture2D(pebbles,(mod(cell,512.)+.5)/512.).xyz;
    vec2 d=fract(p)-mix(vec2(.21),vec2(.79),seeds.xy);
    float r=length(d);
    float u=fract(clockRain*1.73+seeds.z);
    float ring=sin((r-u*.265)*162.)*(1.-smoothstep(.0,.054,abs(r-u*.265)));
    return d/(r+.002)*ring*(1.-u)*(1.-smoothstep(.23,.27,r))*step(.52,seeds.y);
   }
   `+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 road=vPaving.xz;
   vec4 grit=texture2D(pebbles,road*.165);
   vec3 wavelet=texture2D(pebbles,road*vec2(.058,.025)).rgb;
   vec3 patchNoise=texture2D(pebbles,road*.006).rgb;
   float stone=mix(grit.x,wavelet.y,.48);
   float low=dot(texture2D(pebbles,road*vec2(.00144,.00252)).rgb,vec3(.48,.24,.28));
   float depth=low*.64+patchNoise.r*.19+patchNoise.g*.09+wavelet.x*.065+grit.x*.015;
   float basin=smoothstep(.563,.586,depth);
   float lip=smoothstep(.548,.569,depth)*(1.-smoothstep(.569,.58,depth));
   float puddle=.74*smoothstep(.31,.79,patchNoise.r*.45+patchNoise.g*.38+wavelet.x*.17)+basin*.37;
   vec3 dir=normalize(cameraPosition-vPaving);
   vec2 perturb=(wavelet.xy-.5)*.014+(grit.yz-.5)*.024+(patchNoise.xy-.5)*.008;
   perturb*=vec2(.49,1.)*(1.-.72*puddle);
   vec2 drops=ripple(road*2.28)*.027+ripple(road*1.29+81.)*.022;
   perturb+=drops*(.68+basin*1.1);
   float crests=0.;
   for(int i=0;i<16;i++){
    float age=clockRain-wakes[i].z;
    if(age>=0.&&age<1.18){
     vec2 path=road-wakes[i].xy;float d=length(path);
     float front=d-age*(.68+1.79*wakes[i].w);
     float ring=sin(front*52.)*(1.-smoothstep(.04,.29,abs(front+.12)))*(1.-smoothstep(.12,1.18,age));
     perturb+=.028*ring*path/(d+.01);
     crests+=max(ring,0.)*.048;
    }
   }
   if(suction.w>.0){
    vec2 offset=road-suction.xy;float d=length(offset);
    float a=suction.w*(1.-smoothstep(.1,1.+8.*suction.w,d));
    float flow=sin(10.*d+suction.z*23.+wavelet.g*2.);
    perturb+=a*(offset+vec2(offset.y,-offset.x))*(flow*.084/(d+.05));
    crests+=a*pow(max(0.,flow),4.)*.095;
   }
   vec2 uvWet=clamp(vWet.xy/vWet.w*.5+.5+perturb,.002,.998);
   vec2 rad=vec2(.0017,.0046)*(1.-.69*puddle);
   vec3 reflectedStreet=texture2D(reflection,uvWet).rgb*.36;
   reflectedStreet+=.16*(texture2D(reflection,uvWet+rad).rgb+texture2D(reflection,uvWet-rad).rgb+texture2D(reflection,uvWet+vec2(-rad.x,rad.y)).rgb+texture2D(reflection,uvWet+vec2(rad.x,-rad.y)).rgb);
   float paint=smoothstep(.22,.65,max(diffuseColor.r,diffuseColor.g));
   float reflectMix=(.066+.18*puddle+.28*pow(1.-dir.y,3.)+.21*basin)*(1.-.43*paint);
   outgoingLight*=mix(.21,.69,paint)*(.58+stone*.8)*vec3(.78,.85,.95);
   outgoingLight+=pow(max(0.,grit.b-.58),3.)*.51;
   outgoingLight+=reflectedStreet*reflectMix*vec3(.85,.94,1.);
   outgoingLight+=vec3(.63,.85,1.)*(.009*lip+crests+length(drops)*1.82*basin);
   #include <opaque_fragment>`)
 }
 street.material=water
 for(const road of district.streetExtensions||[])road.material=water
 for(const [b,r,m] of [[streets,.34,.46],[army,.38,.67],[ruins,.54,.32],[char,.61,.17],[ash,.47,.3]]){
  b.mesh.material=new T.MeshStandardMaterial({roughness:r,metalness:m,flatShading:true})
 }
 optics.mesh.material.color.setScalar(2.82);glass.mesh.material.color.setScalar(3.1)
 veins.mesh.material.color.setScalar(1.78);sparks.mesh.material.color.setScalar(2.5)
 const rainGeo=new T.BufferGeometry(),drops=[],weights=[]
 for(let i=0;i<4400;i++){
  const x=range(-21,21),y=range(0,22),z=range(-21,21)
  drops.push(x,y,z,x,y,z);weights.push(0,1)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3));rainGeo.setAttribute('tip',new T.Float32BufferAttribute(weights,1))
 const rainMat=new T.ShaderMaterial({
  uniforms:{t:seaClock,h:{value:V()},wind:{value:0},vortex:{value:V()}},transparent:true,depthWrite:false,
  vertexShader:`uniform float t,wind;uniform vec3 h,vortex;attribute float tip;varying float a;
  void main(){vec3 p=position;float s=fract(p.x*13.+p.z*73.);float speed=mix(13.,19.,s);
   float base=${openWorld?'max(0.,h.y-9.)':'0.'};
   p.y=base+mod(p.y-t*speed-base,22.);p.x=mod(p.x+t*1.44-h.x+21.,42.)-21.+h.x;p.z=mod(p.z-h.z+21.,42.)-21.+h.z;
   vec2 r=p.xz-vortex.xz;
   float influence=wind*(1.-smoothstep(2.,18.,length(r)));
   float spin=influence*(.7+.3*s)*p.y*.22;
   vec2 rot=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*r;
   p.xz=vortex.xz+rot*(1.-.3*influence)+vec2(rot.y,-rot.x)*(.063*influence*tip);
   p+=vec3(-.022-wind*.036,.16+.16*s,0.)*tip;
   float d=length(cameraPosition-p);
   a=(.044+.15*s)*mix(.27,1.,tip)*smoothstep(1.,6.,d)*(1.-smoothstep(14.,24.,d));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.71,.8,.9,a);}`
 })
 const shower=new T.LineSegments(rainGeo,rainMat);shower.frustumCulled=false;shower.renderOrder=6;scene.add(shower)
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const plane=new T.Mesh(new T.PlaneGeometry(2,2));plane.frustumCulled=false;screen.add(plane)
 const vs='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const filter=new T.ShaderMaterial({vertexShader:vs,depthTest:false,depthWrite:false,uniforms:{
  image:{value:null},radius:{value:new T.Vector2()},cut:{value:1}
 },fragmentShader:`varying vec2 uv0;uniform sampler2D image;uniform vec2 radius;uniform float cut;
 vec3 readImage(vec2 uv){
  vec3 c=texture2D(image,uv).rgb;
  float peak=max(max(c.r,c.g),c.b);
  return mix(c,min(c,vec3(5.))*smoothstep(.59,1.48,peak),cut);
 }
 void main(){
  vec3 c=readImage(uv0)*.227;
  c+=.316*(readImage(uv0+radius*1.4)+readImage(uv0-radius*1.4));
  c+=.0705*(readImage(uv0+radius*3.25)+readImage(uv0-radius*3.25));
  gl_FragColor=vec4(c,1.);
 }`})
 const film=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
  viewColor:{value:color.texture},depthMap:{value:color.depthTexture},bloom:{value:glow.texture},veil:{value:scatter.texture},
  pixel:{value:new T.Vector2()},cellSize:{value:1},rush:{value:0},pop:{value:0}
 },vertexShader:vs,fragmentShader:`
  ${celCode}
  uniform sampler2D depthMap,bloom,veil;uniform float rush,pop;
  varying vec2 uv0;
  float depthAt(vec2 p){return ${openWorld?'47.25/(675.-texture2D(depthMap,p).x*674.93)':'28./(400.-texture2D(depthMap,p).x*399.93)'};}
  float ao(float d){
   if(d>74.)return 1.;
   float amount=0.;
   vec2 dir=vec2(.92388,.38268);
   float r=clamp(.48/d,.003,.024);
   for(int i=0;i<12;i++){
    vec2 delta=dir*r*(.16+.07*float(i))*vec2(pixel.x/pixel.y,1.);
    float l=depthAt(uv0-delta),h=depthAt(uv0+delta);
    float k=min(l,h),edge=d-k,drop=d-max(l,h);
    amount+=smoothstep(.018,.19,edge)*(1.-smoothstep(.35,1.52,edge))*smoothstep(-.06,.015,drop);
    dir=mat2(-.737,.676,-.676,-.737)*dir;
   }
   return 1.-min(.43,amount*.065);
  }
  vec3 roll(vec3 x){
   vec3 a=max(x-.39,0.);
   return min(x,.39)+.61*(1.-exp(-a/.68));
  }
  void main(){
   float distance=depthAt(uv0);
   vec3 col=texture2D(viewColor,uv0).rgb;
   vec3 b=texture2D(bloom,uv0).rgb,l=texture2D(veil,uv0).rgb;
   vec3 fringe=(texture2D(viewColor,uv0+pixel).rgb+texture2D(viewColor,uv0-pixel).rgb+texture2D(viewColor,uv0+vec2(pixel.x,-pixel.y)).rgb+texture2D(viewColor,uv0+vec2(-pixel.x,pixel.y)).rgb)*.25;
   col+=clamp(col-fringe,-.11,.11)*mix(.13,-.46,smoothstep(23.,65.,distance));
   vec4 heroine=paintCel(uv0);
   // Short directional exposure at the periphery of a fast pass.
   vec2 ray=uv0-vec2(.50,.54);
   float streak=smoothstep(.25,.63,length(ray))*rush;
   if(streak>.01){
    vec2 flow=ray*.029*streak;
    col=mix(col,(texture2D(viewColor,uv0-flow).rgb+texture2D(viewColor,uv0-flow*.5).rgb)*.5,.58*streak);
   }
   col=mix(col*ao(distance),heroine.rgb,heroine.a)+(.23*b+.28*l)*(1.-.74*heroine.a);
   float g=dot(col,vec3(.21,.72,.07));col=mix(vec3(g),col,1.05);
   col=max(col,vec3(0.));
   col=roll(max(vec3(0.),col*vec3(1.06,1.06,1.028)-.006)+pop*.045);
   col+=vec3(.0014,.0023,.004);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 function blur(from,to,x,y,cut=0){
  plane.material=filter;filter.uniforms.image.value=from.texture
  filter.uniforms.cut.value=cut;filter.uniforms.radius.value.set(x/to.width,y/to.height)
  renderer.setRenderTarget(to);renderer.render(screen,ortho)
 }
 function environment(){
  const env=new T.WebGLCubeRenderTarget(256,{type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const cc=new T.CubeCamera(.25,255,env)
  rig.root.visible=street.visible=shower.visible=false
  cc.position.set(0,3,0);cc.update(renderer,scene)
  rig.root.visible=street.visible=shower.visible=true
  const maker=new T.PMREMGenerator(renderer)
  skyLight=maker.fromCubemap(env.texture);scene.environment=skyLight.texture;scene.environmentIntensity=.93
  maker.dispose();env.dispose()
 }
 let prepared=false,lost=false,skyLight=null
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
 canvas.addEventListener('webglcontextrestored',()=>{
  scene.environment=null;skyLight?.dispose();skyLight=null
  prepared=lost=false;renderer.shadowMap.autoUpdate=true
  if(mode==='pause'||mode==='end')draw(time,0)
 })
 function draw(t,force){
  if(lost||renderer.getContext().isContextLost())return
  if(!prepared){environment();prepared=true}
  const w=canvas.width,h=canvas.height
  if(w!==color.width||h!==color.height){
   color.setSize(w,h);reflected.setSize(max(1,Math.round(w*.67)),max(1,Math.round(h*.67)))
   high.setSize(w>>1,h>>1);glow.setSize(w>>1,h>>1);aura.setSize(w>>3,h>>3);scatter.setSize(w>>3,h>>3)
   film.uniforms.pixel.value.set(1/w,1/h)
  }
  seaClock.value=t;rainMat.uniforms.h.value.copy(player.p);rainMat.uniforms.wind.value=force
  if(storm)rainMat.uniforms.vortex.value.copy(storm.p)
  suction.value.set(storm?.p.x||0,storm?.p.z||0,t,force)
  view.position.copy(camera.position);view.position.y*=-1
  const forward=camera.getWorldDirection(V());forward.y*=-1
  view.up.set(0,1,0).applyQuaternion(camera.quaternion);view.up.y*=-1
  view.lookAt(forward.add(view.position));view.updateMatrixWorld()
  view.projectionMatrix.copy(camera.projectionMatrix)
  const clip=worldPlane.clone().applyMatrix4(view.matrixWorldInverse)
  const plane4=new T.Vector4(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
  const proj=view.projectionMatrix.elements
  const q=new T.Vector4((Math.sign(plane4.x)+proj[8])/proj[0],(Math.sign(plane4.y)+proj[9])/proj[5],-1,(1+proj[10])/proj[14])
  plane4.multiplyScalar(2/plane4.dot(q))
  proj[2]=plane4.x;proj[6]=plane4.y;proj[10]=plane4.z+1;proj[14]=plane4.w
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
  projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  // The reflected pass also updates the sun shadow. Restore the original
  // rig before the main view, even if WebGL aborts during the water pass.
  street.visible=shower.visible=false
  try{
   mirrorRig(true)
   renderer.setRenderTarget(reflected);renderer.render(scene,view)
  }finally{
   mirrorRig(false)
   street.visible=shower.visible=true
  }
  renderer.shadowMap.autoUpdate=false
  try{
   renderer.setRenderTarget(color);renderer.render(scene,camera)
  }finally{renderer.shadowMap.autoUpdate=true}
  blur(color,high,1,0,1);blur(high,glow,0,1);blur(glow,aura,1.7,0);blur(aura,scatter,0,1.7)
  plane.material=film;film.uniforms.pop.value=slam
  film.uniforms.cellSize.value=max(1,Math.round(h/517))
  film.uniforms.rush.value=air.active?clamp((player.v.length()-9)/19+.3*air.burst):0
  renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
 return {draw}
})()
