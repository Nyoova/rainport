// Ink crags with gilded fault lines. One shared rock, three-dimensional
// brush wake and two impressions on the stone for the entire shower.
const meteorArt=(()=>{
 const seed=i=>{const a=sin(i*129.71+9.14)*6327;return a-Math.floor(a)}
 const char=0x191e20,rust=0x963916,ochre=0xd26625,pollen=0xf5ca72,gold=0xffeda9
 const grain=(()=>{
  const data=new Uint8Array(256*256)
  for(let i=0;i<data.length;i++)data[i]=seed(i+4096)*256
  const g=new T.DataTexture(data,256,256,T.RedFormat)
  g.wrapS=g.wrapT=T.RepeatWrapping;g.magFilter=T.LinearFilter
  g.generateMipmaps=true;g.minFilter=T.LinearMipmapLinearFilter;g.needsUpdate=true
  return g
 })()
 function field(g,material,n=8){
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
     vec3 c=mix(vec3(.003,.006,.007),vec3(.125,.114,.089),smoothstep(.24,.76,inkLevel));
     c+=vec3(.37,.335,.227)*smoothstep(.77,.84,inkLevel);
     float width=.007+.014*(soft+.5)+.009*hatch;
     float hair=min(.017,fwidth(gap)*.62);
     float seam=1.-smoothstep(width*.7,width+hair,gap);
     float hot=1.-smoothstep(.018,.105,gap+broken*.028);
     vec3 edge=mix(vec3(.68,.28,.045),vec3(2.28,1.83,.66),clamp(.68+soft*.77+hatch*.54,0.,1.));
     c=mix(c,vec3(.49,.05,.004),.66*hot*hot);
     c=mix(c,edge,seam);
     c+=vec3(1.26,.93,.36)*step(.74,hatch+hot*.5);
     c=mix(c,edge,1.-smoothstep(.041,.213,rim+soft*.24));
     gl_FragColor=vec4(c,1.);
    }`
  }))
 }
 function paper(w,h,paint){
  const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h
  paint(sheet.getContext('2d'))
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 // Several curved strips wrap the shoulder of a falling stone. The
 // broadest carries diluted soot; the others are split vermilion bristles.
 function brush(){
  const map=paper(256,768,c=>{
   const g=c.createLinearGradient(0,768,0,0)
   g.addColorStop(0,'#ffffff00');g.addColorStop(.06,'#ffffff')
   g.addColorStop(.4,'#ffffffd8');g.addColorStop(.75,'#ffffff77');g.addColorStop(1,'#ffffff00')
   c.strokeStyle=g;c.lineCap='round'
   for(let j=0;j<297;j++){
    const k=2*seed(j)-1,x=128+112*k,y=768-78*seed(j+40)
    c.globalAlpha=.12+.56*seed(j-40)
    c.lineWidth=.6+5*seed(j+32)
    c.beginPath();c.moveTo(128+74*k,y)
    c.bezierCurveTo(x,582,x+9,415,x+12*seed(j+101),22+280*seed(j-20)**3)
    c.stroke()
   }
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<130;i++){
    const x=24+215*seed(i+45),y=445*seed(i)
    c.globalAlpha=.34+.66*seed(i+23)
    c.lineWidth=.6+3*seed(i-40);c.strokeStyle='#000'
    c.beginPath();c.moveTo(x,y);c.lineTo(x-7,y+147*seed(i+72));c.stroke()
   }
  })
  const g=new T.BufferGeometry(),pos=[],uv=[],col=[],idx=[],tone=new T.Color()
  const dyes=[0x1c2021,0x89301e,0xf4c354,0x202421,0xbc3717,0xffdc74,0x383330,0xca4316,0xffaf3b,0x171b19,0xe16719,0xffeab2]
  for(let i=0;i<dyes.length;i++){
   const width=[.98,.67,.112][i%3],long=6+6*seed(i+17)
   tone.setHex(dyes[i]);if(i%3===2)tone.multiplyScalar(1.22)
   for(let j=0;j<=32;j++){
    const u=j/32,h=-.48+u*(1.96+u*long)
    const radius=(h<0?sqrt(max(0,1-h*h)):1)+.049+.14*sin(u*9+i)+u*.31
    const angle=TAU*i/dyes.length+.49*sin(u*4+i)+u*.68
    const w=width*(1-u**1.6)*(.27+.73*smooth(u*4.4))
    for(let side=-1;side<=1;side+=2){
     const a=angle+side*w,rad=radius*(1-u*.5)+.24*u*sin(u*9+i)
     pos.push(sin(a)*rad,h,cos(a)*rad);uv.push(side*.5+.5,u)
     col.push(tone.r,tone.g,tone.b)
    }
    const k=pos.length/3-2
    if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
  g.setIndex(idx)
  for(const [name,x,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(x,n))
  const m=field(g,new T.ShaderMaterial({
   uniforms:{map:{value:map},clock:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,
   vertexShader:`
    uniform float clock;
    varying vec2 st;
    varying vec3 dye;
    void main(){
     st=uv;dye=color;
     vec3 p=position;
     p.xz+=st.y*vec2(.23*sin(p.y*2.-clock*7.),.29*cos(p.y*1.69-clock*6.));
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec2 st;varying vec3 dye;uniform sampler2D map;
    void main(){
     float a=texture2D(map,st).a;
     gl_FragColor=vec4(dye,a*.92*smoothstep(.025,.24,st.y)*(1.-smoothstep(.42,1.,st.y)));
    }`
  }))
  m.material.forceSinglePass=true;m.renderOrder=2
  return m
 }
 // Broken, pooled strokes rather than a clock face. The pressure rim
 // sits on the original strike radius, including when cast from a roof.
 function mark(spill){
  const map=paper(512,512,c=>{
   c.translate(256,256)
   const g=c.createRadialGradient(0,0,0,0,0,225)
   g.addColorStop(0,spill?'#100e0cf4':'#2b1714a8')
   g.addColorStop(.41,spill?'#2f2017c2':'#73351048')
   g.addColorStop(.86,spill?'#49160b40':'#b13a1217')
   g.addColorStop(1,'#48170000');c.fillStyle=g;c.fillRect(-256,-256,512,512)
   c.lineCap='round'
   // Two long pressure strokes leave a gap just before lifting the pen.
   for(let i=0;i<70;i++){
    const half=(i%2)*PI,offset=seed(i+17)-.5
    const start=.23*seed(i+9),end=PI*(1-.22*seed(i+87)**3)
    c.strokeStyle=i%9===0?'#fff0af':i%4===0?'#ed932b':i%3===0?'#ae3915':'#140e09'
    c.globalAlpha=.28+seed(29+i)*.66;c.lineWidth=.84+seed(i+91)*2
    c.beginPath()
    for(let j=0;j<=90;j++){
     const t=j/90,a=half+lerp(start,end,t)
     const r=198+5*cos(a*4)+2*sin(a*9)+offset*(31-28*t)+1.37*seed(j+i*91)
     c.lineTo(r*cos(a),r*sin(a))
    }
    c.stroke()
   }
   for(let i=0;i<(spill?310:80);i++){
    c.rotate(2.4)
    const d=seed(i-33),k=seed(i+27)
    c.fillStyle=i%8===0?'#efba4f':i%4===0?'#bd491a':'#130e0b'
    c.globalAlpha=.26+.7*seed(i+93)
    if(spill){
     c.beginPath();c.moveTo(18,0);c.lineTo(80+158*d,k*9);c.lineTo(52,1+16*d);c.fill()
    }
    c.beginPath();c.ellipse(152+79*k,0,.6+5*d,.6+2*d,.98,0,TAU);c.fill()
   }
  })
  const m=field(diskGeom,new T.ShaderMaterial({
   uniforms:{map:{value:map}},transparent:true,depthWrite:false,
   vertexShader:`
    varying vec2 st;varying float intensity;
    void main(){
     st=uv;intensity=instanceColor.r;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 st;varying float intensity;uniform sampler2D map;
    void main(){vec4 stamp=texture2D(map,st);gl_FragColor=vec4(stamp.rgb,stamp.a*intensity);}
   `
  }),12)
  m.setColorAt(0,new T.Color(1,1,1))
  m.renderOrder=1
  return m
 }
 const rock=crag(),wake=brush(),circle=mark(false),stain=mark(true)
 const layers=[rock,wake,circle,stain]
 const sparks=batch(1240,true,false)
 const tool=new T.Object3D(),ink=new T.Color(),origin=V(),trail=V(),upward=V(0,1,0)
 function impression(layer,p,r,b,k){
  tool.position.set(p.x,spellDeck(p)+.088,p.z)
  tool.rotation.set(-PI/2,0,b)
  tool.scale.setScalar(r*2.56)
  tool.updateMatrix()
  layer.setMatrixAt(layer.count,tool.matrix)
  layer.setColorAt(layer.count++,ink.setScalar(k))
 }
 let active=null
 function clear(){
  active=null
  for(const m of layers){m.visible=false;m.count=0}
  sparks.mesh.visible=false;sparks.begin()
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
  if(!spellDeck(p))crack(p,final?6.5*s:1.47*r,'fire')
  fx.ground.burst('fire',p,final?6.2*s:1.48*r)
  if(!spellDeck(p))rainWake.plume(p,final?4*s:1.12*r,final?2*s:r,final?560:62)
  if(final){
   boom(s,p,'fire');wind.cue('slam',s);WarAudio.reaction('crush',0)
   slow=max(slow,.26);halt=max(halt,.06);slam=1
   if(n>1)message('星陨  × '+n,1.2)
  }else{
   rattle(.14*r);wind.cue('crunch',.41*r)
   flashLight.color.setHex(0xf1a044);flashLight.position.copy(p);flashLight.position.y=spellDeck(p)+1.4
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
  for(const m of layers)m.count=0
  sparks.begin()
  wake.material.uniforms.clock.value=t
  for(const o of a.rain.list){
   const {p,r,b,final,path,duration}=o
   if(o.impact){
    const age=(a.elapsed-o.impact)/.69
    if(age>=1)continue
    impression(stain,p,r*(1+smooth(age*1.8)*2.3),b,1-ease((age-.17)/.83))
    for(let i=0;i<48;i++){
     const angle=2.4*i+b,z=seed(i+17),x=sin(angle),y=cos(angle)
     const d=r*(.54+smooth(age*.86)*(1.84+z*2.12))
     const height=spellDeck(p)+.117+r*(2.4+4*z)*age*(1-age)
     const w=r*(1-age)*(.03+.055*z)
     sparks.put(p.x+x*d,height,p.z+y*d,w,w*(i%5?1.56:3.6),w*.84,
       i%3?char:age>.62?rust:age>.3?ochre:i%5?pollen:gold,age*9+z,angle,-age*4)
    }
    continue
   }
   const remain=final?a.time:o.at-a.elapsed
   if(remain<=0||remain>duration+.18||o.done||!final&&a.time<remain+.39)continue
   const f=clamp(1-remain/duration),lit=smooth((duration+.18-remain)/.25)
   const ring=final?r*1.92:2.15+r*2.32
   impression(circle,p,ring,b+f*.51,lit*(.45+.54*f))
   if(f<=0)continue
   const h=(final?25:17)*(1-f*(.54+.46*f))
   origin.copy(p).addScaledVector(path,h);origin.y+=r*.58
   tool.position.copy(origin);tool.scale.setScalar(r)
   tool.rotation.set(t*1.4,t*2+b,b+t*.7,'YXZ')
   tool.updateMatrix();rock.setMatrixAt(rock.count++,tool.matrix)
   tool.quaternion.setFromUnitVectors(upward,trail.copy(path).normalize())
   tool.rotateY(.51*t+b)
   tool.updateMatrix();wake.setMatrixAt(wake.count++,tool.matrix)
   // A few tumbling flecks leave the brush. Avoid extra randomness in
   // the simulation even when the early finisher cancels a whole volley.
   const n=final?154:46
   for(let i=0;i<n;i++){
    const u=(seed(i)+t*(.72+.32*seed(i+17)))%1
    const theta=i*2.4+b+u*3.4+t*.73
    const spread=r*(1.22-.19*u+.35*sin(11*u+theta))
    const y=r*(u*8*(.55+.65*seed(i+22))-.11)
    const k=r*.057*(.33+.72*seed(i+82))*(1-u)**.55
    sparks.put(origin.x+y*path.x+spread*sin(theta),origin.y+y,
     origin.z+y*path.z+spread*cos(theta),k,k*(i%4?2.08:5.7),k*.89,
     i%4===0?gold:i%3===0?rust:char,Math.atan(path.z),0,-Math.atan(path.x))
   }
  }
  sparks.mesh.visible=sparks.mesh.count>0;sparks.end()
  for(const m of layers){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 return {init,step,draw,finish,clear}
})()
