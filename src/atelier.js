// Model-building helpers. One local unit is a centimetre, converted to
// metres just once, above the articulated rig.
function makeAtelier(){
  const T=THREE,{sin,cos,min,max,PI,ceil,floor,round}=Math
  let seed=61723
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function swatch(name,roughness,metalness,bumpScale,grain){
    const size=128,luma=new Uint8Array(size*size*4),surface=new Uint8Array(luma.length)
    const tau=2*PI/size
    function texture(bytes){
      const map=new T.DataTexture(bytes,size,size)
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
      map.generateMipmaps=true;map.needsUpdate=true
      return map
    }
    for(let y=0;y<size;y++){
      const scratch=rand()>.94?rand():0
      for(let x=0;x<size;x++){
        const i=4*(x+size*y),n=rand()-.5
        const twill=cos((x+y)*tau*16)*.3+.34*cos(x*tau*32)*sin(y*tau*16)
        const patina=.4*sin((x*3+y)*tau)+.23*sin((x-y*4)*tau)+.29*sin((x+y*2)*tau)
        const worn=metalness>.5 ? patina*.53+n*.5+scratch*(.35+.6*cos(x*tau*3)) :
          name==='Cordovan' ? .49*n+.35*patina+.18*sin((x+y+patina)*tau*12) : twill+.42*n
        const value=min(255,max(0,227+grain*worn))
        luma[i]=luma[i+1]=luma[i+2]=value;luma[i+3]=255
        surface[i]=min(255,max(0,127+105*worn))
        surface[i+1]=min(255,max(24,255*roughness-45*worn))
        surface[i+2]=surface[i+3]=255
      }
    }
    const map=texture(luma),detail=texture(surface)
    const m=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:detail,bumpScale,
      roughness:1,roughnessMap:detail,metalness,flatShading:true})
    m.name=name
    return m
  }

  const mats={
    cloth:swatch('Wool',.83,.015,.045,41),
    metal:swatch('Silver',.3,.5,.033,30),
    silk:swatch('Silk',.48,.1,.019,28),
    leather:swatch('Cordovan',.37,.14,.050,52),
    skin:new T.MeshStandardMaterial({vertexColors:true,roughness:.71}),
    glow:new T.MeshBasicMaterial({vertexColors:true})
  }
  const castGlow=new T.Color(0)
  for(const m of Object.values(mats))if(m.emissive)m.emissive=castGlow
  function joint(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
  }
  const parts=new Map(),grids=new Map(),pal=new Map()
  const basis=new T.Object3D(),vert=new T.Vector3(),nor=new T.Vector3()
  const idx=(x,y,z)=>(x+2048)+(y+2048)*4096+(z+2048)*16777216
  function batch(o,m){
    if(!parts.has(o))parts.set(o,new Map())
    const set=parts.get(o)
    if(!set.has(m))set.set(m,{v:[],c:[],n:[],uv:[],indices:[]})
    return set.get(m)
  }
  function color(c){
    if(!pal.has(c))pal.set(c,new T.Color(c))
    return pal.get(c)
  }
  function grid(o,step){
    if(!grids.has(o))grids.set(o,new Map())
    const levels=grids.get(o)
    if(!levels.has(step))levels.set(step,new Map())
    return levels.get(step)
  }
  function voxel(o,c,x,y,z,pitch=.8,mat='cloth'){
    grid(o,pitch).set(idx(round(x/pitch),round(y/pitch),round(z/pitch)),[c,mat])
  }
  function orb(o,c,x,y,z,rx,ry,rz,pitch=.8,mat='cloth'){
    const g=grid(o,pitch)
    for(let j=ceil((y-ry)/pitch);j<=floor((y+ry)/pitch);j++){
      const dy=(j*pitch-y)/ry
      for(let k=ceil((z-rz)/pitch);k<=floor((z+rz)/pitch);k++){
        const dz=(k*pitch-z)/rz
        const span=rx*Math.sqrt(1-dy*dy-dz*dz)
        for(let i=ceil((x-span)/pitch);i<=floor((x+span)/pitch);i++)g.set(idx(i,j,k),[c,mat])
      }
    }
  }
  const dirs=[1,4096,16777216],corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  function gridMesh(o,g,pitch){
    for(const [id,[c,mat]] of g){
      const {v,n,indices,uv,c:cols}=batch(o,mat),col=color(c)
      const x=id%4096-2048,y=floor(id/4096)%4096-2048,z=floor(id/16777216)-2048
      const ctr=[x,y,z],tint=.942+.118*rand()
      for(let a=0;a<3;a++)for(let s=-1;s<2;s+=2){
        const b=(a+(s===1?1:2))%3,f=3-b-a,dd=id+dirs[a]*s
        if(g.has(dd))continue
        const start=v.length/3
        for(const [i,j] of corners){
          const p=ctr.slice()
          p[a]+=.5*s;p[b]+=.5*i;p[f]+=.5*j
          const du=i*dirs[b],dv=j*dirs[f],l=g.has(dd+du),r=g.has(dd+dv)
          const shade=tint*(1-.124*(l+r)-.075*g.has(dd+du+dv))
          const ax=[0,0,0]
          ax[a]=s
          ax[b]=!g.has(id+du)?.185*i:l?-.126*i:0
          ax[f]=!g.has(id+dv)?.185*j:r?-.126*j:0
          v.push(p[0]*pitch,p[1]*pitch,p[2]*pitch)
          n.push(...ax);cols.push(col.r*shade,col.g*shade,col.b*shade)
          uv.push(p[b]*pitch/16,p[f]*pitch/16)
        }
        indices.push(start,start+1,start+2,start,start+2,start+3)
      }
    }
  }
  const cube=new T.BoxGeometry(),p=cube.attributes.position,nm=cube.attributes.normal
  function cuboid(o,c,m){
    const {v,n,indices,uv,c:cols}=batch(o,m),col=color(c),start=v.length/3
    basis.updateMatrix()
    for(let i=0;i<p.count;i++){
      vert.fromBufferAttribute(p,i).applyMatrix4(basis.matrix)
      v.push(vert.x,vert.y,vert.z)
      nor.fromBufferAttribute(nm,i).applyQuaternion(basis.quaternion)
      n.push(nor.x,nor.y,nor.z)
      cols.push(col.r,col.g,col.b)
      uv.push((vert.x+.39*vert.z)/19,(vert.y+.58*vert.z)/19)
    }
    for(const k of cube.index.array)indices.push(k+start)
  }
  function box(o,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat='cloth'){
    basis.position.set(x,y,z);basis.scale.set(w,h,d);basis.rotation.set(rx,ry,rz)
    cuboid(o,c,mat)
  }
  const unitY=new T.Vector3(0,1,0)
  function line(o,c,a,b,w,m='cloth'){
    const d=vert.fromArray(b).sub(nor.fromArray(a)),len=d.length()
    if(len<.0001)return
    basis.position.copy(nor).addScaledVector(d,.5)
    basis.quaternion.setFromUnitVectors(unitY,d.normalize())
    basis.scale.set(w,len+w*.21,w);cuboid(o,c,m)
  }
  function bake(){
    for(const [o,levels] of grids)for(const [step,g] of levels)gridMesh(o,g,step)
    grids.clear()
    for(const [o,set] of parts)for(const [key,{v,c,n,uv,indices}] of set){
      const m=mats[key]||mats.cloth,geo=new T.BufferGeometry()
      for(const [k,data,size] of [['position',v,3],['color',c,3],['normal',n,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(data,size))
      geo.setIndex(indices);geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,m)
      mesh.castShadow=true;mesh.receiveShadow=true;o.add(mesh)
    }
    parts.clear();pal.clear();cube.dispose()
  }
  return {T,joint,box,line,voxel,orb,bake,castGlow,mats}
}
