function keyMotion(){
 movement.set(0,0,0)
 const horizontal=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joystick.x
 const vertical=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+joystick.z
 movement.addScaledVector(front(lens.drive),vertical).addScaledVector(side(lens.drive),horizontal)
 if(movement.lengthSq()>1)movement.normalize()
}
let castId=null,stickId=null
function clearInput(){
 lens.drag=null;lens.steer=0;lens.lookSpeed=0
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
$('#view').onclick=toggleView;$('#sound').onclick=soundToggle;$('#full').onclick=fullscreen;$('#pause').onclick=pause;$('#resume').onclick=pause;$('#retry').onclick=restart
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.code
 if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'){pause();return}
 if(k==='KeyF'){fullscreen();return}
 if(k==='KeyH'){game.classList.toggle('clean');return}
 if(k==='KeyC'){toggleView();return}
 if(k==='KeyM'){soundToggle();return}
 if(k==='KeyR'&&(mode==='end'||mode==='pause')){restart();return}
 if(mode==='pause'||mode==='end')return
 if(/^(Key[WASDX]|Arrow)/.test(k)){if(!k.startsWith('Arrow')&&k!=='KeyX')begin();keys.add(k);keyMotion()}
 if(/^(Digit|Numpad)[1-4]$/.test(k)){selectSpell(Number(k.slice(-1))-1);return}
 if(k==='Space')requestJump()
 if(k==='ShiftLeft'||k==='ShiftRight')dash()
 if(k==='Tab'||k==='KeyQ')changeTarget(e.shiftKey?-1:1)
 if(k==='KeyJ'||k==='KeyE')startSpell()
})
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyJ'||e.code==='KeyE')releaseSpell()})
function fireInput(e){
 if(mode==='pause'||mode==='end')return
 e.preventDefault()
 if(e.button===2||e.pointerType==='touch'&&e.currentTarget===canvas)return manualStart(e)
 if(e.button===1)return changeTarget()
 if(e.button!==0||castId!==null)return
 castId=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)
 startSpell()
}
canvas.onpointerdown=fireInput
canvas.onpointermove=manualMove
$('#chant').onpointerdown=fireInput
$('#swap').onpointerdown=()=>changeTarget()
$('#evade').onpointerdown=()=>dash()
$('#jump').onpointerdown=e=>{e.preventDefault();requestJump()}
function stick(e){
 if(e.pointerId!==stickId)return
 const b=$('#stick').getBoundingClientRect()
 joystick.set((e.clientX-b.left-b.width*.5)/(.42*b.width),0,(b.top+.5*b.height-e.clientY)/(.42*b.height)).clampLength(0,1)
 $('#stick i').style.transform='translate('+joystick.x*80+'%,'+(-joystick.z*80)+'%)'
 keyMotion()
}
$('#stick').onpointerdown=e=>{e.preventDefault();begin();stickId=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);stick(e)}
$('#stick').onpointermove=stick
function upInput(e){
 manualEnd(e)
 if(e.pointerId===castId){castId=null;releaseSpell()}
 if(e.pointerId===stickId){stickId=null;joystick.set(0,0,0);$('#stick i').style.transform='';keyMotion()}
}
addEventListener('pointerup',upInput);addEventListener('pointercancel',upInput)
addEventListener('contextmenu',e=>e.preventDefault())
let scrollWait=0
canvas.onwheel=e=>{if(performance.now()>scrollWait){changeTarget(Math.sign(e.deltaY)||1);scrollWait=performance.now()+200}}
function leave(){if(portrait.active)portrait.toggle();if(mode==='play')pause();else clearInput()}
addEventListener('blur',leave);addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
function renderFrame(dt){
 const spec=storm?.spec||spellBook[spellIndex]
 const h=player,cast=h.casting,level=h.charge>=1?2:h.charge>.37?1:0
 const dir=h.dest.clone().sub(up(h.p,1.2)).normalize()
 rig.root.position.copy(h.p);rig.root.rotation.y=h.yaw
 const right=side(h.yaw),ahead=front(h.yaw),vx=h.moveX,vz=h.moveZ
 const x=right.x*vx+right.z*vz,z=ahead.x*vx+ahead.z*vz
 const pace=clamp(h.mps/locomotionLimit(x,z,h.walk)),inv=pace/(h.mps||1)
 const strafe=x*inv,forward=z*inv
 rig.update(dt,{time,charge:cast?h.charge:0,casting:cast,forward,strafe,speed:pace,
  mps:h.mps,walk:h.walk,lookAhead:h.lookAhead,
  mx:h.dash>0?right.dot(h.dashDir):strafe,mz:h.dash>0?ahead.dot(h.dashDir):forward,
  jump:h.jump,vy:h.vy,land:h.land,coil:h.coil,grounded:h.grounded,air:!h.jump&&h.floating>.13,
  release:h.release,dash:h.dash/.32,hurt:h.hurt,aim:cast?1:0,pitch:cast?.45*h.charge:0,element:spec.element,dead:h.hp<=0})
 rig.root.updateMatrixWorld(true);rig.tip.getWorldPosition(h.tip);rig.hand.getWorldPosition(h.hand)
 heroShade.position.set(h.p.x,.067,h.p.z);heroShade.scale.setScalar(1.6+h.p.y*.55);heroShade.material.opacity=.78-.2*h.p.y
 handLight.position.copy(h.tip);handLight.color.setHex(cast?spec.color:0xffbe9c);handLight.intensity=cast?2.3+4.2*h.charge:.12
 flashLight.intensity*=exp(-dt*8)
 const power=storm?storm.scale*ease(storm.elapsed/.83)*ease(storm.time/.65):0
 // Keep the warm sunlight on the hero. Shadow falls under the vortex only.
 sun.intensity=2.12-power*.64;rim.intensity=.74+power*.26
 district.update(dt,time);drawFoes(dt,time);rubble(dt);animateWind(dt,time,h.tip)
 if(storm)spec.art?.draw(storm,dt,time)
 fx.update(dt,time,{hero:h.p,tip:h.tip,hand:h.hand,charge:h.charge,casting:cast,release:h.release,element:spec.element,target:h.dest,dir,radius:1+3*h.charge,level})
 framing(dt)
 rainWake.draw(dt,time);drawHud(dt);weather.draw(time,power)
}
function tick(raw){
 const frozen=mode==='pause'||mode==='end'||portrait.active
 wind.update(WarAudio.context,{charge:player.casting?player.charge:0,strength:storm?.id==='wind'?storm.scale*ease(storm.elapsed/.43)*ease(storm.time/.42):0,gust:max(player.dash/.32,player.v.length()*.052),muted,pause:frozen})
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
 renderFrame(dt)
}
let last=performance.now()
function frame(now){
 const raw=clamp((now-last)/1000,.001,.083);last=now
 tick(raw)
 requestAnimationFrame(frame)
}
reset()
renderFrame(1/60)
if(location.hash==='#portrait')portrait.turntable()
if(location.hash==='#cast')portrait.cast()
if(location.hash==='#idle')portrait.idle()
if(location.hash==='#motion')portrait.motion()
requestAnimationFrame(frame)
