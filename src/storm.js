// A bent spine shared by the funnel, the voxel wind bands and caught objects.
const ease=q=>{const k=clamp(q);return k*k*(3-2*k)}
const smooth=x=>1-(1-clamp(x))**3
const ash=batch(2300,false,false),veins=batch(1250,true)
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
function axis(a,h,t){
 const f=min(1,h/8)*min(1,a.elapsed*1.9),s=a.scale
 return V(a.p.x+s*f*(sin(t*1.48-h*.16)*2.9+sin(t*.85+h*.24)*1.45),
 a.p.y+s*h,a.p.z+s*f*(cos(t*1.23-h*.14)*2.7+sin(t*.76)*1.56))
}
function throat(y){return 1.12+.105*y+.0036*y*y+2.4*exp(-y*1.42)}
function funnelLayer(outside){
 const n=64,rings=108,points=new Float32Array((n+1)*(rings+1)*3),uv=[],tri=[]
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(points,3)
 pos.setUsage(T.DynamicDrawUsage)
 for(let j=0;j<=rings;j++){
  for(let i=0;i<=n;i++){
   uv.push(i/n,j/rings)
   const o=j*(n+1)+i
   if(j&&i)tri.push(o-n-2,o-n-1,o,o-n-2,o,o-1)
  }
 }
 geo.setIndex(tri);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',pos)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:!outside,
  uniforms:{tm:{value:0},veil:{value:0}},defines:{HALO:outside?1:0},
  vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float tm,veil;
  float hash(vec2 a){return fract(sin(dot(a,vec2(31.33,72.73)))*12373.6);}
  float fb(vec2 a){vec2 z=floor(a),w=fract(a);w=w*w*(3.-2.*w);return mix(mix(hash(z),hash(z+vec2(1,0)),w.x),mix(hash(z+vec2(0,1)),hash(z+1.),w.x),w.y);}
  void main(){
   float h=p.y,theta=p.x*6.2831853;
   float r=theta*3.-h*34.+tm*5.2+.51*sin(h*21.-tm*2.);
   vec2 st=vec2(cos(r)*1.23+sin(r)*.52, h*14.-tm*2.35+sin(r)*.72);
   float noise=fb(st)*.5+fb(st*2.6)*.32+fb(st*7.8)*.18;
   float streak=sin(r*2.+3.*noise-.7*sin(r*7.))*0.5+0.5;
   float light=(.32+.68*max(0.,cos(theta+1.4)))*.61+.39*noise;
   float shape=clamp(noise*.7+streak*.24+.16*cos(r),0.,1.);
   float value=floor((shape*.86+light*.39)*14.)/14.;
   vec3 c=mix(vec3(.004,.005,.019),vec3(.135,.107,.235),value*value);
   c+=vec3(.07,.017,.155)*pow(max(streak,0.),5.)*noise;
   float edge=1.-smoothstep(.72,1.,h);
   #if HALO==1
    float alpha=veil*edge*.57*smoothstep(.35,.8,shape);
    c=mix(vec3(.034,.014,.078),vec3(.395,.321,.54),shape*light);
   #else
    float alpha=veil*edge*(.89+.1*noise);
   #endif
   if(alpha<.025)discard;
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
  }`})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=outside?4:1;scene.add(mesh)
 return function(a,span,height,alpha){
  mesh.visible=!!a&&alpha>.02;if(!mesh.visible)return
  const t=a.elapsed
  mat.uniforms.tm.value=t;mat.uniforms.veil.value=alpha
  let k=0
  for(let j=0;j<=rings;j++){
   const h=j/rings*height,m=axis(a,h,t),radius=throat(h)*a.scale*span*(outside?1.55:1)
   for(let i=0;i<=n;i++){
    const v=i*TAU/n,phi=3*v-h*1.1+5.2*t
    const r=radius*(1+.115*sin(phi)+.086*cos(2*v-.67*h+t*3)+.042*sin(phi*3))
    pos.setXYZ(k++,m.x+r*sin(v),m.y,m.z+r*cos(v))
   }
  }
  pos.needsUpdate=true
 }
}
const coreShell=funnelLayer(false),haze=funnelLayer(true)
function animateWind(dt,t,tip){
 ash.begin();veins.begin()
 const a=storm?.id==='wind'?storm:null
 funnelShadow.visible=!!a
 if(player.casting){
  for(let i=0;i<68;i++){
   const b=windSeed[i],f=t*(3+3*b.t)+b.a,r=(.12+.35*player.charge)*(.56+b.r)
   const k=(.009+.021*b.w)*(.42+player.charge*.68)
   ;(i%6?ash:veins).put(tip.x+r*sin(f),tip.y+r*.5*sin(1.5*f),tip.z+r*.65*cos(f),k,k,k*(1+2*b.d),i%6?[0x271743,0x9b0929,0xa63504,0x3b7eab][spellIndex]:spellBook[spellIndex].color,f,f*.7,f*.9)
  }
 }
 if(!a){coreShell(null);haze(null);ash.end();veins.end();return}
 const u=a.elapsed,end=a.time,s=a.scale
 const grow=smooth(u/.86),fade=ease(end/.58),span=(.2+.8*grow)*(.22+.78*fade)
 const height=(.01+36*smooth(u/1.03))*(.19+.81*ease(end/.63))
 const strength=fade*smooth(u/.34)
 coreShell(a,span,height,strength);haze(a,span,height,strength)
 funnelShadow.position.copy(a.p);funnelShadow.position.y=spellDeck(a.p)+.081;funnelShadow.scale.setScalar(20*s*span)
 funnelShadow.material.opacity=strength
 for(let i=0;i<windSeed.length;i++){
  const q=windSeed[i],low=i>1500,cloud=i>1870
  const prog=(q.t+u*(low?.43:.19)*(.75+q.v*.63))%1
  const h=low?.15+prog*(cloud?3:7):prog*32
  if(h>height)continue
  const m=axis(a,h,u)
  const j=cloud||i%7===0,k=i%6===1
  const ang=q.a-u*(1.7+q.v*1.3)+h*.51
  const r=s*(low?(1+q.r*7.2)*(1-prog*.62):throat(h)*(j?1.33+q.r*1.16:1+q.r*.27))*span
  const w=.8*strength*s*(low?.04+.124*q.w:(.037+.16*q.w)*(1+h*.033))*(cloud?1.43:j?.46:1)
  const c=k?(i%2===0?0xb7a9f9:0x8f80d1):cloud?[0x363041,0x423848,0x675565,0x514557][i%4]:j?[0x151326,0x63505d,0x303039,0x977775,0x363048][i%5]:[0x100e22,0x242039,0x171628,0x392748,0x45315f,0x28213f,0x291935][i%7]
  const streak=k||(!j&&q.d>.4)
  ;(k?veins:ash).put(m.x+r*sin(ang),m.y,m.z+r*cos(ang),w*(streak?2.5:1),w*(k?.12:.78),w*(k?.32:.86),c,j?q.a+u:0,ang,j?q.d*2+u*2:-.15)
 }
 // Torn strips of rim light trace the helical air currents. The intervals
 // between strips stay open so airborne cars can be read against the sky.
 for(let j=0;j<16;j++){
  const h0=(j*1.72+u*3.7)%25
  let last
  for(let i=0;i<35;i++){
   const h=h0+i*.052
   if(h>height)break
   const v=j*4.2-u*2.7-i*.073
   const m=axis(a,h,u),r=s*span*throat(h)*(1.18+.24*(j%4))
   m.x+=sin(v)*r;m.z+=cos(v)*r
   if(last){
    const d=m.clone().sub(last),len=d.length(),w=.034*s*strength*sin(i*PI/35)
    veins.put(m.x-d.x*.5,m.y-d.y*.5,m.z-d.z*.5,len+.015,w,w,j%4?0x9b80d4:0xffe2ff,0,-Math.atan2(d.z,d.x),Math.asin(clamp(d.y/len,-1,1)))
   }
   last=m
  }
 }
 if(u>a.arc&&end>.42){
  const h=range(6,13),v=axis(a,h,u),b=axis(a,1,u)
  v.x+=range(-3.4,3.4)*s;v.z+=range(-2,2)*s
  b.x+=range(-4.8,4.8)*s
  fx.bolt(v,b,'void',.062*s);a.arc=u+range(.36,.71)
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
 fx.burst('void',p,6.7*s,V(0,1,0))
 if(!spellDeck(p)){crack(p,6.9*s);rainWake.plume(p,4*s,1.38*s,600)}
 wind.cue('slam',s);boom(s,p,'void');WarAudio.reaction('crush',0)
 slow=.24;halt=.052;slam=1
 if(n>1)message('坠击  × '+n,1.2)
 storm=null;player.recovery=.32;player.release=.47
}
