'use strict'
// From Sigil: node src/face-check.cjs. No browser or WebGL context needed.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const THREE=require('../runtime/three.cjs')
const source=['atelier','portrait-volume','gold','locks'].map(name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')).join('\n;\n')
const head=new THREE.Group()
const pose=new Function('THREE','head',source+'\nreturn makeLocks(makeAtelier(),head)')(THREE,head)
const face=head.getObjectByName('Ivory · voxel portrait')
assert.ok(face?.isMesh,'Missing voxel face')
const geometry=face.geometry,{position,normal,color}=geometry.attributes
const vertices=position.array.slice(),indices=geometry.index.array.slice()
assert.ok(position.count>0 && normal.count===position.count && color.count===position.count)
assert.ok(vertices.every(Number.isFinite) && normal.array.every(Number.isFinite))
assert.ok(indices.length>0 && indices.length%3===0 && indices.every(i=>i<position.count))

function sample(t){
  pose({t})
  assert.ok(head.getObjectByName(face.name)===face && face.geometry===geometry,'Face replaced during blink')
  assert.deepEqual(geometry.attributes.position.array,vertices)
  assert.deepEqual(geometry.index.array,indices)
  assert.ok(geometry.attributes.color===color && color.array.every(Number.isFinite))
  return face.userData.lid.value
}

const open=sample(0),half=sample(2.875),shut=sample(2.94),again=sample(3.2)
assert.equal(open,0)
assert.ok(open<half&&half<shut)
assert.equal(shut,1)
assert.equal(again,open,'Blink did not finish')
const bangs=head.getObjectByName('Honey gold · stepped fringe and cheek locks')
assert.ok(bangs?.isMesh)
for(const name of ['Gilt · swept nape','Champagne · flowing locks']){
 assert.equal(head.getObjectByName(name)?.material,bangs.material,'All gold locks must share a single hair material')
}
head.traverse(o=>{
 if(!o.isMesh)return
 assert.ok(!Object.keys(o.geometry.attributes).some(key=>/^uv\d*$/i.test(key)))
 assert.ok(!Object.values(o.material).some(value=>value?.isTexture),'A head mesh uses a texture')
 for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
})
const gem=head.getObjectByName('Garnet · inset eyes'),shutLid=head.getObjectByName('Onyx · resting lids')
const irisPositions=gem.geometry.attributes.position
const original=irisPositions.array.slice(),tints=gem.geometry.attributes.color
const red=[],reflections=[]
for(let i=0;i<tints.count;i++){
 const r=tints.getX(i),g=tints.getY(i),b=tints.getZ(i)
 if(r>.65&&g<.17&&b<.15)red.push(i)
 if(r>.86&&g>.74&&b>.72)reflections.push(i)
}
assert.ok(red.length>30&&reflections.length>0,'Missing the lower garnet facets or glint')
sample(2.9)
let hidden=0,steady=0
for(let i=0;i<irisPositions.count;i++){
 const j=i*3
 assert.equal(irisPositions.getX(i),original[j])
 assert.equal(irisPositions.getZ(i),original[j+2])
 if(irisPositions.getY(i)<original[j+1])hidden++
 if(irisPositions.getY(i)===original[j+1])steady++
}
assert.ok(hidden>0&&steady>0,'The eyelid must cover the top and leave the lower iris in place')
sample(2.94);assert.ok(!gem.visible&&shutLid.visible)
sample(3.2);assert.ok(gem.visible&&!shutLid.visible)
assert.deepEqual(irisPositions.array,original,'Eye failed to return to its original shape')
console.log('PASS: open → half → closed → open, stable face mesh ('+position.count+' vertices)')
