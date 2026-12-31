// The head lives in the costume rig's centimetre frame. Its local origin
// is at chin height. All of the hair lattices are sampled only at spawn.
function makeLocks(api,head){
  const {T,joint}=api
  // The turn sheet measures 24 cm crown to chin and 19 cm across the
  // temples. Keep the finer facial grid separate from the long locks.
  const portrait=joint(head,0,0,0)
  portrait.scale.setScalar(24/28)
  const {PI,sin,cos,abs,max,min,sqrt,exp,atan2,round,floor,ceil}=Math
  const sat=t=>max(0,min(1,t)),mix=(a,b,t)=>a+(b-a)*t
  const bell=t=>exp(-t*t)
  const dye=(a,b,t)=>{
    const q=sat(t)
    return round(mix(a>>16,b>>16,q))<<16|round(mix(a>>8&255,b>>8&255,q))<<8|round(mix(a&255,b&255,q))
  }
  const hair=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.012,envMapIntensity:.38})
  hair.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,diffuseColor.rgb+totalEmissiveRadiance,.52);\n#include <opaque_fragment>`)}
  const bow=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.07,envMapIntensity:.67})
  const chin=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,envMapIntensity:.32})
  chin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,diffuseColor.rgb,.63);\n#include <opaque_fragment>`)}
  const light=relief()
  const eyelids=carvePortrait(T,portrait,api.castGlow,light)
  carveGold(T,portrait,hair,light)
  light.bake(portrait)
  const palette=new Map()
  function color(c){
    if(!palette.has(c))palette.set(c,new T.Color(c))
    return palette.get(c)
  }
  function assemble(o,name,m,p,colors,index,normals){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(normals)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setIndex(index)
    const mesh=new T.Mesh(geo,m)
    mesh.name=name;mesh.castShadow=true
    o.add(mesh)
    return mesh
  }

  // Surface extraction uses the density gradient across each boundary
  // cell. This lets the skin carry a continuous cheek highlight, while
  // the silhouette, cloth, fringe and long locks keep discrete steps.
  const X=1,Y=1024,Z=1048576,steps=[X,Y,Z]
  function lattice(pitch){
    const cells=new Map()
    const put=(i,j,k,c)=>cells.set(i+j*Y+k*Z,c)
    function scan(x0,x1,y0,y1,z0,z1,paint){
      for(let j=floor(y0/pitch);j<ceil(y1/pitch);j++){
        const y=(j+.5)*pitch
        for(let i=floor(x0/pitch);i<ceil(x1/pitch);i++){
          const x=(i+.5)*pitch
          for(let k=floor(z0/pitch);k<ceil(z1/pitch);k++){
            const z=(k+.5)*pitch,c=paint(x,y,z)
            if(c!=null)put(i,j,k,c)
          }
        }
      }
    }
    function sphere(x,y,z,a,b,d,c){
      scan(x-a,x+a,y-b,y+b,z-d,z+d,(u,v,w)=>{
        if(((u-x)/a)**2+((v-y)/b)**2+((w-z)/d)**2<=1)
          return typeof c==='number'?c:c(u,v,w)
      })
    }
    function finish(o,name,m,edge){
      const p=[],normals=[],colors=[],index=[],xyz=[],pos=[],grad=[],average=new T.Vector3()
      const dirs=[[-1,-1],[1,-1],[1,1],[-1,1]]
      for(const [id,rgb] of cells){
        if(cells.has(id-X)&&cells.has(id+X)&&cells.has(id-Y)&&cells.has(id+Y)&&cells.has(id-Z)&&cells.has(id+Z))continue
        const i=id<<22>>22,j=(id-i)>>10<<22>>22,k=(id-i-j*Y)/Z
        xyz[0]=i+.5;xyz[1]=j+.5;xyz[2]=k+.5
        const c=color(rgb)
        let dx=0,dy=0,dz=0
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let d=-1;d<=1;d++){
          if(cells.has(id+a+b*Y+d*Z)){dx-=a;dy-=b;dz-=d}
        }
        average.set(dx,dy,dz).normalize().toArray(grad)
        const variation=.027*sin(i*17.23+j*81.722+k*7.413)
        for(let n=0;n<3;n++)for(let sign=-1;sign<=1;sign+=2){
          const outer=id+sign*steps[n]
          if(cells.has(outer))continue
          const u=(n+(sign>0?1:2))%3,v=3-u-n
          const base=p.length/3
          const nx=grad[0]+(n===0?edge*sign:0)
          const ny=grad[1]+(n===1?edge*sign:0)
          const nz=grad[2]+(n===2?edge*sign:0)
          average.set(nx,ny,nz).normalize()
          // The same chamfer on both sides of the temple. Faces stay
          // joined at the original cell edge, with the lit centre raised.
          const ridge=m===hair&&(o===portrait||xyz[1]*pitch>-12)
          if(!ridge)index.push(base,base+1,base+2,base,base+2,base+3)
          const corner=ridge?.435:.5
          for(let ring=0;ring<=(ridge?1:0);ring++){
           pos[n]=xyz[n]+(.5+ring*.056)*sign
           for(let q=0;q<4;q++){
            const a=dirs[q][0],b=dirs[q][1]
            pos[u]=xyz[u]+(ring?corner:.5)*a;pos[v]=xyz[v]+(ring?corner:.5)*b
            p.push(pos[0]*pitch,pos[1]*pitch,pos[2]*pitch)
            const ao=cells.has(outer+steps[u]*a)+cells.has(outer+steps[v]*b)
            const lit=ridge&&!ring?(.89+(pos[1]-xyz[1])*.42):1
            const f=(1+variation+(pos[1]-xyz[1])*.115-ao*.195)*lit
            colors.push(c.r*f,c.g*f,c.b*f)
            normals.push(average.x,average.y,average.z)
           }
          }
          if(ridge){
            index.push(base+4,base+5,base+6,base+4,base+6,base+7)
            for(let j=0;j<4;j++){
              const a=base+j,b=base+(j+1)%4
              index.push(a,b,b+4,a,b+4,a+4)
            }
          }
        }
      }
      cells.clear()
      return assemble(o,name,m,p,colors,index,normals)
    }
    return {scan,sphere,finish,pitch,put}
  }
  // Interpolating splines for both the small wisps at the ear and the
  // long hair. The closest section determines strand colour and shine.
  function spline(points,t){
    const m=points.length-1,i=min(m-1,floor(t*m)),s=t*m-i
    const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(m,i+2)]
    return b.map((v,k)=>v+.5*s*((c[k]-a[k])+s*(2*a[k]-5*v+4*c[k]-d[k]+s*(3*(v-c[k])+d[k]-a[k]))))
  }
  function lock(volume,sign,points,shade,fluted=false){
    const h=volume.pitch,nearest=new Map()
    let length=0
    for(let i=1;i<points.length;i++){
      const a=points[i],b=points[i-1]
      length+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
    }
    const count=ceil(length/h*1.7)
    for(let n=0;n<=count;n++){
      const f=n/count,[cx,cy,cz,width]=spline(points,f),r=max(h*.93,width)
      const a=spline(points,max(0,f-.002)),b=spline(points,min(1,f+.002))
      let tx=b[0]-a[0],ty=b[1]-a[1]
      const l=Math.hypot(tx,ty)||1
      tx/=l;ty/=l
      for(let j=floor((cy-r)/h);j<ceil((cy+r)/h);j++){
        const dy=(j+.5)*h-cy
        for(let i=floor((cx-r)/h);i<ceil((cx+r)/h);i++){
          const dx=(i+.5)*h-cx,span=r*r-dx*dx-dy*dy
          if(span<0)continue
          const dz=sqrt(span),u=(dy*tx-dx*ty)/r
          for(let k=floor((cz-dz)/h);k<floor((cz+dz)/h+.5);k++){
            const z=(k+.5)*h-cz
            if(z*z>span)continue
            const id=i+j*Y+k*Z,dist=1+(z*z-span)/(r*r)
            // A shallow twisted channel separates each pair of contoured
            // bundles. This also cuts the outline on the turn.
            const sweep=fluted&&r>1.2?.5+.5*cos(8*atan2(z/r,u)+f*11):1
            const groove=(1-sweep)**2*sat((r-1.2)/1.8)
            if(groove>0&&dist>1-.36*groove)continue
            const old=nearest.get(id)
            if(!old||dist<old.dist)nearest.set(id,{i,j,k,dist,u,f,z:z/r,groove})
          }
        }
      }
    }
    for(const {i,j,k,u,f,z,groove} of nearest.values()){
      const pigment=shade(u,f,z)
      volume.put(sign<0?-i-1:i,j,k,groove?dye(pigment,0x87390e,.65*groove):pigment)
    }
  }
  function gold(lum){
    return lum<.5?dye(0x773812,0xf3b563,lum*2):dye(0xf3b563,0xffefbd,2*lum-1)
  }
  // The crown and cheek shells are built from the front elevations.
  // Separate solid volumes behind them give the ears, skull and nape
  // their profiles right through the turn from the cheeks to the crown.
  const nape=lattice(.72),jaw=lattice(.49)
  nape.scan(-13,13,1.5,28,-3.8,14.5,(x,y,z)=>{
    if(y>27.28-.48*bell(x/1.05))return
    if(y<7.22&&abs(x)>max(3.95,1.09*y+1.23))return
    const f=abs(x),seam=bell(x/.55)
    // Two low points at the collar, separated by the centre part.
    const low=sat((10-y)/6)
    // Round the flat rear edges of the crown over the temples, with
    // an open scallop above the ear. Keep the brow plane unobstructed.
    if(z<.85+low*(10-y)*.45&&y<11.1)return
    if(z<-.12&&(f<8.35||y<11.26+.32*abs(z)))return
    if(z< -3.46+.26*max(0,y-18))return
    const fall=low*(2.13*bell((f-3.66)/3.13)-.81*bell(f/1.72))
    const h=y+fall-15.49,b=z-.83-low*1.38
    // Sweep successive ridges up from the part to the high ties. The
    // crest stands proud of the groove by almost two voxel courses.
    const bend=(.033*f+.00165*f*f)*sat((27-y)/8.5)
    const arc=Math.asin(max(-.997,min(.997,h/12.74)))-bend
    const phase=3.91*arc+.024
    const u=phase-floor(phase),ridge=sin(PI*u)**.67
    const envelope=sqrt((f/11.9)**2+(h/12.14)**2+(b/11.83)**2)
    const depth=12*(1-envelope)+1.42*ridge-1.06-.71*seam
    const side=sat((8-z)/6.3)*sat((y-10.88)/2.32)
    const sweep=(y-.61*z-.027*z*z)*.34+.18
    const wave=sin(PI*(sweep-floor(sweep)))**.73
    const temple=11.43-.029*(y-12)**2-.077*(z+.08)**2+.86*wave
    if(depth<0&&(!side||f>min(temple,10.81+side*3.2)))return
    const comb=mix(ridge,wave,sat((7-z)/5.5))
    const root=sat((y-4.2)/15.6)
    const gleam=.087*bell((y-17.1-.033*f*f)/2.15)
    const tone=.092+.47*root+.39*comb-.16*bell(comb/.51)-.30*seam-.131*bell((y-8)/3.2)
    return gold(tone+gleam-.14*side+.016*sin(19*phase)-.11*sat((f-7.5)/4))
  })
  // Carry the parting across the temples. Each strip runs across
  // the seam at the crown, arcs behind the fringe, and pinches into
  // the same gathering point as the tail and the black ribbon.
  for(const f of [-1,1]){
    const arcs=[
      [[4.22,26.26,-4.12,.69],[6.64,24.86,-3.98,1.13],[8.49,22.73,-2.9,1.22],[8.64,21.97,-.48,1.1],[8.12,22.5,2.66,.7]],
      [[7.41,22.12,-4.31,1.06],[9.01,20.55,-4.63,1.1],[10.24,18.85,-3.26,1.36],[10.58,18.65,-.2,1.19],[9.7,20.14,2.32,1.16],[8.62,22.5,3.8,.82]],
      [[9.28,17.68,-5.34,.86],[10.94,15.34,-4.68,1.28],[11.38,15.05,-2.43,1.36],[11.93,15.68,.17,1.07],[11.31,17.22,2.49,1.28],[10.12,19.54,3.89,1.08],[8.47,22.48,4.84,.63]],
      [[10.44,13.27,-4.98,.91],[11.28,12.62,-3.36,1.22],[11.77,12.31,-1.72,1.02],[12.02,12.62,.04,1.04],[11.37,13.96,2.66,1.19],[10.48,16.7,4.81,1.41],[9.2,20.52,5.76,.76]]
    ]
    for(const [i,path] of arcs.entries()){
      lock(nape,f,path,(u,t,z)=>gold(.92-.079*i+.086*cos(u*3.35)-.35*abs(u)**3-.10*abs(z)**2-.24*t+.055*bell((t-.27)/.12)))
    }
  }
  // A thin hooked wisp passes the ear before joining each thick
  // cheek lock. Its root cuts across the transverse combed layers.
  for(const f of [-1,1]){
    lock(nape,f,[[7.83,22.9,-3.5,.69],[9.93,20.05,-4.24,1.13],
      [11.3,16.61,-4.18,1.05],[11.76,13.98,-4.25,.77],
      [11.51,11.78,-4.19,.47]],(u,t,z)=>gold(.95-.36*abs(u)**2-.25*t-.105*abs(z)))
  }
  nape.finish(portrait,'Gilt · swept nape',hair,1.62)
  // Recessed, rounded mandible. Its cross section joins the neck,
  // then widens behind the malar planes and terminates below the ears.
  jaw.scan(-9.8,9.8,.64,14,-8.94,7.84,(x,y,z)=>{
    const w=min(8.6,.24+1.32*y,3.12+.63*y)
    const d=min(7.97,1.22+1.24*y),cz=min(.23,-6.74+y*1.12)
    const ff=(z-cz)/d
    if((abs(x)/w)**2.26+ff*ff>1)return
    if(z< -6.34||z< -5.3&&y<2.65||z>min(2.1,.78*y-3.1))return
    const glow=sat(.66-.37*bell((y-1)/2.46)-.17*bell(z/2.18))
    return dye(0xb96e59,0xffddc7,glow)
  })
  jaw.finish(portrait,'Ivory · jaw and temples',chin,.33)
  const ties=[],tails=[]
  // Simulation runs on the original guide. The much denser skin uses a
  // length-parameterised Hermite curve with one shared tangent per knot,
  // so a stiff root can flow into the flexible tip without a hinge.
  const stroke=new T.Vector3(),slope=new T.Vector3()
  function guideTangents(chain){
    const end=chain.length-1
    for(let i=0;i<=end;i++){
      const a=chain[i],b=chain[max(0,i-1)],c=chain[min(end,i+1)]
      a.tan.subVectors(a.local,b.local).normalize()
      stroke.subVectors(c.local,a.local).normalize()
      a.tan.add(stroke).normalize()
    }
  }
  function sampleGuide(sample){
    const {a,b,u,bone}=sample,w=u*(1-u),len=a.local.distanceTo(b.local)
    stroke.subVectors(b.local,a.local)
    bone.position.copy(a.local).addScaledVector(stroke,u*u*(3-2*u))
      .addScaledVector(a.tan,w*(1-u)*len).addScaledVector(b.tan,-w*u*len)
    slope.copy(stroke).multiplyScalar(6*w).addScaledVector(a.tan,(1-u)*(1-3*u)*len)
      .addScaledVector(b.tan,u*(3*u-2)*len).normalize()
  }
  for(const f of [-1,1]){
    // Each tie has a long pleated ear pointing up, and a second, shorter
    // fold opening to the outside. Both faces are modelled for rear view.
    const knot=joint(head,f*6.61,21.22,2.02)
    ties.push({f,knot})
    const silk=lattice(.389)
    silk.sphere(f*.82,.3,1.04,2.27,2.22,2.79,0x231d2a)
    silk.sphere(f*.54,.62,-1.32,1.35,1.53,1.74,0x332a3a)
    silk.sphere(f*.7,.11,3.19,1.2,1.52,1.47,0x17141e)
    silk.sphere(f*.53,1.02,2.25,1.04,1.08,1.65,0x241b2d)
    silk.sphere(f*.88,.11,3.95,.81,1.28,.91,0x342d40)
    function ear(rows,short){
      for(let j=0;j<ceil(rows[rows.length-1][1]/silk.pitch);j++){
        const y=(j+.5)*silk.pitch
        let n=1
        while(n<rows.length-1&&y>rows[n][1])n++
        const a=rows[n-1],b=rows[n],t=sat((y-a[1])/(b[1]-a[1]))
        const center=mix(a[0],b[0],t),w=mix(a[2],b[2],t),z=mix(a[3],b[3],t)
        for(let i=floor((center-w)/silk.pitch);i<ceil((center+w)/silk.pitch);i++){
          const u=((i+.5)*silk.pitch-center)/w
          if(abs(u)>1)continue
          const pin=abs(u-.18*sin(y*.28))
          const fold=.6*pin+.32*sin(u*6.2+y*.12)
          const depth=.36+.85*(1-abs(u))+.39*bell(pin/.22)
          const edge=abs(u)>.84
          const c=edge?0x17151f:pin<.16?0x16131c:
            u<0?dye(0x2d2738,0x53485c,abs(u)):dye(0x191520,0x41384c,abs(u))
          for(let k=round((z+fold-depth)/silk.pitch);k<round((z+fold+depth)/silk.pitch);k++){
            silk.put(f>0?i:-i-1,j,k,short?dye(c,0x090b13,.25):c)
          }
        }
      }
    }
    ear([[-.04,0,.89,1.15],[-.29,5.4,1.74,1.8],[.35,11.12,2.19,1.12],
      [1.7,16.71,1.32,.42],[1.99,21.29,.21,-.22]],true)
    ear([[.24,0,.81,-.64],[2.71,5.9,3.03,-1.42],[5.95,11.65,3.95,-2.42],
      [9.32,18.92,2.03,-4.68],[12.07,24.47,.23,-6.01]],false)
    silk.finish(knot,'Jet silk · twin bow',bow,.3)

    // The outer contour, the narrow inner strand, and the two hooks at
    // the hem follow separate curves in the front and side elevations.
    const tie=joint(head,8.65*f,20.06,5.41),plait=lattice(.68)
    const behind=f>0?1.3:0
    const gather=([x,y,z,r])=>{
      const hem=sat((-y-51)/26)
      const crown=sat((y+.5)/18)
      const high=sat(1+y/30),fall=high*high*(3-2*high)
      const pinch=sat((24-y)/11)*fall
      const spread=.98+.027*crown+.045*pinch
      return [x-1.53*hem-(x-8.5)*pinch*.344,y+2.24*sat((-y-83)/30)+.04*crown,
        z+behind*sat((-y-1)/24)-(z-4.4)*.836*pinch-2.04*bell((y-11)/9.6)-.19*crown,r*spread]
    }
    const sweep=(points,shade)=>lock(plait,f,points.map(gather),shade,true)
    const flow=[
      [8.39,20.16,5.61,2.33],[10.92,19.86,8.21,3.51],[15.04,16.67,11.49,4.03],
      [20.55,11.22,15.53,4.22],[25.56,.5,18.59,3.57],[30.48,-11.14,21.22,2.8],
      [37.13,-23.08,24.09,2.47],[45.13,-35.59,27.75,2.16],[52.19,-47.13,32.5,1.92],
      [58.43,-60.6,38.61,1.47],[61.79,-72.24,43.42,1.71],[62.38,-83.2,46.25,1.82],
      [60.97,-94.22,47.4,1.46],[58.18,-104.86,46.84,1.13],[54.07,-111.66,44.53,.68],
      [50.24,-114.18,41.26,.28],[48.36,-114.12,40.17,.11]
    ]
    sweep(flow,(u,t,z)=>{
      const edge=bell((abs(u)-.98)/.14)
      const glint=.087*cos(u*9-t*2.7)+.018*sin(u*22+t*3)
      const pale=.911-.104*u+.039*z-.073*t+glint+.16*bell((t-.135-.018*u)/.028)-.41*sat((.18-t)/.11)*sat((.02-u)*1.9)
      return gold(pale-.37*edge+.09*bell((z-.09)/.28))
    })
    sweep([[8.98,19.06,6.45,1.46],[13.77,18.15,10.04,2.42],[19.17,10.71,13.53,2.36],
      [24.98,-.92,16.09,2.03],[29.38,-12.52,18.72,1.53],[36.79,-25.34,22.12,1.24],
      [45.27,-37.08,25.51,1.22],[52.47,-48.76,29.01,1.25],[57.46,-61.71,33.89,1.5],
      [59.01,-75.13,39.01,1.31],[58.93,-86.19,41.64,.98],[57.57,-96.91,41.17,.73],
      [54.23,-104.37,39.86,.43],[50.31,-107.81,37.12,.17],[48.14,-107.72,35.14,.1]],
      (u,t,z)=>gold(.69-.14*u-.084*t+.119*cos(u*5+t*1.93)-.064*z-.23*sat((.15-t)/.1)))
    // A fine continuous wisp separates then rejoins the main lock near
    // the wrist. Its offset is largest at the elbow.
    sweep([[9.41,18.2,6.86,.75],[15.1,13.88,11.75,.85],[19.32,2.62,15.31,.72],
      [22.83,-9.98,17.01,.57],[27.53,-21.26,19.28,.48],[35.7,-31,23.15,.42],
      [44.97,-39.52,27.51,.34],[52.6,-48.78,31.82,.16]],
      (u,t)=>gold(.68-.14*u-.05*t))
    sweep([[9.34,19.71,9.05,2.08],[14.84,17.09,12.98,2.38],[21.74,9.55,18.51,2.22],
      [26.51,-4.35,22.54,1.69],[32.18,-16.16,25.05,1.21],[39.76,-27.73,28.45,.82],
      [48.32,-40.94,32.35,.71],[55.76,-52.31,37.88,.62],[62.21,-64.74,42.26,.64],
      [64.61,-75.41,45.45,.5],[64.16,-85.57,46.75,.39],[61.23,-94.52,47.55,.24]],
      (u,t)=>gold(.8-.085*t+.091*sin(u*4.72)))
    // Keep the actual voxel surface. Short segments at the curls still
    // get at least five subintervals to carry the change in direction.
    const source=plait.finish(tie,'Champagne · flowing locks',hair,1.55)
    const geo=source.geometry,attr=geo.attributes.position
    tie.remove(source)
    geo.translate(-tie.position.x,-tie.position.y,-tie.position.z)
    const bundle=new T.SkinnedMesh(geo,hair)
    bundle.name=source.name;bundle.castShadow=true;tie.add(bundle)
    const chain=[],samples=[],bones=[],inverse=[]
    for(const [x,y,z,r] of flow.map(gather)){
      const rest=new T.Vector3(f*x,y,z).sub(tie.position)
      const prev=chain[chain.length-1]
      const delta=prev?rest.clone().sub(prev.rest):rest.clone()
      chain.push({rest,local:rest.clone(),filtered:rest.clone(),tan:new T.Vector3(),delta,len:delta.length(),radius:r+1.9,
        p:rest.clone(),old:rest.clone(),v:new T.Vector3(),target:rest.clone(),previous:rest.clone()})
    }
    guideTangents(chain)
    for(let j=1;j<chain.length;j++){
      const a=chain[j-1],b=chain[j],n=max(5,ceil(b.len/2))
      a.first=samples.length
      if(j>1){
        // Maximum chord difference preserves the deliberate curl at
        // the ends while resisting accordion folds on the long sections.
        const restCos=min(1,max(-1,a.delta.dot(b.delta)/(a.len*b.len)))
        a.bend=max(.37,sqrt(2-2*restCos)+.16)
      }
      for(let i=0;i<n+(j===chain.length-1?1:0);i++){
        const bone=new T.Bone(),s={bone,a,b,u:i/n}
        sampleGuide(s)
        const pt=s.rest=bone.position.clone()
        s.tangent=slope.clone()
        if(samples.length){
          s.delta=pt.clone().sub(samples[samples.length-1].rest)
          s.inv=1/s.delta.lengthSq()
        }
        samples.push(s);bones.push(bone);bundle.add(bone)
        inverse.push(new T.Matrix4().makeTranslation(-pt.x,-pt.y,-pt.z))
      }
    }
    const last=samples.length-1
    chain[chain.length-1].first=last
    const ids=new Uint8Array(attr.count*4),weights=new Float32Array(attr.count*4)
    const point=new T.Vector3(),offset=new T.Vector3()
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i)
      let dist=Infinity,span=1,param=0
      for(let j=1;j<chain.length;j++){
        const {len,delta}=chain[j]
        offset.subVectors(point,chain[j-1].rest)
        const u=sat(offset.dot(delta)/(len*len))
        const d=offset.addScaledVector(delta,-u).lengthSq()
        if(d>=dist)continue
        dist=d;span=j
      }
      // Narrow the search before projecting onto the curved bind pose.
      const lo=chain[max(0,span-2)].first,hi=chain[min(chain.length-1,span+1)].first
      dist=Infinity
      for(let j=lo+1;j<=hi;j++){
        const {delta,inv}=samples[j]
        offset.subVectors(point,samples[j-1].rest)
        const u=sat(offset.dot(delta)*inv)
        const d=offset.addScaledVector(delta,-u).lengthSq()
        if(d<dist){dist=d;param=j-1+u}
      }
      // Non-negative cubic B-spline weights. Adjacent intervals share
      // three bone transforms and continuous first/second derivatives.
      const k=floor(param),u=param-k,v=1-u,o=i*4
      ids[o]=max(0,k-1);ids[o+1]=k;ids[o+2]=min(last,k+1);ids[o+3]=min(last,k+2)
      weights[o]=v*v*v/6;weights[o+1]=(4-6*u*u+3*u*u*u)/6
      weights[o+2]=(4-6*v*v+3*v*v*v)/6;weights[o+3]=u*u*u/6
    }
    geo.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    bundle.bind(new T.Skeleton(bones,inverse),new T.Matrix4())
    bundle.boundingSphere=new T.Sphere(new T.Vector3(0,-61,32),145)
    tails.push({f,tie,chain,samples,ready:false,release:0})
  }
  if(api.castGlow)for(const mat of [hair,bow,chin])mat.emissive=api.castGlow
  palette.clear()
  const inv=new T.Quaternion(),correction=new T.Quaternion()
  const toFrame=new T.Matrix4(),toTie=new T.Matrix4()
  const d=new T.Vector3(),q=new T.Vector3()
  function bendGuide(chain,end){
    for(let i=2;i<end;i++){
      const a=chain[i-1],b=chain[i],c=chain[i+1]
      d.subVectors(b.p,a.p).normalize()
      q.subVectors(c.p,b.p).normalize().sub(d)
      const change=q.length()
      if(change<=b.bend)continue
      const excess=(change-b.bend)/change
      if(i===2){
        // Both base spans are fixed to the ribbon.
        c.p.addScaledVector(q,-.65*excess*c.len)
      }else{
        const corr=.54*excess*b.len*c.len/(b.len+c.len)
        b.p.addScaledVector(q,corr)
        if(i>3)a.p.addScaledVector(q,-.32*corr)
        c.p.addScaledVector(q,-.32*corr)
      }
    }
  }
  const hips=head.parent?.parent
  const previousGrip=new T.Vector3(),previousAxis=new T.Vector3(),previousHips=new T.Vector3()
  const hand=new T.Vector3(),shaft=new T.Vector3(),waist=new T.Vector3()
  let previousFold=0,previousTime=0,hasHandle=false
  // The guide lives in the centimetre frame. The hem is approximated
  // by a widening cone; the parasol has a shaft and a folding cap.
  function separate(node,axis,grip,fold,canopy){
    const {p,radius}=node
    if(hips){
      const drop=waist.y-p.y
      const width=drop<0?10+11.5*sat((drop+39)/17):17+.57*min(75,drop)
      const x=p.x-waist.x,z=p.z-waist.z
      const r=sqrt(x*x+z*z)||.001
      const clearance=width+radius-r
      if(clearance>0){p.x+=x*clearance/r;p.z+=z*clearance/r}
    }
    if(!axis||!grip)return
    d.subVectors(p,grip)
    const h=d.dot(axis)
    if(h< -20||h>126)return
    d.addScaledVector(axis,-h)
    const r=d.length()
    if(r<1e-6)d.set(0,0,1)
    else d.multiplyScalar(1/r)
    const rim=mix(91,20,fold)*canopy+radius
    const u=sat(r/rim)
    const cap=(123-(.35*u+.65*u*u)*(49+13*fold)-32*fold*u)*canopy-radius
    if(r<rim&&h>cap){
      // Resolve along the normal of the curved panels. On a folded
      // umbrella a small radial contact used to kick the lock all the
      // way down the shaft. Preserve the central shaft clearance.
      const slope=((.35+1.3*u)*(49+13*fold)+32*fold)*canopy/rim
      const depth=h-cap
      const radial=min(max(0,r-2.75-radius),depth*slope/(1+slope*slope))
      const axial=depth-radial*slope
      if(rim-r<sqrt(axial*axial+radial*radial))p.addScaledVector(d,rim-r)
      else p.addScaledVector(d,-radial).addScaledVector(axis,-axial)
    }
    if(r<2.75+radius)p.addScaledVector(d,2.75+radius-r)
  }
  return function pose({t=0,dt=0,charge=0,hover=0,drive=0,lean=0,dash=0,raise=0,push=0,wind=0,fold=raise,
    flight=0,dive=0,bank=0,sail=0,burst=0,cut=false,
    swing=0,rush=0,tether=0,hookX=0,tuck=0,loft=0,climb=0,yank=0,plunge=0,
    gait=0,cycle=0,direction=0,study=false,axis,grip,spin=0,canopy=1,poise=0,jump=0,fall=0,land=0,mx=lean,mz=direction,slide=0}={}){
    // Counterturn the bases so looking up doesn't sweep a tail through the gown.
    inv.copy(head.quaternion).invert()
    correction.identity().slerp(inv,.87)
    const elapsed=min(.083,max(0,dt)),steps=ceil(elapsed*120),h=elapsed/(steps||1)
    const rewind=cut||t<previousTime,handle=!!(grip&&axis)
    previousTime=t
    for(const tail of tails){
      const {f,tie,chain,samples}=tail
      if(rewind){tail.ready=false;tail.release=0}
      tie.quaternion.copy(correction)
      // Guide the right bundle aft before the umbrella closes across it.
      if(f>0&&!study){
        const clearance=sat(.69*fold+.31*raise)
        const turn=max(0,head.parent?.rotation.y||0)
        tie.rotateY(-(.075+.94*turn)*clearance)
        tie.rotateZ(-.028*clearance)
      }
      if(study){
        tail.ready=false;tail.release=0
        for(const s of samples){s.bone.position.copy(s.rest);s.bone.quaternion.identity()}
        continue
      }
      if(!elapsed&&tail.ready)continue
      toFrame.identity()
      for(let obj=tie;obj&&obj!==hips?.parent;obj=obj.parent){
        obj.updateMatrix();toFrame.premultiply(obj.matrix)
      }
      toTie.copy(toFrame).invert()
      const gust=max(0,push-tail.release)
      tail.release=push
      const turn=max(-1,min(1,spin*.265))
      const end=chain.length-1
      for(let i=0;i<=end;i++){
        const a=chain[i],u=i/end,s=u*u*(3-2*u)
        const wave=t*3.1-5*u+.6*f+sin(t*1.36)*.31
        const breeze=.28+drive*.45+charge*.87+.31*poise
        const lift=charge*(16+4*sin(wave)) + hover*6 + push*21+17*jump*(2.1*fall-.25)+13*land
        a.previous.copy(a.target)
        const goal=a.target.copy(a.rest).applyMatrix4(toFrame)
        if(!tail.ready){a.p.copy(goal);a.v.set(0,0,0)}
        if(i<=2)continue
        goal.x+=s*(f*(10*charge+12*push+5*breeze*sin(wave))-23*mx*drive-19*mx*slide-26*turn+3*wind+6.8*poise*sin(t*2.38-2.3*u))
        goal.y+=s*(lift+14*drive+11*dash+gait*4*sin(cycle*2-4*u))
        goal.z+=s*(6*breeze*cos(wave)+14*drive+26*mz*drive+24*mz*slide+9*jump+16*charge+40*push+poise*(11+7*cos(t*2.38-1.9*u))+25*f*turn)
        if(flight){
          // Let the ends stream behind the board while the first spans
          // stay attached to the bows. As the canopy opens they fall aft.
          const pressure=flight*s,flutter=sin(t*6.23-8.1*u+.58*f)
          goal.x+=pressure*(-36*bank+f*(5+7*dive)+(2+5*burst)*flutter)
          goal.y+=pressure*(5+36*dive+19*burst-18*sail+4*flutter)
          goal.z+=pressure*(18+38*dive+32*burst-9*sail)
          if(swing){
            const drag=s*swing
            goal.x+=drag*(f*(8*rush+5*tuck)-(27*tether+19*yank)*hookX+16*loft+7*flutter)
            goal.y+=drag*(67*rush-46*climb+15*tuck+11*flutter-26*yank+31*plunge)
            goal.z+=drag*(95*rush+33*loft+13*tuck+31*yank)
          }
        }
        a.v.z+=gust*105*s;a.v.y+=gust*84*s
      }
      // Damped tracking with progressively softer tips. Small fixed-size
      // substeps bound the impulse and keep edge lengths under control.
      // Sweep the ribbons and parasol together: moving all three pinned
      // spans in the first substep injected a false kick on slow frames.
      for(let k=0;k<steps;k++){
        const alpha=tail.ready?(k+1)/steps:1
        if(hips)waist.lerpVectors(previousHips,hips.position,alpha)
        const u=hasHandle?alpha:1
        if(handle){
          hand.lerpVectors(previousGrip,grip,u)
          shaft.lerpVectors(previousAxis,axis,u).normalize()
        }
        const closed=mix(previousFold,fold,u)
        for(let i=0;i<=2;i++){
          const a=chain[i]
          a.p.lerpVectors(a.previous,a.target,alpha)
        }
        for(let i=3;i<=end;i++){
          const a=chain[i],w=21-13*i/end
          a.old.copy(a.p)
          a.v.addScaledVector(d.lerpVectors(a.previous,a.target,alpha).sub(a.p),w*w*h).multiplyScalar(exp(-1.17*w*h))
          a.p.addScaledVector(a.v,h)
        }
        for(let pass=0;pass<5;pass++){
          for(let j=3;j<=end;j++){
            const i=pass%2?end+3-j:j
            const a=chain[i],b=chain[i-1]
            q.subVectors(a.p,b.p)
            const gap=1-a.len/(q.length()||1)
            a.p.addScaledVector(q,i===3?-gap:-gap*.51)
            if(i>3)b.p.addScaledVector(q,gap*.49)
          }
          if(pass<4)bendGuide(chain,end)
          for(let i=3;i<=end;i++)separate(chain[i],handle&&shaft,hand,closed,canopy)
        }
        for(let i=3;i<=end;i++){
          const a=chain[i]
          a.v.subVectors(a.p,a.old).multiplyScalar(1/h).clampLength(0,310)
        }
      }
      tail.ready=true
      for(const a of chain)a.local.copy(a.p).applyMatrix4(toTie)
      // A strong gust can compress adjacent spans in opposite directions.
      // Filter the displacement only. Keep the root and the tip pinned.
      for(let i=3;i<end;i++){
        const a=chain[i-1],b=chain[i],c=chain[i+1],w=b.len/(b.len+c.len)
        d.subVectors(a.local,a.rest)
        q.subVectors(c.local,c.rest)
        b.filtered.copy(b.rest).add(d.lerp(q,w)).lerp(b.local,.5)
      }
      for(let i=3;i<end;i++)chain[i].local.copy(chain[i].filtered)
      guideTangents(chain)
      for(const s of samples){
        sampleGuide(s)
        s.bone.quaternion.setFromUnitVectors(s.tangent,slope)
      }
    }
    hasHandle=handle&&!study
    if(handle){previousGrip.copy(grip);previousAxis.copy(axis)}
    if(hips)previousHips.copy(hips.position)
    previousFold=fold
    for(const {knot,f} of ties){
      knot.rotation.set(.018*sin(t*3.13+f)+.089*drive+.174*dash+.065*push+flight*(.12*dive+.085*burst),.034*wind,
        -.021*f*cos(t*2.82)+.042*lean-.058*f*charge)
    }
    const blinkTime=t%6.27
    const blink=max(bell((blinkTime-2.94)/.065),bell((blinkTime-5.47)/.056))
    eyelids(sat((blink-.08)*1.23))
  }
}
