// Dressmaker's coordinates in centimetres, with the origin on the waist.
function makeSkirt(api,hips){
  const {T,joint,box,orb,line}=api
  const {sin,cos,PI,abs,min,max,hypot,atan2,acos,sqrt}=Math
  const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t
  const bell=joint(hips),legs=[]
  const ink=0x14121e,blood=0x7d1027,red=0xcd1d35,silver=0xf3eee5
  // A periodic basis carries the hoop's expansion, lateral bias, oval
  // and three-lobed fold into the shared half-mesh. Only odd-in-X
  // weights change sign across its seam. The remaining channels describe
  // the front and back lift in radians around the waist.
  const basis=(c,s)=>[1,c,s,c*c-s*s,2*c*s,c*(4*c*c-3),s*(3-4*s*s)]
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const channelCount=16

  // One continuous right-hand piece from the purple centre front at -Z,
  // around the red wing to the centre-back box pleat at +Z. Only the
  // left/right cut is mirrored. Cells are 7.5 mm across.
  function draft(){
    const unit=.75,N=80,H=112,D=N*H,size=D*126
    const fill=new Uint32Array(size),light=new Float32Array(size)
    const id=(i,j,k)=>i+1+(H-4-j)*N+(k+63)*D
    const arc=(s,h0,h1,sag)=>mix(h0,h1,s)-sag*sqrt(max(0,4*s*(1-s)))
    for(let i=0;i<75;i++)for(let k=-60;k<60;k++){
      const x=(i+.5)*unit,z=(k+.5)*unit/.787,r=hypot(x,z)
      if(r>55)continue
      const a=atan2(x,-z),back=PI-a,side=sin(a)
      const pleat=cos(64*a),fine=cos(124*a),fold=.46*cos(12*a)+.22*cos(24*a)
      // Round the sides of the petticoat while preserving the longer front
      // and back centre panels. Keep the gathered edge continuous in plan.
      const end=76.26-10.58*side**4.45+.49*pleat+.24*fine
      const darkHem=end-8.41+.24*pleat
      const wingStart=1.107,wingEnd=PI-.401,w=clamp((a-wingStart)/(wingEnd-wingStart))
      const tip=w<.53?arc((w/.53)**1.36,66.7,54.1,17.41):arc(1-((1-w)/.47)**1.61,54.1,71.58,15.44)
      const cap=w<.43?mix(13.2,25.2,(w/.43)**.7):arc((w-.43)/.57,25.2,24.3,-7.1)
      for(let j=-2;j<104;j++){
        const y=(j+.5)*unit
        if(y>end)continue
        const t=clamp(y/end)
        // Shape the bell by the length of each radial gore. A slim waist
        // opens into the full appliqué and a separate, flared petticoat.
        const base=9.73+42.47*t**.966+1.25*sin(t*PI)
        const inner=min(base-3,max(0,(t-.66)*177))
        if(r<inner||r>base+5.8)continue
        const cell=id(i,j,k)
        if(r<base-5.8){fill[cell]=ink;light[cell]=.49;continue}
        let c=0x302d37,rad=base+fold*t,g=.96+.059*cos(a*12)
        const inset=clamp(1-y/9)
        rad-=.72*inset*cos(a)**2
        const petticoat=y-darkHem
        if(petticoat>=0){
          const depth=clamp(petticoat/8)
          c=pleat<-.6?0xcdc6d6:0xfff9fa
          rad+=.96*pleat+.3*fine-.74+depth*1.3
          g=.85+.17*pleat+.055*fine+.09*depth
          if(end-y<.92){g*=1.05;c=0xfaf2fa}
        }else if(petticoat>-.94){
          c=ink;rad+=.32
        }
        if(a<.526){
          const v=a/.526
          const first=36.85-5.23*v**1.15,second=64.45-7.27*v**1.16
          const tier=y>first+6.2?y-second:y-first
          if(y<second+5.72){
            c=0x51435f;g=.93+.074*cos(7*a)
            rad-=.36
            if(tier<-.03&&tier>-.74){c=0xa296b4;rad+=.38}
            if(tier>=-.03&&tier<3.37+.49*pleat){
              c=pleat<-.65?0xd4cedf:0xfff7fa;rad+=.4+.68*pleat+.24*tier
              g=.91+.18*pleat+.045*fine
            }else if(tier>=3.37+.49*pleat&&tier<5.72){
              c=ink;g*=.73;rad+=.41
            }
            if(y<11.84-3.47*v){c=0x30273c;rad+=.27}
          }
        }
        if(a>=.526&&a<wingStart){
          const outer=darkHem+2.56-1.14*(a-.526)
          if(y<outer){
            c=0x2d2933;rad=base+.96+.18*fold
            const edge=min(a-.526,wingStart-a)*base
            if(edge<.88||y>outer-.76){c=ink;g=.7}
            else if(edge<1.37){c=0x443d4d;rad+=.21}
            // Enamel and silver follow the tilted axes of the front lapel.
            const dx=abs((a-.728)*base),dy=y-53.15
            const cross=min(max(dx-1.51,abs(dy)-8.45),max(dx-5.47,abs(dy-3.66)-1.46))
            if(cross<1.61){rad+=.28;c=0x110f19}
            if(cross<.87){rad+=.42;c=silver;g=1.05}
            if(cross<0){rad+=.35;c=0xcc1931;g=1.02+.16*cos(dx*1.43)}
          }
        }
        if(a>=wingStart&&a<=wingEnd){
          // A rounded black yoke lies over two arched crimson bat wings.
          // Their longest points fall beside the rear centre pleat.
          const binding=min(a-wingStart,wingEnd-a)*base
          if(y<cap){
            c=0x282634;g=.88+.12*cos(8*a)
            rad=base+.45+.34*fold
            if(y>=cap-1.5){c=0x211a2c;rad+=.4}
          }else if(y<=tip+1.29){
            c=red;rad=base+1.23+.31*fold
            g=1.09+.1*cos(8*a)+.029*cos(17*a)
            if(y>tip||binding<.78||y<cap+.63){c=ink;g=.83}
            else if(y>tip-1.15||binding<1.52)c=0x98122b
            else if(y<cap+1.49)c=0xe4334a
          }
        }
        if(back<.401&&y<darkHem+.52){
          // Black centre back, deep blue-black pleat returns. The seam
          // positions spread below the red bow, no front embroidery here.
          const f=clamp((y-21)/44)
          const seam=abs(back-(.085+.21*f))*base
          c=back<.085+.21*f?0x2d2a33:0x24212c
          rad=base+.31+.22*fold
          if(seam<.7&&y>=19){c=ink;rad-=.57}
          else if(seam<1.36&&y>=19){c=0x433d4a;rad+=.41}
          if(back*base<.59&&y>=10){c=0x1e1b27;rad-=.16}
          if(y>darkHem-.32)c=ink
        }
        // Cropped waistcoat, only at the front. Two sharp white-edged
        // points frame a short central V above the purple insert.
        if(a<1.23&&y<15){
          const edge=a<.403?4.41+15.31*a:10.58-7.6*(a-.403)
          const d=y-edge
          if(d<-.19){
            c=a<.025?ink:a<.79?0x473b55:0x2c263c
            rad=base+.19+.17*fold-.88*inset
            if(a<.14&&y>-.2&&y<1.35){c=red;rad+=.43}
          }else if(d<1.31+.22*pleat){
            c=pleat<-.44?0xdfd9e6:0xfffaf3
            rad=base+.99+.22*pleat
            g=1.03+.1*pleat
          }else if(d<2.19){c=ink;rad=base+.17}
        }
        if(r>rad)continue
        fill[cell]=c;light[cell]=g
      }
    }
    for(let j=-2;j<104;j++)for(let k=-60;k<60;k++)fill[id(-1,j,k)]=fill[id(0,j,k)]
    const p=[],colors=[],normals=[],index=[],tex=[]
    const rgb=new Map(),step=[1,N,D]
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(let j=-2;j<104;j++)for(let i=0;i<75;i++)for(let k=-60;k<60;k++){
      const l=id(i,j,k),c=fill[l]
      if(!c)continue
      if(fill[l+1]&&fill[l-1]&&fill[l+N]&&fill[l-N]&&fill[l+D]&&fill[l-D])continue
      if(!rgb.has(c))rgb.set(c,new T.Color(c))
      const col=rgb.get(c)
      const grain=(((i*80317+j*2231+k*3917)^((i+37)*k*173))&255)/255
      const value=light[l]*(.956+.088*grain)
      // The averaged gradient keeps flat faces distinct without making a
      // diagonal row of black fabric sparkle as it moves across the sun.
      const grad=step.map(d=>Number(!!fill[l-d])-Number(!!fill[l+d]))
      for(let axis=0;axis<3;axis++)for(let sign=-1;sign<=1;sign+=2){
        const f=l+sign*step[axis]
        if(fill[f])continue
        const u=(axis+(sign>0?1:2))%3,v=3-axis-u
        const s=step[u],q=step[v],first=p.length/3
        const n=[grad[0]*.38,grad[1]*.38,grad[2]*.38]
        n[axis]+=sign
        const inv=1/hypot(...n)
        const pos=[i+.5,-j-.5,k+.5]
        pos[axis]+=.5*sign
        for(const [du,dv] of corners){
          const U=du*s,V=dv*q
          const shade=1-.142*(Number(!!fill[f+U])+Number(!!fill[f+V]))-.074*Number(!!fill[f+U+V])
          const gain=value*shade*(1+.032*(du+dv))
          colors.push(col.r*gain,col.g*gain,col.b*gain)
          normals.push(n[0]*inv,n[1]*inv,n[2]*inv)
          tex.push((du+1)*.5,(dv+1)*.5)
          const vertex=pos.slice()
          vertex[u]+=.5*du;vertex[v]+=.5*dv
          // Match the 20 × 14 cm bodice opening without rounding the waist
          // and hem measurements up to the next whole lattice cell.
          const y=vertex[1]*unit*(77/77.25),waist=clamp(1+y/9)**2
          const x=vertex[0]*unit*mix(1,20/21,waist),z=vertex[2]*unit*mix(85/85.5,14/16.5,waist)
          p.push(x,y,z)
        }
        index.push(first,first+1,first+2,first,first+2,first+3)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    geo.setIndex(index)
    geo.morphTargetsRelative=true
    const modes=Array.from({length:channelCount},()=>new Float32Array(p.length))
    for(let j=0;j<p.length;j+=3){
      const x=p[j],y=p[j+1],z=p[j+2],r=hypot(x,z/.787)
      if(y>=-4||r<.1)continue
      const s=x/r,c=z/(.787*r),weights=basis(c,s)
      const u=clamp((-y-4)/(72.26-10.58*s**4.45))
      // The lining gradually closes above the knees. At its centre
      // opposite azimuths share a voxel, so don't bend by azimuth there.
      const radial=hypot(x,z),shell=smooth((r/(9.7+42.5*u)-.07)/.77)
      const flex=shell*u**1.39,lace=smooth((u-.77)/.23)
      const ux=x/radial,uz=z/radial
      for(let m=0;m<7;m++){
        const f=weights[m]*flex*(m>=5?.28+.42*lace:1)
        modes[m][j]=ux*f*.76
        modes[m][j+1]=f*(.42+.17*lace)
        modes[m][j+2]=uz*f*.76
      }
      modes[7][j]=z*flex
      modes[7][j+2]=-x*flex
      // Rotate in each gore's own vertical plane, preserving azimuth.
      // The cut at the waist stays fixed; length along the underside is
      // maintained even when the front of the dress rises above the hip.
      const hinge=shell*smooth((hypot(radial,y)-8)/24)*smooth((-y-4)/10)
      // The knee tents the panel locally. Ease that pressure off past the
      // knee so the free lace falls back instead of forming a flat fan.
      const length=hypot(radial,y),drape=smooth((length-53)/33)
      const fore=hinge*smooth((.055-c)/.96)*(1-.28*drape)
      const aft=hinge*smooth((.10+c)/.96)*(1-.17*drape)
      for(let m=8;m<=14;m++){
        const bend=m<12?(m-7)*.405*fore:(m-11)*.39*aft
        if(!bend)continue
        const cosine=cos(bend)-1,sine=sin(bend)
        const extend=radial*cosine-y*sine
        modes[m][j]=ux*extend
        modes[m][j+1]=y*cosine+radial*sine
        modes[m][j+2]=uz*extend
      }
      // Bias the apron toward the active thigh, keeping the centre
      // seam continuous and the free side a little closer to the floor.
      const asym=fore*s*1.44
      modes[15][j]=ux*asym*(-.7*y-.55*radial)
      modes[15][j+1]=asym*(.7*radial-.55*y)
      modes[15][j+2]=uz*asym*(-.7*y-.55*radial)
    }
    geo.morphAttributes.position=modes.map(a=>new T.BufferAttribute(a,3))
    // A woven edge on the centimetre cells. Mipmaps let this disappear at
    // normal play distance, leaving only the folds and colour blocking.
    const stitch=new Uint8Array(32*32*4)
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      const q=(x+y*32)*4,r=min(x,y,31-x,31-y)
      stitch[q]=stitch[q+1]=stitch[q+2]=Math.round(246+6*cos(PI*(x+y)*.5)-(r===0?27:r===1?8:0))
      stitch[q+3]=255
    }
    const cloth=new T.DataTexture(stitch,32,32)
    cloth.generateMipmaps=true;cloth.minFilter=T.LinearMipmapLinearFilter;cloth.magFilter=T.LinearFilter;cloth.needsUpdate=true
    const fabric=new T.MeshStandardMaterial({vertexColors:true,map:cloth,roughness:.61,metalness:.045,envMapIntensity:.66})
    if(api.castGlow)fabric.emissive=api.castGlow
    fabric.name='Garnet brocade & lace'
    const panels=[]
    for(const x of [-1,1]){
      const mesh=new T.Mesh(geo,fabric)
      mesh.scale.set(x,1,1);mesh.castShadow=true;mesh.receiveShadow=true
      bell.add(mesh);panels.push({mesh,x})
    }
    return panels
  }
  const panels=draft()
  const pitch=.52,ankle=25.5*pitch,L1=50,L2=47.38
  // The platform and tapered heel share the same floor plane. A silver
  // edge wraps from the sole up the back of the black leather counter.
  function pump(foot){
    for(let k=-23;k<=8;k++){
      const z=k*pitch,q=clamp((z+6.9)/7.2),arch=q*q*(3-2*q)
      const width=z<-8.4?3.17*sqrt(max(0,1-((z+8.4)/3.88)**2)):
        z>2.1?3*sqrt(max(0,1-((z-2.1)/2.53)**2)):3.23-.7*sin(PI*q)-.24*q
      const sole=-13.1+9.01*arch,top=-6.78+9.52*arch+1.79*sin(PI*q)
      for(let i=-6;i<=6;i++){
        const u=abs(i)*pitch
        if(u>width)continue
        const lid=sole+(top-sole)*(.53+.47*sqrt(max(0,1-(u/width)**2)))
        for(let j=Math.ceil(sole/pitch);j<=lid/pitch;j++){
          const height=j*pitch-sole
          const chrome=height<4.12-arch*3.01
          const c=height<.52?ink:chrome?(u<1.08?0xf3edf3:u<2.15?0xc5c1d1:0x918b9e):height<4.68-arch*3.11?ink:i===0?0x1c1825:0x292731
          api.voxel(foot,c,i*pitch,j*pitch,z,pitch,chrome?'metal':'leather')
        }
      }
    }
    for(let j=-25;j<-4;j++){
      const f=(j+25)/21
      for(let i=-5;i<=5;i++)for(let k=-3;k<=3;k++){
        if(abs(i)>1.14+4.19*f**2.4||abs(k)>1.08+2.41*f*f)continue
        const c=j===-25?ink:abs(i)<.9?0xeeeaf6:abs(i)<2?0xbeb7cc:0x878199
        api.voxel(foot,c,i*pitch,j*pitch,(k+5)*pitch,pitch,'metal')
      }
    }
    orb(foot,0x25232d,0,-.32,-1.04,2.88,4.12,3.47,pitch,'leather')
    box(foot,0x352f41,0,.2,3.48,.64,5,.41,.084,0,0,'leather')
    box(foot,0xb9b2c6,0,-3.03,4.25,3.71,.43,.45,0,0,0,'metal')
  }
  for(const side of [-1,1]){
    const thigh=joint(hips,side*5.42),shin=joint(thigh,0,-L1),foot=joint(shin,0,-L2)
    const ribbonY=-36.43
    const bow=joint(shin,side*2.42,ribbonY,.82)
    legs.push({side,thigh,shin,foot,bow})
    box(thigh,ink,0,-25,0,8.83,50.64,9.7)
    for(let i=-92;i<=1;i++){
      const y=i*pitch,upper=clamp((-y-12)/24)
      const rx=3.95-1.74*upper+.39*sin(upper*PI)+.37*clamp((-y-36)/9),rz=rx+.45
      const c=y>ribbonY?0x1b1925:0x252330
      for(let k=-9;k<=9;k++){
        const dz=(pitch*k-.24)/rz
        if(abs(dz)>1)continue
        const width=rx*sqrt(1-dz*dz)
        for(let x=-8;x<=8;x++)if(abs(x)*pitch<=width)
          api.voxel(shin,c,x*pitch,y,k*pitch,pitch,y>ribbonY?'cloth':'leather')
      }
    }
    for(let i=0;i<4;i++){
      const y=-27.39-2.22*i,z=-3.14+i*.13
      box(shin,blood,0,y,z,1.3,.37,.54,0,0,0,'silk')
      for(const s of [-1,1])box(shin,0x992831,s*.63,y,z,.34,.37,.54,0,0,0,'silk')
    }
    line(shin,ink,[0,ribbonY,2.95],[0,-47.4,3.18],.47,'leather')
    for(let i=0;i<20;i++){
      const a=i*PI/10
      box(shin,i%4?red:blood,2.37*sin(a),ribbonY,.25+2.81*cos(a),.96,1.28,.53,0,a,0,'silk')
    }
    // Open satin loops tied on the outside of each ankle.
    const P=(x,y,z)=>[side*x,y,z]
    line(bow,red,P(0,.1,0),P(4.1,-2.89,.17),.79,'silk')
    line(bow,red,P(4.1,-2.89,.17),P(3.55,-4.39,.28),.91,'silk')
    line(bow,blood,P(3.55,-4.39,.28),P(.46,-.89,0),.83,'silk')
    line(bow,red,P(.27,-.2,.21),P(2.65,-6.57,.48),.97,'silk')
    line(bow,red,P(2.65,-6.57,.48),P(3.68,-10.42,.36),1.12,'silk')
    box(bow,0xcf2638,side*.37,-.38,0,1.09,1.33,1.16,0,0,.16*side,'silk')
    pump(foot)
  }
  const planted=new T.Vector3(),inverse=new T.Quaternion(),q=new T.Quaternion(),angles=new T.Euler()
  const ease=v=>{const t=clamp(v);return t*t*(3-2*t)}
  const count=24
  const hoop=Array.from({length:count},(_,i)=>{
    const a=2*PI*i/count,c=cos(a),s=sin(a)
    return {a,c,s,b:basis(c,s),offset:0,velocity:0,target:0}
  })
  const modes=new Float64Array(channelCount),kneePoint=new T.Vector3(),calfPoint=new T.Vector3()
  let yawLast,twist=0,omega=0,swirl=0,oldPush=0,lastLand=0
  let frontLift=0,rearLift=0,apron=0
  function bendBand(first,count,amount){
    const u=min(count,max(0,amount)),low=Math.floor(u)
    if(low>0)modes[first+low-1]=1-(u-low)
    if(low<count)modes[first+low]=u-low
  }
  const bounded=(x,r)=>max(-r,min(r,x))
  function clothStep({walk=0,dt=0,t=0,charge=0,hover=0,drive=0,lean=0,dash=0,raise=0,push=0,
    flight=0,bank=0,dive=0,sail=0,burst=0,
    ritual=0,levitate=0,gather=0,unfurl=0,recoil=0,settle:touch=0,
    swing=0,loft=0,tuck=0,rush=0,hookX=0,tether=0,yank=0,plunge=0,kick=0,
    wind=0,gait=0,cycle=0,direction=0,fold=0,study=false,cut=false,axis,grip,spin=0,
    mx=lean,mz=direction,turn:pivotTurn=0,pivot=0,start=0,brake=0,coil=0,land=0,jump=0,vy=0}){
    const yaw=(hips.parent?.parent?.rotation.y||0)+hips.rotation.y
    if(study||cut){
      for(const p of hoop)p.offset=p.velocity=0
      for(const {mesh} of panels)mesh.morphTargetInfluences.fill(0)
      yawLast=yaw;twist=omega=swirl=frontLift=rearLift=apron=0
      oldPush=push;lastLand=land
      if(study)return
    }
    if(!(dt>0))return
    const seconds=min(.1,dt),steps=Math.ceil(seconds*120),h=seconds/steps
    const dy=yaw-(yawLast??yaw)
    const turn=bounded(atan2(sin(dy),cos(dy))/dt,7)
    yawLast=yaw
    // Project the moving canopy's pressure centre onto the waist plane.
    const px=(grip?.x||0)+53*(axis?.x||0),pz=(grip?.z||0)+53*(axis?.z||0)
    const range=max(18,hypot(px,pz)),wx=px/range,wz=pz/range
    const gust=bounded(spin,18),castImpulse=max(0,push-oldPush)
    const compression=max(land,.74*touch*ritual)
    const impact=max(0,compression-lastLand)
    oldPush=push;lastLand=compression
    // Hold the train aloft in a steady updraft. On release the loose
    // silk trails the hands, then the spring carries it past touchdown.
    const chant=ritual*(1-flight)*(1-jump),float=chant*levitate
    swirl=(swirl+seconds*(2.7+charge*3.1+.4*gust-3.9*float*gather))%(2*PI)
    const casting=mix(clamp(charge+.36*raise+.14*fold),levitate*(.71-.25*gather)+.46*unfurl,chant)
    const airLift=mix(hover*3.3+charge*3.8+push*7.5,
      levitate*(4.1+2.4*gather+.46*sin(1.98*t))+4.5*unfurl+1.8*recoil+2.4*touch,chant)
    // Rising air cups the skirt on descent. On contact the waist stops
    // first; the ring carries the remaining momentum through the pleats.
    const flare=.45+airLift+drive*1.7+dash*3.1+
      jump*(4.3-3.2*bounded(vy/8,1))+2.3*coil+3.6*land+2*abs(pivotTurn)+
      flight*(1.2+3.3*dive+1.3*burst-.64*sail)+swing*(2.7*tuck+3*loft+.8*rush)
    for(const p of hoop){
      const local=p.s*wx+p.c*wz
      const wake=mz*p.c-mx*p.s
      const gusts=cos(3*p.a-swirl)*(.18+.52*drive+1.65*casting+.58*push)
      p.target=flare+(4.9*drive+3.8*dash+1.7*start-4.5*brake)*wake+.75*wind*p.s+
        flight*((3.1*dive+3.6*burst)*p.c-3.7*bank*p.s+(.57+1.45*dive)*sin(3*p.a-8*t))+
        swing*((6.1*rush+2.4*loft+4*yank)*p.c-4.6*hookX*tether*p.s+2.7*rush*cos(3*p.a-12*t))+
        2.1*pivotTurn*sin(p.a-pivot)+jump*(1.4*p.s+2*p.c)+
        gait*(1.24*sin(cycle)*p.s-1.6*cos(2*cycle)*p.b[3])+
        casting*(2.6*local+1.5*sin(2*p.a-swirl*.76))+gusts+push*(6.8*p.c+3.5*p.s)+
        float*((2.3+2.1*recoil)*p.c-1.3*p.s+1.2*sin(2*p.a-2.1*t))
      p.velocity+=castImpulse*(47+19*local)+impact*(53-13*wake)
    }
    // Semi-implicit substeps. Update every velocity before advancing
    // positions so pressure propagates evenly either way round the hoop.
    for(let k=0;k<steps;k++){
      for(let i=0;i<count;i++){
        const p=hoop[i],a=hoop[(i+count-1)%count],b=hoop[(i+1)%count]
        const tension=50*(a.offset+b.offset-2*p.offset)
        p.velocity+=h*(116*(p.target-p.offset)+tension-10.8*p.velocity)
      }
      for(const p of hoop)p.offset=bounded(p.offset+h*p.velocity,18)
      omega+=h*(109*(.0049*gust-.027*turn+.04*casting-.035*lean-.068*push-twist)-10*omega)
      twist=bounded(twist+h*omega,.21)
    }
    modes.fill(0)
    for(const p of hoop)for(let j=0;j<7;j++)modes[j]+=p.offset*p.b[j]*(j?2:1)/count
    // Test a capsule above and below each knee. Both knees contribute
    // to both sides of the dress through a continuous angular footprint.
    // In particular, crossing z=0 never drops an entire train at once.
    inverse.copy(bell.quaternion).invert()
    let fore=0,aft=0,left=0,right=0
    function contact(point){
      const {x,y,z}=point,r=hypot(x,z),depth=hypot(r,y)
      if(r<5||depth<20||depth>87)return
      const c=z/r,lat=x/r
      const clearance=.395+.134*lat*lat
      const bend=max(0,atan2(r,-y)-clearance)*(1-smooth((depth-73)/14))
      const f=bend*smooth((.35-c)/.87),b=bend*smooth((.35+c)/.87)
      fore=max(fore,f);aft=max(aft,b)
      left=max(left,f*smooth(.5-x/13));right=max(right,f*smooth(.5+x/13))
    }
    for(const {thigh,shin} of legs){
      kneePoint.set(0,-L1,0).applyQuaternion(thigh.quaternion).add(thigh.position).applyQuaternion(inverse)
      contact(kneePoint)
      calfPoint.set(0,-19,0).applyQuaternion(shin.quaternion).applyQuaternion(thigh.quaternion).applyQuaternion(inverse)
      contact(calfPoint.add(kneePoint))
    }
    const stride=max(0,cos(2*(cycle+.47-.72*direction)))
    fore=max(fore,gait*(.033+.082*stride)*(1-.55*walk)+.044*coil,float*(.064+.036*gather))
    // Pin the first centimetres to the girdle. Momentum goes into the
    // train rather than rotating the waistband against the bodice.
    aft=max(aft,float*(.099+.063*gather+.17*recoil),.1*drive+.075*dash+flight*(.063+.12*dive)+
      swing*(.25*rush+.09*plunge+.055*loft+.07*yank))
    const settle=(a,b,v)=>a+bounded((b-a)*(1-Math.exp(-seconds*(abs(b)>abs(a)?52:v))),8*seconds)
    frontLift=settle(frontLift,min(1.62,fore),13)
    rearLift=settle(rearLift,min(1.17,aft),11)
    apron=settle(apron,bounded(.31*(right-left),.245),14)
    // Wind already lifts the lace. Fade its radial component before
    // applying a large rotational bend, keeping the length of each gore.
    const amount=max(frontLift,rearLift)
    const pressure=1-.78*smooth(amount/1.16)
    for(let j=0;j<7;j++)modes[j]*=pressure
    modes[7]=twist*(.4+.6*pressure)
    bendBand(8,4,frontLift/.405)
    bendBand(12,3,rearLift/.39)
    modes[15]=apron
    for(const {mesh,x} of panels){
      const m=mesh.morphTargetInfluences
      for(let j=0;j<modes.length;j++)m[j]=modes[j]*(j===2||j===4||j===6||j===7||j===15?x:1)
    }
  }
  const frame=hips.parent,root=frame?.parent,unit=frame?.scale.x||.0105
  let previousCycle=null,previousTime=0,lastRate=0,airCarry=0,backHeel=0,skid=0
  const surfaceNormal=new T.Vector3(),sole=new T.Vector3()
  for(const leg of legs)leg.patch={held:false,x:0,z:0,yaw:0,dx:0,dz:0,da:0,arc:0,raise:0}
  // The foot plants at a world-space point, so an abrupt yaw change does
  // not rotate both boots with the pelvis. Release the pin for a genuine
  // step, a teleport, or an unreachable target. Never correct the game root.
  // Start the toe-off arc this frame. Waiting one frame lets the foot
  // travel with the root while its sole is still flat on the street.
  function liftPatch(p,dt){
    p.arc=max(0,p.arc-dt/.115)
    p.raise=4.8*sin(PI*p.arc)
    const fade=ease(p.arc)
    p.dx=p.sx*fade;p.dz=p.sz*fade;p.da=p.sa*fade
  }
  function anchor(p,x,z,yaw,weight,valid,dt,change){
    if(!valid||!root){p.held=false;p.dx=p.dz=p.da=p.arc=p.raise=0;return}
    const theta=root.rotation.y,c=cos(theta),s=sin(theta)
    p.raise=0
    if(p.arc>0)return liftPatch(p,dt)
    if(weight>0){
      if(!p.held){
        p.x=root.position.x+unit*(x*c+z*s)
        p.z=root.position.z+unit*(z*c-x*s)
        p.yaw=yaw+theta;p.held=true
      }
      const dx=(p.x-root.position.x)/unit,dz=(p.z-root.position.z)/unit
      const rx=c*dx-s*dz-x,rz=s*dx+c*dz-z
      const a=p.yaw-yaw-theta,da=atan2(sin(a),cos(a))
      if(hypot(rx,rz)<19+10*change&&abs(da)<.98){
        p.dx=rx*weight;p.dz=rz*weight;p.da=da*weight
        return
      }
    }
    if(p.held&&hypot(p.dx,p.dz)+6*abs(p.da)>3.6){
      p.arc=1;p.sx=p.dx;p.sz=p.dz;p.sa=p.da
    }
    p.held=false
    if(p.arc>0)return liftPatch(p,dt)
    const decay=Math.exp(-dt*23)
    p.dx*=decay;p.dz*=decay;p.da*=decay
  }
  return function pose(state){
    const {t=0,hover=0,drive=0,lean=0,dash=0,wind=0,gait=0,cycle=0,direction=0}=state
    const {still=0,tilt=0,poise=0,push=0,mx=lean,mz=direction,turn=0,pivot=0,slide=dash,
      jump=0,vy=0,asc=1,land=0,coil=0,start=0,brake=0}=state
    const shift=abs(turn),across=abs(mx),fall=ease((5-vy)/11)
    const {flight=0,dive=0,bank=0,sail=0,burst=0,swing:line=0,tuck=0,tether=0,rush=0,
      hookX=0,loft=0,climb=0,yank=0,kick=0,plunge=0,pull=0,catchWind=0}=state
    const {ritual=0,levitate=0,gather:hold=0,unfurl=0,recoil=0,prep=0,settle=0,
      heelLift=0,brace=0,landing=false}=state
    const chant=ritual*(1-flight)*(1-jump)*(1-slide)
    // Count down to actual contact, not the end of the glider blend.
    // Only a committed descent gets this reach; a tethered low pass
    // keeps the boots tucked, even centimetres above the street.
    const approaching=vy<0&&!state.grounded&&(landing||jump>.1)
    const descend=approaching?ease(1-max(0,asc-.055)/max(.54,-vy*(landing?.27:.225))):0
    const heelDelay=max(descend,heelLift)
    // Reach for the surface ahead of the upper body. During a direct
    // thread catch never route the boots through the glider stance.
    const support=state.grounded&&heelLift?0:min(1-descend,ease((flight-.27)/.73))
    const hang=flight?support*line/flight:0
    const mounted=hang>=1?0:(support-hang)/(1-hang)
    // Silk sways a fraction of a beat later than the planted pelvis.
    bell.rotation.set(-.024*still-.08*push+.062*hover-.092*drive*mz-.082*jump*(1-.57*fall)-.04*land,
      -.085*poise*tilt-.07*turn-.04*slide*mx,
      -.046*still+.072*poise*tilt+.18*push+.04*mx*(slide+brake)-.04*turn)
    if(flight){
      bell.rotation.x=mix(bell.rotation.x,-.084-.028*dive-.056*burst+.056*sail,flight)
      bell.rotation.z=mix(bell.rotation.z,-.127*bank+.049*push,flight)
    }
    if(hang){
      bell.rotation.x=mix(bell.rotation.x,-.04-.16*rush+.14*tuck+.13*kick-.14*yank,hang)
      bell.rotation.y=mix(bell.rotation.y,.13*hookX*tether-.13*loft,hang)
      bell.rotation.z=mix(bell.rotation.z,-.17*hookX*tether-.056*bank,hang)
    }
    bell.rotation.set(bell.rotation.x*.17,bell.rotation.y*.17,bell.rotation.z*.17)
    inverse.copy(hips.quaternion).invert()
    // Reach down during descent, before the collision root touches down.
    // Keep the first stride compact until the pelvis takes the load.
    const liftOff=jump*ease(asc/mix(.38,1.12,fall))
    const air=clamp(liftOff+hover*(1-chant))*(1-mounted)
    const moving=gait*(1-shift)*(1-.85*land)*(1-.7*coil)
    const {walk=0,mps=gait*7.8,dt=0,t:now=0,study=false}=state
    const reset=study||state.cut||dt>.13||previousCycle===null||now<previousTime
    // At rest both soles keep their eventual idle marks from the first
    // plant. With speed the lead foot only holds a short weight transfer,
    // then the passing leg must be free to take the following stride.
    const rolling=ease((mps-.4)/4.1)
    const pressure=max(land,brace,settle)
    // A fast thread exit glides on the opposite foot. Place it ahead
    // before the cut and let the coast animation inherit that split.
    skid=landing&&line?ease((mps-6)/8)*descend:reset||!state.grounded?0:max(0,skid-dt/.16)
    const braceWeight=ease((heelDelay+pressure*(1-.94*rolling))/.84)*(1-slide)*(1-shift)
    const resting=still*(1-ease(max(heelDelay,pressure)))
    // A short trailing envelope keeps the second shoe clear until the
    // leading toe has met the floor, including low, quick casts.
    backHeel=!chant||reset?levitate:max(levitate,mix(backHeel,levitate,1-Math.exp(-dt*11)))
    // High horizontal air speed isn't a stride. Absorb it at the first
    // plant, then let the running cycle recover its full reach.
    airCarry=max(ease(flight/.5),reset?0:airCarry-(flight?0:dt/.26))
    const gliding=max(skid,slide*ease(airCarry*2))
    const onStreet=state.grounded&&airCarry>0&&root
    if(onStreet)surfaceNormal.set(0,1,0).applyQuaternion(q.copy(root.quaternion).invert())
    const reachWeight=mix(1,ease(gait)*(1-.85*land)*(1-flight),ease(airCarry))
    const delta=cycle-(previousCycle??cycle)
    const omega=reset?0:dt>0?abs(atan2(sin(delta),cos(delta)))/dt:lastRate
    lastRate=omega
    const strideRate=min(58,mps/(unit*max(walk>.7?5.8:8,omega)))
    const contactArc=mix(.58,1.655,walk)
    const supportWidth=contactArc-.34*walk*abs(mz)
    const distance=min(strideRate,35/max(.55,supportWidth))
    previousCycle=cycle;previousTime=now
    // A compressed landing or braking stride can touch the street even
    // during swing. In that case take pressure from sole height instead.
    const transition=ease((max((1-walk)*max(brake,start),land,shift,state.change||0)-.06)*9)
    let otherX,otherZ
    for(const {side,thigh,shin,foot,bow,patch} of legs){
      const trailing=side<0,offset=trailing?PI:0
      // Stance is linear, swing is a Hermite return with matching endpoint
      // velocity. Walking has a brief two-foot overlap; running has flight.
      const bias=.34*walk*mz
      const phase=cycle+offset-bias
      const angleInStride=atan2(sin(phase),cos(phase))
      const stance=abs(angleInStride)<=contactArc
      const swingPhase=stance?0:((angleInStride<0?angleInStride+2*PI:angleInStride)-contactArc)/(2*PI-2*contactArc)
      const u=swingPhase
      const travel=stance?angleInStride:contactArc*(1-2*ease(u))+(2*PI-2*contactArc)*u*(1-u)*(1-2*u)
      const swing=sin(PI*u)**2
      const reach=-distance*(travel+bias)*(1-.36*jump)*reachWeight
      const progression=travel/contactArc*mz
      const heel=ease((-progression-.59)/.41)
      const toe=ease((progression-.21)/.79)
      const acrossStep=side*mx
      const narrow=walk*max(0,mz)**3
      const width=7.1-1.95*narrow+across*(5.9+5.4*(1-walk))
      let x=side*mix(5.55,width,moving)+reach*mx*(1-shift)*(1-slide)
      let z=side*.59+moving*10.75*acrossStep*ease((.8-abs(mz))/.52)-reach*mz*(1-shift)*(1-slide)
      let lift=moving*mix(12.2,6.4+1.6*sin(PI*(u-.38)),walk)*swing
      let pitch=moving*((.215-.062*narrow)*heel-.68*toe-(.32+.17*narrow)*swing)
      let yaw=mix(hips.rotation.y-.027*side,-.34*mx-.067*side,moving)
      x=side*max(mix(5.9-1.15*narrow,-4.3-11*walk,ease((abs(z)-4)/9)),x*side)
      // The inside foot steps clear while the support boot pivots on its toe.
      const angle=pivot+offset,rock=ease((.04-cos(angle))/1.04)
      const twist=-turn*sin(angle)
      x=mix(x,side*(10.3+3*rock),shift)
      z=mix(z,side*(3-9*twist),shift)
      lift+=8.6*rock*shift
      pitch-=.27*rock*shift
      yaw=mix(yaw,.65*twist-.11*side,shift)
      // Glide low on one leading heel instead of cycling the run faster.
      const slideDir=side*(mz+.76*mx)
      x=mix(x,side*(11+11*across),slide)
      z=mix(z,-24*slideDir,slide)
      lift=mix(lift,2.8+6.6*clamp(-slideDir),slide)
      pitch=mix(pitch,-.15-.46*clamp(-slideDir),slide)
      yaw=mix(yaw,-.4*mx-.12*side,slide)
      x=mix(x,trailing?-.8:3.4,still)
      z=mix(z,trailing?-14:5.4,still)
      lift*=1-still
      pitch=mix(pitch,trailing?-.33:0,still)
      yaw=mix(yaw,trailing?.14:-.32,still)
      x+=side*(3.3*land+1.7*coil+1.1*brake)
      z+=side*(4.7*brake-3.8*start-3.4*land)*mz
      // Keep the idle foot order through the entire phrase. The left
      // boot is already in front; let the right heel float away first.
      // Reverse the same arc on descent so the left toe finds the floor
      // while the back knee is still folded.
      const stanceWeight=chant*(1-gait)
      const float=stanceWeight*(trailing?ease((levitate-.11)/.88):ease(backHeel*1.28))
      if(stanceWeight){
        x=mix(x,trailing?-.8:3.4,stanceWeight)
        z=mix(z,trailing?-14:5.4,stanceWeight)
        lift*=1-stanceWeight
        pitch=mix(pitch,trailing?-.33:0,stanceWeight)
        pitch=mix(pitch,(trailing?-.62:-.88)-.16*hold-.12*unfurl-.06*recoil,float)
        yaw=mix(yaw,trailing?.14:-.32,stanceWeight)
        yaw=mix(yaw,trailing?.23:-.21,float)
        // Leave the lead toe planted as the pelvis compresses.
        pitch-=stanceWeight*(trailing?.045:.13)*(prep+.64*settle)
      }
      if(braceWeight){
        const w=braceWeight
        x=mix(x,mix(trailing?-.8:3.4,side*(7.8+4.5*across),rolling),w)
        z=mix(z,mix(trailing?-14:5.4,side*(11*mz+4*mx),rolling),w)
        yaw=mix(yaw,mix(trailing?.14:-.32,-.27*mx-.062*side,rolling),w)
        // Strike on the front toe. The back toe waits above the ground,
        // then the heel rotates down about that contact, never the ankle.
        lift=mix(lift,trailing?0:5.6*heelDelay*heelDelay,w)
        pitch=mix(pitch,trailing?-.33+.16*rolling-.092*heelDelay:-.53*heelDelay,w)
      }
      if(gliding){
        x=mix(x,side*(11+7*across),gliding)
        z=mix(z,-side*(18+4*pressure),gliding)
        pitch=mix(pitch,trailing?-.56:-.24,gliding)
        lift=mix(lift,trailing?5+2*heelDelay:0,gliding)
      }
      const turning=shift>.07&&gait<.24
      const release=mix((abs(angleInStride)-contactArc-.285-.054*walk)/.21,(lift-.73)/1.6,transition)
      const weight=mix(1-ease(release),1-ease((lift-.34)/1.4),braceWeight)
      const free=state.grounded===false||study||air>.025||slide>.03||reset||support>.025||float>.025
      anchor(patch,x,z,yaw,(turning||gait>.045||land>.1||braceWeight>.2)?weight:0,!free&&state.grounded!==undefined,dt,max(gait>.2?shift:0,state.change||0))
      lift=max(lift,patch.raise)
      yaw+=patch.da
      // These anchors belong to the rotating magic circle, not the street.
      // Weight transfers through the pelvis. The sole centres never skate
      // when the umbrella opens, the rider leans, or the cast recoils.
      if(mounted){
        x=mix(x,side*13,mounted)
        z=mix(z,trailing?25:-23,mounted)
        yaw=mix(yaw,trailing?.49:.034,mounted)
        lift*=1-mounted;pitch*=1-mounted
      }
      // Roll from the tapered heel onto the forefoot without dragging the
      // contacting corner. The heel ends at voxel 6, not the shoe counter.
      const pivotZ=pitch<0?-12.22:3.38
      const base=ankle*cos(pitch)+pivotZ*sin(pitch)
      const roll=pivotZ*(1-cos(pitch))+ankle*sin(pitch)
      x+=patch.dx+roll*sin(yaw)
      z+=patch.dz+roll*cos(yaw)
      if(float){
        // Pose in ankle space. Derive height from the two anatomical
        // lengths so the lead knee stays soft even when the waist turns.
        const origin=kneePoint.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
        const drift=sin(1.91*t+.48*side)
        const tx=side*(trailing?8.2:10.8)+1.7*drift+1.8*recoil
        const tz=trailing?-21-3*hold+5.5*unfurl+12*recoil:24+4*hold+6*unfurl+13*recoil
        const reach=L1+L2-(trailing?1.8-1.13*hold+.33*recoil:10.5-2.1*hold+2.6*recoil)
        const depth=sqrt(max(0,reach*reach-(tx-origin.x)**2-(tz-origin.z)**2))
        x=mix(x,tx,float)
        z=mix(z,tz,float)
        lift=mix(lift,max(-asc/unit,origin.y-depth-base),float)
      }
      // Guard the ankles on diagonal cuts, after world-space locking.
      if(otherX!==undefined&&still<.98){
        const gap=hypot(x-otherX,z-otherZ)
        if(gap<10){
          const correction=(10-gap)*(1-still)
          x+=correction*(x-otherX)/max(.1,gap)
          z+=correction*(z-otherZ)/max(.1,gap)
        }
      }
      otherX=x;otherZ=z
      let height=base+lift
      // A diving torso still pitches and banks on the first grounded
      // frames. Solve the lower of the toe and heel against the street
      // plane in the rider's frame, rather than the tilted root plane.
      if(onStreet&&surfaceNormal.y>.7){
        q.setFromEuler(angles.set(pitch,yaw,0,'YXZ'))
        const toe=surfaceNormal.dot(sole.set(0,-ankle,-12.22).applyQuaternion(q))
        const heel=surfaceNormal.dot(sole.set(0,-ankle,3.38).applyQuaternion(q))
        height=lift-(surfaceNormal.x*x+surfaceNormal.z*z+min(toe,heel))/surfaceNormal.y
      }
      planted.set(x,height,z).sub(hips.position).applyQuaternion(inverse).sub(thigh.position)
      const dx=planted.x,dz=planted.z,h=max(35,-planted.y)
      const span=min(L1+L2-.03,hypot(h,dx,dz))
      const knee=-acos((span*span-L1*L1-L2*L2)/(2*L1*L2))
      const hip=atan2(-dz,hypot(h,dx))+acos((span*span+L1*L1-L2*L2)/(2*L1*span))
      const tremor=.057*sin(2.93*t+side)
      // Fold one knee early, then lengthen the leading leg on descent.
      const kneeAir=mix((trailing?-.98:-.38)-.08*drive-tremor,
        trailing?-1.04+.53*ease((fall-.54)/.46):-.18+.07*fall,liftOff)
      const hipAir=mix((trailing?.69:-.025)-.111*direction+tremor+.086*push,
        (trailing?.064+.105*fall:.22+.05*fall)-.074*mz,liftOff)
      thigh.rotation.set(mix(hip,hipAir,air),0,
        mix(atan2(dx,h),side*(.019+.053*liftOff)-.19*lean,air),'ZXY')
      shin.rotation.x=mix(knee,kneeAir,air)
      // The board and thread use different supports. Once the hand takes
      // the load, let the trailing boot lag and the leading knee tuck.
      if(hang){
        const gather=tether*(1-pull)*(1-yank)*(1-loft)
        const hipHang=trailing?-.11-.32*rush-.17*yank+1.08*tuck-.16*kick-.18*loft-.14*plunge+1.25*catchWind+1.17*gather:
          min(1.17,.17+.185*tether+.214*pull+.46*tuck+.63*kick+.81*loft-.35*plunge+.69*catchWind+.38*gather)
        const kneeHang=trailing?-.36-.16*rush-.72*tuck+.32*kick+.16*loft-.17*plunge-.91*catchWind-.68*gather:
          min(-.13,-.32-.27*tether-.19*pull-.31*tuck+.75*kick-.58*loft-.24*plunge-.74*catchWind-.40*gather)
        // Keep the leg sweep continuous even if the player releases and
        // catches a second hook on the very next simulation tick.
        const bend=(a,b,rate,limit)=>a==null?b:a+bounded((b-a)*(1-Math.exp(-rate*dt)),dt*limit)
        // Bound the absolute boot sweep. Adding two individually smooth
        // joint speeds to a turning pelvis can still whip the foot around.
        const femur=hipHang+hips.rotation.x
        patch.hip=bend(reset?null:patch.hip,femur,23,5)
        patch.knee=min(patch.hip-.1,bend(reset?null:patch.knee,femur+kneeHang,21,6.7))
        thigh.rotation.x=mix(thigh.rotation.x,patch.hip-hips.rotation.x,hang)
        thigh.rotation.z=mix(thigh.rotation.z,side*(.159+.14*tuck+.15*loft+.07*plunge)-.052*tether*hookX,hang)
        shin.rotation.x=mix(shin.rotation.x,patch.knee-patch.hip,hang)
      }else patch.hip=patch.knee=null
      // Swivel the knee around the hip–ankle axis. In a cross-step the
      // waist may face across the running direction, so a sagittal-only
      // bend would send the far knee through the near thigh.
      if(air<.999&&resting<.999&&hang<.999){
        kneePoint.copy(shin.position).applyQuaternion(thigh.quaternion).applyQuaternion(hips.quaternion)
        const pivotX=planted.copy(thigh.position).applyQuaternion(hips.quaternion).x
        if(side*(pivotX+kneePoint.x)<6.49){
          // In a partial airborne pose the ankle is not at the IK target
          // yet. Swivel around its solved location so bending the knee
          // cannot yank the whole boot sideways on the way to contact.
          planted.copy(foot.position).applyQuaternion(shin.quaternion).applyQuaternion(thigh.quaternion)
            .applyQuaternion(hips.quaternion).add(kneePoint).normalize()
          const bias=planted.x*planted.dot(kneePoint)
          const a=kneePoint.x-bias,b=planted.y*kneePoint.z-planted.z*kneePoint.y
          const target=6.49*side-pivotX-bias
          const swivel=Math.asin(bounded(target/max(.1,hypot(a,b)),1))-atan2(a,b)
          thigh.quaternion.premultiply(q.setFromAxisAngle(planted.applyQuaternion(inverse),bounded(swivel,1.09)*(1-air)*(1-resting)*(1-hang)))
        }
      }
      if(hang){
        pitch=mix(pitch,trailing?-.81-.41*rush-.17*tuck-.2*plunge:-.43-.17*loft+1.22*kick-.41*plunge,hang)
        yaw=mix(yaw,-.12*side-.17*hookX*tether,hang)
      }
      q.setFromEuler(angles.set(pitch,yaw,0,'YXZ'))
      foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(q)
      foot.quaternion.slerp(q.setFromEuler(angles.set(-.2+.053*wind-(trailing?.1:.31)*liftOff,-.089*side,0,'YXZ')),air)
      bow.rotation.set(-.16-.18*swing*moving-.12*air+.073*sin(4*t+side),.32*side,-.018*side+.083*wind)
    }
    clothStep(state)
  }
}
