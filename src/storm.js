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
   // Lift the paper grain with the wind. Periodic domains keep the ribs
   // continuous across the cylinder's seam even during the final recoil.
   float spiral=theta-24.*h+tm*2.35+.37*sin(19.*h-1.6*tm);
   vec2 ink=vec2(sin(spiral)*1.8,cos(spiral)*2.2+h*6.-tm*.54);
   float wet=.53*fb(ink)+.33*fb(ink*3.1)+.14*fb(ink*10.);
   float track=spiral+wet*.68;
   float hairs=fb(vec2(36.*sin(track),42.*cos(track)+h*8.-tm*.72));
   float ripple=.46*sin(track*5.+h*7.)+.25*sin(13.*track)+.17*cos(track*21.+h*9.);
   float density=.67*wet+.31*hairs+.28*ripple;
   float feather=1.-smoothstep(.64+.19*wet,1.,h);
   float salt=smoothstep(.60,.83,density);
   float band=smoothstep(.05,.66,density);
   vec3 coal=vec3(.004,.007,.009), blueGrey=vec3(.081,.119,.127);
   vec3 c=mix(coal,blueGrey,band*band);
   c=mix(c,vec3(.94,.9,.78),salt*salt*.91);
   #if HALO==1
    // Let the city show through the dry edge. Broken flares follow the
    // actual rotating flank rather than sitting on a camera-facing card.
    float alpha=veil*feather*smoothstep(.38,.72,density)*(.62+.19*hairs);
    c=mix(coal,vec3(.79,.79,.70),salt*salt);
   #else
    float alpha=veil*feather*(.76+.21*wet);
   #endif
   if(alpha<.035)discard;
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
const windPen=fx.ground.brush(2200,5)
function paintWhorl(a,span,height,strength){
 const u=a.elapsed,s=a.scale,pen=windPen.stroke
 // Several separated swaths wrap the moving spine. Their thick heads
 // catch at street level before they taper and curl away at the crown.
 for(let j=0;j<16;j++){
  const angle=j*2.40-u*(2.51+.13*cos(j)),local=(j*.618+u*.18)%1
  const low=j<5
  const y0=low?.1+.47*j:local*24
  if(y0>=height)continue
  const reach=min(height-y0,low?3.1+1.8*sin(j+u*.7):6.5+.26*j)
  const k=strength*ease(reach*.65)*(low?1:ease(7*local)*ease(6*(1-local)))
  const at=(t,extra=0)=>{
   const y=y0+t*reach, v=angle+t*(low?4.86:5.42)+.17*sin(3*t+j)
   const r=span*s*(throat(y)*(1.34+.12*cos(j+2*t))+(low?4.86*(1-t)**2:.84+cos(j))+.15*sin(v*3)+extra)
   const m=axis(a,y,u)
   m.x+=sin(v)*r;m.z+=cos(v)*r
   return m
  }
  const w=(low?.26+.22*(j%2):.32+.014*y0)*s*k
  pen(47,t=>at(t),w,j%3===1?0x172a2c:0x050d10,.94*k,j%2===1)
  pen(47,t=>at(t,.17+.12*sin(t*7)),w*(j%3?.18:.33),j%4?0xfffae0:0xe6ad54,.84*k,true)
  if(j%2===0)pen(34,t=>at(t,.57),w*.14,j%4===0?0xb6240b:0x0c1717,.94*k)
 }
 // The trailing edge of the wash skims the wet stones, broken into arcs.
 for(let j=0;j<5;j++){
  const b=j*2.4-u*1.62,r0=s*span*(6.5+.68*j)
  const line=(q,edge=0)=>{
   const b1=b+3.4*q,r=r0*(1-.56*q)+edge*s
   return V(a.p.x+cos(b1)*r,a.p.y+s*(.02+.56*q*q+.09*sin(13*q+j)),a.p.z+sin(b1)*r)
  }
  pen(34,t=>line(t),.18*s*strength,0x09181a,.82*strength)
  pen(34,t=>line(t,.09),.043*s*strength,j===2?0xefa33e:0xfffcda,.85*strength)
 }
 windPen.end()
}
function animateWind(dt,t,tip){
 windPen.begin()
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
 if(!a){coreShell(null);haze(null);ash.end();veins.end();return}
 const u=a.elapsed,end=a.time,s=a.scale
 const grow=smooth(u/.86),fade=ease(end/.58),span=(.2+.8*grow)*(.22+.78*fade)
 const height=(.01+36*smooth(u/1.03))*(.19+.81*ease(end/.63))
 const strength=fade*smooth(u/.34)
 coreShell(a,span,height,strength);haze(a,span,height,strength)
 paintWhorl(a,span,height,strength)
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
  const w=.8*strength*s*(low?.032+.103*q.w:(.029+.092*q.w)*(1+h*.033))*(cloud?1.43:j?.46:1)
  const c=k?(i%5?0xede6ce:0xe8a642):cloud?[0x061519,0x182429,0x4b5a54,0x2b3635][i%4]:
   j?[0x0b1419,0x524b3c,0x11191b,0xba250c,0x314343][i%5]:[0x0b1112,0x111718,0x0e1314,0x223033,0x3a4040,0x030708,0x0e1415][i%7]
  const streak=k||(!j&&q.d>.4)
  ;(k?veins:ash).put(m.x+r*sin(ang),m.y,m.z+r*cos(ang),w*(streak?2.5:1),w*(k?.12:.78),w*(k?.32:.86),c,j?q.a+u:0,ang,j?q.d*2+u*2:-.15)
 }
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
