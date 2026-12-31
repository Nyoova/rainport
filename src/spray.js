// Particles follow the water surface, not screen space. A separate RNG keeps
// footprints, gusts and puddles out of combat rolls.
const rainWake=(()=>{
 const bits=batch(5400,true,false),track=new WeakMap(),active=[]
 const coating=bits.mesh.material
 coating.transparent=true;coating.opacity=.72;coating.depthWrite=false
 coating.color.setScalar(1.36)
 bits.mesh.renderOrder=5
 const rings=Array.from({length:16},()=>new T.Vector4(0,0,-10,0))
 let seed=71454,clock=0,cursor=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tint=[0x53728f,0xa6c3dc,0x86abc8,0x6d90ad,0xdff8ff,0x839bba,0xb9d6f4]
 function plume(p,r,strength,n,dir=null){
  if(openWorld&&p.y>3.8)return
  rings[cursor++%rings.length].set(p.x,p.z,time,min(2,strength))
  for(let i=0;i<n;i++){
   const a=rand()*TAU,d=r*(.61+.39*rand()),velocity=(.65+rand()*3.4)*strength
   const x=sin(a),z=cos(a),vx=x*velocity-(dir?dir.x*1.1:0),vz=z*velocity-(dir?dir.z*1.1:0)
   const crest=.54+.46*cos(9*a)
   active.push({t:0,x:p.x+x*d,z:p.z+z*d,vx,vz,vy:(.7+rand()*3.65)*(.83+.45*crest)*strength,
    c:tint[i%7],w:(.009+.023*rand())*sqrt(strength),phase:a})
  }
 }
 function foot(h,hero){
  const p=h.p,old=track.get(h)
  if(!old||clock<old.t){track.set(h,{x:p.x,z:p.z,t:clock,l:0,side:1,up:false});return}
  const dx=p.x-old.x,dz=p.z-old.z,m=hypot(dx,dz)
  if(p.y<.066&&old.up)plume(p,.23,.7,80)
  const slide=hero&&h.dash>0
  if(m<2&&m>.001&&(slide&&p.y<.58||p.y<.12)){
   old.l+=m
   const size=hero?1:h.size
   if(old.l>(slide?.26:.84*size)){
    old.side*=-1;old.l=0
    const d=old.side*.135*size,offset={x:p.x+d*dz/m,z:p.z-d*dx/m}
    plume(offset,.09*size,slide?.76:.41*size,slide?32:Math.round(17*size),{x:dx/m,z:dz/m})
   }
  }
  old.x=p.x;old.z=p.z;old.t=clock;old.up=p.y>.066
 }
 function draw(dt,t){
  clock=t;bits.begin()
  foot(player,true)
  for(const e of foes)if(!e.dead&&!e.carried&&e.kind!=='drone')foot(e,false)
  for(let i=active.length-1;i>=0;i--){
   const b=active[i],u=b.t+=dt,y=.047+u*(b.vy-8.3*u)
   if(y<.04){active[i]=active[active.length-1];active.pop();continue}
   const w=b.w*(1-.58*ease(u*14/b.vy))
   bits.put(b.x+b.vx*u,y,b.z+b.vz*u,w,w*(1+abs(b.vy-u*16.6)*.39),w,b.c,b.phase+3*u,b.phase,u)
  }
  if(storm&&(!openWorld||storm.p.y<1)){
   const a=storm,t=a.elapsed,s=a.scale*smooth(t/.75)*ease(a.time/.54)
   for(let i=0;i<1820&&s>.03;i++){
    const k=windSeed[i],h=(k.d+t*(.96+k.w*.56))%1,angle=k.a-t*2.3-h*1.4
    const crest=.49+.51*sin(angle*7+t*11.8)
    const r=(2.1+k.r*4.9)*(1-h*.54)*s
    const u=.05+((.06+1.43*k.t**3)*(.7+.3*crest)*sin(h*PI)+h*h*.63)*s
    const w=(.012+.039*k.w)*sin(h*PI)*s
    bits.put(a.p.x+r*sin(angle),u,a.p.z+r*cos(angle),w*(1.35+k.t*2.5),w,w,tint[i%7],0,angle,-.24-h*.4)
   }
  }
  bits.end()
 }
 return {plume,draw,rings,clear(){active.length=0;track.delete(player);for(const r of rings)r.z=-10}}
})()
