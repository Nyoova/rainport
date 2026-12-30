// Only the water and sunlight passes see this mesh. Keep the real
// Object3D hierarchy, materials, skin palette and morph channels. Reusing
// the same rig avoids a second skeleton animation and keeps the cast exact.
function makeMirrorRig(root){
 const entries=[],cache=new Map(),live=[]
 function reduce(mesh){
  const src=mesh.geometry,p=src.attributes.position
  // The membrane has two closely spaced layers with different morph
  // targets. Joining them would invert its underside as it folds up.
  if(!src.index||p.count<4600||src.groups.length||mesh.material.name==='Parasol taffeta'||mesh.name.startsWith('Ivory'))return null
  const moving=p.usage===T.DynamicDrawUsage
  const seam=src.morphTargetsRelative&&src.morphAttributes.position?.length
  // A 1.6 cm cell is smaller than a sun texel (70m / 3072). Keep the
  // skinned locks and the ruffled edges of the sleeves a little finer.
  const cell=mesh.isSkinnedMesh?.011:moving?.0135:.016
  const inv=mesh.matrixWorld.getMaxScaleOnAxis()/cell
  const map=new Map(),ids=new Uint32Array(p.count)
  const pick=[],distance=[],pos=p.array
  for(let i=0;i<p.count;i++){
   const x=pos[3*i]*inv,y=pos[3*i+1]*inv,z=pos[3*i+2]*inv
   const X=Math.round(x),Y=Math.round(y),Z=Math.round(z)
   // Reserve the mirrored skirt's exact centreline, even at the pleats.
   const key=(seam&&x===0?-1:X)+1024*Y+1048576*Z
   const score=(x-X)**2+(y-Y)**2+(z-Z)**2
   let k=map.get(key)
   if(k===undefined){k=pick.length;map.set(key,k)}
   if(distance[k]===undefined||score<distance[k]){pick[k]=i;distance[k]=score}
   ids[i]=k
  }
  const triangles=[],idx=src.index.array
  for(let i=0;i<idx.length;i+=3){
   const a=ids[idx[i]],b=ids[idx[i+1]],c=ids[idx[i+2]]
   if(a!==b&&a!==c&&b!==c)triangles.push(a,b,c)
  }
  if(!triangles.length||triangles.length>idx.length*.85)return null
  // Pick actual source vertices rather than interpolating bone indices
  // or combining UV islands. All attributes use the same correspondence.
  function sample(attribute){
   const {array,itemSize,normalized}=attribute
   const out=new array.constructor(pick.length*itemSize)
   for(let j=0;j<pick.length;j++){
    const from=pick[j]*itemSize
    for(let i=0;i<itemSize;i++)out[j*itemSize+i]=array[from+i]
   }
   return new T.BufferAttribute(out,itemSize,normalized)
  }
  const g=new T.BufferGeometry()
  g.setIndex(triangles)
  for(const [key,att] of Object.entries(src.attributes))g.setAttribute(key,sample(att))
  g.morphTargetsRelative=src.morphTargetsRelative
  for(const [key,atts] of Object.entries(src.morphAttributes))g.morphAttributes[key]=atts.map(sample)
  if(src.boundingSphere)g.boundingSphere=src.boundingSphere.clone()
  if(moving){
   const out=g.attributes.position.setUsage(T.DynamicDrawUsage)
   live.push({p,out,offsets:Uint32Array.from(pick,i=>3*i),version:p.version})
  }
  return g
 }
 root.updateWorldMatrix(true,true)
 root.traverse(mesh=>{
  if(!mesh.isMesh)return
  const src=mesh.geometry
  if(!cache.has(src))cache.set(src,reduce(mesh))
  const reduced=cache.get(src)
  if(reduced)entries.push({mesh,src,reduced})
 })
 return function mirror(on){
  if(on)for(const item of live){
   if(item.version===item.p.version)continue
   item.version=item.p.version
   const src=item.p.array,dst=item.out.array,offsets=item.offsets
   for(let i=0;i<offsets.length;i++){
    const k=offsets[i],j=i*3
    dst[j]=src[k];dst[j+1]=src[k+1];dst[j+2]=src[k+2]
   }
   item.out.needsUpdate=true
  }
  for(const e of entries)e.mesh.geometry=on?e.reduced:e.src
 }
}
