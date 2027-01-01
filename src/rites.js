// World-space, seekable spell effects. All coordinates are in metres.
function createRites(scene) {
  const T = THREE, {sin, cos, PI, min, max, sqrt, pow, abs} = Math, tau = 2 * PI
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
  const up = V(0,1), forward = V(0,0,1), sat = x => min(1,max(0,x))
  const ease = x => 1 - (1-sat(x))**3
  const phase = (a,r,y=0) => V(cos(a)*r,y,sin(a)*r)
  const point = (o,a,r,y=0) => phase(a,r,y).add(o)
  const noise = n => {const x = sin(n*12.9898)*43758.5453; return x-Math.floor(x)}
  const gold = 0xffd178, ivory = 0xfff7ce
  // Dark edge, body pigment, light, hot core.
  const palette = {
    blood:[0x470424,0xba0637,0xff4264,0xffe3d2],
    fire: [0xa91524,0xff4513,0xffac24,0xfff4a4],
    ice: [0x214fb6,0x11a9fb,0x6bfaff,0xe6ffff],
    storm:[0x5522be,0x8c44ff,0xda9cff,0xfff4ff],
    void: [0x090821,0x5234da,0xab75ff,0xc8f8ff],
    dash: [0x006d90,0x08ccba,0x67ffdc,0xebfffb],
    enemy:[0x780b32,0xfa103c,0xff5445,0xffd28d],
    hit:  [0xae5635,0xffa334,0xffdb7d,0xfffada]
  }
  const paper=createGroundInk(scene)
  const ink = (k,ground=false) => (ground&&paper.palette[k]) || palette[k] || palette.hit
  const all = [], events = [], trails = [], arcs = [], shots = []
  const tint = new T.Color(), mat = new T.Matrix4(), scale = V(), rot = new T.Quaternion()
  let clock = 0, serial = 0, held = 0, lastCharge = 0
  function attach(mesh,order) {
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    mesh.visible = false
    mesh.raycast = ()=>{}
    all.push(mesh)
    scene.add(mesh)
    return mesh
  }
  function solid(geo,n) {
    const mesh = new T.InstancedMesh(geo,new T.MeshBasicMaterial({
      vertexColors:!!geo.attributes.color, toneMapped:false, fog:false
    }),n)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,tint)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    return attach(mesh,2)
  }
  function put(mesh,p,w,h,d,col,axis=up,twist=0) {
    if(mesh.count>=mesh.instanceMatrix.count || w<.001 || h<.001) return
    rot.setFromUnitVectors(up,axis)
    if(twist) rot.multiply(spin.setFromAxisAngle(up,twist))
    mesh.setMatrixAt(mesh.count,mat.compose(p,rot,scale.set(w,h,d)))
    mesh.setColorAt(mesh.count++,tint.setHex(col))
  }
  const spin = new T.Quaternion()
  const box = new T.BoxGeometry(), shades=[]
  for(let i=0;i<24;i++){
    const l=[.82,.65,1,.41,.92,.74][i>>2]
    shades.push(l,l,l)
  }
  box.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const cubes=solid(box,1450), gems=solid(new T.OctahedronGeometry(.5),510)
  const globes=solid(new T.IcosahedronGeometry(.5,2),96)
  // A narrow grazing-angle fringe around the event horizon. A luminous
  // projectile uses the same geometry but retains its elemental colour.
  globes.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float horizon;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      vec3 n = normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*position);
      horizon = 1.-clamp(dot(n,normalize(-mvPosition.xyz)),0.,1.);`)
    shader.fragmentShader = 'varying float horizon;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      if(outgoingLight.r<.05){
        outgoingLight += vec3(.29,.09,1.)*pow(horizon,2.6);
        outgoingLight += vec3(.66,.88,1.)*smoothstep(.69,.86,horizon);
      }
      #include <opaque_fragment>`)
  }
  // The foot and the tip of a lance are local y=0 and y=1. Unequal facets
  // refract the sky colour and form a narrow white glint on each long edge.
  function lanceGeometry() {
    const geo = new T.BufferGeometry(), pos=[], rgb=[]
    const tri=(a,b,c,A,B,C)=>{
      pos.push(...a,...b,...c)
      for(const i of [A,B,C]) rgb.push(...tint.setHex(i).toArray())
    }
    const foot=[0x0e307b,0x246bc2,0x213b94], body=[0x30cafa,0xacfaff,0x438fe9]
    const pt=(i,h,r)=>[r*cos(i*PI/3),h,r*sin(i*PI/3)]
    for(let i=0;i<6;i++){
      const a=pt(i,0,.35),b=pt(i+1,0,.35),c=pt(i,.58+.08*sin(i*2),.5)
      const d=pt(i+1,.58+.08*sin((i+1)%6*2),.5),e=[.08,1,0],j=i%3
      tri(a,c,b,foot[j],body[j],foot[j])
      tri(c,d,b,body[j],body[(j+2)%3],foot[j])
      tri(c,e,d,0xbfffff,0xffffff,body[j])
      const inset=(x,y)=>x.map((v,k)=>v*.93+y[k]*.07)
      tri(a,c,inset(c,d),0x86efff,0xffffff,0xdfffff)
      tri(c,e,inset(c,d),0xffffff,0xffffff,0xf8ffff)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    return geo
  }
  const lances=solid(lanceGeometry(),210)

  // Each brush uses the same four vertices. A/B describe the endpoints of a
  // stroke, or a centre and screen size for a bloom. Overlap softens the joins.
  const sheet=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  const attr=(name,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(n*4200),n)
    sheet.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const A=attr('endpointA',4),B=attr('endpointB',4),C=attr('inkColor',4)
  const brush=attach(new T.Mesh(sheet,new T.ShaderMaterial({
    transparent:true, depthWrite:false, toneMapped:false, side:T.DoubleSide,
    forceSinglePass:true,
    vertexShader:`
      attribute vec4 endpointA, endpointB, inkColor;
      varying vec4 dye;
      varying vec2 st;
      varying float mode;
      void main(){
        vec4 a = modelViewMatrix * vec4(endpointA.xyz,1.);
        vec4 b = modelViewMatrix * vec4(endpointB.xyz,1.);
        mode = endpointB.w;
        st = position.xy*2.;
        dye = inkColor;
        if (mode < 0.) {
          a.xy += st * endpointA.w;
        } else {
          vec2 tangent = b.xy * -a.z + a.xy * b.z;
          tangent /= max(.0001,length(tangent));
          a = mix(a,b,uv.x);
          a.xy += (vec2(-tangent.y,tangent.x)*st.y + tangent*st.x*.105)
                 * mix(endpointA.w,endpointB.w,uv.x);
        }
        gl_Position = projectionMatrix*a;
      }`,
    fragmentShader:`
      varying vec4 dye;
      varying vec2 st;
      varying float mode;
      void main(){
        float mask;
        vec3 col=dye.rgb;
        if(mode<0.) {
          float r=length(st);
          float a=max(0.,1.-r);
          mask=a*a*a*a;
          if(mode< -1.5){
            float f=max(0.,1.-abs(st.x*st.y)*75.-r);
            mask=max(mask,f*f);
            col=mix(col,vec3(1.),f*f);
          }
        }else{
          float d=abs(st.y);
          mask=1.-smoothstep(.54,1.,d);
        }
        gl_FragColor=vec4(col,mask*dye.a);
        #include <colorspace_fragment>
      }`
  })),12)
  sheet.instanceCount=0
  function line(a,b,w,col,opacity=1,end=w) {
    const i=sheet.instanceCount
    if(i>=A.count || opacity<.006 || w<.0004) return
    A.setXYZW(i,a.x,a.y,a.z,w)
    B.setXYZW(i,b.x,b.y,b.z,end)
    tint.setHex(col)
    C.setXYZW(i,tint.r,tint.g,tint.b,min(1,opacity))
    sheet.instanceCount++
  }
  const glow=(p,r,col,opacity=.7,star=false)=>line(p,p,r,col,opacity,star?-2:-1)
  function silk(n,curve,w,col,alpha,edge=null) {
    let a=curve(0)
    for(let i=1;i<=n;i++){
      const t=i/n,b=curve(t),q=sin((t-.5/n)*PI)
      const width=w*(.025+q*q)
      line(a,b,width,col,alpha)
      if(edge) line(a,b,width*.26,edge,alpha)
      a=b
    }
  }
  function circle(o,r,y,w,col,alpha,n=44,tilt=0){
    let a=point(o,0,r,y)
    for(let i=1;i<=n;i++){
      const u=tau*i/n,b=point(o,u,r,y+sin(u)*tilt)
      line(a,b,w,col,alpha)
      a=b
    }
  }

  // Bespoke radial lettering, a split compass and a six-petal knot. Rasterize
  // just once, with a coloured penumbra so the marks survive sunlit paving.
  function seal(inner) {
    const c=document.createElement('canvas')
    c.width=c.height=1024
    const g=c.getContext('2d',{willReadFrequently:true})
    g.translate(512,512)
    g.strokeStyle=g.fillStyle='#fff'
    g.lineJoin='round'
    function pen(w,...v){
      g.lineWidth=w;g.beginPath();g.moveTo(v[0],v[1])
      for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
      g.stroke()
    }
    function ring(r,w,a=0,b=tau) {
      g.lineWidth=w;g.beginPath();g.arc(0,0,r,a,b);g.stroke()
    }
    function radial(n,fn) {
      g.save()
      for(let i=0;i<n;i++){fn(i);g.rotate(tau/n)}
      g.restore()
    }
    if(!inner){
      const glyphs=[
        '08420E0408','110A040411','0E110A0404','0405150F04',
        '1F040A1104','0A0E040E0A','04080E090A','0A0A04040E',
        '0E0A0E0406','110A040A0A','040E150404','0E0408110E'
      ]
      ring(437,5);ring(369,4);ring(357,2)
      radial(8,i=>{
        ring(452,i%2?3:8,.052,PI/4-.052)
        pen(5,0,-482,16,-435,0,-391,-16,-435,0,-482)
        pen(8,0,-459,0,-423)
        pen(4,-21,-375,0,-337,21,-375)
        if(!(i%2))pen(4,-28,-446,-46,-472,0,-497,46,-472,28,-446)
      })
      radial(48,i=>{
        if(i%6===0)return
        const code=glyphs[(i+Math.floor(i/6)*3)%12]
        for(let y=0;y<5;y++){
          const row=parseInt(code.slice(2*y,2*y+2),16)
          for(let x=0;x<5;x++) if(row&(1<<x)) g.fillRect(x*8-20,-424+8*y,8,8)
        }
      })
      radial(96,i=>{if(i%12)pen(i%3?3:5,0,-347,0,i%3?-338:-325)})
    }else{
      radial(6,()=>{
        pen(7,0,-465,87,-281,0,-175,-87,-281,0,-465)
        pen(4,-62,-299,0,-399,62,-299)
        pen(8,0,-360,0,-262)
        g.beginPath()
        g.moveTo(0,-425)
        g.bezierCurveTo(285,-269,266,-71,110,-64)
        g.bezierCurveTo(176,-142,125,-323,0,-425)
        g.lineWidth=5;g.stroke()
        ring(391,6,.15,.37)
        ring(242,3,-.32,.32)
      })
      ring(121,6);ring(140,3)
      radial(4,()=>pen(6,-32,-32,0,-108,32,-32))
    }
    g.resetTransform()
    g.globalCompositeOperation='destination-over'
    g.filter='blur(5px)';g.globalAlpha=.62;g.drawImage(c,0,0)
    // Dark keyline keeps the gold legible against a bright horizon.
    g.filter='brightness(0) blur(9px)';g.globalAlpha=.63;g.drawImage(c,0,0)
    const map=new T.CanvasTexture(c)
    map.anisotropy=4
    return map
  }
  const seals=[seal(false),seal(true)], discs=[]
  let used=0
  function mark(o,normal,r,angle,inner,col,opacity) {
    if(r<.01 || opacity<.01 || used>=12)return
    let m=discs[used]
    if(!m) {
      m=attach(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
        transparent:true,depthWrite:false,toneMapped:false,fog:false,
        side:T.DoubleSide,forceSinglePass:true,map:seals[0]
      })),10)
      discs.push(m)
    }
    used++
    m.visible=true
    m.material.map=inner?.isTexture?inner:seals[inner]
    m.material.opacity=min(1,opacity)
    m.material.color.setHex(col)
    m.position.copy(o)
    m.scale.setScalar(r*1.06)
    m.quaternion.setFromUnitVectors(forward,normal)
    m.rotateZ(angle);m.updateMatrix()
  }
  function cast(s,dt) {
    const {hero,tip,hand,dir,target,element}=s, [,body,light,core]=ink(element,s.ground)
    const release=sat(s.release||0)
    if(s.casting){held+=dt;lastCharge=sat(s.charge||0)}
    else held=0
    if(!held && !release) {
      if(tip)glow(tip,.21+.035*sin(clock*4),light,.57,true)
      return
    }
    const charge=lastCharge, t=clock, snap=held?0:ease(1-release)
    const open=held?ease(held/.28):1, alpha=held?open:ease(release*.72)
    const r=(1.03+.51*charge+.36*snap)*(.48+.52*open)
    const floor=hero.clone().addScaledVector(up,.075)
    const theta=t*.49+.85*snap, normal=dir.clone().addScaledVector(up,-.24).normalize()
    const aim=target.clone().addScaledVector(up,.077)
    const range=max(.28,s.radius||1)
    // The seal opens beyond the casting palm, then slides onto the shot
    // axis. Keep the area directly in front of the eyes clear of the disc.
    const focus=hand.clone().addScaledVector(dir,.126+snap*.98)
    const outside=up.clone().cross(dir).normalize()
    focus.addScaledVector(outside,(.18+.134*charge)*open*(1-snap))
    const reach=(.32+.37*charge+.36*snap)*open
    if(s.ground)paper.cast(s,mark,t,alpha,charge,snap,open,focus,range,r,floor)
    else{
      mark(floor,up,r,theta,0,gold,alpha)
      mark(floor,up,r*.76,-theta*1.28,1,light,alpha)
      circle(floor,r*.94,.018,.023,body,alpha*.8)
      mark(aim,up,range,-t*.28,0,light,alpha*.98)
      mark(aim,up,range*.72,t*.44,1,gold,alpha*.84)
      circle(aim,range,.015,range*.014,body,alpha*.87)
      mark(focus,normal,reach,t*.93,0,gold,alpha)
      mark(focus,normal,reach*.78,-t*1.33,1,light,alpha)
    }
    glow(focus,reach*1.37,body,alpha*.73)
    glow(tip,reach*.62,core,alpha,true)
    glow(hand,.66,light,alpha,true)
    put(gems,hand,.11*alpha,.19*alpha,.11*alpha,core,up,t*4)
    // Twin calligraphic strokes unspool from ankle height. Their endpoints
    // meet the hand and the staff, even while the skeletal pose is changing.
    if(!s.ground)for(let i=0;i<2;i++){
      const end=i?hand:tip, a=t*1.92+i*PI+snap*1.66
      silk(32,u=>{
        const b=a+u*4.28, h=u*(1.38+.73*charge)+.08+.16*sin(b)
        return point(hero,b,r*(.73+.24*sin(u*PI)),h).lerp(end,sat((u-.48)/.52)**2)
      },(.034+.026*charge)*alpha,i?gold:body,alpha*.83,i?ivory:light)
    }
    for(let i=0;i<26;i++){
      const u=(t*.43+i*.618)%1, a=i*2.4+t*1.9+u*1.1
      const p=point(hero,a,r*(.69+.25*noise(i)),.09+u*(1.2+charge))
      const w=alpha*(.009+.019*noise(i+51))*sin(PI*u)
      put(cubes,p,w,w*1.4,w,i%3?light:gold,phase(a,.7,1).normalize(),a)
      if(i%4===0)glow(p,w*6,light,.66,true)
    }
    const count=4+2*(s.level||0)
    for(let i=0;i<count;i++){
      const a=i*tau/count-t*.96, h=.19+.12*cos(t*3+i*2)+charge*.14
      const p=point(floor,a,r*.93,h), w=(.055+.043*charge)*alpha
      put(gems,p,w,w*3,w,light,phase(a,.27,1).normalize(),a)
      glow(p,.26,gold,.68*alpha,true)
      const q=point(aim,i*tau/count+t*.28,range*.93,h)
      line(q,q.clone().addScaledVector(up,range*.26),.035,light,alpha,0)
    }
  }
  function append(list,item,limit){
    if(list.length>=limit) list.shift()
    list.push(item)
  }
  function bolt(a,b,kind='storm',width=.07,delay=0,ground=false) {
    const d=b.clone().sub(a), length=d.length()
    if(length<.01)return
    const x=V().crossVectors(d,abs(d.y)<.96*length?up:forward).normalize()
    const y=V().crossVectors(x,d).normalize(), seed=++serial*133
    const nodes=[],branches=[], n=min(32,5+Math.floor(length*1.75))
    for(let i=0;i<=n;i++){
      const u=i/n,j=min(1.3,length*.092)*sqrt(sin(u*PI)),p=a.clone().lerp(b,u)
      p.addScaledVector(x,j*(noise(i+seed)-.5+.43*sin(u*11)))
      p.addScaledVector(y,j*(noise(i+seed+61)-.5+.31*cos(u*17)))
      nodes.push(p)
      if(i%5===3 && u<.9){
        const arm=p.clone().addScaledVector(x,(i%2?1:-1)*j*1.47).addScaledVector(d,.14)
        branches.push([p,p.clone().lerp(arm,.41).addScaledVector(y,j*.37),arm,arm.clone().addScaledVector(d,.11)])
      }
    }
    append(arcs,{nodes,branches,kind,ground,width,t:-delay,life:.238},19)
  }
  function drawBolt(e,u){
    const [,body,light,core]=ink(e.kind,e.ground), a=(1-u)*(.7+.3*cos(14*u))
    function stroke(path,w){
      for(let i=1;i<path.length;i++){
        const p=path[i-1], q=path[i]
        line(p,q,w*4,body,a*.46)
        line(p,q,w*1.9,light,a*.93)
        line(p,q,w,core,ease(a))
        if(i%4===0)glow(p,w*11,light,a*.5)
      }
    }
    stroke(e.nodes,e.width*(1-u*.72))
    for(const arm of e.branches)stroke(arm,e.width*.4*(1-u))
  }
  function orb(pos,kind,size,dir=up){
    append(shots,{p:pos.clone(),kind,r:max(.025,size),d:dir.clone().normalize()},144)
  }
  function drawShot({p,kind,r,d}){
    const [edge,body,light,core]=ink(kind)
    const x=V().crossVectors(d,abs(d.y)>.95?forward:up).normalize(), y=V().crossVectors(x,d)
    const t=clock*5, hole=kind==='void'
    const pin=kind==='ice'||kind==='hit'
    if(kind==='ice')put(lances,p.clone().addScaledVector(d,-r*1.4),r*1.7,r*4,r*1.7,0xffffff,d,t)
    else put(pin?gems:globes,p,r*1.8,r*(pin?3.2:1.8),r*1.8,hole?edge:core,d,t)
    if(!hole)glow(p,r*4.8,body,.74,true)
    const ring=(a,u)=>p.clone().addScaledVector(x,r*cos(a)*u).addScaledVector(y,r*sin(a)*u)
    for(let i=0;i<(pin?3:8);i++){
      const a=t+i*tau/(pin?3:8), q=ring(a,1).addScaledVector(d,r*sin(a*3+t)*.37)
      const w=r*(pin?.28:.43)
      put(cubes,q,w,w,w,i%2?body:light,d,a)
      if(i%2===0)line(q,q.clone().addScaledVector(d,-r*(2+sin(a+t))),w*.4,body,.9,.001)
    }
    if(hole||kind==='storm')mark(p,d,r*1.75,t,0,light,.93)
  }
  function trail(a,b,kind,size=.1){
    append(trails,{a:a.clone(),b:b.clone(),kind,r:size,t:0,life:kind==='dash'?.28:.15},290)
  }
  function drawTail(e,u){
    const [,body,light]=ink(e.kind), w=e.r*(1-u)**1.5, a=1-u
    line(e.a,e.b,w,body,.7*a)
    line(e.a,e.b,w*.32,light,.91*a)
  }
  function burst(kind,point,scale=1,normal=up,ground=false){
    const o=point.clone(),r=max(.06,scale),seed=(++serial)*117
    const life=({fire:.88,ice:1.2,void:1.16,storm:.68,dash:.44})[kind]||.36
    append(events,{o,r,kind,ground,normal:(normal||up).clone().normalize(),seed,t:0,life},28)
    if(kind==='storm' && r>=1.4){
      const a=o.clone().add(V(.22*r,7+2.35*r,-.34*r))
      bolt(a,o,kind,r*.029)
      for(let i=0;i<3;i++){
        const u=tau*i/3+seed
        bolt(a.clone().lerp(o,.36),phase(u,r*.64,.03).add(o),kind,r*.013,.035+.046*i)
      }
    }
  }
  function flare(e,u){
    const {o,r,kind,seed,normal}=e
    const [edge,body,light,core]=ink(kind,e.ground), a=1-u, hit=kind==='hit'||kind==='enemy'
    const hole=kind==='void', dash=kind==='dash', ice=kind==='ice', fire=kind==='fire'
    const h=hole?.46:.12,p=o.clone().addScaledVector(up,r*h)
    const q=ease(u*1.66), intensity=1-sat(u*1.69)
    if(e.ground){
      paper.flare(e,u,mark,noise,(loc,w,col,b)=>put(gems,loc,w,w*1.4,w,col,up,b))
      glow(p,r*1.22,light,intensity*.58)
    }else{
      if(!hole){
        glow(p,r*(.88+q),body,intensity*.91)
        glow(p,r*1.34,core,intensity,true)
        if(!hit) {
          circle(o,r*q,.081,r*.045*a,body,intensity*.83)
          circle(o,r*q,.087,r*.013*a,core,intensity)
          mark(o.clone().addScaledVector(up,.075),up,max(.18,q)*r,u*1.4,0,light,intensity*.72)
        }
      }
      if(ice){
        // Two staggered, out-leaning crowns. The distance from the point of
        // impact determines when each lance emerges and when it splinters.
        for(let i=0;i<23;i++){
          const b=i*2.4+seed,m=sqrt(i/23),v=noise(seed+i)
          const k=ease((u-m*.135)/.17)*(1-ease((u-.62-.16*v)/.24))
          const w=r*(.13+v*.16)*(1-.3*m)*k, length=r*(1.24-m*.7)*(.66+v*.72)*k
          const axis=phase(b,.14+m*.7,1).normalize()
          const foot=point(o,b,r*m*.58,-w*.1)
          put(lances,foot,w,length,w,0xffffff,axis,b)
          const apex=foot.clone().addScaledVector(axis,length)
          if(i%3===0)glow(apex,r*.31*k,core,.77,true)
          line(foot,apex,w*.047,core,.71,.001)
        }
      }
      if(fire){
        // Each column follows a separate curling path. Hot light stays near
        // the floor; the staggered red tips peel away into drifting cinders.
        const flame=[0xfffee2,0xfff9a3,0xffe245,0xffac16,0xff6711,0xff4212,0xe52621]
        for(let i=0;i<17;i++){
          const b=i*2.4+seed,m=sqrt(i/17),v=noise(seed+i)
          const height=r*(1.19-m*.79)*(.85+v*.5)
          const t=sat((u-.09*m)/(.66+.33*v))
          const k=ease(t*5.8)*(1-t)
          for(let j=0;j<7;j++){
            const f=j/6, angle=b+.79*f*f+t, y=height*(f*ease(t*4.5)+t*.37)
            const w=r*(.17+.13*v)*k*pow(1-f*.86,1.3)
            const push=m*.57+.13*sin(f*PI)+.26*f*f*v
            const btm=point(o,angle,r*push*ease(t*6),y)
            const axis=phase(angle+.94,f*(.3+m),1).normalize()
            put(cubes,btm,w,w*(1.08+f),w,flame[j],axis,b+3*f)
            if(j===2)glow(btm,w*3.8,light,.69*k)
            if(j===5){
              const end=point(o,angle+.49*v,r*(push+.13),y+.45*height)
              line(btm,end,w*.68,body,k,.002)
              line(btm,end,w*.25,light,k,.002)
              glow(btm,w*3.2,light,.74*k,true)
            }
          }
        }
        for(let i=0;i<4;i++)silk(20,f=>point(o,i*PI/2+2.94*f+u*4,r*(.89-f*.28)*ease(u*6),r*(f+.07)*q),r*.055*a,body,intensity,core)
      }
      if(hole){
        const k=ease(u*5)*(1-ease((u-.66)*3)), w=r*k
        put(globes,p,w*.71,w*.71,w*.71,edge)
        for(let i=0;i<5;i++){
          const b=i*tau/5+u*6.5
          silk(30,f=>{
            const rad=(.37+.5*(1-f)**2)*w
            return point(p,b+f*3.76,rad,rad*.32*cos(b+f*3.76))
          },w*.046,i%2?body:light,.91,core)
        }
        if(u>.7)glow(p,r*1.71,light,sin((u-.7)*PI/.3),true)
      }
      if(dash){
        for(let i=0;i<4;i++){
          const b=seed+i*PI/2
          silk(21,f=>point(o,b+f*2.6+q*3,r*(.3+.4*f)*a,r*(1.59*f+q*.44)),r*.046*a,body,a,core)
        }
      }
    }
    const count=hit?12:dash?21:min(94,32+Math.ceil(r*11))
    for(let i=0;i<count;i++){
      const v=noise(i+seed),b=i*2.4+seed,k=noise(i*7+seed+81)
      const t=sat(u*(1+k*.48)),w=r*(.007+.018*v)*(1-t)
      const radius=(.42+.81*k)*ease(t*1.5)
      const loc=hole?point(p,b+t*4.8,r*(1-t*t)*k,r*(v-.5)*(1-t)):
        point(o,b,r*radius,r*(t*(v*2.1+1.23)-2.4*t*t))
      if(hit)loc.addScaledVector(normal,r*ease(t)*.39)
      if(i%3===0||hit||kind==='storm'){
        const end=loc.clone().addScaledVector(phase(b,1,v*1.94-t*2.33),w*7)
        line(loc,end,w*.53,i%2?light:core,a,.001)
        if(i%4===0)glow(loc,w*10,light,a,true)
      }else put(ice?gems:cubes,loc,w,w*(ice?3:1.22),w,i%3===1?light:body,phase(b+t*5,.75,1).normalize(),t*6)
    }
  }
  function run(list,dt,draw){
    let n=0
    for(const e of list){
      if(e.t>=e.life)continue
      if(e.t>=0)draw(e,e.t/e.life)
      e.t+=dt
      list[n++]=e
    }
    list.length=n
  }
  function reset(){
    used=sheet.instanceCount=0
    paper.begin()
    for(const m of all){m.visible=false;if(m.isInstancedMesh)m.count=0}
  }
  function upload(a,n){
    a.clearUpdateRanges()
    a.addUpdateRange(0,n*a.itemSize)
    a.needsUpdate=true
  }
  function update(dt,time,s){
    reset()
    clock=time
    if(s)cast(s,dt)
    for(const shot of shots)drawShot(shot)
    shots.length=0
    run(arcs,dt,drawBolt)
    run(events,dt,flare)
    run(trails,dt,drawTail)
    paper.end()
    for(const mesh of all)if(mesh.isInstancedMesh && mesh.count){
      mesh.visible=true
      upload(mesh.instanceMatrix,mesh.count)
      upload(mesh.instanceColor,mesh.count)
    }
    if(sheet.instanceCount){
      brush.visible=true
      for(const a of [A,B,C])upload(a,sheet.instanceCount)
    }
  }
  function clear(){
    events.length=shots.length=arcs.length=trails.length=0
    held=lastCharge=0
    paper.dryMarks([])
    reset()
  }
  const ground={
    burst:(kind,o,r,normal)=>burst(kind,o,r,normal,true),
    bolt:(a,b,kind,width,delay)=>bolt(a,b,kind,width,delay,true),
    brush:paper.brush, dryMarks:paper.dryMarks
  }
  return {update,burst,bolt,orb,trail,clear,ground}
}
