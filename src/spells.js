// Selection is a queued choice during a running spell. The active spell
// retains its own palette, target and final strike until it has ended.
const groundBook=[
 {id:'wind',name:'大风暴',element:'void',color:0xe6daba,finisher:'坠击',art:null,form:'wave',tone:'dark'},
 {id:'blood',name:'血之箭雨',element:'blood',color:0xef4021,finisher:'血葬',art:bloodArt,form:'arrow',tone:'dark'},
 {id:'meteor',name:'陨石雨来临',element:'fire',color:0xffb844,finisher:'天坠',art:meteorArt,form:'meteor',tone:'fire'},
 {id:'ice',name:'冰之激流',element:'ice',color:0x91e9e2,finisher:'冰碎',art:iceArt,form:'wave',tone:'ice'}
]
let spellBook=groundBook,spellIndex=0
function selectSpell(i){
 if(!spellBook[i]||mode==='end'||mode==='pause'||portrait.active)return
 if(player.casting){message('松开释放后再切换法术');return}
 if(spellIndex===i)return
 if(air.active){castId=null;air.buffered=-1}
 spellIndex=i
 if(!air.active&&storm)message('下一式 · '+spellBook[i].name,.85)
 if(mode==='play')SFX.play('select')
}
function spellAudio(s){
 return {form:s.form,element:s.tone,school:'evocation'}
}
function advanceSpell(a,dt){
 if(a.time<=0)thump(a.p,({wind:.67,blood:.49,ice:.59,meteor:1.08})[a.id]*(.49+.51*a.scale))
 if(!a.spec.art){
  stormPhysics(a,dt)
  if(a.time<=0)collapse(a)
  return
 }
 a.spec.art.step(a,dt)
 if(a.time>0)return
 a.spec.art.finish(a)
 a.spec.art.clear()
 storm=null;player.recovery=.32;player.release=.47
}
function clearSpells(){
 for(const s of groundBook)s.art?.clear()
}
