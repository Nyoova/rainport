const UI={bars:$('#blinks'),target:$('#target'),hp:$('#hp'),combo:$('#combo'),banner:$('#banner'),damage:$('#damage'),guide:$('#guide'),goal:$('#goal'),actions:$('#actionHint'),read:$('#readout'),charge:$('#rail div'),title:$('#readTitle')}
const nice=(el,t)=>{if(el.textContent!==t)el.textContent=t}
// Four silhouettes that remain distinct when the hotbar is thumb-sized.
const sigils=[
 `<g transform="rotate(-11 32 32)">
   <path fill="url(#weave0)" d="M8 11C0 33 51 22 55 8C51 30 11 37 8 21Q6 16 8 11M15 31C22 37 42 31 52 23C47 37 23 47 15 31M23 42Q32 44 43 37C40 46 29 47 29 57C26 54 30 48 23 42"/>
   <path fill="none" stroke="#ffedff" stroke-width="1.6" d="M8 18C12 29 49 19 54 9M16 32Q28 38 50 25M24 43Q32 44 42 38"/>
   <path d="M11 14Q23 5 44 10Q23 9 11 14M18 16Q29 12 36 14Q27 19 18 16" fill="#eacbff"/>
  </g>`,
 `<g transform="rotate(30 32 32)">
   <path fill="url(#weave1)" stroke="#ffbdac" stroke-width=".85" d="M31 8H33L35 35L40 31L32 55L24 31L29 35ZM16 16H18L19 31L23 28L17 45L11 28L15 31ZM46 12H48L49 26L53 23L47 40L41 23L45 26Z"/>
   <path fill="#fff0ce" d="M32 19L34 37L37 35L32 50ZM17 23L18 33L20 32L17 41ZM47 19L48 28L50 27L47 36Z"/>
   <path fill="#ff4156" d="M44 46Q52 53 45 55Q39 55 44 46M23 47Q28 54 23 53Q19 53 23 47"/>
  </g>`,
 `<path fill="url(#weave2)" d="M55 6Q49 14 48 28L55 21Q44 50 26 53Q10 55 10 40Q11 25 33 16L26 24Q38 20 55 6"/>
  <path fill="#fff2ad" d="M45 20L32 37L43 32L32 46Q16 58 13 42Q12 33 25 26L21 33Z"/>
  <path fill="#92272a" d="M18 36L27 33L32 39L29 47L20 49L15 43Z"/>
  <path fill="none" stroke="#ffb23b" stroke-width="1.7" d="M26 32L23 40L16 42M23 40L30 46M13 28L25 14M38 51L51 37"/>
  <path fill="#ffdda1" d="M9 22L15 13L11 22M36 14L46 7L38 15Z"/>`,
 `<path fill="url(#weave3)" stroke="#c3fbff" stroke-width="1" d="M31 6L40 24L32 51L24 27ZM8 25L20 31L27 49L16 42ZM55 18L50 38L37 49L43 29Z"/>
  <path fill="#f8ffff" d="M31 7L33 23L26 28ZM10 27L18 34L23 45ZM54 20L48 34L42 41Z"/>
  <path fill="#479cff" d="M33 24L39 25L32 48ZM45 31L49 34L39 46Z"/>
  <path fill="#d2fdff" d="M6 46Q28 58 58 40C53 52 26 62 6 46M45 7L47 13L52 14L47 16L45 21L43 16L38 14L43 13Z"/>`
]
const spellTint=spec=>'#'+spec.color.toString(16).padStart(6,'0')
const spellKeys=spellBook.map((spec,i)=>{
 const btn=document.createElement('button'),hue=spellTint(spec)
 btn.type='button';btn.className='spellKey'
 btn.title=(i+1)+'　'+spec.name+' · '+spec.finisher
 btn.setAttribute('aria-label',spec.name);btn.setAttribute('aria-keyshortcuts',String(i+1))
 btn.style.setProperty('--hue',hue);btn.style.setProperty('--glaze',hue+'62')
 btn.innerHTML=`<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
  <linearGradient id="weave${i}" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="#fffbdd"/><stop offset=".5" stop-color="${hue}"/><stop offset="1" stop-color="${['#9156ff','#cf123e','#ff4516','#1587df'][i]}"/></linearGradient></defs>
  <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-width=".95" stroke-dasharray="1 4.6" opacity=".54"/>
  ${sigils[i]}</svg><kbd>${i+1}</kbd>`
 btn.onclick=()=>{selectSpell(i);btn.blur()}
 $('#skill').appendChild(btn)
 return btn
})
let lastSpellState=''
function actionBar(h,full){
 const next=spellBook[spellIndex],live=storm?.spec||next
 const queued=live.id!==next.id,finishing=storm&&storm.time<=.61
 const state=spellIndex+'/'+live.id+'/'+(storm?2:h.casting?1:0)
 if(state!==lastSpellState){
  lastSpellState=state
  spellKeys.forEach((b,i)=>{
   b.disabled=h.casting
   b.setAttribute('aria-pressed',String(i===spellIndex))
   b.classList.toggle('executing',!!storm&&live.id===spellBook[i].id)
  })
  nice($('#spell'),(queued?'下式 · ':'')+next.name)
  UI.read.style.setProperty('--castHue',spellTint(live))
  $('#chant').style.setProperty('--castHue',spellTint(live))
 }
 const phase=storm?live.name+' · '+(finishing?live.finisher:'持续中'):
   live.name+' · '+(full?'吟唱完成':h.charge>.37?'蓄力中':'吟唱中')
 nice(UI.title,phase)
 nice(UI.actions,storm?(finishing?'终结中':'左键 · 提前'+live.finisher):h.casting?'松开 · 释放':'按住左键吟唱')
 nice($('#chant'),storm?live.finisher:h.casting?'松开':'吟唱')
}
UI.bars.innerHTML='<i><b></b></i><i><b></b></i> <kbd>Shift</kbd> 瞬步'
const normalHint='<span><kbd>WASD</kbd>移动</span><span><kbd>空格</kbd>跳跃</span><span><kbd>左键</kbd>吟唱</span><span><kbd>右键拖动</kbd>环视</span><span><kbd>Q</kbd>锁定</span><span><kbd>R</kbd>回正</span>'
UI.guide.innerHTML=normalHint
const stars=Array.from(document.querySelectorAll('#blinks b'))
const tmp=V()
let bannerOff=0,prevStage=-1,prevKills=-1
function message(t,d=1){
 UI.banner.textContent=t;bannerOff=time+d
}
function number(p,n,big=false){
 if(hits.length>=20)return
 const el=document.createElement('div');el.className='hit'+(big?' big':'')
 el.textContent=n
 $('#numbers').appendChild(el)
 hits.push({p,el,age:0,x:range(-18,18),big})
}
function projected(p,y=0){
 tmp.copy(p);tmp.y+=y;tmp.project(camera)
 if(tmp.z>1||tmp.z<0||abs(tmp.x)>.99||abs(tmp.y)>.99)return null
 return {x:(.5+tmp.x*.5)*W,y:(.5-tmp.y*.5)*H}
}
function locate(el,q){
 el.hidden=!q
 if(q){el.style.left=q.x+'px';el.style.top=q.y+'px'}
}
const arrows=Array.from({length:3},()=>{
 const el=document.createElement('div')
 el.innerHTML='<i></i><i></i>'
 $('#warnings').appendChild(el)
 return el
})
function threatArrows(){
 let i=0
 for(const e of foes){
  if(e.warn<=0||e.dead||e.carried||i>=arrows.length)continue
  const {ang}=heroThreat(e)
  if(abs(ang)<1.42&&projected(e.p,e.size*1.2))continue
  const el=arrows[i++]
  el.hidden=false
  el.style.transform='rotate('+(-ang)+'rad)'
  el.style.setProperty('--warn',e.warn<.36?'#ff3c15':'#ffd27c')
  el.style.filter='drop-shadow(0px 0px 3px #e23115)'
 }
 while(i<arrows.length)arrows[i++].hidden=true
}
function drawHud(dt){
 const h=player,full=h.charge>=1
 if(prevStage!==stage||prevKills!==stageKills){
  prevStage=stage;prevKills=stageKills
  UI.goal.innerHTML=['突破封锁线','阻击增援','击败天线术士'][stage]+'<em>'+stageKills+' / '+waves[stage].length+'</em>'
  $('#pips').innerHTML=waves.map((_,i)=>'<i class="'+(i<=stage?'on':'')+'"></i>').join('')
 }
 UI.hp.style.width=100*h.hp/120+'%'
 nice($('#hpText'),h.hp+' / 120')
 stars.forEach((b,i)=>b.style.width=clamp(h.stacks-i)*100+'%')
 UI.banner.style.opacity=time<bannerOff?1:0
 UI.combo.style.opacity=combo>1?clamp(chain*2):0
 if(combo>1){
  nice(UI.combo.firstElementChild,String(combo))
  nice(UI.combo.lastElementChild,damage.toLocaleString()+' 伤害')
 }
 UI.damage.style.opacity=clamp(h.hurt*.73+whiteout*.29)
 const busy=h.casting||!!storm
 UI.read.style.opacity=busy?1:0
 actionBar(h,full)
 UI.charge.style.width=100*(storm?clamp(storm.time/storm.life):h.charge)+'%'
 UI.guide.style.opacity=busy?0:elapsed>17?.52:1
 const focus=locked&&!locked.dead&&(!storm||forced)?locked:null
 const heroScreen=projected(h.p,1.24)
 for(const e of foes){
  const at=projected(e.p,e.kind==='drone'?.86:2.33*e.size)
  const hide=!!e.carried||e.dead||storm&&flat(e.p,storm.p)<storm.radius*.7||!at||heroScreen&&abs(at.x-heroScreen.x)<55&&abs(at.y-heroScreen.y)<92
  locate(e.tag,!hide&&(e===focus||e.hp<e.max||e.warn>0||e.kind==='boss')?at:null)
  if(!e.tag.hidden){
   e.tag.lastElementChild.firstElementChild.style.width=(100*e.hp/e.max)+'%'
   nice(e.tag.firstElementChild,e===focus||e.kind==='boss'?e.name:e.warn>0?'！':'')
  }
 }
 const aim=focus?projected(focus.p,(focus.kind==='drone'?0:1.25)*focus.size):null
 locate(UI.target,aim)
 UI.target.classList.toggle('held',!!forced)
 UI.target.style.opacity=forced?1:h.casting?.84:.43
 nice($('#swap'),forced?'解锁':'锁定')
 threatArrows()
 for(let i=hits.length-1;i>=0;i--){
  const v=hits[i],q=projected(v.p)
  v.age+=dt
  if(v.age>.72||!q){v.el.remove();hits.splice(i,1);continue}
  v.el.style.transform='translate('+(q.x+v.x)+'px,'+(q.y-41*smooth(v.age*1.43))+'px) translate(-50%,-50%) scale('+((1+.34*exp(-v.age*15))*min(1.2,W/1260))+')'
  v.el.style.opacity=clamp((.72-v.age)*4)
 }
}
function pause(){
 if(mode==='end')return
 if(mode==='pause'){mode=lastMode;$('#panel').hidden=true;if(mode==='play')unlock();return}
 lastMode=mode;mode='pause';clearInput()
 WarAudio.scene(false);music.pause()
 $('#panel').hidden=false;$('#resume').hidden=false
 nice($('h2'),'暂停')
 $('article p').innerHTML='按 1–4 或点选图标切换法术。按住左键或 J 吟唱，松开释放。<br>吟唱越久，威力越强。施放后再点一次可提前终结。<br>法术持续期间，可提前选好下一招。<br>WASD 移动，按住 X 慢走，空格跳跃。Shift 或轻点右键瞬步可保留吟唱。<br>Q 或中键锁定及解锁，Tab 或滚轮换敌，R 回正，Z 切换鼠标跟随。'
 nice($('#stats'),'右键拖动或方向键环视　 ·　 C 切换镜头　 ·　 M 声音　 ·　 F 全屏')
}
function finish(won){
 if(mode==='end')return
 mode='end';clearInput();WarAudio.scene(false);music.pause()
 SFX.play(won?'win':'lose')
 $('#panel').hidden=false;$('#resume').hidden=true
 nice($('h2'),won?'雨港 · 风息':'法术中断')
 nice($('article p'),won?'三道封锁线已突破。':'红圈收紧时，带着吟唱瞬步离开。')
 nice($('#stats'),'击败 '+kills+'　 ·　 破坏 '+broken+'　 ·　 最高连击 '+record+'　 ·　 '+Math.floor(elapsed)+' 秒')
}
