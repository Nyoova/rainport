const UI={bars:$('#blinks'),target:$('#target'),hp:$('#hp'),combo:$('#combo'),banner:$('#banner'),damage:$('#damage'),guide:$('#guide'),goal:$('#goal'),actions:$('#actionHint'),read:$('#readout'),charge:$('#rail div'),title:$('#readTitle')}
const nice=(el,t)=>{if(el.textContent!==t)el.textContent=t}
if(openWorld){
 $('#flightSwap').hidden=false
 document.title='墨渡 · 云京 · 开放世界'
 $('#pips').hidden=true
 nice($('#retry'),'重新出发')
}
// Brush shapes drawn in a 64-unit circular field. Preserve the same visual mass
// between the two books, but give all eight spells distinct silhouettes.
const inkSigns={
 wind:`<path d="M9 20C15 35 58 13 52 12C48 9 39 11 32 11Q57 4 56 16C52 29 6 40 9 20ZM13 31C19 38 44 29 51 23C50 36 12 46 13 31ZM21 40C28 44 38 38 45 35C45 43 31 45 30 55Q26 51 34 44Q23 46 21 40ZM16 22Q23 12 43 13Q23 16 16 22M24 21Q36 14 45 16Q33 22 24 21Z"/>
 <path d="M4 28Q15 38 37 30M24 47L29 47L24 50M34 55L43 42L40 50" opacity=".5"/>`,
 blood:`<g transform="rotate(31,32,32)">
 <path d="M29 10L30 5L32 10L36 5L36 15L34 18L34 40L40 35L32 59L24 35L30 40L30 18L27 14ZM17 12L18 31L22 27L15 48L10 28L14 31ZM50 7L50 27L55 22L46 42L42 21L46 26Z"/>
 <path d="M22 19L21 35L18 38M38 18L38 32L40 25M45 43Q51 50 45 52Q40 52 45 43M22 47Q29 55 22 55Q17 53 22 47Z" opacity=".62"/></g>`,
 meteor:`<path d="M55 5Q43 23 51 17C47 48 21 63 12 49C5 40 14 21 37 13L26 23Q39 20 55 5ZM19 49C29 51 37 39 32 34Q27 27 17 36Q10 43 19 49Z" fill-rule="evenodd"/>
 <path d="M40 23L33 32L36 34L45 23L41 26Z"/>
 <path d="M10 32L19 15L16 26M32 55L46 44L40 52M43 49L58 25L52 40M21 25L42 5L29 19" opacity=".7"/>
 <path d="M17 43L24 34L31 39L26 47L21 47Z"/>`,
 ice:`<path fill-rule="evenodd" d="M31 5L40 23L32 48L24 25ZM32 14L32 24L28 25ZM10 21L22 29L27 48L14 39ZM13 26L17 32L16 34ZM55 16L50 36L37 47L43 28ZM52 22L46 29L47 32Z"/>
 <path d="M6 43Q28 58 59 37C53 50 20 61 6 43M16 53Q31 57 47 49Q38 59 16 53ZM48 8L49 13L54 14L49 15L47 20L46 15L41 14L46 13Z"/>`,
 gale:`<path d="M12 41C32 38 47 18 41 16Q34 13 23 15C44 3 60 14 47 30C42 37 23 42 12 41Z"/>
 <path d="M9 52Q34 47 50 30Q41 51 9 52ZM13 37Q24 29 26 21L37 20Q34 28 13 37Z"/>
 <path d="M4 45Q20 45 33 40Q21 48 4 45M21 56L39 48L34 54M15 23L25 16L22 21M49 11Q61 15 51 28Q58 16 49 11" opacity=".7"/>`,
 arc:`<path d="M38 5L19 34L31 32L23 59L48 24L35 26L47 5ZM22 13L8 32L16 31L11 45L22 34L18 37L24 26L16 27ZM54 18L48 30L54 29L39 48L45 36L41 37L47 29Z"/>
 <path d="M25 15L17 28L24 21M39 14L32 24L37 13M25 38L19 53L26 44M47 23L56 13L49 16" opacity=".56"/>`,
 dive:`<path d="M29 22L34 12L37 27L55 9Q54 29 38 38L43 37L32 55L21 36L26 38Q10 29 8 12ZM17 23Q20 29 29 34L28 30ZM37 32Q46 28 49 21L36 28Z" fill-rule="evenodd"/>
 <path d="M7 25L22 40Q12 37 7 25M42 39L56 26Q52 36 42 39M14 41L24 47Q16 46 14 41ZM50 40Q47 46 40 46ZM23 11L27 20L21 15L20 8M42 5Q37 18 44 11L39 19" opacity=".72"/>`,
 tempest:`<path d="M14 21C27 0 59 11 53 36C51 24 44 11 30 15L36 11ZM49 43C31 64 5 51 8 30Q13 43 24 46L20 42Q32 50 49 43Z"/>
 <path fill-rule="evenodd" d="M31 17L42 30L32 45L21 32ZM32 24L27 31L32 38L37 31Z"/>
 <path d="M12 33L17 27L21 31L16 35M42 30L46 26L51 29L46 34M14 44L22 48L8 48M41 15L49 14L54 22M7 26L14 16L17 20M44 48L48 45L57 34L52 46L38 56" opacity=".7"/>`
}
function inkIcon(spec,i,sky=false){
 return `<svg viewBox="0 0 72 72" aria-hidden="true">
  <g class="roundel">
   <path d="M3 34C0 17 25 1 43 5Q65 7 68 33C71 58 48 71 31 67C13 66 1 54 3 34Z"/>
   <path d="M10 48Q5 60 35 70C10 66 0 53 2 33L3 42Q5 13 24 9L14 11Q24 2 45 3L37 1Q62 6 68 26Q61 13 51 12Q19 13 10 48M68 23Q79 57 46 68Q70 58 68 23Z" opacity=".75"/>
   <circle cx="63" cy="10" r="1.25"/><circle cx="10" cy="60" r="1.3"/><circle cx="4" cy="56" r=".85"/>
  </g>
  <g class="mark" transform="translate(4 5)">${inkSigns[spec.id]}</g>
 </svg>${sky?'<small></small>':''}<kbd>${i+1}</kbd>`
}
const spellTint=spec=>({wind:'#c8cbc0',blood:'#d65b39',meteor:'#e89955',ice:'#89b3be',gale:'#a4bca3',arc:'#bbaaba',dive:'#e38862',tempest:'#e6c186'}[spec.id]||'#dfcb93')
const spellKeys=spellBook.map((spec,i)=>{
 const btn=document.createElement('button')
 btn.type='button';btn.className='spellKey'
 btn.title=(i+1)+'　'+spec.name+' · '+spec.finisher
 btn.setAttribute('aria-label',spec.name);btn.setAttribute('aria-keyshortcuts',String(i+1))
 btn.innerHTML=inkIcon(spec,i)
 btn.onclick=()=>{selectSpell(i);btn.blur()}
 $('#skill').appendChild(btn)
 return btn
})
const groundIcons=spellKeys.map(b=>b.innerHTML)
const airGauge=$('#airspeed'),roofGap=$('#roofGap')
if(openWorld)airGauge.classList.add('skyline')
function mouseHint(){
 const key=UI.guide.querySelector('[data-orbit]')
 if(key)nice(key,mouseLook.active||mouseLook.declined||!canvas.requestPointerLock?'移动鼠标':'点击后移鼠标')
}
function flightLabels(on){
 const swing=on&&air.swing,catchable=swing
 if(openWorld)nice($('#flightSwap'),on&&!swing?'牵线':'御风')
 game.classList.toggle('silk',swing)
 nice($('#fly').firstChild,on&&!swing?(air.landing?'取消降落 ':'降落 '):'血线 ')
 const key=on&&!swing?'U':'G'
 nice($('#fly kbd'),key)
 $('#fly').setAttribute('aria-keyshortcuts',key)
 $('#fly').title=on&&!swing?'降落，途中可取消':'按住挂线，松手抛出 · U 御风'
 nice($('#jump'),on?catchable?'牵线':'撑伞':'跳跃')
 nice($('#evade'),on?swing?'收线':'蹬阵':'瞬步')
 nice(UI.bars.lastChild,on?swing?' 收线':' 蹬阵':' 瞬步')
 UI.guide.innerHTML=on?(catchable?
  '<span><kbd>空格</kbd>牵线</span><span><kbd>WASD</kbd>摆向</span><span><kbd data-orbit>移动鼠标</kbd>选点</span><span><kbd>X</kbd>俯冲</span><span><kbd>左键</kbd>施法</span>':
  '<span><kbd>W</kbd>加速</span><span><kbd>A D</kbd>转向</span><span><kbd>S</kbd>悬停</span><span><kbd>X</kbd>俯冲</span><span><kbd>空格</kbd>撑伞</span><span><kbd>左键</kbd>施法</span>'):normalHint
 mouseHint()
}
function switchBook(on){
 air.buffered=-1
 if(on){air.groundSlot=spellIndex;spellIndex=air.airSlot;spellBook=skyBook}
 else{air.airSlot=spellIndex;spellIndex=air.groundSlot;spellBook=groundBook}
 game.classList.toggle('flying',on)
 airGauge.hidden=!on
 flightLabels(on)
 spellKeys.forEach((b,i)=>{
  const spec=spellBook[i]
  b.disabled=false;b.classList.remove('executing')
  b.title=(i+1)+'　'+spec.name+' · '+(spec.hint||spec.finisher)
  b.setAttribute('aria-label',spec.name)
  b.innerHTML=on?inkIcon(spec,i,true):groundIcons[i]
 })
 lastSpellState=''
}
function airBar(h){
 const spec=skyBook[spellIndex]
 const waiting=openWorld&&mode==='ready'
 const v=waiting?0:air.swing?hypot(h.v.x,h.v.z,h.vy):h.v.length()
 const phase=air.dive>.5?'俯冲':air.kick>.2?'疾引':air.anchor?
  air.hookAge<air.catchTime?'出线':air.snap>.33?'绷紧':air.glideRush>.24&&abs(air.phase)<.21?'掠过':air.phase>.16?'扬起':air.tension>.29?'摆荡':'牵引':air.catchWind>.38?'迎风':h.vy>0?'抛出':'下落'
 const status=air.landing?'降落':air.swing?phase:air.age<.45?'踏阵':air.surge>0?'借风升空':air.flare>0?'拉升':air.updraft>.27?'上升气流':v<3?'悬停':h.p.y<2.15?'贴地掠行':air.dive>.4?'俯冲':air.sail>.42?'乘风':'滑翔'
 nice(airGauge.querySelector('b'),String(Math.round(v*3.6)))
 nice(airGauge.querySelector('em'),waiting?'待出发':status)
 if(openWorld){
  // Keep absolute height below the gauge. Only show clearance when
  // we actually cross a rooftop, so its edge won't look like a fall.
  const roof=underFoot(h.p),gap=max(0,h.p.y-roof)
  if(roofGap.hidden!==(roof<=0))roofGap.hidden=roof<=0
  if(roof>0){
   nice(roofGap,'距屋脊 '+gap.toFixed(1)+' 米')
   roofGap.classList.toggle('close',gap<8&&h.vy< -2)
  }
 }
 const silkHint=air.anchor?'松手抛出':keys.has('KeyX')?
  (silk.buffer>0?'松开俯冲接线':'结束俯冲再抓'):air.nextHook?'按住再抓':'转向楼阁'
 const prompt=waiting?'移动或俯冲启程':openWorld&&streetEdge(h.p)<33?'市界 · 转向':air.landing?'U 取消降落':air.swing?silkHint:air.updraft>.18?'按空格借风上升':air.dropped>1?'松开 X 再撑伞':openWorld?'按住空格爬升':'穿过青色风柱'
 nice(airGauge.querySelector('small'),'高度 '+h.p.y.toFixed(1)+' 米　'+prompt)
 airGauge.querySelector('i').style.setProperty('--speed',clamp(v/(air.swing?(openWorld?silkLimit:50):28))*100+'%')
 nice($('#spell'),spec.name);nice(UI.actions,spec.hint);nice($('#chant'),spellIndex?'施法':'连射')
 $('#chant').style.setProperty('--castHue',spellTint(spec))
 spellKeys.forEach((b,i)=>{
  const cd=air.cd[i]
  b.setAttribute('aria-pressed',String(i===spellIndex))
  b.classList.toggle('executing',cd>0)
  nice(b.querySelector('small'),air.buffered===i?'蓄势':cd>0?(Math.ceil(cd*10)/10).toFixed(1):'')
 })
}
let lastSpellState=''
function actionBar(h,full){
 if(air.active)return airBar(h)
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
const normalHint='<span><kbd>WASD</kbd>移动</span><span><kbd>空格</kbd>跳跃 · 长按牵线</span><span><kbd>左键</kbd>吟唱</span><span><kbd data-orbit>移动鼠标</kbd>环视</span><span><kbd>Shift</kbd>瞬步</span>'
UI.guide.innerHTML=normalHint
const stars=Array.from(document.querySelectorAll('#blinks b'))
const tmp=V()
let bannerOff=0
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
 nice(UI.goal,openWorld?wardName(h.p.x,h.p.z):'自由练习')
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
 const busy=!air.active&&(h.casting||!!storm)
 game.classList.toggle('chanting',busy)
 UI.read.style.opacity=busy?1:0
 actionBar(h,full)
 UI.charge.style.width=100*(storm?clamp(storm.time/storm.life):h.charge)+'%'
 UI.guide.style.opacity=busy?0:elapsed>17?.52:1
 const focus=locked&&!locked.dead&&(air.active||!storm||forced)?locked:null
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
 $('article p').innerHTML=air.swing?'按住空格或 G 牵住楼阁。松开沿切线飞出，再按可抓新位置。<br>移动鼠标环视。WASD 摆向，Shift 收线，X 断线俯冲。<br>弧底放手贴街冲刺，上扬时松手越过路口。<br>1–4 切换空战法术，左键或 J 施放。U 撑伞。':air.active?'U 降落，W 加速，S 悬停，A / D 压弯，Shift 蹬阵冲刺。<br>按住 X 收伞俯冲，松开后马上按空格撑伞，用速度换高度。<br>穿过青色气流借风上升。近桥时，可从桥下掠过，也可从桥上越过。<br>1–4 换空战法术，左键或 J 施放。第 1 式可按住连射。<br>移动鼠标环视。':'按住空格或 G 抓一根血线，松开抛出，再按重新选点。U 御风飞行。<br>按 1–4 或点选图标切换法术。按住左键或 J 吟唱，松开释放。<br>吟唱越久，威力越强。施放后再点一次可提前终结。<br>法术持续期间，可提前选好下一招。<br>WASD 移动，按住 X 慢走，空格跳跃。Shift 或轻点右键瞬步可保留吟唱。<br>移动鼠标环视，调整施法方向。'
 nice($('#stats'),(openWorld?wardName(player.p.x,player.p.z):'云京')+'　 ·　 破坏 '+broken+'　 ·　 '+Math.floor(elapsed)+' 秒')
}
function finish(won){
 if(mode==='end')return
 mode='end';clearInput();WarAudio.scene(false);music.pause()
 SFX.play(won?'win':'lose')
 $('#panel').hidden=false;$('#resume').hidden=true
 nice($('h2'),won?'云京 · 风息':'法术中断')
 nice($('article p'),won?'三道封锁线已突破。':'红圈收紧时，带着吟唱瞬步离开。')
 nice($('#stats'),'击败 '+kills+'　 ·　 破坏 '+broken+'　 ·　 最高连击 '+record+'　 ·　 '+Math.floor(elapsed)+' 秒')
}
