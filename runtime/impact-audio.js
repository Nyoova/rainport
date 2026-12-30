// Gesture-gated battle Foley. The mixer has its own clock and random stream.
// Each material is rendered once. Optional PCM takes are blended before caching.
;(()=>{
 'use strict'
 const root=typeof window==='object'?window:globalThis
 let ctx,bus,master,trialBus,impacts,ambience,stampede,footLevel,active=false,muted=false
 let warnAfter=0,duckUntil=0,duckDepth=1,reactionAfter=0,streakAfter=0,killAfter=0,materialAfter=0
 let seed=56953,lastRush=-10
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sat=p=>Math.max(0,Math.min(1,+p||0))
 const cache=new Map(),pcm=new Map(),voices=new Set(),last=new Map()
 const gaps={cast:.036,shape:.09,hit:.086,scatter:.245,boom:.204,element:.135,hurt:.17,proc:.135}
 let cluster=null
 const hz=24000,turn=2*Math.PI
 const takes={fireCast:'fireCast',fire:'fireHit',iceCast:'iceCast',ice:'iceHit',dash:'dash',thunder:'thunderHit',charge:'charge',hit:'hit'}
 function readTake(id){
  const name=id.startsWith('charge')?'charge':takes[id]
  if(pcm.has(name))return pcm.get(name)
  const raw=root.SigilTakes?.[name]
  if(typeof raw!=='string'||!raw.length)return
  try{
   const b=atob(raw),n=Math.min(b.length>>1,hz*2)
   if(n<64)return
   const out=new Float32Array(n)
   for(let i=0;i<n;i++){
    const s=b.charCodeAt(2*i)|(b.charCodeAt(2*i+1)<<8)
    out[i]=(s>32767?s-65536:s)/32768
   }
   pcm.set(name,out)
   return out
  }catch(_){return}
 }
 // Each hit uses one cached voice. The close contact stays centred in the
 // source, while separate, high-passed pieces fall to either side. The world
 // panner then places that whole image at the victim's position.
 function contact(id){
  const [_,kind,material]=id.split('/')
  const duration={tap:.19,heavy:.41,down:.47,shield:.53,scatter:.29}[kind]
  const size=Math.round(duration*hz)
  const body=new Float32Array(size),clip=ctx.createBuffer(2,size,hz)
  const left=clip.getChannelData(0),right=clip.getChannelData(1)
  // Read only the local PCM set. Standalone builds without it fall back to
  // the same Foley renderer already used by the rest of the sound system.
  function layer(name,start,offset,length,speed,gain,low,high,dest=body){
   let data=readTake(name)
   if(!data){
    if(!cache.has(name))cache.set(name,render(name))
    data=cache.get(name).getChannelData(0)
   }
   const i0=Math.round(start*hz),n=Math.min(size-i0,Math.round(length*hz))
   const lo=1-Math.exp(-turn*low/hz),hi=1-Math.exp(-turn*high/hz)
   let bass=0,top=0,at=offset*hz
   for(let i=0;i<n&&at<data.length-1;i++,at+=speed){
    const j=at|0,s=data[j]+(at-j)*(data[j+1]-data[j])
    bass+=(s-bass)*lo;top+=(s-top)*hi
    const fade=Math.min(1,i/16,(n-i)/Math.min(n*.42,1100),(data.length-at)/96)
    dest[i0+i]+=(top-bass)*gain*fade
   }
  }
  if(kind==='scatter'){
   // A short answering burst for a group, irrespective of how many units fell.
   layer('thunder',.036,.009,.066,1.25,.56,810,8900,left)
   layer('hit',.069,.006,.123,1.09,.82,164,4700)
   layer('ice',.114,.032,.153,1.33,.55,1430,9050,right)
  }else{
   const light=kind==='tap',armor=kind==='shield',finish=kind==='down'
   layer('hit',0,.005,light?.115:.156,light?1.32:finish?.89:1.05,1.14,112,9400)
   // The first 20 ms define the surface. Preserve the longer elemental effect
   // played by element() by cutting the contact well before that effect tails.
   if(armor||material==='ice')layer('ice',.002,.002,.089,1.18,.69,1050,9200)
   else if(material==='thunder')layer('thunder',0,.005,.075,1.3,.72,1530,9340)
   else if(material==='fire')layer('fire',.004,.001,.081,1.15,.55,680,6700)
   else if(material==='wind')layer('dash',0,.038,.125,1.22,.71,311,7400)
   else layer('thunder',.001,.009,.043,1.43,.36,1510,7780)
   // A compact falling pressure transient underneath the existing take.
   // Bake it once into each contact buffer, even for a hundred-hit volley.
   const low=material==='dark'?42:armor?78:light?83:54
   const amount=light?.285:finish?.70:armor?.51:.61
   let phase=0
   for(let i=0;i<Math.min(size,hz*.128);i++){
    const t=i/hz
    phase+=turn*(low+143*Math.exp(-t*76))/hz
    // Even on small speakers the short second and third partials should
    // sound like contact. Keep the lowest pressure transient in the centre.
    body[i]+=amount*(Math.sin(phase)+(.28*Math.sin(2*phase)+.15*Math.sin(3*phase))*Math.exp(-t*25))*
     Math.min(1,t*1350)*Math.exp(-(light?54:32)*t)*(1-t/.128)
   }
   if(material==='water')layer('dash',.013,.028,.132,.75,.63,168,5400)
   if(material==='light')layer('ice',.009,.021,.138,1.44,.64,1790,9650)
   if(material==='dark')layer('thunder',.007,.035,.139,.59,.78,115,2150)
   if(!light){
    // Offset low layers so they read as a body behind the initial snap.
    layer('fire',.007,.003,.255,.72,.76,65,397)
    layer('hit',.015,.007,.268,.65,.95,60,835)
    layer('dash',.035,.046,.155,.81,.48,169,1330)
    if(armor){
     layer('ice',.028,.012,.332,.79,1.03,305,7150)
     layer('ice',.087,.051,.295,1.14,.65,1620,7700,left)
     layer('thunder',.117,.011,.16,1.13,.51,940,8100,right)
    }else if(finish){
     layer('thunder',.047,.016,.186,.91,.65,319,5950)
     layer('hit',.073,.003,.264,.71,.77,82,1690)
     layer('ice',.101,.065,.274,.94,.64,1050,7900,left)
     layer('fire',.059,.044,.318,1.16,.59,490,6040,right)
    }else{
     layer('fire',.066,.039,.251,.81,.53,263,4000,left)
     layer('thunder',.095,.022,.182,.91,.5,681,6200,right)
    }
   }
   if(armor||finish){
    // Resonance from a struck plate and the crumbling magic around a kill
    // dissipate at different speeds. Bake the two edges into this voice.
    const f=armor?663:507
    for(const [ch,start,ratio] of [[left,.003,1],[right,.006,1.028]]){
     const offset=Math.round(start*hz)
     for(let i=offset;i<size;i++){
      const t=(i-offset)/hz,x=t*f*turn*ratio
      ch[i]+=Math.min(1,t*510)*(armor?
       (.2*Math.sin(x)+.108*Math.sin(x*2.647)+.052*Math.sin(x*5.183))*Math.exp(-t*14):
       (.142*Math.sin(x*1.027)+.092*Math.sin(x*2.041))*Math.exp(-t*17))
     }
    }
   }
  }
  for(let i=0;i<size;i++){
   left[i]=.86*Math.tanh(body[i]+left[i])
   right[i]=.86*Math.tanh(body[i]+right[i])
  }
  return clip
 }
 function render(id){
  if(id.startsWith('contact/'))return contact(id)
  const track=new Float32Array(hz)
  let end=0
  // The noisy layers pass through a moving bandpass. Control resonance and
  // onset separately to distinguish rushing air from brittle contacts.
  function layer(delay,duration,from,to,level,rise=.003,q=0,decay=5.25){
   const start=Math.floor(delay*hz),n=Math.min(hz-start,Math.floor(duration*hz))
   const peak=Math.max(1,rise*hz),release=Math.exp(-decay/Math.max(1,n-peak))
   const glide=Math.exp(Math.log(to/from)/n),damp=q?1/q:0
   let phase=rnd()*turn,lo=0,band=0,amp=0,f=from
   for(let i=0;i<n;i++){
    amp=i<peak?(i+1)/peak:amp*release
    let x
    if(q){
     const g=Math.tan(Math.PI*Math.min(f,9300)/hz)
     const a=1/(1+g*(g+damp))
     const b=a*(band+g*(rnd()*2-1-lo))
     lo+=2*g*b;band=2*b-band
     x=b*Math.min(12,1.25/Math.sqrt(q*g))
    }else{
     phase+=turn*f/hz
     x=Math.sin(phase)+.12*Math.sin(phase*2+.37)
    }
    track[start+i]+=amp*level*x
    f*=glide
   }
   end=Math.max(end,start+n)
  }
  const air=(a,d,x,y,v,r=.003,q=.74,decay)=>layer(a,d,x,y,v,r,q,decay)
  const thud=(t,power,f=172)=>{
   layer(t,.087,f,64,power*.59,.002)
   layer(t+.008,.277,99,39,power*.55,.006)
   air(t,.138,670,124,power*.56,.004)
  }
  // A snap, followed by fragments of differing material sizes and resonances.
  function splinters(n,d,base,vol,ring=false,at=.002){
   for(let j=0;j<n;j++){
    const w=rnd()**1.8,t=at+d*w,f=base*(.63+.87*rnd()),v=vol*(1-.63*w)
    air(t,.008+rnd()*.032,f*1.24,f*.44,v,.0005,1.2)
    if(ring){
     const life=.067+.14*rnd()
     layer(t,life,f,f*.992,v*.36,.001)
     layer(t+.002,life*.53,f*1.659,f*1.658,v*.15,.002)
    }
   }
  }
  function arcs(n,d,vol){
   for(let i=0;i<n;i++){
    const t=rnd()**1.5*d,k=vol*(1-.71*t/d)
    air(t,.007+.014*rnd(),1500+3800*rnd(),300+1500*rnd(),k,.0004,1.85)
   }
  }
  const fall=(at,base,vol)=>{
   for(const ratio of [1,1.54,2.431,3.112,4.16]){
    const f=base*ratio
    layer(at+rnd()*.006,.44,f*1.01,f*.981,vol/Math.sqrt(ratio),.003)
   }
  }
  // Brief, inharmonic modes of a struck magic crystal. Keep the resonant
  // edge separate from the pressure pulse so close hits stay legible.
  function rune(at,hz0,duration,v,bend=1){
   for(const [r,k,dt] of [[1,1,0],[1.031,.49,.0016],[1.824,.51,.003],[3.12,.24,.006]]){
    const f=hz0*r
    layer(at+dt,duration/Math.sqrt(r),f,f*bend,v*k,.0013,0,4.4)
   }
  }
  const grip=id.startsWith('grip/')
  if(grip||id.startsWith('charge')){
   // A tiny dry contact at key-down is part of the intake, including a
   // 50 ms basic spell. No scheduled release sound survives a cancellation.
   const ice=id.endsWith('Ice'),wind=id.endsWith('Wind'),bolt=id.endsWith('Storm')
   const f=ice?1450:wind?630:bolt?1085:816
   air(0,.022,wind?1840:3600,663,.52,.0005,1.41)
   layer(.001,.048,361,134,.37,.0015)
   rune(.001,f,.081,wind?.053:ice?.199:.146,1.067)
   if(grip){
    air(.003,.089,ice?1340:340,ice?5160:bolt?3970:1730,.52,.064,2.3,3)
    air(.005,.094,240,wind?688:922,.34,.063,1.34,3)
    if(bolt)arcs(6,.058,.45)
   }
  }
  const release=id.endsWith('Cast')
  if(release){
   // Short throat opening, then a moving plume. Narrow the low end here:
   // the contact and the explosion get the low register afterwards.
   const f={fireCast:540,iceCast:1270,thunderCast:853,waterCast:454,windCast:690,lightCast:989,darkCast:231}[id]||613
   air(0,.039,2550,456,.52,.0006,1.56)
   rune(.004,f,.184,id==='windCast'?.081:.158,.867)
   air(.006,.162,f*2,f*.37,.31,.012,3.15)
  }
  if(id.startsWith('shard/')){
   // One cached transient per grade and gesture. Inharmonic resonances of
   // the same struck glass beat against one another as the chips scatter.
   const take=id[6]==='i',rank=+id.at(-1),size=rank/3
   const at=take?.043+.024*rank:rank===3?.027:.002
   const ring=.126+.072*rank,edge=take?1693:1327
   // A damped glass mode needs only two samples of history. Excite the
   // pair once per chip, without constructing a live oscillator graph.
   function resonance(t,f,d,v){
    const start=Math.floor(t*hz),n=Math.min(hz-start,Math.floor(d*hz))
    const k=turn*f/hz,loss=Math.exp(-4.3/n),a=2*loss*Math.cos(k),b=loss*loss
    let p=Math.sin(k)*v,q=0
    for(let i=0;i<n;i++){
     track[start+i]+=p*Math.min(1,i/17,(n-i)/63)
     const x=a*p-b*q;q=p;p=x
    }
    end=Math.max(end,start+n)
   }
   function glass(t,body,length,v){
    for(const [ratio,offset,gain] of [[1,9,.47],[1.724,21,.42],[2.84,29,.32],[3.692,41,.19]]){
     const f=body*ratio,d=length/(1+.15*ratio)
     resonance(t,f,d,v*gain)
     if(rank)resonance(t+.0015,f+offset,d*.91,v*gain*.59)
    }
   }
   if(take){
    // Suction narrows to a little hard closure at the centre of the head.
    air(0,at+.027,490,3400+rank*745,.38,at*.81,1.83)
    air(.006,at+.016,1385,5860,.28,at*.83,2.95)
    layer(.001,at+.021,410,1510+rank*375,.088,at*.89)
    if(rank>=2)air(0,at+.06,138,980,.44,at*.9,2.5)
   }else{
    // A short pressure drop before the largest fracture, then glass
    // splinters of different masses with independent, irregular starts.
    if(rank===3)air(0,.049,473,3200,.59,.023,2.3)
    air(at,.045,5910,1470,.56,.0006,1.17)
    air(at+.004,.066+.084*size,2030,475,.33,.002)
    if(rank)air(at+.017,.07+.092*size,950,6250,.22,.026,1.8)
   }
   air(at,.021,3930,1200,.42,.0005,.93)
   layer(at,.056+size*.072,282,85,.21+size*.09,.0013)
   glass(at,edge,ring,.54)
   const count=take?3+rank*2:4+rank*3
   for(let i=0;i<count;i++){
    const q=rnd(),f=1430+rnd()*2770,d=.032+rnd()*(.042+.059*size)
    const t=take?at*(.19+.77*q):at+.006+q*q*(.064+.192*size)
    const gain=(.26+.14*rnd())*(take?.45+.5*q:1-.57*q)
    air(t,.008+rnd()*.011,f*1.3,f*.67,gain,.0004,1.75)
    resonance(t,f,d,gain*.63)
    if(i%2)resonance(t+.0019,f*1.635,d*.78,gain*.33)
   }
   if(rank>=2){
    layer(at+.004,.134+.072*size,154,42,rank===3?.63:.39,.003)
    air(at+.007,.125,380,120,.41,.006)
    glass(at+.013,take?1137:811,ring*1.15,.37)
   }
   if(rank===3){
    air(at+.022,.284,take?3280:875,take?892:5220,.32,.067,2.57)
    air(at+.033,.245,6140,2130,.19,.052,3.1)
    glass(at+.071,1063,.41,.24)
   }
  }else if(!grip)switch(id){
   case 'conduct':
    for(const t of [.001,.025,.076,.119]){
     air(t,.044,5450,769,.87-t*3,.0005,1.84)
     layer(t,.054,1260,239,.253,.0006)
    }
    arcs(17,.155,.41)
    air(.015,.249,446,96,.56,.003)
    break
   case 'deepFreeze':
    air(0,.306,116,751,.61,.034,3.9)
    air(.012,.196,4950,1090,.32,.084,2.44)
    for(const t of [.015,.041,.087,.174])rune(t,1076+rnd()*560,.41,.119,.968)
    splinters(13,.199,3020,.322,true,.037)
    break
   case 'crush':
    thud(0,1.04,246)
    air(.002,.073,5350,359,.93,.0006)
    splinters(9,.057,1330,.55,true,.011)
    splinters(22,.32,2965,.36,true,.036)
    rune(.037,731,.308,.22,.941)
    break
   case 'wildfire':
    air(0,.201,413,1742,.58,.024,1.51)
    air(.002,.326,281,73,.91,.062)
    air(.042,.312,2240,362,.75,.028,1.35)
    splinters(22,.299,1865,.37,false,.03)
    layer(.037,.23,155,64,.45,.011)
    break
   case 'steam':
    air(0,.077,523,120,.92,.0013)
    air(.012,.239,1760,6876,.49,.034,1.37)
    air(.028,.358,4310,1068,.43,.079,2.16)
    for(let i=0;i<15;i++){
     const f=249+rnd()*944
     layer(.007+rnd()*.217,.046,f,f*1.67,.173,.001)
    }
    break
   case 'soulArc':
    air(0,.266,216,1660,.62,.133,2.51)
    layer(.006,.311,96,54,.54,.004)
    for(const t of [.006,.069,.139]){
     rune(t,518+rnd()*152,.307,.156,.655)
     air(t,.092,2010,414,.77,.001,2.64)
    }
    arcs(17,.195,.37)
    break
   case 'breakSeal':
    // A defeated champion sheds the shell, then the suspended core drops.
    air(0,.112,3570,430,.8,.002)
    thud(.011,.95,170);rune(.006,493,.322,.267,.864)
    air(.056,.5,132,47,.99,.077,1.55)
    layer(.049,.422,128,38,.71,.036)
    splinters(21,.395,2261,.37,true,.067)
    break
   case 'cascade':
    air(0,.077,3970,742,.47,.001,1.2)
    air(.012,.124,185,714,.46,.048,2.7)
    splinters(9,.152,2391,.39,true,.024)
    rune(.031,1012,.26,.203,.954)
    break
   case 'wardHit':
    air(0,.071,3020,514,.72,.0008,1.19)
    layer(.001,.112,228,91,.54,.002)
    rune(.008,728,.342,.274,.995)
    rune(.019,1188,.235,.115,.967)
    air(.022,.21,1037,274,.38,.039,2.12)
    break
   case 'drawBow':
    // A taut, rising string and a tiny click from the nock.
    air(0,.138,810,2510,.44,.056,3.6)
    air(.021,.115,1240,3803,.39,.067,4.05)
    layer(.018,.112,1326,2014,.123,.056)
    air(.087,.051,3970,1190,.43,.001)
    break
   case 'raiseArmor':
    // Two plates catching against each other as the enemy raises its weapon.
    air(0,.107,557,1540,.47,.014,1.92)
    air(.055,.11,2694,994,.6,.003)
    layer(.054,.15,784,732,.165)
    layer(.056,.177,1649,1561,.109)
    layer(.061,.094,3036,2895,.082)
    break
   case 'chargeIce':
    air(0,.34,677,2776,.29,.297,2.25)
    air(.052,.29,986,5230,.19,.228,3.1)
    splinters(10,.14,3482,.117,true,.115)
    layer(.127,.24,1776,1970,.063,.14)
    break
   case 'chargeStorm':
    air(0,.39,203,2365,.51,.336,1.72)
    air(.096,.281,441,3881,.29,.244,3.63)
    arcs(21,.343,.264)
    break
   case 'charge':
    air(0,.41,145,833,.53,.346,1.69)
    air(.025,.383,237,2195,.29,.315,3.2)
    air(.081,.322,96,415,.45,.235,1.54)
    splinters(9,.16,2365,.16,false,.214)
    break
   case 'hit':
    air(0,.045,2750,580,.78,.0008)
    thud(.001,.94,282)
    splinters(5,.087,1020,.22)
    break
   case 'boom':
    air(0,.084,1790,456,.82,.001)
    thud(.003,1.08,195)
    layer(.009,.56,82,32,.64,.011)
    air(.012,.57,340,91,.95,.014)
    air(.055,.79,215,70,.64,.052)
    air(.096,.41,812,172,.4,.036)
    splinters(20,.52,1400,.27)
    break
   case 'hurt':
    air(0,.059,2470,378,.84,.0007)
    thud(.002,1.12)
    air(.037,.266,615,128,.63)
    for(const [t,f] of [[.007,385],[.019,258],[.094,127]]){
     layer(t,.175,f,f*.51,.22,.002)
     air(t,.18,f*1.8,f*.32,.49,.004,2.7)
    }
    splinters(6,.081,1045,.28,false)
    break
   case 'fireCast':
    air(0,.136,412,3100,.59,.044,1.63)
    air(.024,.318,1072,175,.64,.047,1.68,3.8)
    air(.017,.257,714,216,.67,.065,3.17)
    layer(.002,.194,526,159,.251,.015,0,3.8)
    layer(.009,.127,1191,493,.123,.014,0,4.1)
    splinters(12,.17,1640,.19,false,.039)
    break
   case 'fire':
    air(0,.19,2780,263,.74,.003)
    air(.006,.45,834,211,.85,.012,.69,4.1)
    air(.016,.65,289,87,.72,.067)
    air(.09,.46,458,188,.36,.122)
    splinters(31,.48,2300,.33)
    rune(.021,281,.235,.32,.714)
    air(.046,.48,1690,315,.49,.136,2.61)
    break
   case 'iceCast':
    air(0,.116,1800,5110,.45,.038,1.3)
    air(.025,.258,4460,518,.46,.019,2)
    air(.042,.197,1150,362,.71,.008,2.1)
    layer(.034,.085,842,325,.14)
    splinters(8,.115,3520,.29,true,.024)
    fall(.045,1063,.133)
    break
   case 'ice':
    air(0,.057,4120,999,.85,.001)
    air(.019,.212,1830,280,.57,.005,1.8)
    air(.048,.47,4400,1930,.26,.044,1.5)
    splinters(21,.286,2650,.39,true)
    splinters(6,.17,1010,.37,true,.018)
    fall(.003,1293,.222)
    fall(.046,843,.143)
    // A short cloud of inharmonic resonances outlasts the initial break.
    fall(.113,1471,.23)
    fall(.179,1101,.186)
    splinters(13,.219,3520,.17,true,.102)
    break
   case 'thunderCast':
    arcs(17,.134,.67)
    air(0,.19,477,3030,.48,.073,1.8)
    air(.051,.256,1720,150,.7,.013)
    thud(.07,.45,279)
    break
   case 'thunder':
    for(const t of [0,.017,.066,.128]){
     air(t,.047,4420,545,.98-t*3,.0007)
     layer(t,.051,471,136,.26)
    }
    arcs(22,.29,.62)
    thud(.008,.82)
    air(.038,.59,299,74,.81,.058)
    air(.182,.58,141,91,.53,.039)
    break
   case 'dash':
    air(0,.159,298,2850,.53,.053,1.8)
    air(.022,.18,723,4778,.42,.055,1.3)
    air(.061,.206,1862,227,.82,.011,1.72)
    air(.062,.24,556,81,.87,.025)
    air(.048,.24,3820,839,.35,.034,2.5)
    layer(.069,.19,178,45,.42,.005)
    break
   case 'chargeWind':
    air(0,.27,313,1922,.43,.229,2.66)
    air(.019,.249,505,3895,.28,.202,1.21)
    break
   case 'windCast':
   case 'wind':
    air(0,.38,270,1580,.59,.097,1.7)
    air(.048,.33,847,232,.83,.031,2.85)
    air(.08,.47,2269,235,.47,.095)
    break
   case 'waterCast':
    air(0,.197,417,1982,.65,.03,1.67)
    air(.042,.224,1319,254,.59,.031)
    for(let i=0;i<12;i++){
     const f=112+rnd()*312
     layer(rnd()*.107,.043,f,f*1.91,.164)
    }
    break
   case 'water':
    air(0,.27,400,1560,.74,.036)
    air(.022,.54,1820,348,.57,.081)
    for(let j=0;j<17;j++){
     const f=250+rnd()*640
     layer(.32*rnd(),.029+rnd()*.07,f,f*2.32,.133)
    }
    break
   case 'lightCast':
   case 'light':
    air(0,.42,1580,582,.43,.019)
    air(.023,.46,3910,1140,.32,.071,2.2)
    fall(.016,816,.24)
    splinters(11,.24,1976,.169,true)
    break
   case 'abjuration':
    thud(.008,.62)
    air(0,.21,870,2990,.47,.041,1.88)
    fall(.042,441,.21);fall(.08,681,.128)
    break
   case 'divination':
    air(0,.48,692,4561,.36,.131,2.43)
    splinters(10,.276,1780,.225,true)
    fall(.098,1283,.188)
    break
   case 'darkCast':
   case 'dark':
    air(0,.31,149,967,.62,.132,1.66)
    layer(.021,.284,75,157,.34,.121)
    layer(.133,.49,152,37,.72,.008)
    air(.138,.51,683,102,.72)
    break
   case 'necromancy':
    air(0,.56,288,96,.86,.07,2.6)
    air(.05,.46,867,178,.47,.029,4.2)
    air(.052,.51,1407,292,.27,.089,3.9)
    splinters(16,.108,743,.25)
    break
   case 'blink':
    air(0,.17,614,2865,.44,.061)
    air(.054,.28,2386,315,.6,.012,2.4)
    thud(.067,.44);fall(.071,868,.117)
    break
   case 'illusion':
    air(0,.43,260,1727,.54,.092,3.1)
    air(.075,.364,1842,416,.53,.092,2.25)
    splinters(17,.28,1853,.146,true)
    break
   case 'enchantment':
    air(0,.32,408,1041,.44,.115,3.21)
    air(.033,.38,737,1469,.35,.122,4.1)
    fall(.081,551,.17)
    break
   case 'beam':
    air(0,.146,481,3610,.88,.015,3.18)
    air(.027,.29,3400,498,.58,.013,1.82)
    layer(.001,.145,381,126,.45,.004)
    arcs(11,.095,.28)
    break
   case 'arrow':
    air(0,.18,3190,436,.65,.004,1.37)
    air(.026,.25,940,153,.58,.037,2.25)
    break
   case 'meteor':
    air(0,.396,396,1930,.87,.311,2.83)
    air(.046,.396,1620,474,.62,.292,2.14)
    layer(0,.454,318,61,.28,.391)
    break
   case 'wave':
    for(const t of [0,.045,.106]){
     air(t,.24,324,111,.61,.032,2.36)
     air(t,.202,2320,437,.49,.014)
    }
    break
   case 'transmutation':
    air(0,.29,235,1511,.64,.082,1.68)
    air(.075,.38,1380,198,.51,.04,2.56)
    thud(.067,.56,258)
    break
   case 'conjuration':
    air(0,.45,799,152,.76,.028,1.6)
    splinters(13,.19,1240,.306,true)
    thud(.073,.58)
    break
   case 'split':
    for(const t of [0,.058]){
     air(t,.176,1515,475,.51,.016,1.84)
     air(t+.008,.111,3823,575,.4,.006)
    }
    splinters(6,.132,2213,.18,true)
    break
   case 'siphon':
    air(0,.37,295,2473,.48,.183,1.86)
    air(.031,.297,290,876,.42,.133,3.26)
    splinters(11,.19,1658,.174,true,.068)
    break
   default:
    air(0,.29,461,1827,.64,.056)
    air(.044,.28,1601,163,.79,.026)
    thud(.027,.48)
  }
  // Keep the recorded or generated take in front, with the procedural
  // transient underneath. Decoding is local and never needs a network.
  const take=id.startsWith('shard/')?null:readTake(id),n=Math.max(end,take?.length||0)
  const clip=ctx.createBuffer(1,n,hz),out=clip.getChannelData(0)
  const intake=id.startsWith('charge')
  let low=0
  for(let i=0;i<n;i++){
   const body=i<end?Math.tanh(track[i])*Math.min(1,(end-i)/84):0
   const sample=take?.[i]||0
   low+=(sample-low)*.065
   const mixed=!take?body:release?body*.72+(sample-low*.7)*(id==='fireCast'?.42:.56):
    intake?body*.67+sample*.73:body*.47+sample*.87
   out[i]=mixed*Math.min(1,(n-i)/83)
  }
  return clip
 }
 // Two seamless stereo beds. Individually scattered footfalls avoid a
 // regular rhythm and leave the foreground free for the player's attacks.
 function bed(feet){
  const rate=16000,n=rate*(feet?5:6),buf=ctx.createBuffer(2,n,rate)
  for(let ch=0;ch<2;ch++){
   const a=buf.getChannelData(ch)
   if(feet){
    for(let i=0;i<55;i++){
     const start=Math.floor(rnd()*n),f=67+66*rnd(),level=.09+.25*rnd()
     let phase=0,low=0
     for(let j=0;j<2770;j++){
      const u=j/2770
      low+=.138*(rnd()*2-1-low)
      phase+=turn*f*(1-.6*u)/rate
      a[(start+j)%n]+=level*(Math.sin(phase)+low*2.1)*(1-u)**5*Math.min(1,j/80)
     }
    }
   }else{
    let low=0,bass=0
    for(let j=0;j<n;j++){
     low+=.17*(rnd()*2-1-low);bass+=.04*(low-bass)
     a[j]=(low-bass)*(.72+.24*Math.cos(j*turn*2/n+ch)) * Math.min(1,j/1200,(n-j)/1200)
    }
   }
  }
  const src=ctx.createBufferSource(),level=ctx.createGain()
  level.gain.value=0;src.buffer=buf;src.loop=true
  src.connect(level).connect(master);src.start(ctx.currentTime)
  return {src,level:level.gain}
 }
 function init(Audio){
  ctx=new Audio({latencyHint:'interactive'})
  const limiter=ctx.createDynamicsCompressor(),trim=ctx.createGain()
  limiter.threshold.value=-11;limiter.ratio.value=9;limiter.knee.value=6
  limiter.attack.value=.002;limiter.release.value=.094
  bus=ctx.createGain();master=ctx.createGain();master.gain.value=0
  // The mass of impacts has its own bus. Keep directional player sounds,
  // warnings, weapon attacks and the workshop audition out of this side chain.
  impacts=ctx.createGain()
  const clarity=ctx.createBiquadFilter()
  clarity.type='lowshelf';clarity.frequency.value=156;clarity.gain.value=-1.6
  impacts.connect(clarity).connect(bus)
  trim.gain.value=.83
  trialBus=ctx.createGain();trialBus.gain.value=.82;trialBus.connect(limiter)
  const focus=ctx.createBiquadFilter()
  focus.type='peaking';focus.frequency.value=3370;focus.Q.value=.94;focus.gain.value=-2
  bus.connect(focus).connect(master).connect(limiter).connect(trim).connect(ctx.destination)
  // Short, dark early reflections from opposite sides. No feedback loop.
  for(const side of [-1,1]){
   const delay=ctx.createDelay(.1),air=ctx.createBiquadFilter(),wet=ctx.createGain()
   delay.delayTime.value=side<0?.029:.049
   air.type='lowpass';air.frequency.value=2300;wet.gain.value=side<0?.149:.115
   bus.connect(delay).connect(air).connect(wet)
   if(ctx.createStereoPanner){
    const field=ctx.createStereoPanner();field.pan.value=side*.84
    wet.connect(field).connect(master)
   }else wet.connect(master)
  }
  cache.clear();last.clear();voices.clear()
  ambience=bed(false);stampede=bed(true);footLevel=0
  sync()
  // Prime the starter spells before rarer pickups. One job per free frame,
  // never decode multiple PCM takes during the first fireball impact.
  if(root.requestIdleCallback&&!ctx.startRendering){
   const owner=ctx
   const queue=['grip/charge','fireCast','fire','hit','boom','contact/tap/fire','contact/down/fire',
    'grip/chargeIce','iceCast','ice','contact/heavy/ice','contact/down/ice','chargeWind','dash',
    'charge','hurt','wardHit','wildfire','crush','conduct','deepFreeze','steam','soulArc','cascade','breakSeal',
    ...Array.from({length:8},(_,i)=>'shard/'+(i%2?'in':'out')+(i>>1))]
   let i=0,attempts=0
   function prime(deadline){
    if(ctx!==owner||ctx.state==='closed'||muted)return
    if(deadline.timeRemaining()>6){
     const id=queue[i]
     if(!cache.has(id))cache.set(id,render(id))
     i++
    }
    if(i<queue.length&&++attempts<144)root.requestIdleCallback(prime)
   }
   root.requestIdleCallback(prime)
  }
 }
 function unlock(){
  const Audio=root.AudioContext||root.webkitAudioContext
  if(!Audio||muted)return
  try{
   if(!ctx||ctx.state==='closed')init(Audio)
   if(ctx.state!=='running'&&!ctx.startRendering)ctx.resume()?.catch(()=>{})
  }catch(_){ctx=null}
 }
 function target(param,v,t,speed){
  param.cancelScheduledValues(t);param.setTargetAtTime(v,t,speed)
 }
 function sync(){
  if(!ctx||ctx.state==='closed')return
  const t=ctx.currentTime,on=active&&!muted
  target(master.gain,on?.91:0,t,on?.01:.004)
  target(ambience.level,on?.026:0,t,.26)
  target(stampede.level,0,t,.045)
  stopWhere(()=>true)
  last.clear();lastRush=-10;footLevel=0
  warnAfter=duckUntil=reactionAfter=killAfter=streakAfter=materialAfter=0;duckDepth=1;cluster=null
  target(impacts.gain,1,t,.003)
 }
 function scene(v){if(active!==!!v){active=!!v;sync()}}
 function mute(v){if(muted!==!!v){muted=!!v;sync()}}
 const ready=()=>active&&!muted&&ctx&&(ctx.state==='running'||typeof ctx.startRendering==='function')
 function rush(intensity){
  if(!ready())return
  const t=ctx.currentTime
  if(t-lastRush<.072)return
  lastRush=t;footLevel=sat(intensity)
  target(stampede.level,.14*footLevel,t,.14)
  stampede.level.setTargetAtTime(0,t+.47,.26)
  target(stampede.src.playbackRate,.86+.29*footLevel,t,.26)
 }
 function retire(v,t){
  if(v.end>t){
   if(v.volume.cancelAndHoldAtTime){
    v.volume.cancelAndHoldAtTime(t)
    v.volume.setTargetAtTime(0,t,.003)
   }else target(v.volume,0,t,.003)
   v.src.stop(t+.017)
  }
  voices.delete(v)
  if(last.get(v.key)===v)last.delete(v.key)
 }
 function stopWhere(match){
  if(ctx&&ctx.state!=='closed')for(const v of voices)if(match(v))retire(v,ctx.currentTime)
 }
 function duck(t,depth,hold){
  if(!impacts||t<duckUntil&&depth>duckDepth)return
  duckDepth=depth;duckUntil=t+hold
  target(impacts.gain,depth,t,.005)
  impacts.gain.setTargetAtTime(1,duckUntil,.055)
 }
 function play(kind,id,level,pan=0,rate=1,when=null,windup=0,minor=false){
  const preview=when!=null
  if(!ctx||muted||(preview?active:!ready()))return
  const now=ctx.currentTime,t=preview?when:now,key=kind==='element'||kind==='reaction'?kind+':'+id:kind,previous=last.get(key)
  // A secondary explosion may merge into a recent one of the same element.
  // It must never reserve the onset of a direct hit or of a different element.
  const crowded=cluster&&cluster.heat>=2&&t-cluster.start<.2
  const gap=crowded&&(kind==='boom'||kind==='proc')?.264:kind==='element'&&id==='fire'?.246:gaps[kind]
  // Offline rendering can enqueue an entire timeline before onended fires.
  for(const v of voices)if(v.end<=now)voices.delete(v)
  if(!preview&&previous&&t-previous.t<gap&&!(previous.minor&&!minor)){
   // Dense impacts get one body. A split or ember can't compete with the next cast.
   if((kind==='hit'||kind==='boom')&&voices.has(previous)&&previous.hits++<3){
    previous.level=Math.min(kind==='hit'?.349:.485,Math.max(level,previous.level)+.012)
    target(previous.volume,previous.level,t,.006)
   }
   return
  }
  // Keep one attack front and its tail. The arrival of the next cast or
  // reaction must not cover a warning, hurt, shield or a champion's fall.
  if(!preview&&previous&&voices.has(previous)&&['cast','element','proc','shape','reaction'].includes(kind))
   retire(previous,t)
  const priority=minor?0:priorities[kind]??2
  if(voices.size>=16){
   let victim=null
   for(const v of voices)if(!victim||v.priority<victim.priority)victim=v
   if(victim.priority>priority)return
   retire(victim,now)
  }
  if(!cache.has(id))cache.set(id,render(id))
  const src=ctx.createBufferSource(),gain=ctx.createGain(),buffer=cache.get(id)
  src.buffer=buffer
  // Dynamic headroom before the compressor. A dense proc chain may still
  // spread in stereo, but it cannot bury the player's next gesture.
  if(!preview&&priority<=2)level*=1-.49*sat((voices.size-4)/9)
  if(crowded&&priority<=3)level*=priority<=2?.66:.83
  if(windup){
   const grip=id.startsWith('grip/')
   const crest=grip?.066:id==='chargeWind'?.22:.29
   rate=Math.min(grip?1.43:1.54,Math.max(grip?.54:.55,crest/windup))
   gain.gain.setValueAtTime(level,t)
   // Leave a tiny pocket under the release. Even a very short attack starts
   // at the front of its buffer; previously it played only the silent tail.
   gain.gain.setTargetAtTime(0,t+windup*.83,Math.min(.018,windup*.085))
  }else{
   rate*=.96+.08*rnd()
   gain.gain.value=level
  }
  src.playbackRate.value=rate;src.connect(gain)
  const background=kind==='scatter'||kind==='boom'||kind==='element'||kind==='proc'||kind==='shape'||minor
  if(!preview){
   if(kind==='hurt'||kind==='cast'&&(id==='dash'||id==='blink'))duck(t,.32,.126)
   else if(kind==='reaction'||kind==='finish')duck(t,.52,.104)
   else if(kind==='warning')duck(t,.54,.096)
   else if(kind==='cast')duck(t,.7,.064)
   else if(kind==='hit'&&!minor)duck(t,crowded?.76:.63,.054)
  }
  const v={t,id,src,kind,key,minor,priority,volume:gain.gain,level,hits:1,preview,end:t+buffer.duration/rate}
  if(minor){
   gain.gain.setTargetAtTime(0,t+.065,.047)
   v.end=Math.min(t+.265,v.end)
  }
  let output=gain
  if(ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner(),side=.78*Math.max(-1,Math.min(1,+pan||0))
   stereo.pan.value=side
   if(kind==='cast'){
    stereo.pan.setValueAtTime(id==='dash'?-side*.33:side*.2,t)
    stereo.pan.linearRampToValueAtTime(side,t+.137)
   }else if(kind==='reaction'||kind==='finish'||kind==='streak'){
    stereo.pan.setValueAtTime(side,t)
    stereo.pan.linearRampToValueAtTime(side*.38,t+.177)
   }else if(kind==='collect'){
    stereo.pan.setValueAtTime(side,t)
    stereo.pan.linearRampToValueAtTime(0,t+.045+.024*Number(id.at(-1)))
   }else if(id==='siphon'){
    stereo.pan.setValueAtTime(side,t)
    stereo.pan.linearRampToValueAtTime(0,t+.23)
   }
   gain.connect(stereo);output=stereo
  }
  output.connect(preview?trialBus:background?impacts:bus)
  src.onended=()=>{voices.delete(v);output.disconnect();if(last.get(key)===v)last.delete(key)}
  voices.add(v);if(!preview)last.set(key,v)
  src.start(t)
  if(minor)src.stop(v.end)
  else if(windup){v.end=Math.min(v.end,t+windup+.012);src.stop(v.end)}
 }
 const priorities={scatter:0,boom:1,proc:1,shape:1,element:2,hit:2,streak:2,charge:3,cast:4,reaction:3,
  hurt:5,finish:4,warning:4,gravityThrow:3,gravityHit:3}
 const elements=['fire','ice','thunder','wind','water','light','dark']
 function windupOf(m){
  if(m.form==='dash'||m.form==='blink'||m.element==='wind')return 'chargeWind'
  if(m.element==='ice'||m.element==='light')return 'chargeIce'
  return m.element==='thunder'?'chargeStorm':'charge'
 }
 function cancel(){stopWhere(v=>v.kind==='charge'&&!v.preview)}
 function charge(m,len,pan=0){
  if(!m||!ready())return
  cancel()
  const short=len<.166
  if(len>.014)play('charge',(short?'grip/':'')+windupOf(m),short?.309:.24+.119*sat(len),pan,1,null,len)
 }
 function release(m,pan,t=null){
  const f=m.form,spell=elements.includes(m.element)
  const id=f==='blink'||f==='dash'?f:spell?m.element+'Cast':m.school||'evocation'
  const heavy=f==='wave'||f==='meteor'||f==='grave'
  play('cast',id,heavy?.54:f==='dash'?.59:id==='fireCast'?.399:.459,pan,heavy?.83:f==='arrow'?1.08:1,t)
  if(f==='beam'||f==='arrow'||f==='wave'||f==='meteor')
   play('shape',f,f==='meteor'?.35:f==='arrow'?.145:.25,pan,f==='beam'?.85:f==='arrow'?1.22:1,t)
 }
 function cast(m,pan,secondary=false){
  if(!m||!ready())return
  if(!secondary)cancel()
  release(m,pan)
 }
 function hit(power=.5,pan=0,down=false,heavy=false,element=null){
  if(!ready())return
  const p=sat(power),t=ctx.currentTime
  const tier=heavy==='shield'||element==='shield'?3:down?2:heavy||p>.81?1:0
  const side=Math.max(-1,Math.min(1,+pan||0))
  if(!cluster||t-cluster.start>=cluster.gap){
   // The opening hit has full weight. Sustained crowds gradually share
   // longer windows, recovering immediately after a break in the barrage.
   const heat=cluster&&t-cluster.start<.19?Math.max(0,Math.min(4,cluster.heat+(cluster.count>=4?1:-1))):0
   cluster={start:t,tier:-1,count:0,side:0,heat,gap:gaps.hit+heat*.013}
  }
  cluster.side+=side;cluster.count++
  if(cluster.count===3&&cluster.heat<4)play('scatter','contact/scatter',.206+.046*p,cluster.side/3,1.02)
  if(tier<=cluster.tier)return
  // A killing blow may arrive a few samples after a chip hit in the same
  // explosion. Replace the lighter body rather than stacking more bass.
  const prior=last.get('hit')
  if(prior&&t-prior.t<gaps.hit)retire(prior,t)
  cluster.tier=tier
  const blast=t-(last.get('boom')?.t??-1)<.085
  const kind=['tap','heavy','down','shield'][tier]
  const mat=({fire:'fire',ice:'ice',thunder:'thunder',wind:'wind',water:'water',light:'light',dark:'dark'})[element]||'plain'
  // Reserve the punch for an isolated strike. A crowd still shares the
  // original 16-voice budget, with less bass competing on later volleys.
  const strength=([.263,.38,.466,.442][tier]+.138*p)*(blast?(tier?.96:.86):1)
  const rate=1.113-.21*p+(mat==='ice'?.047:mat==='fire'||mat==='dark'?-.039:0)
  play('hit','contact/'+kind+'/'+mat,strength*(1-cluster.heat*.108),side,rate)
 }
 function boom(power=.7,pan=0){const p=sat(power);play('boom','boom',.122+.286*p,pan,1.24-p*.43)}
 const responses={
  conduct:[.384,1.07],deepFreeze:[.422,.93],crush:[.507,.92],
  wildfire:[.45,.91],steam:[.429,1.06],soulArc:[.447,.95]
 }
 function reaction(id,pan=0){
  if(!ready()||!Object.hasOwn(responses,id))return
  const t=ctx.currentTime
  if(t<reactionAfter||t-(last.get('reaction:'+id)?.t??-1)<.285)return
  // Up to eight targets may trigger simultaneously. Sound the material
  // once and let its own debris cross the stereo field.
  reactionAfter=t+(cluster?.heat>=2&&t-cluster.start<.2?.217:.132)
  const [level,rate]=responses[id]
  play('reaction',id,level,pan,rate)
 }
 function streak(count,pan=0,champion=false){
  if(!ready())return
  const t=ctx.currentTime
  if(champion){
   if(t<killAfter)return
   killAfter=t+.67;streakAfter=t+.41
   play('finish','breakSeal',.568,pan,champion==='boss'?.76:.94)
  }else if(t>=streakAfter&&(count===5||count===10||count===20||count>=30&&count%30===0)){
   streakAfter=t+.87
   play('streak','cascade',.283+.071*sat(count/30),pan,.937+.185*sat(count/30))
  }
 }
 const shardGap=[.117,.153,.218,.312]
 function shard(rarity,pan=0,take=false){
  if(!ready())return
  const rank=Math.max(0,Math.min(3,rarity|0)),kind=take?'collect':'shard',t=ctx.currentTime
  const prior=last.get(kind),other=last.get(take?'shard':'collect')
  // At most one outward and one inward voice. A legendary shard can
  // replace a common onset immediately, never the other way around.
  if(prior){
   const prev=+prior.id.at(-1)
   if(rank<=prev&&t-prior.t<shardGap[prev])return
  }
  if(other){
   const prev=+other.id.at(-1)
   if(rank<prev&&t-other.t<shardGap[prev])return
  }
  if(prior){
   retire(prior,t)
   if(t===prior.t)prior.src.stop(t)
  }
  if(rank>=2)duck(t,rank===3?.56:.73,take?.108:.085)
  play(kind,'shard/'+(take?'in':'out')+rank,(take?.33:.31)+.063*rank,pan)
 }
 function hurt(pan=0,damage=18){
  const k=sat(damage/28)
  if(damage<=0)play('hurt','wardHit',.405,pan*.77)
  else play('hurt','hurt',.45+.193*k,pan*.68,1.15-.29*k)
 }
 function warning(archer,pan){
  if(!ready()||ctx.currentTime<warnAfter)return
  warnAfter=ctx.currentTime+.49
  play('warning',archer?'drawBow':'raiseArmor',archer?.256:.244,pan)
 }
 function element(id,pan,minor=false){
  if(!ready()||!elements.includes(id))return
  const t=ctx.currentTime
  if(cluster?.heat>=2&&t-cluster.start<.2){
   if(t<materialAfter)return
   materialAfter=t+.153
  }
  play('element',id,minor?(id==='fire'?.129:.18):id==='fire'?.371:.454,pan,minor?1.08:1,null,0,minor)
 }
 const cues={split:'split',mana:'siphon',harvest:'siphon',heal:'siphon',ward:'abjuration',chill:'ice',shatter:'ice',chain:'thunder',repel:'wind',purge:'light',well:'dark',rain:'meteor',quicken:'dash',lure:'illusion',callWolf:'conjuration',mirrorPack:'illusion',expose:'divination',warp:'blink',hush:'enchantment',order:'enchantment',scout:'divination',slowArea:'transmutation',nova:'breakSeal',fuse:'fire'}
 function proc(act,pan){
  const id=cues[act]
  if(!id||!ready())return
  const e=last.get('element:'+id)
  if(e?.id===id&&ctx.currentTime-e.t<.15)return
  play('proc',id,act==='mana'?.205:.235,pan,id==='ice'?1.13:1)
 }
 function trial(m){
  if(!m||active||muted)return
  unlock()
  if(!ctx||ctx.state==='closed')return
  stopWhere(v=>v.preview)
  const t=ctx.currentTime+.01,moving=m.form==='dash'||m.form==='blink'
  const castAt=t+(moving?.145:.46),hitTime=t+(moving?.91:1.38)
  play('charge',windupOf(m),.162,-.34,1,t,moving?.155:.46)
  release(m,.43,castAt)
  if(elements.includes(m.element)){
   if(m.form==='ball'||m.form==='meteor')play('boom','boom',m.form==='meteor'?.52:.32,.49,1,hitTime)
   play('element',m.element,.47,.49,1,hitTime)
   play('hit','hit',.17,.49,1,hitTime)
  }
 }
 function trialStep(act,element){
  if(!ctx||active||muted||ctx.state==='closed')return
  const cue=cues[act]||({fuse:'fire',order:'enchantment',hush:'enchantment',slowArea:'transmutation',scout:'divination'})[act]
  if(cue&&cue!==element)play('proc',cue,.265,.33,1,ctx.currentTime+.012)
 }
 root.WarAudio={get context(){return ctx},unlock,mute,scene,cast,hit,boom,rush,hurt,warning,element,charge,cancel,proc,shard,reaction,streak,trial,trialStep}
})()
