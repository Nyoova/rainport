// One rotating fractured shell per detail level. Illuminate the seams
// between basalt plates and leave the leading face dark against the wake.
const meteorArt=(()=>{
 const stone=batch(2800,false,false),fire=batch(3860,true,false)
 const lava=[0x891d0e,0xe53209,0xff6313,0xffb128,0xffef9a,0xfff9db]
 const rock=[0x251c28,0x38202a,0x4b2527,0x692929,0x9f3921]
 const seed=i=>{const a=sin(i*129.71+9.14)*6327;return a-Math.floor(a)}
 function shell(n){
  const cells=[],centers=[]
  for(let i=0;i<17;i++){
   const y=(i-8)/8.5,r=sqrt(1-y*y)
   centers.push([r*sin(2.4*i),y,r*cos(2.4*i)])
  }
  for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++)for(let z=-n;z<=n;z++){
   const r=hypot(x,y,z),j=seed(x*134+y*44+z)
   if(r>n+.32*j||r<n-1.16)continue
   let d=-2,b=-2
   for(const c of centers){
    const f=(x*c[0]+y*c[1]+z*c[2])/r
    if(f>d){b=d;d=f}else if(f>b)b=f
   }
   const edge=(d-b)*n+.13*j,hot=edge<.42||r<n-.84
   const step=1/n
   cells.push({x:x*step,y:y*step,z:z*step,w:step*(hot?1.02:1.09+j*.31),
    hot,c:hot?lava[edge<.12?5:edge<.23?4:edge<.36?3:1]:rock[edge<.61?4:Math.floor(4*j)]})
  }
  return cells
 }
 // A finer surface lattice, still hollow. The outer impact radii and
 // shard trajectories are independent of the voxel pitch.
 const small=shell(5),large=shell(10)
 // Soft atmospheric bleed in the rain is additive, never an opaque disc.
 const glowMap=(()=>{
  const c=document.createElement('canvas');c.width=c.height=96
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [k,v] of [[0,1],[.24,.62],[.52,.18],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+v+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new T.CanvasTexture(c)
 })()
 const halos=Array.from({length:6},()=>{
  const m=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,
   transparent:true,depthWrite:false,color:0xff671a}))
  m.visible=false;scene.add(m);return m
 })
 let halo=0,active=null
 function illuminate(p,r,alpha){
  const m=halos[halo++];if(!m)return
  m.visible=true;m.position.copy(p);m.scale.setScalar(r);m.material.opacity=alpha
 }
 function clear(){
  active=null
  for(const m of halos)m.visible=false
  for(const b of [stone,fire]){b.mesh.visible=false;b.begin()}
 }
 clear()
 function init(a){
  clear();active=a
  const count=[4,10,21][a.level],dir=a.dir||V(0,0,-1)
  const list=[]
  // Three concentric lanes: a precise centre strike, then two wider hits.
  for(let j=0;j<=count;j++){
   const final=j===count,b=j*2.39996,r=a.radius*[.07,.68,.43][j%3]
   const p=a.p.clone()
   if(!final){p.x+=sin(b)*r;p.z+=cos(b)*r}
   const skew=final?.42:.71*seed(j+24)-.36
   const path=V(-dir.z*skew+dir.x*.29,1,dir.x*skew+dir.z*.29)
   const radius=final?1.45+1.86*a.scale:(.54+.79*a.scale)*(.67+.56*seed(j))
   list.push({p,path,r:radius,b,final,at:final?a.life:.62+j*(a.life-1.32)/(count-1),
    duration:final?1.18:.84+.19*seed(j+1),done:false})
  }
  a.rain={list,damage:new Map()}
 }
 function strike(a,o){
  const {p,r,final}=o,s=a.scale
  const radius=final?a.radius*1.12:2.15+2.32*r
  const cap=[23,62,127][a.level]
  let n=0
  for(const e of foes){
   const d=flat(p,e.p)
   if(e.dead||d>radius||!castTier(p,e.p))continue
   const old=a.rain.damage.get(e)||0
   const dmg=final?[34,78,143][a.level]:min(cap-old,Math.round((6+15*s)*(1-.32*d/radius)))
   if(dmg<=0)continue
   if(!final)a.rain.damage.set(e,old+dmg)
   e.warn=0;e.stun=max(e.stun,final?.96:.22)
   const force=(e.kind==='boss'?.17:1)*(final?11:3.2)
   e.force.copy(e.p).sub(p).setY(0).normalize().multiplyScalar(force)
   hit(e,dmg,final);n++
  }
  if(!spellDeck(p))for(const b of props)if(b.hp>0&&!b.carried&&flat(p,b)<radius*(final?.79:.9)&&
    (b.kind!=='car'||a.level>0))smash(b,p)
  if(!spellDeck(p))crack(p,final?6.5*s:1.47*r)
  fx.burst('fire',p,final?6.2*s:1.48*r)
  if(!spellDeck(p))rainWake.plume(p,final?4*s:1.12*r,final?2*s:r,final?560:62)
  if(final){
   boom(s,p,'fire');wind.cue('slam',s);WarAudio.reaction('crush',0)
   slow=max(slow,.26);halt=max(halt,.06);slam=1
   if(n>1)message('星陨  × '+n,1.2)
  }else{
   rattle(.14*r);wind.cue('crunch',.41*r)
   flashLight.color.setHex(0xff7523);flashLight.position.copy(p);flashLight.position.y=spellDeck(p)+1.4
   flashLight.intensity=max(flashLight.intensity,36*r)
  }
 }
 function step(a,dt){
  if(active!==a)return
  for(const o of a.rain.list){
   if(o.final||o.done||a.elapsed<o.at)continue
   o.done=true
   if(a.time>.39){o.impact=a.elapsed;strike(a,o)}
  }
 }
 function finish(a){
  if(a!==active)return
  const list=a.rain.list
  strike(a,list[list.length-1])
  clear()
 }
 function draw(a,dt,t){
  if(!active)return
  if(a!==active){clear();return}
  halo=0;stone.begin();fire.begin()
  for(const o of a.rain.list){
   const {p,r,b,final,path,duration}=o
   if(o.impact){
    // Chunks spall out along the ground. Stagger the arc lengths so the
    // broad front of the pressure wave reads through the short flame.
    const age=(a.elapsed-o.impact)/.69
    if(age<1)for(let i=0;i<48;i++){
     const angle=2.4*i+b,z=seed(i+17),x=sin(angle),y=cos(angle)
     const d=r*(.54+smooth(age*.86)*(1.84+z*2.12))
     const height=spellDeck(p)+.117+r*(2.4+4*z)*age*(1-age)
     const w=r*(1-age)*(.035+.071*z)
     ;(i%3?fire:stone).put(p.x+x*d,height,p.z+y*d,w,w*(i%5?1.53:2.56),w*.84,
       i%3?lava[age>.62?1:age>.3?3:i%5?4:5]:rock[2],age*9+z,angle,-age*4)
    }
    continue
   }
   const remain=final?a.time:o.at-a.elapsed
   if(remain<=0||remain>duration+.18||o.done||!final&&a.time<remain+.39)continue
   const f=clamp(1-remain/duration),lit=smooth((duration+.18-remain)/.25)
   const ring=final?r*1.92:2.15+r*2.32
   for(let i=0;i<52;i++){
    const angle=i*TAU/52+b+t*.27
    const x=sin(angle),z=cos(angle)
    fire.put(p.x+ring*x,spellDeck(p)+.089,p.z+ring*z,ring*.113,.034,(.045+.067*f)*lit,
     i%4?0xff6e16:0xffd686,0,angle)
    if(!(i%4)){
     const d=ring*(1.17-.38*f)
     fire.put(p.x+d*x,spellDeck(p)+.102,p.z+d*z,.092*lit,.063,r*.42,lava[4],0,angle)
    }
   }
   if(f<=0)continue
   const h=(final?25:17)*(1-f*(.54+.46*f))
   const pos=p.clone().addScaledVector(path,h);pos.y+=r*.58
   const pose=rootMatrix(pos,t*2+b,t*1.4,b+t*.7,r)
   for(const v of final?large:small){
    const w=v.w
    ;(v.hot?fire:stone).put(v.x,v.y,v.z,w,w,w,v.c,0,0,0,pose)
   }
   illuminate(pos,6.3*r,.83)
   // A narrow incandescent bow around the nose. Small molten ribbons
   // fracture behind it, keeping the unlit rock legible in daylight.
   const normal=path.clone().normalize(),cross=V(1,0,0).cross(normal).normalize()
   const side=normal.clone().cross(cross)
   for(let i=0;i<36;i++){
    const phi=TAU*i/36+t*1.8
    const rad=(.92+.058*sin(phi*5+b))*r,dx=cos(phi)*rad,dz=sin(phi)*rad
    const depth=(-.405+.24*sin(3*phi+t*4))*r,w=r*(.078+.054*seed(i))
    fire.put(pos.x+cross.x*dx+side.x*dz+depth*normal.x,
     pos.y+cross.y*dx+side.y*dz+depth*normal.y,pos.z+cross.z*dx+side.z*dz+depth*normal.z,
     w,w*1.48,w,i%5?0xffbf45:0xfff7b3,phi,t*.71,phi)
   }
   // Flame tongues at different angular velocities envelope the core,
   // then narrow into a long stream of glowing grit and cold cinders.
   const n=final?690:172
   for(let i=0;i<n;i++){
    const u=(seed(i)+t*(.72+.32*seed(i+17)))%1,wake=(1-u)
    const theta=i*2.4+b+u*3.4+t*.73
    const spark=i%7===0,smoke=i%5===0&&u>.43
    const spread=r*((spark?1.7:1)*(.38+.67*wake)+.27*sin(11*u+theta))
    const y=r*(u*(final?7.9:10.6)*(.55+.65*seed(i+22))+.13)
    const k=r*(spark?.042:smoke?.24:.186)*(.33+.72*seed(i+82))*wake**.55
    const c=smoke?0x544147:spark?lava[4]:lava[Math.floor((.77+.23*seed(i))*wake*5)]
    const glint=.5+.5*cos(21*u+theta)
    ;(smoke?stone:fire).put(pos.x+y*path.x+spread*sin(theta),pos.y+y,
     pos.z+y*path.z+spread*cos(theta),k,k*(spark?5.3:1.8+.58*glint),k*.89,c,Math.atan(path.z),0,-Math.atan(path.x))
   }
  }
  for(let i=halo;i<halos.length;i++)halos[i].visible=false
  for(const b of [stone,fire]){b.mesh.visible=b.mesh.count>0;b.end()}
 }
 return {init,step,draw,finish,clear}
})()
