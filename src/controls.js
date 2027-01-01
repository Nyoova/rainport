function keyMotion(){
 movement.set(0,0,0)
 const horizontal=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joystick.x
 const vertical=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+joystick.z
 movement.addScaledVector(front(lens.drive),vertical).addScaledVector(side(lens.drive),horizontal)
 if(movement.lengthSq()>1)movement.normalize()
}
let castId=null,stickId=null
// There is only one desktop look mode. Pointer lock extends its range.
// If capture is unavailable we still use relative motion over the canvas.
const mouseLook={active:false,pending:null,declined:false,inside:false}
function clearInput(){
 releaseMouse()
 lens.drag=null;lens.steer=0;lens.manual=0
 resetGrip();air.buffered=-1
 keys.clear();movement.set(0,0,0);joystick.set(0,0,0);castId=stickId=null
 $('#stick i').style.transform=''
 player.jumpBuffer=player.coil=0
 player.casting=false;player.charge=0;WarAudio.cancel()
}
function restart(){
 clearInput();bannerOff=0;UI.banner.textContent='';reset();begin()
}
function soundToggle(){
 muted=!muted;music.muted=muted;SFX.mute(muted);WarAudio.mute(muted)
 if(!muted&&mode==='play')unlock()
 $('#sound').firstChild.textContent=muted?'静音 ':'声音 '
}
function fullscreen(){
 const action=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()
 action?.catch(()=>message('当前窗口不支持全屏',1.4))
}
addEventListener('fullscreenchange',()=>$('#full').firstChild.textContent=document.fullscreenElement?'退出全屏 ':'全屏 ')
$('#fly').onpointerdown=e=>{
 e.preventDefault()
 if(air.active&&!air.swing){flyToggle();return}
 e.currentTarget.setPointerCapture(e.pointerId)
 swingInput(true,'grip'+e.pointerId)
}
$('#fly').onlostpointercapture=e=>swingInput(false,'grip'+e.pointerId)
$('#flightSwap').onpointerdown=e=>{
 e.preventDefault()
 if(!openWorld||mode==='pause'||mode==='end'||portrait.active)return
 if(!air.active){flyToggle();return}
 if(air.swing){openGlider();return}
 e.currentTarget.setPointerCapture(e.pointerId)
 swingInput(true,'swap'+e.pointerId)
}
$('#flightSwap').onlostpointercapture=e=>swingInput(false,'swap'+e.pointerId)
$('#sound').onclick=soundToggle;$('#full').onclick=fullscreen;$('#pause').onclick=pause
function resumeWithMouse(e){
 if(this.id==='retry')restart()
 else pause()
 if(e.isTrusted&&e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents&&matchMedia('(any-pointer:fine)').matches)captureMouse()
}
$('#resume').onclick=$('#retry').onclick=resumeWithMouse
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.code
 if(k==='Space'||k==='Tab')e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'){pause();return}
 if(k==='KeyF'){fullscreen();return}
 if(k==='KeyH'){game.classList.toggle('clean');return}
 if(k==='KeyM'){soundToggle();return}
 if(k==='KeyR'&&(mode==='end'||mode==='pause')){restart();return}
 if(mode==='pause'||mode==='end')return
 if(/^Key[WASDX]$/.test(k)){if(k!=='KeyX'||openWorld)begin();keys.add(k);keyMotion()}
 if(/^(Digit|Numpad)[1-4]$/.test(k)){selectSpell(Number(k.slice(-1))-1);return}
 if(k==='KeyG')swingInput(true,'KeyG')
 if(k==='KeyU'){if(air.swing)openGlider();else flyToggle()}
 if(k==='KeyB'){rig.finish.enabled=!rig.finish.enabled;message(rig.finish.enabled?'角色 · 水墨绘':'角色 · 原材质')}
 if(k==='Space')swingInput(true)
 if(k==='ShiftLeft'||k==='ShiftRight')dash()
 if(k==='KeyJ'||k==='KeyE')holdCast(k)
})
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='KeyG')swingInput(false,e.code);else keys.delete(e.code);if(e.code==='KeyJ'||e.code==='KeyE')endCast(e.code)})
function holdCast(id){
 if(castId!==null||portrait.active||mode==='pause'||mode==='end')return
 castId=id;startSpell()
}
function endCast(id,cancel=false){
 if(castId!==id)return
 castId=null
 if(cancel){air.buffered=-1;player.casting=false;player.charge=0;WarAudio.cancel()}
 else releaseSpell()
}
function releaseMouse(){
 if(mouseLook.pending)mouseLook.pending.cancelled=true
 mouseLook.active=mouseLook.inside=false
 if(document.pointerLockElement===canvas)document.exitPointerLock()
 mouseHint()
}
function captureMouse(){
 if(mouseLook.pending||document.pointerLockElement||document.hidden||mode==='pause'||mode==='end'||portrait.active)return
 const request=mouseLook.pending={cancelled:false}
 function declined(){
  if(mouseLook.pending!==request)return
  mouseLook.pending=null
  if(request.cancelled)return
  mouseLook.declined=true
  mouseHint()
  message('移动鼠标环视，点击画面可重试捕获',2)
 }
 request.failed=declined
 try{
  if(!canvas.requestPointerLock){declined();return}
  canvas.requestPointerLock()?.catch(declined)
 }catch{declined()}
}
mouseHint()
document.addEventListener('pointerlockerror',()=>mouseLook.pending?.failed())
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===canvas){
  const cancelled=mouseLook.pending?.cancelled
  mouseLook.pending=null
  if(cancelled||document.hidden||portrait.active||mode==='pause'||mode==='end'){releaseMouse();return}
  mouseLook.active=true;mouseLook.declined=false
 }else if(mouseLook.active){
  // Esc belongs to the browser. Cancel held inputs, never recapture from
  // this callback. A fresh click grants the next capture.
  mouseLook.active=mouseLook.inside=false
  endCast('mouse',true)
  if(mode==='play')pause()
  else clearInput()
 }
 mouseHint()
})
canvas.addEventListener('mousedown',e=>{
 if(portrait.active||mode==='pause'||mode==='end'||e.sourceCapabilities?.firesTouchEvents||e.button===1)return
 e.preventDefault()
 if(!mouseLook.active){
  const focusOnly=!mouseLook.declined&&!!canvas.requestPointerLock
  if(e.isTrusted)captureMouse()
  if(focusOnly)return
 }
 if(e.button===2)manualStart(e)
 if(e.button===0)holdCast('mouse')
})
canvas.addEventListener('mouseleave',()=>{mouseLook.inside=false})
addEventListener('mousemove',manualMove)
addEventListener('mouseup',e=>{
 if(e.button===2)manualEnd(e)
 if(e.button===0)endCast('mouse')
})
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||portrait.active)return
 e.preventDefault();manualStart(e)
})
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')manualMove(e)})
$('#chant').onpointerdown=e=>{
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);holdCast(e.pointerId)
}
$('#evade').onpointerdown=()=>dash()
for(const [id,key] of [['#jump','Space'],['#plunge','KeyX']]){
 const b=$(id)
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId)
  if(key==='Space')swingInput(true)
  else if(air.active){if(openWorld)begin();keys.add(key)}
 }
 b.onlostpointercapture=()=>key==='Space'?swingInput(false):keys.delete(key)
}
function stick(e){
 if(e.pointerId!==stickId)return
 const b=$('#stick').getBoundingClientRect()
 joystick.set((e.clientX-b.left-b.width*.5)/(.42*b.width),0,(b.top+.5*b.height-e.clientY)/(.42*b.height)).clampLength(0,1)
 joystick.setLength(clamp((joystick.length()-.13)/.87))
 $('#stick i').style.transform='translate('+joystick.x*80+'%,'+(-joystick.z*80)+'%)'
 keyMotion()
}
$('#stick').onpointerdown=e=>{e.preventDefault();begin();stickId=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);stick(e)}
$('#stick').onpointermove=stick
function upInput(e){
 manualEnd(e)
 endCast(e.pointerId,e.type!=='pointerup')
 if(e.pointerId===stickId){stickId=null;joystick.set(0,0,0);$('#stick i').style.transform='';keyMotion()}
}
addEventListener('pointerup',upInput);addEventListener('pointercancel',upInput);addEventListener('lostpointercapture',upInput)
addEventListener('contextmenu',e=>e.preventDefault())
canvas.onwheel=e=>e.preventDefault()
function leave(){if(portrait.active)portrait.toggle();if(mode==='play')pause();else clearInput()}
addEventListener('blur',leave);addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
// The locomotor changes mode immediately. Keep separate clocks for leaving
// the ground and transferring the load from the glider to the thread. A
// reversal runs the same clock back from its current pose, even mid-catch.
const swingPose={pitch:0,roll:0,wing:0,line:0,dir:V(0,1,0),last:V(),time:-1}
function poseRoot(h,dt,above){
 const pose=swingPose,a=air
 const cut=pose.time<0||time<pose.time||pose.last.distanceToSquared(h.p)>144
 pose.last.copy(h.p);pose.time=time;pose.cut=cut
 const fresh=cut||mode==='ready'
 const track=(v,goal,duration)=>fresh?goal:v+clamp(goal-v,-dt/duration,dt/duration)
 // Prepare for contact only on a committed descent or an unhooked fall.
 // A low pass with the line under tension must keep the legs tucked.
 const free=a.active&&(a.landing||a.swing&&!a.anchor)
 pose.landing=free&&h.vy<-.5
 const before=pose.landing?ease(1-max(0,above-.055)/(-h.vy*.19)):0
 const takeoff=pose.wing===0&&a.active
 pose.wing=track(pose.wing,a.active?1-.58*before:0,a.active?.175:.118)
 if(takeoff||fresh)pose.line=+a.swing
 else if(a.active)pose.line=track(pose.line,+a.swing,a.swing?.205:.226)
 if(!pose.wing)pose.line=0
 pose.flight=ease(pose.wing)
 pose.fade=ease(pose.line)
 const alpha=fresh?1:blend(18,dt)
 pose.dive=lerp(pose.dive||0,a.dive,alpha)
 pose.sail=lerp(pose.sail||0,a.sail,alpha)
 pose.burst=lerp(pose.burst||0,a.burst,alpha)
 const tilt=a.swing?.17*a.tether+.08*a.tension+.11*a.snap-.055*a.launch-.38*a.dive:-.27*a.dive+.095*a.sail
 if(a.swing){
  const next=a.hookDir
  if(fresh||takeoff)pose.dir.copy(next)
  else pose.dir.lerp(next,blend(24,dt)).normalize()
 }else if(!pose.fade)pose.dir.set(0,1,0)
 pose.pitch=lerp(pose.pitch,tilt*(1-.72*before),alpha)
 pose.roll=lerp(pose.roll,-a.bank,alpha)
 rig.root.position.copy(h.p)
 rig.root.rotation.set(pose.pitch,h.yaw,pose.roll,'YXZ')
 return pose.fade?pose.dir.clone().applyQuaternion(rig.root.quaternion.clone().invert()):null
}
function renderFrame(dt,realDt=dt){
 const spec=air.active?spellBook[spellIndex]:storm?.spec||spellBook[spellIndex]
 const h=player,cast=h.casting,level=h.charge>=1?2:h.charge>.37?1:0
 const dir=h.dest.clone().sub(up(h.p,1.2)).normalize()
 const surface=openWorld?underFoot(h.p):0,above=h.p.y-surface
 const hook=poseRoot(h,dt,above)
 const right=side(h.yaw),ahead=front(h.yaw),vx=h.moveX,vz=h.moveZ
 const x=right.x*vx+right.z*vz,z=ahead.x*vx+ahead.z*vz
 const pace=air.active?0:clamp(h.mps/locomotionLimit(x,z,h.walk)),inv=pace/(h.mps||1)
 const strafe=x*inv,forward=z*inv
 rig.update(dt,{time,charge:cast?h.charge:0,casting:cast,forward,strafe,speed:air.active?clamp(h.mps/24):pace,
  flick:air.swing?sin(PI*clamp(air.flash/.28))**2:0,swing:swingPose.fade,tether:air.tether,tension:air.tension,launch:air.launch,snap:air.snap,phase:air.phase,catchWind:air.catchWind,
  exitRise:air.exitRise,exitSide:air.exitSide,recross:air.recross,hookAge:air.hookAge,
  hookX:hook?.x,hookY:hook?.y,hookZ:hook?.z,
  flight:swingPose.flight,bank:-swingPose.roll,dive:swingPose.dive,sail:swingPose.sail,burst:swingPose.burst,
  asc:above,landing:swingPose.landing,rite:air.active?null:h.rite,cut:swingPose.cut,lineActive:air.swing,heaving:!!air.heave,
  mps:h.mps,walk:h.walk,lookAhead:h.lookAhead,
  mx:h.dash>0?right.dot(h.dashDir):strafe,mz:h.dash>0?ahead.dot(h.dashDir):forward,
  jump:h.jump,vy:h.vy,coast:h.coast,land:h.land,coil:h.coil,grounded:h.grounded,air:!h.jump&&h.floating>.13,
  release:h.release,dash:h.dash/.32,hurt:h.hurt,aim:cast?1:0,pitch:cast?.45*h.charge:0,element:spec.element,dead:h.hp<=0})
 rig.root.updateMatrixWorld(true);rig.tip.getWorldPosition(h.tip);rig.hand.getWorldPosition(h.hand)
 heroShade.position.set(h.p.x,surface+.067,h.p.z);heroShade.scale.setScalar(1.6+above*.55);heroShade.material.opacity=openWorld?max(0,.78-.2*above):max(.03,.78-.2*h.p.y)
 handLight.position.copy(h.tip);handLight.color.setHex(cast?spec.color:0xffbe9c);handLight.intensity=cast?2.3+4.2*h.charge:.12
 flashLight.intensity*=exp(-dt*8)
 const power=storm?storm.scale*ease(storm.elapsed/.83)*ease(storm.time/.65):0
 // Keep the warm sunlight on the hero. Shadow falls under the vortex only.
 const shadowZ=h.p.z-clamp(h.p.z,-23,17)
 const shadowX=h.p.x-clamp(h.p.x,-10,10)
 sun.position.x=-25+shadowX;sun.target.position.x=shadowX
 sun.position.z=-72+shadowZ;sun.target.position.z=-7+shadowZ
 if(openWorld){
  sun.position.y=h.p.y+44;sun.target.position.y=h.p.y
  scene.fog.density=.0089-.0045*ease((h.p.y-2)/76)
 }
 sun.intensity=2.12-power*.64;rim.intensity=.74+power*.26
 sky.userData.scrollTime.value=time
 district.update(dt,time);drawFoes(dt,time);rubble(dt);animateWind(dt,time,h.tip)
 if(storm)storm.spec.art?.draw(storm,dt,time)
 for(const a of skyCasts)a.spec.art.draw(a,dt,time)
 inkStep.update(h,dt)
 fx.update(dt,time,{ground:!air.active,hero:h.p,tip:h.tip,hand:h.hand,charge:h.charge,casting:cast,release:(air.active||h.delivery)?h.release:0,element:spec.element,target:h.dest,dir,radius:1+3*h.charge,level})
 framing(realDt)
 if(!air.swing||openWorld)skyArt.draw(dt,time,h,air)
 threadArt.draw(dt,time,h,air)
 rainWake.draw(dt,time);drawHud(dt);weather.draw(time,power)
}
function tick(raw){
 const frozen=mode==='pause'||mode==='end'||portrait.active
 wind.update(WarAudio.context,{charge:player.casting?player.charge:0,strength:storm?.id==='wind'?storm.scale*ease(storm.elapsed/.43)*ease(storm.time/.42):0,gust:air.swing?clamp(.018*hypot(player.v.length(),player.vy)+.19*air.glideRush+.095*air.burst+.12*air.dive):air.active?clamp(player.v.length()*.033+air.burst*.26+air.dive*.21):max(player.dash/.32,player.v.length()*.052),muted,pause:frozen})
 if(portrait.active){portrait.draw(raw);return}
 if(frozen)return
 halt=max(0,halt-raw);slow=max(0,slow-raw)
 const dt=halt>0?0:raw*(slow>0?.41:1)
 slam=max(0,slam-dt*2.2);shake*=exp(-dt*9.5)
 keyMotion()
 // The feet follow post-collision travel over the entire visual frame.
 // A rounding-sized final physics step may have zero measurable travel.
 const h=player,x=h.p.x,z=h.p.z
 for(let sub=dt;sub>1e-7;sub-=1/60)step(min(sub,1/60))
 if(dt>1e-7){
  h.moveX=(h.p.x-x)/dt;h.moveZ=(h.p.z-z)/dt
  h.mps=hypot(h.moveX,h.moveZ)
 }
 renderFrame(dt,raw)
}
let last=performance.now()
function frame(now){
 const raw=clamp((now-last)/1000,.001,.083);last=now
 frameBudget(raw)
 tick(raw)
 requestAnimationFrame(frame)
}
reset()
renderFrame(1/60)
if(location.hash==='#flight'){
 if(air.swing)openGlider();else flyToggle()
}else if(openWorld)message(matchMedia('(pointer:coarse)').matches?'俯冲　·　按住牵线　·　松手抛出':'X 俯冲　·　按住空格挂线　·　松手抛出',3.6)
else if(location.hash==='#swing')message('按住空格挂线　·　松开抛出',3)
requestAnimationFrame(frame)
