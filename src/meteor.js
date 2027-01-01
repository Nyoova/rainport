// 星陨. A distant knot of ink accelerates along a bent brushstroke.
// The painted wake samples the same 3D curve as the stone and ends at
// its exact combat point. Displaced water and rubble stay in world space.
const meteorArt=(()=>{
 const seed=i=>{const a=sin(i*129.71+9.14)*6327;return a-Math.floor(a)}
 const soot=0x080e12,rust=0x851e13,verm=0xcf3213,bone=0xfff6df
 const pen=fx.ground.brush(5200,6),wash=fx.ground.pool(700,5)
 const grain=(()=>{
  const data=new Uint8Array(256*256)
  for(let i=0;i<data.length;i++)data[i]=seed(i+4096)*256
  const g=new T.DataTexture(data,256,256,T.RedFormat)
  g.wrapS=g.wrapT=T.RepeatWrapping;g.magFilter=T.LinearFilter
  g.generateMipmaps=true;g.minFilter=T.LinearMipmapLinearFilter;g.needsUpdate=true
  return g
 })()
 function field(g,material,n=24){
  const m=new T.InstancedMesh(g,material,n)
  m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(m)
  return m
 }
 function crag(){
  // The hammered outline turns with the body. Grain and the seams are
  // evaluated in the same object-space coordinates, even in reflections.
  const g=new T.IcosahedronGeometry(1,11),p=g.attributes.position,v=V()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   const {x,y,z}=v
   v.multiplyScalar(.967+.076*sin(5*x+3*y)*cos(5*z)+.068*sin(9*y-6*z+x)+.049*cos(4*y+17*z-13*x))
   p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  const cells=[]
  for(let j=0;j<15;j++){
   const y=(j-7)/7.5,r=sqrt(1-y*y)
   cells.push(V(r*sin(j*2.4),y,r*cos(j*2.4)))
  }
  return field(g,new T.ShaderMaterial({
   uniforms:{grain:{value:grain},plates:{value:cells}},
   vertexShader:`
    varying vec3 stone,facet,sight;
    void main(){
     stone=position;facet=mat3(instanceMatrix)*normal;
     vec4 p=instanceMatrix*vec4(position,1.);
     sight=cameraPosition-p.xyz;
     gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
   fragmentShader:`
    uniform sampler2D grain;
    uniform vec3 plates[15];
    varying vec3 stone,facet,sight;
    float ink(vec2 p){return texture2D(grain,p/256.).r-.5;}
    void main(){
     vec3 n=normalize(facet),eye=normalize(sight);
     vec2 xy=stone.xy+vec2(.73,-.45)*stone.z;
     float soft=ink(xy*8.1),broken=ink(stone.yz*21.1),speck=ink(xy*92.);
     // Chisel marks cross the fracture pattern with a lighter dry brush.
     vec2 rake=vec2(xy.x-xy.y*.46+soft*.055,xy.y);
     float hatch=ink(rake*vec2(108.,11.))+speck*.5;
     vec3 line=normalize(stone+vec3(soft,broken,ink(stone.xz*7.))*.116);
     float d=-2.,b=-2.;
     for(int i=0;i<15;i++){
      float q=dot(line,plates[i]);
      b=max(b,min(d,q));d=max(d,q);
     }
     float gap=d-b;
     float rim=abs(dot(eye,n));
     float light=dot(n,vec3(.52,.79,-.31))*.5+.5;
     float inkLevel=light*.69+soft*.35+broken*.19+hatch*.36;
     vec3 c=mix(vec3(.001,.003,.005),vec3(.069,.083,.08),smoothstep(.36,.71,inkLevel));
     // Carved slate ridges and parallel strokes of reserve white. The
     // cinnabar only breaks through at the pressure edge of the rock.
     float brush=smoothstep(.58,.83,inkLevel+hatch*.65);
     c=mix(c,vec3(.73,.69,.54),brush*.87);
     float w=.006+.012*hatch;
     float seam=1.-smoothstep(w,w+min(.012,.54*fwidth(gap)),gap);
     float cut=smoothstep(.17,.5,soft+.67*broken+.19);
     c=mix(c,vec3(.79,.04,.007),seam*cut);
     c=mix(c,vec3(.88,.055,.01),1.-smoothstep(.08,.27,rim+hatch*.4));
     c=mix(c,vec3(1.,.91,.67),1.-smoothstep(.02,.093,rim+soft*.31));
     gl_FragColor=vec4(c,1.);
    }`
  }))
 }
 const rock=crag(),tool=new T.Object3D()
 rock.name='Rainstones'
 let active=null
 function clear(){
  active=null;rock.count=0;rock.visible=false
  pen.begin();wash.begin()
 }
 clear()
 function init(a){
  clear();active=a
  const count=[4,10,21][a.level],dir=a.dir||V(0,0,-1),right=V(-dir.z,0,dir.x)
  const list=[]
  for(let j=0;j<=count;j++){
   const final=j===count,b=j*2.39996,r=a.radius*[.07,.68,.43][j%3]
   const p=a.p.clone()
   if(!final){p.x+=sin(b)*r;p.z+=cos(b)*r}
   const radius=final?1.45+1.86*a.scale:(.54+.79*a.scale)*(.67+.56*seed(j))
   const at=final?a.life:.62+j*(a.life-1.32)/(count-1)
   const length=final?112:67+34*seed(j+19)
   const angle=final?-1:j%2?-1:1,height=length*(final?.264:.209+.097*seed(j+31))
   const origin=dir.clone().multiplyScalar(length).addScaledVector(right,
    angle*(final?24:9+20*seed(14+j))).setY(height)
   const bow=right.clone().multiplyScalar(-angle*(final?15:1+8*seed(j+27))).setY(final?5:1+5*seed(j+53))
   list.push({p,r:radius,b,final,at,origin,bow,
    duration:min(at,final?1.55:.92+.36*seed(j+1)),done:false})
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
  if(!spellDeck(p))crack(p,final?6.5*s:1.47*r,'fire')
  fx.ground.burst('fire',p,final?8.7*s:1.67*r)
  if(!spellDeck(p))rainWake.plume(p,final?4*s:1.12*r,final?2*s:r,final?560:62)
  if(final){
   boom(s,p,'fire');wind.cue('slam',s);WarAudio.reaction('crush',0)
   slow=max(slow,.29);halt=max(halt,.076);slam=1
   if(n>1)message('星陨  × '+n,1.2)
  }else{
   thump(p,.105*r)
   rattle(.11*r);wind.cue('crunch',.41*r)
   flashLight.color.setHex(0xf1a044);flashLight.position.copy(p);flashLight.position.y=spellDeck(p)+1.4
   flashLight.intensity=max(flashLight.intensity,36*r)
  }
 }
 function step(a,dt){
  if(active!==a)return
  for(const o of a.rain.list){
   if(o.final){
    // Recast compresses the remaining journey, including any portion
    // already covered. It never teleports the stone down from midair.
    if(a.timerMax&&!o.fast){
     o.fast={start:clamp((a.elapsed-dt-o.at+o.duration)/o.duration),time:a.timerMax}
    }
    if(a.time<=.49&&!o.rushing){o.rushing=true;wind.cue('zip',1)}
    continue
   }
   if(o.done||a.elapsed<o.at)continue
   o.done=true
   if(a.time>.39){o.impact=a.elapsed;strike(a,o)}
  }
 }
 function finish(a){
  if(a!==active)return
  strike(a,a.rain.list.at(-1))
  clear()
 }
 function locus(o,u){
  const f=clamp(u),d=1-f*(.18+.82*f**1.39)
  const p=o.p.clone().addScaledVector(o.origin,d).addScaledVector(o.bow,4*d*(1-d))
  p.y+=o.r*.51
  return p
 }
 function cloud(o,f,p,w,t){
  const {final,b}=o
  const depth=final?1.42:1
  // Broad diluted body, split bristle edges, streaks of paper and red.
  // Past positions retrace the arc instead of pointing along a tangent.
  const span=min(f,(final?.52:.36)*depth)
  const signs=final?18:8
  for(let i=0;i<signs;i++){
   const theta=i*2.4+b,rad=seed(i+23)+.46
   const tint=i%5===2?verm:i%5===3?bone:i%5===4?rust:soot
   const width=i===0?1.49:i%5===3?.069:i%5===2?.28:i%5===4?.12:.47
   const end=span*(.6+.4*seed(i))
   pen.stroke(final?29:15,q=>{
    const a=theta+.43*sin(7*q+theta+t*3)+q*.73
    const d=w*(.81+q*.94)*rad*(i===0?.18:1)
    const m=locus(o,f-end*q)
    m.x+=d*cos(a);m.y+=d*sin(a)
    return m
   },w*width,tint,i%5===3?.95:.89,i%2===0)
  }
  const n=final?114:33
  for(let i=0;i<n;i++){
   const z=seed(i+83),u=(seed(i)+t*(.48+.17*z))%1
   const q=locus(o,f-span*u),a=i*2.4+b+u*2
   const k=(i%3?1.42+2.28*u:.43+1.83*u)*w*(.72+.72*z)
   q.x+=k*sin(a);q.y+=k*cos(a);q.z+=k*.55*sin(i)
   const size=(i%3?.075+.29*z*z:1+2.23*z)*w*(1-.4*u)
   wash.dab(q,size,size*(.38+.6*z),a,i%6===0?rust:i%8?soot:verm,(1-u)*.96,i)
  }
  // A ragged pressure lip makes the leading edge readable head-on.
  for(let i=0;i<(final?6:3);i++){
   const start=b+i*2.4+t*1.55
   pen.stroke(22,u=>{
    const a=start+u*(2.9+.72*seed(i)),k=w*(1.01+.27*u+.07*sin(a*4+t))
    return V(p.x+k*cos(a),p.y+k*sin(a),p.z+k*.52*cos(u*4.2))
   },w*(i%2?.075:.153),i%3===1?bone:i%3?soot:verm,.94)
  }
 }
 function draw(a,dt,t){
  if(!active)return
  if(a!==active){clear();return}
  pen.begin();wash.begin();rock.count=0
  for(const o of a.rain.list){
   const {p,r,b,final,duration,fast}=o
   if(o.impact){
    const age=(a.elapsed-o.impact)/.49
    if(age>=1)continue
    for(let i=0;i<22;i++){
     const angle=2.4*i+b,z=seed(i+17),v=seed(i+33)
     const d=r*(.54+smooth(age*.86)*(1.84+z*2.12))
     const height=spellDeck(p)+.117+r*(2.4+6*v)*age*(1-age)
     const w=r*(1-age)*(.05+.25*z*z)
     wash.dab(V(p.x+sin(angle)*d,height,p.z+cos(angle)*d),w,w*1.43,angle+age*6,
       i%4?soot:i%8?verm:bone,1-age,i)
    }
    continue
   }
   const remain=final?a.time:o.at-a.elapsed
   if(remain<=0||remain>duration||o.done||!final&&a.time<remain+.39)continue
   const f=fast?lerp(fast.start,1,clamp(1-remain/fast.time)):clamp(1-remain/duration)
   const center=locus(o,f),w=r*smooth(f*4.9)*(final?1.21:1)
   if(w<.001)continue
   tool.position.copy(center);tool.scale.set(w*.96,w*1.1,w)
   tool.rotation.set(f*3.2+t*.3,f*4+b,b+t*.49,'YXZ')
   tool.updateMatrix();rock.setMatrixAt(rock.count++,tool.matrix)
   cloud(o,f,center,w,t)
   if(final&&f<.65){
    // Summon above the skyline. The original mark stays behind as the
    // heavy stroke tears out of it and folds down into the street.
    const axis=locus(o,0),fade=1-ease((f-.12)/.53),k=r*(1+2.57*ease(f*3))
    for(let i=0;i<8;i++){
     const start=i*2.4+f*1.91
     pen.stroke(30,v=>{
      const q=start+v*2.97,d=k*(.58+v*.6+.09*sin(q*5))
      return V(axis.x+cos(q)*d*1.47,axis.y+sin(q)*d*.81,axis.z+sin(q)*d*.25)
     },k*(i%3?.154:.049),i%3?soot:verm,fade)
    }
   }
  }
  rock.visible=rock.count>0
  if(rock.visible)rock.instanceMatrix.needsUpdate=true
  pen.end();wash.end()
 }
 return {init,step,draw,finish,clear}
})()
