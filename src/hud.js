const UI={bars:$('#blinks'),target:$('#target'),hp:$('#hp'),combo:$('#combo'),banner:$('#banner'),damage:$('#damage'),guide:$('#guide'),goal:$('#goal'),actions:$('#actionHint'),read:$('#readout'),charge:$('#rail div'),title:$('#readTitle')}
const nice=(el,t)=>{if(el.textContent!==t)el.textContent=t}
// Both links use the same document, preserving the build query and any
// local file path. Never carry a model viewer or autoplay hash between maps.
const mapSwitch=$('#mapSwitch')
{
 const next=new URL(location.href)
 if(openWorld)next.searchParams.delete('world')
 else next.searchParams.set('world','open')
 next.hash='swing'
 const label=openWorld?'经典关卡':'开放世界'
 mapSwitch.href=$('#panelMapSwitch').href=next.href
 nice(mapSwitch.firstElementChild,label)
 nice($('#panelMapSwitch'),label)
 mapSwitch.title=$('#panelMapSwitch').title=openWorld?'回到封锁线，重新挑战三波守军':'从高空进入雨港，敌人会持续增援'
 if(openWorld){
  $('#flightSwap').hidden=false
  document.title='织法之书 · 雨港浮咏 · 开放世界'
  $('#quest .place').innerHTML='雨港 <i>✦</i> 开放世界'
  $('#pips').hidden=true
  UI.goal.innerHTML='<span></span><em>击破 <b>0</b></em>'
  $('article small').textContent='雨 港 浮 咏　 /　开 放 世 界'
  nice($('#retry'),'重新出发')
 }
}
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
const groundIcons=spellKeys.map(b=>b.innerHTML)
const airGauge=$('#airspeed'),roofGap=$('#roofGap')
if(openWorld)airGauge.classList.add('skyline')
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
  '<span><kbd>空格</kbd>抓线 · 松手抛出</span><span><kbd>WASD</kbd>摆向</span><span><kbd>右键拖动</kbd>选点</span><span><kbd>X</kbd>俯冲</span><span><kbd>左键</kbd>施法</span>':
  '<span><kbd>W</kbd>加速</span><span><kbd>A D</kbd>转向</span><span><kbd>S</kbd>悬停</span><span><kbd>X</kbd>俯冲</span><span><kbd>空格</kbd>撑伞</span><span><kbd>左键</kbd>施法</span>'):normalHint
}
function switchBook(on){
 air.buffered=-1
 if(on){air.groundSlot=spellIndex;spellIndex=air.airSlot;spellBook=skyBook}
 else{air.airSlot=spellIndex;spellIndex=air.groundSlot;spellBook=groundBook}
 game.classList.toggle('flying',on)
 airGauge.hidden=!on
 flightLabels(on)
 spellKeys.forEach((b,i)=>{
  const spec=spellBook[i],hue=spellTint(spec)
  b.style.setProperty('--hue',hue);b.style.setProperty('--glaze',hue+'62')
  b.disabled=false;b.classList.remove('executing')
  b.title=(i+1)+'　'+spec.name+' · '+(spec.hint||spec.finisher)
  b.setAttribute('aria-label',spec.name)
  b.innerHTML=on?'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-dasharray="1 4" opacity=".65"/>'+spec.icon+'</svg><small></small><kbd>'+(i+1)+'</kbd>':groundIcons[i]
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
   nice(roofGap,'距屋顶 '+gap.toFixed(1)+' m')
   roofGap.classList.toggle('close',gap<8&&h.vy< -2)
  }
 }
 const silkHint=air.anchor?'松手抛出':keys.has('KeyX')?
  (silk.buffer>0?'松开俯冲接线':'结束俯冲再抓'):air.nextHook?'按住再抓':'转向楼面'
 const prompt=waiting?'移动或俯冲开始':openWorld&&streetEdge(h.p)<33?'市界 · 转向':air.landing?'U 取消降落':air.swing?silkHint:air.updraft>.18?'按空格借风上升':air.dropped>1?'松开 X 再撑伞':openWorld?'按住空格爬升':'穿过青色风柱'
 nice(airGauge.querySelector('small'),'高度 '+h.p.y.toFixed(1)+' m　'+prompt)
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
const normalHint='<span><kbd>WASD</kbd>移动</span><span><kbd>空格</kbd>点按跳跃 · 长按牵线</span><span><kbd>左键</kbd>吟唱</span><span><kbd>右键拖动</kbd>环视</span><span><kbd>Q</kbd>锁定</span><span><kbd>R</kbd>回正</span>'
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
 // Hide the live link in combat so a stray spell click cannot reset the run.
 // Esc still offers both destinations at any time.
 const showSwitch=mode==='ready'||mode==='play'&&elapsed<4
 if(mapSwitch.hidden===showSwitch)mapSwitch.hidden=!showSwitch
 if(openWorld){
  nice(UI.goal.firstElementChild,wardName(h.p.x,h.p.z))
  if(prevKills!==kills){
   prevKills=kills
   nice(UI.goal.lastElementChild.lastElementChild,kills.toLocaleString())
  }
 }else if(prevStage!==stage||prevKills!==stageKills){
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
 const busy=!air.active&&(h.casting||!!storm)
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
 $('article p').innerHTML=air.swing?'按住空格或 G 挂住一面墙。松开沿切线飞出，再按可抓新位置。<br>右键拖动或方向键改变视线。WASD 摆向，Shift 收线，X 断线俯冲。<br>弧底放手贴街冲刺，上扬时松手越过路口。<br>1–4 切换空战法术，左键或 J 施放。U 撑伞。':air.active?'U 降落，W 加速，S 悬停，A / D 压弯，Shift 蹬阵冲刺。<br>按住 X 收伞俯冲，松开后马上按空格撑伞，用速度换高度。<br>穿过青色气流借风上升。飞过高架时，可从桥下掠过或从车顶越过。<br>1–4 换空战法术，左键或 J 施放。第 1 式可按住连射。<br>Q 锁定，拖动右键环视，R 回正。':'按住空格或 G 抓一根血线，松开抛出，再按重新选点。U 御风飞行。<br>按 1–4 或点选图标切换法术。按住左键或 J 吟唱，松开释放。<br>吟唱越久，威力越强。施放后再点一次可提前终结。<br>法术持续期间，可提前选好下一招。<br>WASD 移动，按住 X 慢走，空格跳跃。Shift 或轻点右键瞬步可保留吟唱。<br>Q 或中键锁定及解锁，Tab 或滚轮换敌，R 回正，Z 切换鼠标跟随。'
 nice($('#stats'),openWorld?
  wardName(player.p.x,player.p.z)+'　 ·　 击破 '+kills+'　 ·　 破坏 '+broken+'　 ·　 最高连击 '+record:
  '右键拖动或方向键环视　 ·　 C 切换镜头　 ·　 B 切换角色材质　 ·　 M 声音　 ·　 F 全屏')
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
