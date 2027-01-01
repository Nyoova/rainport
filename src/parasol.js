// All local dimensions are centimetres. The grip and familiar stay attached
// to the caller's rig. Only the internal joints are animated here.
function makeParasol(api,shaft,pet){
  const {T,joint,box,line,orb,voxel}=api
  const {PI,abs,cos,sin,sqrt,min,max,hypot,atan2,round}=Math
  const ink=0x171421,black=0x292534,pewter=0x706779,steel=0xb8aab7
  const ruby=0xca2941,claret=0x731128,rose=0xf46776,cream=0xfffaf7
  const mix=(a,b,f)=>a+(b-a)*f
  const crown=joint(shaft),canopy=joint(crown),runner=joint(shaft)
  crown.scale.set(83/96,1,83/96)
  function pin(o,x,y,z,w,h,c=pewter){
    box(o,c,x,y,z,w,h,w,0,PI/4,0,'metal')
  }

  // The plain J handle and shaft share a narrow silver collar.
  line(shaft,0x322f42,[0,-17,0],[0,122,0],2.14,'metal')
  line(shaft,pewter,[.69,9,.98],[.69,120,.98],.38,'metal')
  box(shaft,black,0,-5.5,0,4.12,24.9,4.15,0,0,0,'leather')
  pin(shaft,0,7.8,0,3.19,3.36,steel)
  pin(shaft,0,9.46,0,2.94,.39,pewter)
  function crook(a){return [-6.77+6.77*cos(a),-17.68-6.77*sin(a),0]}
  for(let i=0;i<18;i++)line(shaft,black,crook(i*PI/18),crook((i+1)*PI/18),4.12,'leather')
  line(shaft,black,[-13.54,-17.68,0],[-13.11,-14.37,0],4.07,'leather')
  orb(shaft,black,-13.11,-14.37,0,2.09,2.04,2.08,.42,'leather')
  for(const [y,r,h,c] of [[121.2,3,2.6,ink],[123.26,2.42,.83,black]]){
    pin(shaft,0,y,0,r,h,c)
  }
  for(const [y,r,h,c] of [[0,3.1,5.67,black],[2.37,3.64,1.1,pewter],[-2.4,3.45,.71,steel]]){
    pin(runner,0,y,0,r,h,c)
  }

  // The eye and muzzle are sampled in the cloth's flat pattern, so every
  // speck of embroidery remains registered when the gores gather together.
  function embroidery(x,z){
    const a=abs(x)
    if(z<20 || a>61)return 0
    const u=a-21.6,v=z-34.2+.16*u
    const top=-9.62*sqrt(max(0,1-(u/13.46)**2)),bottom=4.97-.021*u*u
    if(abs(u)<13.91 && v>=top-1.36 && v<=bottom+1.4){
      if(v<top+.12 || v>bottom || abs(u)>13.11)return 0x120e19
      const iris=((u+.88)/7.76)**2+((v-1.37)/9.35)**2
      if(iris>1)return v<top+3?0xe4dbe7:cream
      if((x-20.72*Math.sign(x)+2.75)**2+(v+3.51)**2<2.6)return 0xffffff
      if(iris>.85)return 0x72112a
      if(abs(u+.88)<1.31-.031*(v+.56)**2)return 0x280d1d
      return v<-3?0xf46275:v<2?0xd32640:0xa51931
    }
    if(((a-35.4)/2.56)**2+((z-47.98)/1.78)**2<1)return 0xee737d
    const m=(a-6.99)/7.45,n=(z-53.78+.065*a)/6.17
    const cheeks=m*m+n*n
    if(cheeks<1.31){
      if(cheeks>1.035)return 0x18121d
      if(a>11 && (abs(n-.12)<.085||abs(n+.22)<.083))return 0x8d8094
      return n>.66?0xc7bbc9:n>.38?0xe2d9e6:cream
    }
    if(a<21 && a>13.1){
      const r=a-13.1
      if(abs(z-51.4+.22*r)<.53 || abs(z-54.2-.18*r)<.51)return 0x171321
    }
    return 0
  }

  // Eight scalloped panels, each with an independently coloured wine-red
  // lining. A morph target gathers alternate pleats along the steel ribs.
  // One fixed topology serves every pose and the shadow pass.
  const pitch=1.25,N=78
  const pos=[],shut=[],colors=[],idx=[],color=new T.Color()
  const cache=new Map()
  function cut(x,z){
    const theta=atan2(x,z),r=hypot(x,z)
    const flute=abs(cos(theta*4))
    const f=r/(96-7.7*flute)
    return {theta,r,f,flute}
  }
  const fall=({f,flute})=>(.346*f+.654*f*f)*(49.45-8.75*flute)
  function point(i,j){
    const id=i*256+j
    if(cache.has(id))return cache.get(id)
    const x=i*pitch,z=j*pitch
    const shape=cut(x,z),{theta,r,f,flute}=shape
    const depth=fall(shape)
    const y=123.5-depth*.54-round(depth/1.03)*.474
    const gathered=22.55-7.48*flute+1.08*sin(theta*16)*f
    const shrink=(gathered/96)*(1+.84*(1-f))
    const drop=123.5-f*(94.5-3.1*flute)-1.31*sin(f*PI)*cos(8*theta)
    const inset=1-min(.07,1.29/max(.2,r*shrink))
    const tile=[
      [x,y,z,x*shrink,drop,z*shrink],
      [x,y-1.12,z,x*shrink*inset,drop-.58,z*shrink*inset]
    ]
    cache.set(id,tile)
    return tile
  }
  function quad(a,b,c,d,hex,value){
    const k=pos.length/3
    color.setHex(hex).multiplyScalar(value)
    for(const p of [a,b,c,d]){
      pos.push(p[0],p[1],p[2])
      shut.push(p[3],p[4],p[5])
      colors.push(color.r,color.g,color.b)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const inside=(i,j)=>cut((i+.5)*pitch,(j+.5)*pitch).f<=1
  for(let i=-N;i<N;i++)for(let j=-N;j<N;j++){
    const x=(i+.5)*pitch,z=(j+.5)*pitch
    const {theta,r,f,flute}=cut(x,z)
    if(f>1)continue
    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j)
    const grain=.952+.041*sin(37.18*i+3.171*j)+.035*cos(i*9.5-j*18.6)
    const rib=r*flute*.25
    const velvet=.73+.31*flute+.11*sin(theta*8)+.13*(1-f)
    const art=embroidery(x,z)
    const facing=f>.986?0x1c1827:rib<.38?0x242030:rib<.86?0x433c52:0x373145
    const lining=f>.985?0x3c1222:rib<.69?0x291924:rib<1.08?pewter:0x971d3b
    quad(a[0],b[0],c[0],d[0],art||facing,grain*(art?1.13:velvet))
    quad(d[1],c[1],b[1],a[1],lining,grain*(.66+.36*flute+.23*f))
    if(f<.95)continue
    const hem=(u,v)=>quad(u[0],u[1],v[1],v[0],0x691b32,grain)
    if(!inside(i-1,j))hem(a,b)
    if(!inside(i,j+1))hem(b,c)
    if(!inside(i+1,j))hem(c,d)
    if(!inside(i,j-1))hem(d,a)
  }
  // The eight struts and tips use this same draw call. Local coordinates
  // for an endpoint are [radius, height] in an open and a gathered pose.
  function rod(theta,start,end,width,c){
    const profile=(a,b,k)=>{
      const dr=b[0]-a[0],dy=b[1]-a[1],l=hypot(dr,dy)
      const p=k?b:a
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
        const u=i*width/2,r=p[0]-j*dy*width/(2*l)
        return [r*sin(theta)+u*cos(theta),p[1]+j*dr*width/(2*l),r*cos(theta)-u*sin(theta)]
      })
    }
    const rings=[0,1].map(k=>{
      const a=profile(start[0],end[0],k),b=profile(start[1],end[1],k)
      return a.map((v,i)=>v.concat(b[i]))
    })
    const [a,b]=rings
    for(let i=0;i<4;i++){
      const next=(i+1)%4
      quad(a[i],a[next],b[next],b[i],c,1)
    }
    quad(a[3],a[2],a[1],a[0],c,1)
    quad(b[0],b[1],b[2],b[3],c,1)
  }
  for(let i=0;i<8;i++){
    const angle=(i+.5)*PI/4
    rod(angle,[[0,74.5],[0,29.3]],[[46.4,106.7],[14.47,78.8]],1.16,black)
    rod(angle,[[95.6,72.8],[22.2,28]],[[95.6,75.1],[22.2,30]],2.16,ink)
    rod(angle,[[95.6,72.05],[22.2,27.25]],[[95.6,72.93],[22.2,28.13]],1.57,steel)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.morphAttributes.position=[new T.Float32BufferAttribute(shut,3)]
  geo.computeBoundingSphere()
  const taffeta=new T.MeshStandardMaterial({
    vertexColors:true,flatShading:true,roughness:.61,metalness:.045,envMapIntensity:.43
  })
  taffeta.name='Parasol taffeta'
  const cloth=new T.Mesh(geo,taffeta)
  cloth.castShadow=cloth.receiveShadow=true
  canopy.add(cloth)
  cache.clear()
  const ears=[]
  for(const side of [-1,1]){
    const ear=joint(crown)
    // Taper to a fine, back-swept tip. The outer edge stays almost black
    // while an inset lining picks up a slight mauve reflection.
    for(let y=-2;y<=24;y++){
      const f=max(0,y/24),span=22.5*(1-f)**.97+.56
      const centre=5*f+1.04*sin(f*PI)
      for(let x=-23;x<=23;x++){
        const margin=span-abs(x-centre)
        if(margin<0)continue
        const depth=1.4+min(3.7,margin*.47)
        const mid=-y*1.42-abs(x-centre)*.21
        for(let z=round(mid-depth);z<=round(mid+depth);z++){
          // Trim the seam against the actual canopy. No ear voxels should
          // protrude through the contrasting red underside.
          if(104.1+y<123.5-fall(cut(34.8+x,9.4+z)))continue
          const interior=z>=mid-1.5 && x<centre && margin>1.04
          const c=interior?0x484054:margin<1.2?ink:0x272330
          voxel(ear,c,side*x,y,z,1,'cloth')
        }
      }
    }
    ears.push({side,ear})
  }

  // Tailor the pear silhouette from the front view. The widest part lies
  // well below the wings. Slope continuity keeps the cheeks and haunches
  // round without a horizontal seam between head and belly.
  const plush=joint(pet),step=.5
  const profile=[
    [-18,.36,5],[-17,6,2.67],[-15,10.09,1.48],[-12,13.41,.81],
    [-8,15.03,.21],[-5,15.2,-.04],[0,14.34,-.24],[5,12.94,-.31],
    [10,11.28,-.39],[14,9.25,-.77],[16,6.84,-1.79],[17.5,1.8,-4]
  ]
  function widthAt(y){
    for(let i=1;i<profile.length;i++){
      const [to,b,db]=profile[i]
      if(y>to)continue
      const [from,a,da]=profile[i-1],length=to-from,u=(y-from)/length
      return mix(a,b,u*u*(3-2*u))+length*u*(1-u)*((1-u)*da-u*db)
    }
    return 0
  }
  function plushColor(x,y,z){
    const a=abs(x)
    if(z<0){
      const eye=(a-5.25)**2+(y-9.92)**2
      if(eye<.91)return 0xfff9f7
      if(eye<1.61)return 0x4b0c24
      if(((a-7.49)/1.39)**2+((y-6.57)/.78)**2<1)return 0xff8e96
      if(a<=3.5 && abs(y-(3.88+.44*(a-1.72)**2))<.286)return 0x420e21
      if(a===3.5 && y===5)return 0x420e21
      if(abs(y+10)<1.26 && abs(a-abs(y+10))<.26)return 0x490c20
    }
    // Bat and coin, a woven rebus for good fortune, on the red familiar.
    const q=y+3.5,ring=Math.hypot(x,q)
    const gilt=0xf5c173,wood=0x6d1a1b
    if(z>0){
      if(abs(ring-8.06)<.79||abs(ring-5.85)<.48)return gilt
      if(max(a,abs(q))<2.28)return wood
      if(max(a,abs(q))<3.08)return gilt
      if(ring<7.73)return abs(min(a,abs(q)))<.51?gilt:0x9f1f0e
      if(abs(a+abs(q)*.61-10.73)<.51&&abs(q)<6)return gilt
    }else if(abs(q-1+.064*a*a)<.42&&q> -4)return gilt
    if(z<0&&x*x+(q+.84)**2<3.57)return gilt
    const l=y-.022*x*x
    if(l<-16.25)return 0x861529
    if(l<-15.25)return 0x9b182d
    if(l<-14.15)return 0xab2033
    if(l<-13)return 0xbf283a
    if(l<-11.5)return 0xce3246
    return l>11?0xdc374e:l>4?0xd7324a:0xd83a50
  }
  for(let iy=-36;iy<=42;iy++){
    const y=iy*step,span=widthAt(y)
    for(let ix=-31;ix<=31;ix++){
      const x=ix*step,a=abs(x)
      const r=sqrt(max(0,span*span-x*x))*.89
      const u=min(1,max(0,(y-13.4)/7.6)),ear=3.52*(1-u)**.81+.22-abs(a-6.5+.16*(1-u))
      for(let iz=-28;iz<=28;iz++){
        const z=iz*step
        const outside=abs(z)>=r
        if(outside&&(y<13.4||ear<=0||abs(z)>ear*.89+.46))continue
        const c=outside?(z<0&&ear>.94&&y>16?0xde3c50:0xcd263e):plushColor(x,y,z)
        voxel(plush,c,x,y,z,step,c===0xfff9f7?'glow':'skin')
      }
    }
  }
  const wings=[]
  for(const side of [-1,1]){
    // Scalloped flight membrane. The short concave arm meets a raised
    // knuckle and splits into a deep inner notch and a swept outer point.
    const wing=joint(plush,side*11.83,3.53,.87)
    const grain=.375
    for(let i=0;i<=50;i++){
      const x=i*grain
      const u=x/18.75,root=x<4.1,v=x<=8.43?x/8.43:(x-8.43)/10.32
      const top=root?1.29+7.57*(1-sqrt(1-(x/4.1)**2)):
        8.88-7.85*((x-4.1)/14.65)**2.29
      const bottom=x<=8.43?-.96+1.28*sin(PI*v)-.12*v:-1.08+2.11*v+2.73*sin(PI*v)**.81
      for(let j=-4;j<=24;j++){
        const y=j*grain
        if(y<bottom-.18 || y>top+.18)continue
        const vein=abs(x-(8.43-(y+1.08)*.433))<.4
        const border=y>top-.42 || y<bottom+.36
        const edge=y>top-1.03
        const c=border?0x4c0c22:vein?0x7b132b:edge?rose:y>bottom+1.83?ruby:0xb21b37
        const z=round((1.47*sin(u*PI)+.24*sin(y*.43)+1.69*u)/grain)
        const thick=border||vein||edge
        for(let k=thick?-1:0;k<=(thick?2:1);k++)voxel(wing,c,side*x,y,(z+k)*grain,grain,'silk')
      }
    }
    line(wing,claret,[side*3.69,5.71,1.29],[side*4.17,8.92,1.36],.72,'silk')
    const foot=joint(plush,side*7.32,-15.96,.31)
    orb(foot,claret,0,-1.12,0,1.6,.99,1.28,.26,'skin')
    for(let toe=-1;toe<=1;toe++){
      const reach=toe===0?3.31:2.98
      for(let j=0;j<10;j++){
        const u=j/9,r=.62-.48*u
        orb(foot,j>7?0x651126:0xaf1a33,toe*(.9+.58*u),-1.31-u*(reach-1.31),
          -.67*sin(u*1.45),r,.26,r,.24,'skin')
      }
    }
    wings.push({side,wing,foot})
  }

  return function pose({t=0,charge=0,hover=0,drive=0,lean=0,dash=0,raise=0,push=0,wind=0,fold=0}={}){
    const f=min(1,max(0,fold))
    cloth.morphTargetInfluences[0]=f
    crown.rotation.y=.026*sin(t*2.47)+.043*wind-.051*lean+.09*push
    runner.position.y=mix(74.5,29.3,f)
    for(const {side,ear} of ears){
      ear.position.set(side*mix(34.8,10.8,f),mix(104.1,83.4,f),mix(9.4,4.8,f))
      ear.scale.set(1-.78*f,1-.58*f,1-.76*f)
      ear.rotation.z=side*(.021*sin(t*2.7+side)*(.42+drive)-.09*dash+.11*f)
    }
    const breath=sin(t*4.13)
    plush.scale.set(1-.012*breath,1+.024*breath,1-.012*breath)
    const beat=t*14.2+.41*sin(t*3.42)+.26*charge+.35*push
    for(const {side,wing,foot} of wings){
      const flap=sin(beat+.067*side)
      foot.rotation.set(.18*cos(beat+.41)-.24*drive,.09*side,.1*side*sin(beat-.69))
      wing.rotation.set(.21*cos(beat)-.22*drive,
        side*(-.16-.24*drive+.18*cos(beat)-.18*dash),
        side*(.48*flap+.019+.11*hover+.06*raise-.22*dash)-.15*lean,'ZXY')
    }
  }
}
