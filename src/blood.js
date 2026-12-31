// The Court of Thorns. All bolts use a shared, faceted crystal mesh. The
// aperture and the ground lie on different planes; each flight joins a
// specific point in the moving pattern above to a fixed impact below.
const bloodArt=(()=>{
 const silver=0xfff3ed,scarlet=0xff123e,ruby=0x8a0023
 const rand=n=>{const k=sin(172.38*n+.32)*5927.73;return k-Math.floor(k)}
 const light=batch(2100,true,false),shade=batch(460,true,false)
 const dir=V(),at=V(),top=V(),low=V(),yAxis=V(0,1,0),quat=new T.Quaternion()
 const scale=V(),matrix=new T.Matrix4()
 function crystal(){
  const g=new T.BufferGeometry(),pos=[],col=[],c=new T.Color()
  function triangle(a,b,d,hex,polish=0){
   c.set(hex);pos.push(...a,...b,...d)
   col.push(c.r+polish,c.g+.63*polish,c.b+.47*polish)
   for(let k=1;k<3;k++)col.push(c.r,c.g,c.b)
  }
  // Crimson broadhead, silver tang, split black flights. The tip is
  // exactly at the local origin, so the flare lands on the last frame.
  const rings=[[0,0],[.24,1],[.18,.31],[.255,.17],[.74,.105],[.78,.32],[.81,.17],[1,0]]
  const facets=[[0x52011e,scarlet,0xff9782,0xae0034],[0x230821,ruby,0xde1236,0x370319],
   [0xffbec4,0x571832,silver,0xc4637a],[0x340417,scarlet,silver,ruby],
   [ruby,scarlet,silver,0xfa4565],[0xb8667e,silver,0xff333b,ruby],[0x250f22,0x990e30,scarlet,0x59002a]]
  const point=([y,r],j)=>[r*cos(j*PI/2),y,r*sin(j*PI/2)]
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<4;j++){
   const a=point(rings[i],j),b=point(rings[i],j+1),d=point(rings[i+1],j),e=point(rings[i+1],j+1)
   if(i===0){
    // Keep the broadhead silhouette. A narrow bevel runs down each
    // cutting edge and catches a pale reflection at the point.
    const ridge=[d[0]*.89+e[0]*.11,d[1],d[2]*.89+e[2]*.11]
    triangle(a,d,ridge,j%2?0xff994d:0xffdae2,.42)
    triangle(a,ridge,e,facets[i][j],.33)
   }else{
    triangle(a,b,d,facets[i][j]);triangle(b,e,d,facets[i][j])
   }
  }
  for(const k of [-1,1]){
   triangle([0,.71,0],[k*.7,.98,0],[0,.89,0],0x26091f)
   triangle([0,.72,0],[k*.7,.98,0],[k*.38,.81,0],scarlet)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),560)
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
  return m
 }
 const arrows=crystal()
 function spear(tip,tail,r){
  dir.subVectors(tail,tip)
  const len=dir.length()
  if(len<.01||r<.002||arrows.count>=560)return
  quat.setFromUnitVectors(yAxis,dir.multiplyScalar(1/len))
  matrix.compose(tip,quat,scale.set(r,len,r))
  arrows.setMatrixAt(arrows.count++,matrix)
 }
 function seal(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  c.translate(512,512);c.lineJoin='round'
  const wine='#2e071aff',red='#ff1849',pale='#ffd9d2'
  function ink(color,w){
   c.lineWidth=w+5;c.strokeStyle=wine;c.stroke()
   c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function arc(r,w,color){
   c.beginPath();c.arc(0,0,r,0,TAU);ink(color,w)
  }
  function path(xy,w,color){
   c.beginPath()
   for(let j=0;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1])
   ink(color,w)
  }
  c.beginPath();c.arc(0,0,452,0,TAU);c.arc(0,0,376,0,TAU,true)
  c.fillStyle='#3a011ab0';c.fill()
  arc(461,6,pale);arc(448,11,red);arc(372,6,red);arc(348,3,pale);arc(170,7,red);arc(163,3,pale)
  for(let i=0;i<96;i++){
   c.rotate(TAU/96)
   path([0,391,0,i%3?411:433],i%3?3:5,i%3?pale:red)
  }
  for(let i=0;i<12;i++){
   c.rotate(PI/6)
   path([-164,44,0,342,164,44],6,red)
   path([0,347,-26,423,0,498,26,423,0,347],5,pale)
   path([0,492,0,391],8,red)
   path([0,302,-44,187,0,86,44,187,0,302],4,pale)
  }
  arc(63,9,red)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(diskGeom,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false}))
  m.material.forceSinglePass=true;m.renderOrder=3;scene.add(m)
  return m
 }
 let sigil
 function clear(){
  for(const m of [arrows,light.mesh,shade.mesh]){m.visible=false;m.count=0}
  if(sigil)sigil.visible=false
 }
 clear()
 function init(a){
  if(!sigil)sigil=seal()
  clear()
  const count=[3,7,12][a.level],height=3.6+7.9*a.scale
  const axis=a.dir.clone().setY(0).normalize()
  if(!axis.lengthSq())axis.set(0,0,-1)
  const side=V(-axis.z,0,axis.x)
  const center=up(a.p,height).addScaledVector(side,-height*.42).addScaledVector(axis,height*.16)
  const north=axis.clone().multiplyScalar(.87).setY(-.493).normalize()
  const plane=new T.Matrix4().makeBasis(side,north,V().crossVectors(side,north))
  const shots=[]
  const volleyTime=(a.life-1.18)/(count-1)
  for(let k=0;k<count;k++){
   const n=13+13*a.level
   for(let j=0;j<n;j++){
    const seed=k*81+j,t=TAU*rand(seed+3),d=j===0?0:sqrt((j+.4)/n)*a.radius
    const dur=.29+rand(seed+9)*.12
    const to=a.p.clone().addScaledVector(side,d*cos(t)).addScaledVector(axis,d*sin(t))
    const from=center.clone().addScaledVector(side,.68*d*cos(t)).addScaledVector(north,.68*d*sin(t))
    shots.push({from,to,dur,impact:.54+k*volleyTime+(j===0?0:rand(seed+123)*.21),seed,
     length:(j===0?5.8:2+1.85*rand(seed+11))*(.45+.55*a.scale),size:j===0?.56:.14+.11*rand(seed+2)})
   }
  }
  a.blood={count,center,rotation:new T.Quaternion().setFromRotationMatrix(plane),shots,volleyTime,index:0}
  wind.cue('lift',.53*a.scale)
 }
 function strikeRing(a,last){
  const {p,radius:r,level,scale:s,blood:b}=a
  const heavy=last||b.index%3===0
  const dmg=last?[31,66,94][level]:[8,11,13][level]
  for(const e of foes){
   if(e.dead||flat(e.p,p)>r*(last?1.13:1)||!castTier(p,e.p))continue
   if(heavy){
    e.warn=0;e.stun=last?.82:.21
    e.force.subVectors(e.p,p).setY(0).normalize().multiplyScalar((last?9:1.6)*(e.kind==='boss'?.21:1))
   }
   hit(e,dmg,heavy)
  }
  // Break street furniture in an expanding front, spreading fragmentation
  // over several beats instead of rebuilding every vehicle on the first.
  const limit=r*(last?1:.31+.71*(b.index+1)/b.count)
  if(!spellDeck(p))for(const o of props)if(o.hp>0&&!o.carried&&flat(o,p)<limit&&(level||o.kind!=='car'))smash(o,p)
  if(!last){
   if(!spellDeck(p))rainWake.plume(p,s*.45,s*.79,38)
   wind.cue('crunch',s*(heavy?.85:.49))
   rattle((heavy?.22:.095)*s)
   flashLight.position.copy(up(p,1.7));flashLight.color.setHex(0xff1041);flashLight.intensity=max(flashLight.intensity,42*s)
   if(heavy&&!spellDeck(p))crack(p,1.8*s)
  }
 }
 function step(a,dt){
  const b=a.blood
  while(b.index<b.count&&a.time>.44&&a.elapsed>=.54+b.index*b.volleyTime){
   strikeRing(a,false);b.index++
  }
 }
 function crown(p,r,v,w,n,full=false){
  if(v<=0||v>=1)return
  const lift=sin(PI*v),size=r*(.18+.82*smooth(v)),floor=spellDeck(p)
  for(let j=0;j<n;j++){
   const a=TAU*j/n,x=sin(a),z=cos(a),tr=rand(j+19)
   const reach=size*(1+.036*sin(9*a+v*6))
   const h=w*lift*(.17+.59*tr+.23*cos(5*a+v*8))
   const dx=p.x+x*reach,dz=p.z+z*reach
   light.put(dx,floor+.12,dz,reach*6.5/n,.062*lift,.134*lift,j%4?scarlet:silver,0,a)
   if(h>.03){
    shade.put(dx,floor+.1+h*.45,dz,reach*5.85/n,h,.095*lift,j%3?ruby:0x3b081d,.26,a)
    light.put(dx+x*h*.14,floor+.11+h,dz+z*h*.14,reach*5/n,.04*lift,.1*lift,j%8?scarlet:0xff9bad,.26,a)
    if((full||j%3===1)&&tr>.28){
     at.set(dx,floor+.03,dz)
     top.set(dx+x*h*.61,floor+.09+h*(1.38+tr),dz+z*h*.61)
     spear(top,at,w*.139*lift)
    }
   }
  }
 }
 function draw(a,dt,t){
  if(!a||!a.blood){clear();return}
  const {elapsed:u,time:left,scale:s,radius:r,blood:b}=a
  const fade=ease(left/.39),open=smooth(u/.51)*fade
  sigil.visible=true;sigil.position.copy(b.center)
  sigil.scale.setScalar(r*1.68*open);sigil.material.opacity=.96*open
  sigil.quaternion.copy(b.rotation);sigil.rotateZ(-u*.45)
  light.begin();shade.begin();arrows.count=0
  light.mesh.visible=shade.mesh.visible=arrows.visible=true
  for(const q of b.shots){
   const v=u-q.impact
   if(v< -q.dur||v>.58)continue
   const w=q.size*(.52+.48*s)*fade
   if(v<0){
    const f=1+v/q.dur,k=smooth(f*4)
    low.lerpVectors(q.from,q.to,f*(.49+.51*f))
    top.subVectors(q.from,q.to).normalize().multiplyScalar(q.length*k).add(low)
    spear(low,top,w)
    // Offset the afterimage behind the tang rather than through the head.
    const run=top.distanceTo(low)*1.56
    if(run>.001){
     const theta=Math.atan2(dir.x,dir.z),pitch=-Math.asin(clamp(dir.y,-1,1))
     // A contiguous taper, with a tiny glint chasing the nock. Three
     // thinner segments share the existing emissive batch.
     const pulse=.5+.5*cos(21*f+q.seed)
     for(let n=0;n<3;n++){
      const width=w*(.159-.043*n)
      at.copy(top).addScaledVector(dir,run*(n+.5)/3)
      const tone=n===2?ruby:n===1?scarlet:pulse>.74?silver:0xff5971
      light.put(at.x,at.y,at.z,width,width,run*.335,tone,pitch,theta)
     }
    }
   }else{
    const k=smooth(v/.079)*ease((.58-v)/.34),h=q.length*.43*k
    top.subVectors(q.from,q.to).normalize().multiplyScalar(h).add(q.to)
    spear(top,q.to,w*k)
    if(v<.26){
     const f=v/.26
     for(let j=0;j<4;j++){
      const ang=q.seed+j*1.57,d=f*(.62+rand(q.seed+j)*1.24)*s
      const c=(1-f)*w
      light.put(q.to.x+d*sin(ang),spellDeck(q.to)+.09+sin(PI*f)*(.4+.56*rand(q.seed-j))*s,q.to.z+d*cos(ang),c*.35,c*.39,c*1.84,j===0?silver:scarlet,2*f-.85,ang)
     }
    }
   }
  }
  // Counter-rotating orbit of garnets hung below the upper rosette.
  for(let j=0;j<24;j++){
   const angle=j*TAU/24+u*.61
   at.set(cos(angle),sin(angle),0).applyQuaternion(b.rotation).multiplyScalar(.76*open*r).add(b.center)
   top.copy(at);top.y+=.42*s*open
   low.copy(at);low.y-=(j%3?.58:1.46)*s*open
   spear(low,top,.24*s*open)
  }
  for(let j=max(0,b.index-2);j<b.index;j++){
   const age=u-.54-j*b.volleyTime
   crown(a.p,r,age/.69,(j%3?.78:1.48)*s*fade,120)
  }
  if(left<.61){
   const f=clamp(1-left/.61)
   top.copy(b.center);low.lerpVectors(top,a.p,smooth(f*1.78))
   spear(low,top,1.12*s*ease(left/.15))
   crown(a.p,r*1.1,(f-.32)/.76,3.8*s,144,true)
   crown(a.p,r*.81,(f-.47)/.62,2.54*s,112,true)
  }
  light.end();shade.end()
  arrows.instanceMatrix.clearUpdateRanges()
  if(arrows.count){
   arrows.instanceMatrix.addUpdateRange(0,arrows.count*16)
   arrows.instanceMatrix.needsUpdate=true
  }
 }
 function finish(a){
  const {p,scale:s}=a
  strikeRing(a,true)
  if(!spellDeck(p)){crack(p,s*6.6);rainWake.plume(p,s*3.27,1.52*s,468)}
  fx.burst('blood',p,6.8*s,yAxis)
  wind.cue('slam',s);boom(s,p,'fire');flashLight.color.setHex(0xff1237)
  WarAudio.reaction('crush',0)
  slow=.2;halt=.045;slam=.94
  clear()
 }
 return {init,step,draw,finish,clear}
})()
