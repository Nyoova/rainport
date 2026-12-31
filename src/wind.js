// A spatial wind bed and short impact cues. The caller owns the context.
function createWind(){
  const {sin,cos,PI,max,min,exp}=Math, tau=PI*2
  const unit=x=>min(1,max(0,+x||0))
  const gaps={lash:.1,pin:.075,taut:.16,pass:.28,cut:.1,zip:.19,ready:.48,lift:.33,slam:.38,crunch:.113}
  const cache=new WeakMap()
  let rig=null,seed=276143
  // Audio variation must not advance the simulation's random stream.
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function materials(ctx){
    if(cache.has(ctx))return cache.get(ctx)
    const hz=32000
    const bed=ctx.createBuffer(1,hz*6,hz),white=bed.getChannelData(0)
    for(let i=0;i<white.length;i++)white[i]=2*rnd()-1
    // A separate contact cluster for each surface. Individual chips have
    // a dry attack and a second, softer bounce with a shorter resonance.
    const grit=[]
    for(let variant=0;variant<3;variant++){
      const buf=ctx.createBuffer(1,hz*.72,hz),pcm=buf.getChannelData(0)
      const stiffness=[.73,1,1.42][variant]
      for(let j=0;j<61;j++){
        const fine=j%3!==0, at=j<4?.012*rnd():.51*rnd()**1.86
        const weight=(fine?.46:1)*(.33+.64*rnd())*exp(-3.7*at)
        const hz0=(fine?950+3300*rnd():120+565*rnd())*stiffness
        const life=(fine?.011+.025*rnd():.022+.068*rnd())
        const delay=.023+.078*rnd()
        for(let pass=0;pass<2;pass++){
          const first=Math.floor((at+delay*pass)*hz)
          const n=Math.floor(life*hz*(pass?.58:1)),w=tau*hz0*(pass?1.18:1)/hz
          let dust=0
          for(let i=0;i<n && first+i<pcm.length;i++){
            const f=i/n, y=w*i*(1-.13*f)
            dust+=(white[first+i]-dust)*(fine?.93:.29)
            pcm[first+i]+=weight*(pass?.33:1)*min(1,i/9)*(1-f)**3*
              (dust*.68+sin(y)*.46+sin(y*1.684)*.21)
          }
        }
      }
      let peak=.01
      for(const x of pcm)peak=max(peak,Math.abs(x))
      for(let i=0;i<pcm.length;i++)pcm[i]/=peak
      grit.push(buf)
    }
    const result={bed,grit}
    cache.set(ctx,result)
    return result
  }
  function start(ctx){
    const fx=materials(ctx),input=ctx.createBiquadFilter(),out=ctx.createGain()
    input.type='highpass';input.frequency.value=28;input.Q.value=-.35
    // A soft ceiling reserves space for the independent battle and music buses.
    const curve=new Float32Array(4097),clip=ctx.createWaveShaper()
    for(let i=0;i<curve.length;i++)curve[i]=.256*Math.tanh((i/2048-1)*3.7)
    clip.curve=curve
    out.gain.value=0
    input.connect(clip).connect(out).connect(ctx.destination)
    const tracks=[]
    function loop(type,q,rate,offset,hz){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
      const amp=ctx.createGain(),pan=ctx.createStereoPanner()
      src.buffer=fx.bed;src.loop=true;src.playbackRate.value=rate
      filter.type=type;filter.Q.value=q;filter.frequency.value=hz
      amp.gain.value=0
      src.connect(filter).connect(amp).connect(pan).connect(input)
      src.start(ctx.currentTime,offset)
      tracks.push({src,filter,amp,pan})
    }
    loop('lowpass',1.8,.92,0,119)      // pressure under the funnel
    loop('bandpass',.88,1.14,1.7,245) // close wake
    loop('bandpass',1.8,.79,3.1,610)  // receding wake
    loop('bandpass',9.4,1.04,2.4,390) // air resonating through a narrow gap
    loop('bandpass',2.2,.98,4.3,2780) // turbulent edges
    return {ctx,input,out,fx,tracks,last:new Map(),voices:new Set(),quiet:true}
  }
  function release(voice,t){
    if(voice.ending)return
    voice.ending=true
    voice.bus.gain.setTargetAtTime(0,t,.004)
    for(const src of voice.sources)src.stop(t+.032)
  }
  function stop(){
    const r=rig
    if(!r)return
    rig=null
    const t=r.ctx.currentTime
    r.out.gain.setTargetAtTime(0,t,.005)
    for(const v of r.voices)release(v,t)
    // Cleanup follows audio time, including when the tab is suspended.
    let pending=r.tracks.length
    for(const {src,pan} of r.tracks){
      src.onended=()=>{
        src.disconnect();pan.disconnect()
        if(--pending===0){r.input.disconnect();r.out.disconnect()}
      }
      src.stop(t+.043)
    }
  }
  function update(context,{charge=0,strength=0,gust=0,muted=false,pause=false}={}){
    if(rig && (context!==rig.ctx || context.state==='closed'))stop()
    if(!context || context.state==='closed')return
    const quiet=muted||pause
    if(!rig){
      if(quiet)return
      rig=start(context)
    }
    const r=rig,t=context.currentTime
    if(quiet!==r.quiet){
      r.quiet=quiet
      r.out.gain.setTargetAtTime(quiet?0:1,t,quiet?.006:.019)
      if(quiet){
        for(const v of r.voices)release(v,t)
        for(const track of r.tracks)track.amp.gain.setTargetAtTime(0,t,.008)
        r.last.clear()
      }
    }
    if(quiet || context.state==='suspended')return
    const c=unit(charge),s=unit(strength),g=unit(gust)
    const phase=t*3.34+.51*sin(1.97*t)+.29*sin(.73*t)
    const pass=sin(phase),side=cos(phase),gusts=.88+.081*sin(t*8.18)+.04*sin(t*17.42)
    // Update pitch and pan smoothly even when hit-stop stalls the visual clock.
    function steer(i,hz,level,azimuth,lag){
      const v=r.tracks[i]
      v.amp.gain.setTargetAtTime(level,t,lag)
      if(!level)return
      v.filter.frequency.setTargetAtTime(hz,t,.053)
      v.pan.pan.setTargetAtTime(azimuth,t,.039)
    }
    // Let the narrow, high hiss appear only on a fast pass. The low
    // pressure component lingers briefly after the ribs of the parasol
    // open. This preserves contrast with the quiet apex of the swing.
    const pressure=g*g,edge=pressure*g
    steer(0,116+36*s+21*pass+29*pressure,(.59*s+.176*c+.125*pressure)*gusts,.068*side,.1)
    steer(1,208+169*s+92*pass+375*g,(.31*s+.114*c+.082*g+.135*pressure)*(.78+.22*pass),.63*side,.045)
    steer(2,433+267*c+164*s-121*pass+390*pressure,(.152*s+.097*c+.11*pressure)*(.77-.22*pass),-.72*side,.067)
    steer(3,(302+c*c*913+s*244)*(1+.081*pass+.022*sin(t*14.7)),
      (.18*c+.136*s)*gusts,.47*sin(phase+.72),.054)
    steer(4,1450+1040*c+670*s+2030*pressure+427*pass,
      (.031*s+.024*c+.014*g+.055*edge)*gusts,-.54*cos(phase+.39),.031)
  }
  function cue(name,power=1,bank=0){
    const r=rig
    if(!r || r.quiet || !Object.hasOwn(gaps,name) || r.ctx.state==='closed')return
    const ctx=r.ctx,t=ctx.currentTime
    if(t-(r.last.get(name)??-10)<gaps[name])return
    const p=unit(power)
    if(!p || r.voices.size>=12 || (name==='crunch'&&r.voices.size>=7))return
    r.last.set(name,t)
    const bus=ctx.createGain(),voice={bus,sources:new Set(),ending:false}
    bus.gain.value=p**.65;bus.connect(r.input);r.voices.add(voice)
    const speed=(.93+.13*rnd())*(1.11-.11*p)
    function play(src,last,delay,life,attack,peak,x=0,y=x,offset){
      const amp=ctx.createGain(),pan=ctx.createStereoPanner(),a=t+delay,b=a+life
      amp.gain.setValueAtTime(0,a)
      amp.gain.linearRampToValueAtTime(peak,a+attack)
      amp.gain.exponentialRampToValueAtTime(.00008,b)
      pan.pan.setValueAtTime(x,a);pan.pan.linearRampToValueAtTime(y,b)
      last.connect(amp).connect(pan).connect(bus)
      voice.sources.add(src)
      src.onended=()=>{
        src.disconnect();pan.disconnect()
        voice.sources.delete(src)
        if(!voice.sources.size){bus.disconnect();r.voices.delete(voice)}
      }
      if(offset===undefined)src.start(a)
      else src.start(a,offset)
      src.stop(b+.005)
    }
    function rush(delay,life,attack,from,to,peak,x,y,q=1){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
      src.buffer=r.fx.bed;src.connect(filter)
      filter.type=q>0?'bandpass':'lowpass';filter.Q.value=q
      filter.frequency.setValueAtTime(from*speed,t+delay)
      filter.frequency.exponentialRampToValueAtTime(to*speed,t+delay+life*.69)
      play(src,filter,delay,life,attack,peak,x,y,rnd()*3.42)
    }
    function thump(delay,life,from,to,peak){
      const src=ctx.createOscillator()
      src.frequency.setValueAtTime(from*speed,t+delay)
      src.frequency.exponentialRampToValueAtTime(to*speed,t+delay+life*.36)
      play(src,src,delay,life,.006,peak)
    }
    function debris(delay,rate,level,x){
      const src=ctx.createBufferSource()
      src.buffer=r.fx.grit[Math.floor(3*rnd())]
      src.playbackRate.value=rate*speed
      play(src,src,delay,.72/(rate*speed),.009,level,x,-.64*x,0)
    }
    const side=bank?Math.sign(bank):rnd()<.5?-1:1
    switch(name){
      case 'lash':
        rush(0,.115,.002,780,5400,.26,-.25*side,.36*side,2.6)
        rush(.046,.18,.008,4230,1280,.15,.14*side,.8*side,4.8)
        break
      case 'pin':
        // The line reaches the wall sooner on a dive. Fire on contact.
        thump(0,.087,313,138,.044)
        break
      case 'taut':
        // A strand snapping into tension has a short, rising edge and
        // a softer low recoil. Leave a gap before the wind at the nadir.
        rush(0,.084,.002,1670,5340,.32,.18*side,-.13*side,3.4)
        thump(.003,.127,482,845,.052)
        thump(.006,.19,157,68,.114)
        rush(.011,.225,.012,760,171,.27,-.14*side,.1*side)
        break
      case 'pass':
        // A lateral Doppler sweep instead of another percussive hit.
        rush(0,.287,.023,1650,369,.26,-.39*side,.55*side,1.24)
        rush(.012,.32,.036,430,133,.28,-.15*side,.31*side,.84)
        break
      case 'cut':
        // A tiny downward flick reads even over the fast wind bed.
        rush(0,.089,.002,5520,790,.227,.07,-.29*side)
        thump(.001,.069,915,334,.033)
        rush(.012,.236,.016,920,2680,.156,-.26*side,.61*side,2.5)
        break
      case 'zip':
        thump(0,.21,213,73,.114)
        rush(.002,.29,.018,495,4330,.52,-.62*side,.67*side,3.2)
        rush(.046,.366,.03,2160,250,.36,.72*side,-.57*side)
        break
      case 'ready':
        // Inhale and close sharply, like air snapping through tightened cloth.
        rush(0,.38,.084,980,3460,.24,-.68,.8,5.4)
        rush(.064,.21,.007,5840,1340,.145,.24,-.34)
        thump(.077,.27,196,63,.091)
        break
      case 'lift':
        thump(.008,.63,142,46,.167)
        rush(0,.94,.056,867,94,.91,0,.09,-.41)
        rush(.017,.144,.003,3780,914,.27,-.17,.34)
        rush(.044,1.03,.275,263,2150,.43,-.84,.9,2.7)
        rush(.178,1.26,.24,1486,227,.33,.85,-.77,3.4)
        debris(.083,.88,.18,-.48)
        break
      case 'slam':
        // Close crack, collapsing column and two delayed low returns.
        thump(0,.24,183,54,.159)
        thump(.021,1.26,79,32,.194)
        rush(.002,.179,.005,4560,295,.33,.08,-.15)
        rush(.011,1.08,.021,1240,89,1.21,0,.07,-.41)
        rush(.135,1.54,.082,384,129,.77,-.4,.16,-.29)
        rush(.343,1.94,.165,216,68,.69,.39,-.19,-.36)
        debris(.024,.82,.31,.53)
        debris(.213,.61,.18,-.7)
        break
      case 'crunch':
        rush(0,.17,.002,2440,349,.153,.38*side,.61*side)
        rush(.012,.38,.007,520,106,.53,.29*side,.09*side,-.36)
        debris(.004,.82+.54*rnd(),.23,.68*side)
        break
    }
  }
  return {update,cue,stop}
}
