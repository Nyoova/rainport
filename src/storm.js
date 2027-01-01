// A bent spine shared by the funnel, the flying ink and caught objects.
const ease=q=>{const k=clamp(q);return k*k*(3-2*k)}
const smooth=x=>1-(1-clamp(x))**3
const ash=batch(80,false,false),veins=batch(16,true)
const funnelShadow=floorMark(softMap)
let storm=null
const wind=createWind()
// castSurface raises the targeting reticle 14 cm above the current deck.
// The four ground spells share its floor, even if the caster jumps away.
const spellDeck=p=>openWorld&&p.y>1?p.y-.14:0
function castTier(p,q){
 return !openWorld||abs(p.y-q.y)<=7&&!streetBlocked(up(p,.65),up(q,.65))
}
const windSeed=Array.from({length:2200},(_,i)=>({a:random()*TAU,r:random(),t:random(),d:random(),w:random(),v:random()}))
function axis(a,h,t,out=V()){
 const f=min(1,h/8)*min(1,a.elapsed*1.9),s=a.scale
 return out.set(a.p.x+s*f*(sin(t*1.48-h*.16)*2.9+sin(t*.85+h*.24)*1.45),
 a.p.y+s*h,a.p.z+s*f*(cos(t*1.23-h*.14)*2.7+sin(t*.76)*1.56))
}
// A stroke here is a flight path in metres, sampled from the same spine
// as the tumbling scenery. Only the width of the hairs is view-facing.
const inkGale=(()=>{
 let rng=17
 const fleck=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
 const bytes=new Uint8Array(256*256*4)
 for(let i=0;i<bytes.length;i++)bytes[i]=fleck()*256
 const tooth=new T.DataTexture(bytes,256,256)
 tooth.wrapS=tooth.wrapT=T.RepeatWrapping
 tooth.magFilter=T.LinearFilter;tooth.minFilter=T.LinearMipmapLinearFilter
 tooth.generateMipmaps=tooth.needsUpdate=true
 const wetPaper=`
  uniform sampler2D tooth;
  vec4 dab(vec2 xy){return texture2D(tooth,xy*(1./256.))-.5;}
  // A damp brush diffuses into pooled edges. Smaller pockets interrupt
  // the pigment in the middle of the stroke as the brush runs dry.
  vec3 bloom(vec2 xy){
   vec3 a=dab(xy).xyz;
   vec3 b=dab(2.7*xy+a.xy*.9).yzw;
   vec3 c=dab(7.8*xy+b.xz*2.).zxy;
   return a*.72+b*.46+c*.27+dab(19.*xy+c.xy).xwy*.18;
  }
 `
 const sheets=16,knots=138
 const strokeSeeds=Array.from({length:sheets},()=>({a:fleck()*TAU,t:fleck(),d:fleck(),r:fleck(),v:fleck(),w:fleck()}))
 const geo=new T.BufferGeometry(),count=sheets*knots*2
 const channel=(g,key,n,size)=>{
  const a=new T.BufferAttribute(new Float32Array(size*n),n)
  g.setAttribute(key,a.setUsage(T.DynamicDrawUsage))
  return a
 }
 const pos=channel(geo,'position',3,count),nib=channel(geo,'nib',4,count),style=channel(geo,'style',4,count)
 const uv=[],indices=[]
 for(let j=0;j<sheets;j++)for(let i=0;i<knots;i++){
  const k=2*(j*knots+i)
  uv.push(i/(knots-1),-1,i/(knots-1),1)
  if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
 }
 geo.setIndex(indices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mat=new T.ShaderMaterial({
  uniforms:{tooth:{value:tooth}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 nib,style;
   varying vec2 p;
   varying vec4 dye;
   void main(){
    p=uv;dye=style;
    vec4 v=modelViewMatrix*vec4(position,1.);
    vec3 d=mat3(modelViewMatrix)*nib.xyz;
    vec2 dir=d.xy*(-v.z)+d.z*v.xy;
    // Fade the width as a stroke points directly into the lens.
    v.xy+=vec2(-dir.y,dir.x)/max(.001+.16*length(v.xyz),length(dir))*uv.y*nib.w;
    dye.w*=smoothstep(.45,2.25,-v.z);
    gl_Position=projectionMatrix*v;
   }
  `,
  fragmentShader:wetPaper+`
   varying vec2 p;
   varying vec4 dye;
   void main(){
    vec2 coord=vec2(p.x*16.-dye.z,p.y*3.5)+dye.xy*65.;
    vec3 grain=bloom(coord);
    float hair=p.y+.28*grain.r+.11*grain.b;
    vec3 dry=dab(vec2(coord.x*.26,hair*19.+dye.x*29.)).rgb;
    vec3 fine=dab(vec2(coord.x,hair*75.+dye.y*36.)).rgb;
    float split=1.4*dry.x+.71*fine.y+.49*grain.y;
    float margin=.52-abs(hair)+.52*grain.b+.67*dry.y+.28*fine.z;
    float pool=smoothstep(-.17,.19,margin);
    float drag=1.-smoothstep(.06,.42,split+.26*abs(hair));
    float alpha=dye.w*pool*(.048+.952*drag)*smoothstep(.0,.085,p.x);
    if(dye.y>.5)alpha*=smoothstep(-.23,.31,grain.x+.42*dry.r+.36*fine.y);
    if(alpha<.02)discard;
    float milk=smoothstep(-.15,.51,.57*grain.y+split*.58+.35*hair);
    vec3 c=mix(vec3(.002,.004,.006),vec3(.31,.36,.35),milk*milk);
    if(dye.y>.5)c=mix(vec3(.45,.52,.5),vec3(.98,.93,.83),.76+grain.z*.42);
    gl_FragColor=vec4(c,alpha);
    #include <colorspace_fragment>
   }
  `})
 mat.forceSinglePass=true
 const skin=new T.Mesh(geo,mat)
 skin.visible=skin.frustumCulled=false;skin.renderOrder=5;scene.add(skin)

 // Each pool of diluted ink leaves tiny satellite drops and an uneven,
 // darker tide line. A second pass adds the spots flung out of the vortex.
 function drops(n,order){
  const g=new T.PlaneGeometry()
  g.setAttribute('stain',new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage))
  const m=new T.InstancedMesh(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{tooth:{value:tooth}},
   vertexShader:`
    attribute vec4 stain;
    varying vec4 dye;
    varying vec2 p;
    void main(){
     p=2.*uv-1.;
     dye=stain;
     vec4 v=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     v.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*p;
     dye.w*=smoothstep(.45,2.25,-v.z);
     gl_Position=projectionMatrix*v;
    }
   `,fragmentShader:wetPaper+`
    varying vec4 dye;
    varying vec2 p;
    void main(){
     vec3 f=bloom(p*3.+dye.xy*52.);
     float pool=length(p)+.39*f.x+.095*f.z;
     float rim=smoothstep(.44,.59,pool)*(1.-smoothstep(.6,.65,pool));
     float a=(1.-smoothstep(.36,.72+.09*f.z,pool))*.79+.56*rim;
     a+=smoothstep(.4,.46,f.y)*(1.-smoothstep(.62,.93,pool));
     float opacity=clamp(dye.w*a,0.,1.);
     if(opacity<.018)discard;
     vec3 dark=vec3(.004,.008,.009)+vec3(.018,.021,.025)*max(0.,f.z+.3-rim);
     vec3 c=dye.z<.29?dark:(dye.z<.7?vec3(.87,.84,.76):vec3(.66,.033,.006));
     gl_FragColor=vec4(c,opacity);
     #include <colorspace_fragment>
    }
   `
  }),n)
  m.frustumCulled=m.visible=false;m.renderOrder=order;m.count=0
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(m)
  const matrix=new T.Matrix4()
  return {
   begin(){m.visible=false;m.count=0},
   dab(p,r,ratio,a,q,tone,strength){
    if(r<=.001||strength<.01||m.count>=n)return
    const dx=r*cos(a),dy=r*sin(a)
    matrix.set(dx,-dy*ratio,0,p.x,dy,dx*ratio,0,p.y,0,0,1,p.z,0,0,0,1)
    g.attributes.stain.setXYZW(m.count,q.r,q.t,tone,strength)
    m.setMatrixAt(m.count++,matrix)
   },
   end(){
    if(!m.count)return
    m.visible=true
    for(const a of [m.instanceMatrix,g.attributes.stain]){
     a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
    }
   }
  }
 }
 const clouds=drops(78,3),spatter=drops(1372,6)
 const path=Array.from({length:knots},()=>V()),tangent=V(),drop=V(),widths=new Float32Array(knots)
 function begin(){
  skin.visible=false;clouds.begin();spatter.begin()
 }
 function draw(a){
  const s=a.scale,t=a.elapsed,end=a.time
  const lift=smooth(t/.76),strength=smooth(t/.23)
  // Pull tight, hesitate at the crest, then drive the ink down into the
  // paving. Keep the brush wet right through the frame before impact.
  const gather=ease((.6-end)/.29),fall=clamp((.32-end)/.32)**2
  const height=(.01+34*lift)*(1+.14*gather)*(1-.966*fall)
  const span=(.21+.79*lift)*(1-.39*gather+.54*fall)
  const sweep=t+.21*gather+.25*fall
  let idx=0
  for(let j=0;j<sheets;j++){
   const q=strokeSeeds[j],white=j===6||j===11||j===14
   const sweepUp=j<9,groundStroke=j>=13
   const root=j===0||j===1, angle=j*2.4-sweep*(2.22+.45*q.r)
   const fade=strength*(white? .8:root?1:.51+.38*q.d)
   for(let i=0;i<knots;i++){
    const v=i/(knots-1),w=1-v
    const h=height*(sweepUp?v**2.03:groundStroke? .014+v*v*(.04+.07*q.d):v**1.45*(.31+.34*q.t))
    const turn=groundStroke?2.66*v:(h*.36+v*3.22)
    const phi=angle+turn+.147*sin(turn*1.28+2*q.a+t*.56)
    const foot=(groundStroke?8.9:root?2.3:2.7+5.2*q.w)*exp(-h*(groundStroke? .71:1.29))
    const lobe=(1+.22*sin(5*v+j+t*1.27)+.16*sin(turn+t+q.a))
    const core=(root? .38:sweepUp? .86+q.v:1.8+2.2*q.v)+h*(.13+.064*q.r)
    const radius=s*span*(core*lobe+foot)*(groundStroke? .91-.7*v:1)
    const p=axis(a,h,t,path[i])
    p.x+=sin(phi)*radius;p.z+=cos(phi)*radius
    if(groundStroke)p.y+=s*(.33+.24*sin(2*phi))*(1-v)
    const pressure=(.55+.51*sin(PI*v)+.21*sin(v*17+j+t*.7))
    widths[i]=s*span*pressure*(root?2.28:white? .73:groundStroke? .72:.86+q.v*.89)*
     (1+h*.057)*sqrt(max(0,sin(PI*v)))*(.57+1.37*w)
   }
   for(let i=0;i<knots;i++){
    const p=path[i],k=idx++,l=idx++
    tangent.subVectors(path[min(knots-1,i+1)],path[max(0,i-1)]).normalize()
    pos.setXYZ(k,p.x,p.y,p.z);pos.setXYZ(l,p.x,p.y,p.z)
    nib.setXYZW(k,tangent.x,tangent.y,tangent.z,widths[i]);nib.copyAt(l,nib,k)
    style.setXYZW(k,q.t,white? .72:q.d*.49,sweep*(1.51+.37*q.v),fade);style.copyAt(l,style,k)
   }
  }
  pos.needsUpdate=nib.needsUpdate=style.needsUpdate=true
  skin.visible=true
  for(let j=0;j<1450;j++){
   const q=windSeed[j],wash=j<78,low=j%3===0||wash
   const phase=(q.t+t*(low? .54:.26)*(.69+.41*q.r))%1
   const h=(low?phase*height*(.11+.17*q.d):phase*height)+.07
   const angle=q.a-sweep*(2.12+.74*q.v)+h*.34
   const d=wash? .69+q.w*3.15:1.24+q.r*4.14
   const r=s*span*(d+.19*h+exp(-h*.65)*q.v*8.9)
   const m=axis(a,h,t,drop)
   m.x+=sin(angle)*r;m.z+=cos(angle)*r
   const fade=strength*ease(phase*10)*ease(6*(1-phase))
   const size=s*span*(wash? .98+q.w*2.13:(.029+.28*q.w**6)*(1+.046*h)*(j%7===0? .7:1))
   const tone=wash?0:j%87===0?1:j%7===0? .5:0
   ;(wash?clouds:spatter).dab(m,size,wash? .71:.37+.62*q.d,angle+.62,q,tone,fade*(wash? .38:1.4))
  }
  clouds.end();spatter.end()
  return span
 }
 return {begin,draw}
})()
function animateWind(dt,t,tip){
 inkGale.begin()
 ash.begin();veins.begin()
 const a=storm?.id==='wind'?storm:null
 funnelShadow.visible=!!a
 if(player.casting){
  for(let i=0;i<68;i++){
   const b=windSeed[i],f=t*(3+3*b.t)+b.a,r=(.12+.35*player.charge)*(.56+b.r)
   const k=(.009+.021*b.w)*(.42+player.charge*.68)
   ;(i%6?ash:veins).put(tip.x+r*sin(f),tip.y+r*.5*sin(1.5*f),tip.z+r*.65*cos(f),k,k,k*(1+2*b.d),i%6?[0x152327,0xb4210e,0xb54e12,0x186772][spellIndex]:spellBook[spellIndex].color,f,f*.7,f*.9)
  }
 }

 if(!a){ash.end();veins.end();return}
 const span=inkGale.draw(a)
 const u=a.elapsed,end=a.time,s=a.scale
 funnelShadow.position.copy(a.p);funnelShadow.position.y=spellDeck(a.p)+.081
 funnelShadow.scale.setScalar(19*s*span);funnelShadow.material.opacity=smooth(u/.33)
 if(u>a.arc&&end>.42){
  const h=range(6,13),v=axis(a,h,u),b=axis(a,1,u)
  v.x+=range(-3.4,3.4)*s;v.z+=range(-2,2)*s
  b.x+=range(-4.8,4.8)*s
  fx.ground.bolt(v,b,'void',.062*s);a.arc=u+range(.36,.71)
 }
 ash.end();veins.end()
}
function catchObject(a,obj,pos,bulk){
 if(obj.carried)return
 const k=a.held.length
 if(pos.y<.4)rainWake.plume(pos,bulk?1.32:.35,bulk?1.33:.72,bulk?182:40)
 obj.carried={v:pos.clone(),start:pos.clone(),delay:0,t:0,phi:Math.atan2(pos.x-a.p.x,pos.z-a.p.z),r:flat(pos,a.p),bulk,
  orbit:bulk?range(4,6.6):range(2.7,5.1),h:bulk?range(5.2,9.7):range(5.4,13),spin:range(1.1,2.1),id:k}
 a.held.push(obj)
}
function stormPhysics(a,dt){
 const {p,elapsed:t,time:left,scale:s}=a
 const radius=a.radius*smooth(t/.92)
 if(left>.72){
  if(!spellDeck(p))for(const o of props)if(o.hp>0&&!o.carried&&flat(p,o)<radius){
   if(o.kind==='car'&&a.level<1)continue
   catchObject(a,o,V(o.x,0,o.z),o.kind==='car')
   if(o.kind!=='cone'){wind.cue('crunch',s*.68);rattle(.12)}
  }
  for(const e of foes)if(!e.dead&&!e.carried&&flat(e.p,p)<radius&&castTier(p,e.p)){
   e.warn=0;e.cd=1.1
   if(e.kind==='boss'||e.kind==='guard'&&a.level<1)e.flinch=max(e.flinch,.52)
   else catchObject(a,e,e.p,false)
  }
 }
 a.tick-=dt
 if(a.tick<=0&&left>.48){
  a.tick=.52
  for(const e of foes)if(!e.dead&&(e.carried||flat(e.p,p)<radius&&castTier(p,e.p))){
   hit(e,(a.level===2?7:a.level===1?6:5),false)
  }
 }
 for(const o of a.held){
  const c=o.carried;if(!c||o.dead)continue
  c.t+=dt
  const phase=c.phi-c.t*(c.bulk?1.93:2.55)*smooth(c.t/1.09)
  const f=smooth(c.t/(c.bulk?1.88:1.53)),crash=ease((.58-left)/.55)
  const y=(c.h+1.75*sin(t*c.spin))*f,ax=axis(a,y,t),r=lerp(c.r,c.orbit*s,f)*(1+.4*crash)
  const q=c.v
  q.x=lerp(p.x,ax.x,f)+r*sin(phase)
  q.z=lerp(p.z,ax.z,f)+r*cos(phase)
  q.y=lerp(c.start.y,ax.y,f)*(1-crash)+spellDeck(p)*crash
  if(o.p){
   o.p.copy(q);o.tumble=c.t*c.spin*(1-crash);o.yaw=phase+1
  }else{
   o.x=q.x;o.z=q.z
   o.mat=rootMatrix(q,phase+o.yaw,c.t*c.spin*.5,c.t*c.spin)
  }
 }
 if(a.held.length)repaint()
}
function collapse(a){
 const {p,scale:s}=a
 for(const o of a.held){
  if(!spellDeck(p)&&(o.p||o.kind==='car'))rainWake.plume(o.p||o,o.p ? .43 : 1.6,o.p?1.06:1.51,o.p?62:240)
  o.carried=null
  if(o.p){o.tumble=0;o.p.y=spellDeck(p)+(o.kind==='drone'?2.85:0)}
  else smash(o,p)
 }
 let n=0
 for(const e of foes)if(!e.dead&&flat(e.p,p)<=a.radius*1.19&&castTier(p,e.p)){
  const force=e.kind==='boss'?1:7
  e.force.copy(e.p).sub(p).setY(0).normalize().multiplyScalar(force)
  e.warn=0;e.stun=.98;e.flinch=1
  hit(e,[31,76,140][a.level],true);n++
 }
 fx.ground.burst('void',p,6.7*s,V(0,1,0))
 if(!spellDeck(p)){crack(p,6.9*s,'void');rainWake.plume(p,4*s,1.38*s,600)}
 wind.cue('slam',s);boom(s,p,'void');flashLight.color.setHex(0xf6d799);WarAudio.reaction('crush',0)
 slow=.24;halt=.052;slam=1
 if(n>1)message('坠击  × '+n,1.2)
 storm=null;player.recovery=.32;player.release=.47
}
