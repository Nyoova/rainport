// Use the actual articulated character in a separate, neutral viewing booth.
// The stage is suspended while the model is in the booth.
const portrait=(()=>{
 const studio=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.05,25)
 studio.background=new T.Color(0xe2dfe1)
 const key=new T.DirectionalLight(0xffecd8,1.93),edge=new T.DirectionalLight(0xffdfb7,1.1)
 key.position.set(3,5,-4);edge.position.set(-2,3,4)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-2.3,right:2.3,top:3,bottom:-2,near:.1,far:13})
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0002;key.shadow.normalBias=.007
 const surface=new T.Mesh(new T.PlaneGeometry(20,20),new T.ShadowMaterial({opacity:.135,color:0x403151}))
 surface.rotation.x=-PI/2;surface.receiveShadow=true
 const foot=floorMark(softMap);foot.scale.set(1.07,.76,1);foot.position.y=.008;foot.material.opacity=.37
 studio.add(new T.HemisphereLight(0xfff9fe,0xe9e5ff,1.58),key,edge,surface,foot)
 const cleanBackground=studio.background,clayBackground=new T.Color(0x797682)
 const clay=new T.MeshStandardMaterial({color:0xe9e4d9,metalness:0,roughness:.93,envMapIntensity:0})
 // Ignore both mesh colour and instanced cloth swatches in the study.
 clay.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')}
 const accent=new T.PointLight(0xbd9cff,0,2.2)
 studio.add(accent)
 const orbit=jointState()
 function jointState(){return {yaw:0,pitch:0,size:2.16,tool:false,auto:false,plain:false,drag:null,x:0,y:0,active:false,age:0,perform:false,motion:false,elapsed:0}}
 const controls=$('#portrait')
 function toggle(){
  if(mode==='end'||mode==='pause')return
  if(!orbit.active){
   clearInput();Object.assign(orbit,jointState(),{active:true})
   studio.environment=scene.environment;studio.environmentIntensity=.67
   studio.add(rig.root);rig.root.position.set(0,0,0);rig.root.rotation.set(0,0,0)
   if(mode==='play'){music.pause();WarAudio.scene(false)}
  }else{
   orbit.active=false;showClay(false)
   scene.add(rig.root);rig.root.position.copy(player.p);rig.root.rotation.y=player.yaw
   if(mode==='play')unlock()
  }
  game.classList.toggle('portrait',orbit.active)
  updateLabel()
 }
 function updateLabel(){
  $('#spin').setAttribute('aria-pressed',orbit.auto)
  $('#spin').textContent=orbit.auto?'停转':'转台'
  $('#clay').setAttribute('aria-pressed',orbit.plain)
  $('#clay').textContent=orbit.plain?'上色':'素模'
  $('#movePose').setAttribute('aria-pressed',orbit.motion)
  $('#movePose').textContent=orbit.motion?'停止身法':'试演身法'
  $('#castPose').setAttribute('aria-pressed',orbit.perform)
  $('#castPose').textContent=orbit.perform?'停止试演':'试演施法'
  $('#stylePose').setAttribute('aria-pressed',rig.finish.enabled)
  $('#stylePose').textContent=rig.finish.enabled?'像素绘':'原材质'
  $('#stylePose').disabled=orbit.plain
  $('#props').textContent=orbit.tool?'收起道具':'持伞'
  $('#detail').textContent=orbit.size<1.4?'全身':'面部'
 }
 function spin(on){orbit.auto=on;updateLabel()}
 function showClay(on){
  orbit.plain=on
  studio.overrideMaterial=on?clay:null
  studio.background=on?clayBackground:cleanBackground
  surface.visible=foot.visible=!on
  key.intensity=on?2.46:1.93
  updateLabel()
 }
 function turnTo(yaw){orbit.yaw=yaw;orbit.pitch=0;spin(false)}
 function detail(){orbit.size=orbit.size<1.4?2.16:.319;updateLabel()}
 function zoom(change){orbit.size=clamp(orbit.size*Math.exp(change),.275,3.42);updateLabel()}
 function equipment(){orbit.tool=!orbit.tool;orbit.perform=orbit.motion=false;updateLabel()}
 function playPose(on){
  orbit.motion=false;orbit.perform=on;orbit.elapsed=0
  if(on){orbit.tool=true;orbit.size=2.16}
  updateLabel()
 }
 // Run the actual joint solver on a turntable. These are local input
 // directions; the studio stays put instead of moving the game player.
 function locomotion(t){
  const curve=(a,b)=>ease(clamp((t-a)/(b-a)))
  const part=(a,b)=>curve(a,a+.19)*(1-curve(b,b+.19))
  const angle=1.571*curve(2.18,3.17)+PI*.75*curve(3.64,4.74)
  const pace=part(.7,3.35)+part(3.98,5.36)+part(6.47,7.75)
  const walk=1-curve(2.15,2.94)
  const lead=1-curve(5.55,6.1)
  const j=t-6.94,flight=8.2/10.5,airborne=j>=0&&j<flight
  const dash=t>=8.49?clamp(1-(t-8.49)/.32):0
  const strafe=sin(angle)*lead*pace-dash,forward=cos(angle)*lead*pace+(1-lead)*pace
  const yaw=PI*(curve(5.72,6.42)+curve(9.17,9.97))
  const y=airborne?j*(8.2-10.5*j):.17*sin(PI*dash)
  return {yaw,y,arc:curve(6.45,7.17)*(1-curve(7.48,8.23)),input:{
   strafe,forward,speed:pace,walk,mps:pace*locomotionLimit(strafe,forward,walk),mx:strafe,mz:forward,dash,
   coil:j<0?clamp(1+j/.075):0,vy:airborne?8.2-21*j:0,
   jump:airborne?1:0,land:j>=flight?clamp(1-(j-flight)*5.4):0}}
 }
 function movementPose(on){
  orbit.motion=on;orbit.perform=false;orbit.elapsed=0
  if(on){orbit.tool=true;orbit.size=2.16;orbit.auto=false}
  updateLabel()
 }
 $('#movePose').onclick=()=>movementPose(!orbit.motion)
 function style(){if(!orbit.plain)rig.finish.enabled=!rig.finish.enabled;updateLabel()}
 $('#castPose').onclick=()=>playPose(!orbit.perform)
 $('#stylePose').onclick=style
 $('#display').onclick=toggle;$('#exitView').onclick=toggle
 $('#spin').onclick=()=>spin(!orbit.auto)
 $('#clay').onclick=()=>showClay(!orbit.plain)
 $('#props').onclick=equipment;$('#detail').onclick=detail
 for(const button of controls.querySelectorAll('[data-side]'))button.onclick=()=>turnTo(Number(button.dataset.side)*PI/180)
 addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='KeyV'||orbit.active&&e.code==='Escape'){if(!e.repeat)toggle()}
  else if(!orbit.active||['KeyH','KeyF','KeyM'].includes(e.code))return
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){spin(false);orbit.yaw+=e.code==='ArrowLeft'?.08:-.08}
  else if(e.code==='ArrowUp'||e.code==='ArrowDown')zoom(e.code==='ArrowUp'?-.09:.09)
  else if(e.code==='Digit4')turnTo(40*PI/180)
  else if(/^Digit[123]$/.test(e.code))turnTo((Number(e.code[5])-1)*PI/2)
  else if(!e.repeat&&e.code==='KeyR')spin(!orbit.auto)
  else if(!e.repeat&&e.code==='KeyC')showClay(!orbit.plain)
  else if(!e.repeat&&e.code==='KeyG')equipment()
  else if(!e.repeat&&e.code==='KeyZ')detail()
  else if(!e.repeat&&e.code==='Space')playPose(!orbit.perform)
  else if(!e.repeat&&e.code==='KeyB')style()
  else if(!e.repeat&&e.code==='KeyX')movementPose(!orbit.motion)
  e.stopImmediatePropagation();e.preventDefault()
 },true)
 canvas.addEventListener('wheel',e=>{
  if(!orbit.active)return
  e.stopImmediatePropagation();e.preventDefault();zoom(clamp(e.deltaY,-160,160)*.00146)
 },{capture:true,passive:false})
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.addEventListener(type,e=>{
  if(!orbit.active)return
  e.preventDefault();e.stopImmediatePropagation()
  if(type==='pointerdown'){
   spin(false);orbit.drag=e.pointerId;orbit.x=e.clientX;orbit.y=e.clientY;canvas.setPointerCapture(orbit.drag)
  }else if(e.pointerId===orbit.drag){
   if(type==='pointermove'){
    orbit.yaw-=(e.clientX-orbit.x)*TAU/W
    orbit.pitch=clamp(orbit.pitch+(e.clientY-orbit.y)*2.8/H,-.32,.76)
    orbit.x=e.clientX;orbit.y=e.clientY
   }else orbit.drag=null
  }
 },true)
 function draw(dt){
  orbit.age+=dt
  if(orbit.auto)orbit.yaw=(orbit.yaw+dt*TAU/10)%TAU
  const {age,tool,yaw,pitch,size}=orbit
  // Exercise the same rig with the battle's charge time and release curve.
  if(orbit.perform||orbit.motion)orbit.elapsed=(orbit.elapsed+dt)%(orbit.motion?11:7.5)
  const movement=orbit.motion?locomotion(orbit.elapsed):null
  const t=orbit.elapsed-2.25,casting=orbit.perform&&t>=0&&t<2.88
  const charge=casting?clamp(t/2.12,0,1):0
  const release=orbit.perform&&t>=2.88?max(0,1-(t-2.88)*1.95):0
  const rite=orbit.perform&&t>=0&&t<4.92?
   (casting?chantPose(t,charge):chantPose(2.88,1,t-2.88,chantPose(2.88,1).height)):null
  const lift=rite?.height||0
  rig.root.rotation.y=movement?.yaw||0
  rig.root.position.y=movement?.y||lift
  foot.material.opacity=.37/(1+rig.root.position.y*2.3)
  rig.update(dt,{time:age,study:!tool,...movement?.input,casting,charge,release,rite,air:lift>.08})
  rig.tip.getWorldPosition(accent.position)
  accent.intensity=orbit.plain?0:1.6*charge+3.6*release
  const full=movement?1.35+.27*movement.arc:orbit.perform?1.44:tool?1.238:1
  const height=lerp(1.616,full,ease((size-.56)/1.58))+(movement?.y||0)*.726+lift*.84
  const span=size*max(1,(tool?1.12:.72)/aspect)*lerp(1,full,ease((size-1.16)/.99))*.5
  cam.top=span;cam.bottom=-span;cam.left=-span*aspect;cam.right=span*aspect
  cam.position.set(-6*sin(yaw)*cos(pitch),height+6*sin(pitch),-6*cos(yaw)*cos(pitch))
  cam.lookAt(0,height,0);cam.updateProjectionMatrix()
  if(rig.finish.enabled&&!orbit.plain)studioCel(studio,cam,span*2)
  else{renderer.setRenderTarget(null);renderer.render(studio,cam)}
 }
 return {get active(){return orbit.active},toggle,draw,motion(){toggle();turnTo(-.55);movementPose(true)},idle(){toggle();turnTo(-.28);equipment()},cast(){toggle();turnTo(-.36);playPose(true)},turntable(){toggle();detail();spin(true)}}
})()
