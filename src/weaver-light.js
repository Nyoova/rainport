// Two silk paintings drawn once in their own pattern spaces. Only the
// pigment travels through the rig. Unbent panel coordinates keep the
// plum blossom fixed when the canopy folds and the skirt billows.
// The skirt is unrolled starting behind the right hip. The central
// pleats frame two cranes. Paint once in unbent coordinates, including
// the couched thread and overlapping cloud collar.
function drawBrocade(c){
 const tar='#122729',gold='#e2b771',shell='#fff5db',jade='#1d5b59',rouge='#ac2619'
 const {PI,sin,cos}=Math
 const mark=(d,fill,edge,w=2)=>{
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
 }
 const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()}
 c.lineJoin='round';c.lineCap='round'
 function crane(x,y,a,s){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s*1.22,Math.abs(s))
  c.shadowColor='rgba(3,20,23,.52)';c.shadowBlur=4
  // Two dark legs sweep out of the white belly.
  mark('M-32 4 Q-89 16 -145 12 M-34 8 Q-87 25 -150 21',null,gold,6)
  mark('M-32 4 Q-89 16 -145 12 M-34 8 Q-87 25 -150 21',null,tar,3)
  mark('M0 6 C-19 -44 -51 -100 -135 -95 Q-100 -86 -105 -82 L-134 -80 Q-96 -70 -96 -64 L-124 -59 Q-90 -52 -87 -47 L-110 -42 Q-62 -33 -61 -14 Q-34 5 0 6',tar,gold,3)
  mark('M0 5 C-25 -51 -51 -66 -95 -73 Q-76 -63 -74 -53 L-90 -54 L-69 -39 L-76 -36 Q-55 -29 -51 -11 L-56 -13 Q-37 6 0 5',shell)
  mark('M-48 -1 C-16 -15 23 -17 44 -18 Q79 -21 100 -30 Q116 -37 126 -28 Q128 -21 111 -21 Q74 -10 32 1 C-4 19 -32 21 -59 4 L-87 6 L-65 -3Z',shell,gold,3)
  mark('M25 -10 Q86 -18 101 -30 Q120 -36 127 -27 Q123 -22 113 -21 Q98 -19 81 -15 Q48 -5 25 -10',tar)
  mark('M100 -30 Q107 -40 120 -33 L124 -29 Q111 -32 100 -28',rouge)
  mark('M125 -28 L167 -30 L125 -23Z',gold,tar,.85)
  dot(118,-26,2.2,shell)
  c.shadowBlur=0
  mark('M10 -1 C-32 10 -43 41 -91 48 L-69 53 L-94 63 L-69 62 L-86 74 L-63 71 L-73 84 Q5 74 10 -1Z',tar,gold,3)
  mark('M21 -10 C-10 -26 -30 25 -70 43 L-55 44 L-69 52 L-49 49 L-62 61 L-43 56 L-49 65 Q10 50 21 -10',shell)
  for(let i=0;i<4;i++){
   mark('M'+(-1+3*i)+' 8 Q'+(-10+4*i)+' '+(23+i*5)+' '+(-52+i*6)+' '+(39+i*7),null,'#9aab98',2)
   mark('M-25 -19 Q-47 '+(-38-i*5)+' -81 '+(-43-i*8),null,'#92a397',1.6)
  }
  c.restore()
 }
 function cloud(x,y,w,a){
  c.save();c.translate(x,y);c.scale(w,Math.abs(w));c.rotate(a)
  mark('M-98 6 Q-87 -10 -52 -6 C-74 -22 -33 -42 -20 -21 C-26 -67 54 -54 38 -12 C58 -29 88 -9 59 5 C43 14 31 2 43 -5 M-3 5 C-27 -28 36 -41 19 -12 Q11 -2 6 -13 M-111 18 Q-58 4 -22 14 Q36 39 122 10 Q102 21 74 32',null,gold,3)
  c.restore()
 }
 // Pale silk between two bands of malachite brocade.
 const grad=c.createLinearGradient(0,54,0,221)
 grad.addColorStop(0,'#12242e');grad.addColorStop(.53,'#175350');grad.addColorStop(1,'#478477')
 let scallop='M0 132'
 for(let j=0;j<16;j++)scallop+=' q16 40 64 66 q48 -26 64 -66'
 mark(scallop+' L2048 0 H0Z',grad,gold,6)
 c.save();c.translate(0,-13);mark(scallop,null,'#f3d7a2',2.5);c.restore()
 for(let j=0;j<16;j++){
  const x=j*128+64
  cloud(x,143,.43,0)
  dot(x,175,5,rouge);dot(x,175,2,shell)
 }
 for(const x of [256,1280]){
  cloud(x-267,346,.6,-.11);cloud(x+254,368,-.84,.13)
  cloud(x-170,245,.6,-.14);cloud(x+162,223,-.49,.22)
  crane(x+8,337,-.32,x===256?1.22:-1.11)
  crane(x+262,266,-.37,-.68)
  crane(x-252,290,-.24,.75)
 }
 // Gilt wavelets and a vermilion guard at the folded hem.
 c.fillStyle=tar;c.fillRect(0,415,2048,100)
 for(let i=0;i<34;i++)for(let layer=0;layer<3;layer++){
  const x=(i-1)*64+32*(layer%2),y=427+layer*19
  for(const r of [32,25,16,8]){
   c.beginPath();c.arc(x,y,r,PI,2*PI)
   c.fillStyle=layer===0?jade:tar;c.fill()
   c.lineWidth=2.45;c.strokeStyle=layer===0?gold:'#ba9156';c.stroke()
  }
 }
 c.fillStyle=rouge;c.fillRect(0,441,2048,17);c.fillStyle=gold;c.fillRect(0,442,2048,3.5)
}
function weaverSilk(T){
 let seed=411379
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {PI,sin,cos,sqrt,abs,pow}=Math
 const tau=PI*2
 const grainBytes=new Uint8Array(128*128*4)
 for(let i=0;i<grainBytes.length;i++)grainBytes[i]=rand()*256
 const grain=new T.DataTexture(grainBytes,128,128)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 function sheet(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
 }
 function pigment(ctx,wrap=false){
  const m=new T.CanvasTexture(ctx.canvas)
  // The shader mixes display-space pigment swatches itself.
  m.flipY=false;m.anisotropy=4
  if(wrap)m.wrapS=T.RepeatWrapping
  return m
 }
 const canopy=sheet(1024,1024),scroll=sheet(2048,512)
 let c=canopy
 function drop(x,y,w,h,a,ink){
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
 }
 function mist(x,y,r,pigment){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,pigment);g.addColorStop(1,pigment.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function goose(x,y,d,angle){
  c.save();c.translate(x,y);c.scale(d,d);c.rotate(angle)
  c.fillStyle='#202b2c';c.beginPath()
  c.moveTo(-22,-12);c.quadraticCurveTo(-6,-9,-1,-2)
  c.quadraticCurveTo(6,-9,22,-6);c.quadraticCurveTo(7,-7,1,3)
  c.lineTo(-2,3);c.quadraticCurveTo(-9,-6,-22,-12);c.fill();c.restore()
 }
 // Irregular tapered strokes with individual hairs of dry reserve.
 function branch(knots,dark='#161e20'){
  for(let j=1;j<knots.length;j++){
   const [x,y,w]=knots[j-1],[a,b,h]=knots[j]
   const dx=a-x,dy=b-y,l=Math.hypot(dx,dy),n=Math.ceil(l/4)
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
   const path=[]
   for(let i=0;i<=n;i++){
    const u=i/n,r=w+u*(h-w)
    path.push([l*u,sin(PI*u)*(.06*l*(j%2?1:-1)+.16*r*(rand()-.5)),r*(.43+rand()*.18)])
   }
   c.fillStyle=dark;c.beginPath()
   for(const [p,q,r] of path)c.lineTo(p,q-r)
   for(const [p,q,r] of path.slice().reverse())c.lineTo(p,q+r)
   c.closePath();c.fill();drop(0,0,w*.48,w*.48,0,dark)
   for(let k=0;k<w*.57;k++){
    const f=rand()*2.6-1.3
    c.lineWidth=.23+rand()*1.9
    c.strokeStyle=abs(f)<.86?'#f8e8cd52':dark
    c.beginPath()
    for(const [p,q,r] of path){
     if(rand()<.14)c.moveTo(p,q+f*r)
     else c.lineTo(p,q+(f+.084*rand())*r)
    }
    c.stroke()
   }
   c.restore()
  }
 }
 function blossom(x,y,r){
  const a=rand()*tau
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  const ink=['#b21e12','#c5351c','#da4225','#a4150e'][Math.floor(rand()*4)]
  if(r<10){
   drop(0,0,.73,1,0,ink);drop(0,.73,.54,.35,0,'#462320')
  }else{
   mist(0,0,1.6,'#b3251690')
   for(let i=0;i<5;i++){
    c.rotate(tau/5)
    drop(0,-.57,.39+.11*rand(),.44+.09*rand(),rand()*.55,ink+'dc')
    drop(-.12,-.57,.24,.44,.36,'#f0613468')
    drop(.05,-.25,.21,.38,0,'#7d100b76')
   }
   drop(0,0,.19,.19,0,'#49181a')
   for(let i=0;i<10;i++){
    c.rotate(tau/10);const y=.29+.23*rand()
    c.strokeStyle='#e3a05c';c.lineWidth=.022
    c.beginPath();c.moveTo(0,.05);c.lineTo(.13,y);c.stroke()
    drop(.13,y,.045,.051,0,'#f8e299')
   }
  }
  c.restore()
 }
 c.fillStyle='#f8eed7';c.fillRect(0,0,1024,1024)
 mist(311,520,430,'#7d836d84');mist(290,800,362,'#344e50ab')
 mist(837,230,307,'#d2845727')
 // A single red sun held in reserve opposite a brush-loaded trunk.
 drop(747,392,92,92,0,'#c0321b');mist(736,344,99,'#e96a38c0')
 for(let i=0;i<38;i++)drop(747+rand()*187-92,428+rand()*63,rand()*88+10,rand()*4,.014,'#fbf4e352')
 for(const bird of [[635,427,.91,-.24],[717,389,1.28,.25],[789,334,.78,-.49],[820,317,.46,-.19]])goose(...bird)
 branch([[122,744,41],[228,518,31],[336,412,19],[353,330,15],[586,241,7],[685,161,1]],'#696e6473')
 branch([[495,263,9],[491,182,5],[549,117,1]],'#696e6473')
 branch([[69,820,91],[171,646,65],[175,536,51],[287,437,38],[300,351,26],[367,286,18],[435,274,14],[517,205,7],[664,179,.6]])
 branch([[170,641,34],[240,587,24],[266,537,21],[376,512,15],[413,452,9],[452,425,.8]])
 branch([[340,522,11],[419,553,8],[533,531,5],[644,577,.5]])
 branch([[410,554,7],[512,631,4],[561,634,.5]])
 branch([[301,345,18],[250,278,13],[247,211,8],[302,132,.7]])
 branch([[305,344,10],[327,199,6],[313,174,.6]])
 branch([[384,280,9],[421,209,5],[420,155,3],[479,91,.6]])
 branch([[438,271,12],[520,283,9],[587,224,6],[650,229,4],[722,197,1]])
 branch([[528,283,7],[575,336,5],[652,334,.6]])
 branch([[585,225,5],[573,176,4],[616,123,.5]])
 branch([[151,619,22],[125,517,11],[79,475,5],[60,382,.3]])
 branch([[908,849,19],[893,748,13],[834,661,11],[837,592,5],[797,543,.7]])
 branch([[841,675,8],[777,690,6],[745,670,4],[672,686,.8]])
 branch([[905,773,9],[939,685,6],[934,625,.6]])
 for(let i=0;i<256;i++){
  const x=rand()*836+93,y=rand()*802+106
  if(x+y>985&&x<770)continue
  const r=pow(rand(),6)*6+.54
  drop(x,y,r*.8,r,rand()*PI,rand()>.3?'#25373284':'#ab1c1591')
 }
 for(const [x,y,r] of [[224,515,22],[305,508,28],[371,502,21],[414,456,26],[518,539,16],[543,620,24],[192,391,19],[259,405,42],[321,346,33],[255,237,24],[324,204,18],[426,219,34],[386,316,29],[479,263,23],[578,209,19],[607,158,15],[560,302,24],[671,216,13],[859,686,25],[899,751,27],[846,591,21],[742,680,17]]){
   for(let i=0;i<8;i++){
    const a=rand()*tau,l=r*(1.4+rand()*1.8)
    blossom(x+cos(a)*l,y+sin(a)*l,r*(.13+rand()*.48))
   }
   blossom(x,y,r)
 }
 // The shoulder hides most of the crown in chase view. Let a heavy new
 // bough cross the centre of the rear gore so the print reads from below.
 const skirtSeed=seed
 mist(409,763,207,'#fff8dcab')
 branch([[155,648,36],[267,686,29],[354,758,22],[469,741,17],[553,766,13],[638,720,8],[757,728,.5]])
 branch([[348,756,18],[395,811,11],[467,819,8],[533,885,1]])
 branch([[473,742,13],[534,691,9],[587,689,7],[681,618,.7]])
 branch([[551,767,9],[619,799,5],[722,793,1]])
 branch([[241,676,17],[307,683,13],[354,634,8],[410,612,.5]])
 branch([[610,733,7],[719,666,1]])
 for(const [x,y,r] of [[287,659,35],[343,740,20],[397,787,43],[426,746,24],[306,789,18],
    [482,827,22],[472,716,22],[562,694,41],[578,731,18],[598,794,32],[665,651,16],[673,725,23]]){
  for(let i=0;i<6;i++){
   const a=rand()*tau,l=r*(1.12+rand()*1.12)
   blossom(x+cos(a)*l,y+sin(a)*l,r*(.16+rand()*.41))
  }
  blossom(x,y,r)
 }
 for(let i=0;i<43;i++){
  const x=236+rand()*546,y=684+rand()*211
  drop(x,y,rand()*2+1,rand()*6+1,rand()*PI,rand()>.4?'#af201675':'#20292492')
 }
 // Keep the skirt painting independent of changes to the blossom count.
 seed=skirtSeed
 // Continuous skirt panorama. The ink line breaks into textured ridges;
 // successive layers dissolve into mist before the next takes over.
 c=scroll
 c.fillStyle='#f6eedb';c.fillRect(0,0,2048,512)
 for(const x of [289,1463]){
  drop(x,212,51,51,0,'#be3926')
  goose(x-60,213,.57,-.34);goose(x-26,201,.48,.14);goose(x+3,188,.33,-.15)
 }
 function ridge(id,y,h,shade,fade){
  const k=rand()*51
  const height=t=>y-h*(.58*cos(t*(5+id)+k)+.23*cos(t*16+13*k)+.13*cos(t*37+k)+.06*cos(t*84+k)+.038*cos(t*134+4*k))+(rand()-.5)*8
  const ys=[]
  c.beginPath();c.moveTo(-1,512)
  for(let x=0;x<=2048;x++){ys.push(height(x*tau/2048));c.lineTo(x,ys[x])}
  c.lineTo(2049,512);c.closePath()
  const g=c.createLinearGradient(0,y-h*.45,0,y+h*1.11)
  g.addColorStop(0,shade);g.addColorStop(1,fade)
  c.fillStyle=g;c.fill()
  for(let i=0;i<920;i++){
   const x=Math.floor(rand()*2048),hh=rand()*h*.47
   drop(x+hh*.22,ys[x]+hh,rand()*3+1,hh,-.26,shade+'34')
   if(id===2&&i%11===0){
    const z=ys[x],d=7+rand()*22
    drop(x,z-d*.3,.83,d,-.065,shade)
    for(let n=0;n<12;n++)drop(x+(rand()-.5)*d*.45,z-d*(1.25-.78*rand()),rand()*d*.24,2+rand()*2,-.1,shade)
   }
  }
 }
 ridge(0,234,95,'#94a69d','#f2e7cf')
 ridge(1,300,132,'#4a6567','#d5d8c4')
 ridge(2,364,92,'#1b3137','#465859')
 ridge(3,430,114,'#111f25','#11181f')
 drawBrocade(c)
 return {grain:grain,parasol:pigment(canopy),bell:pigment(scroll,true)}
}
// Only the character's materials opt in. Work in display swatches to keep
// the drawn colours legible, then return to the renderer's linear pipeline.
function dressLight(api,root){
 const use={value:1},flare={value:0},seen=new Set()
 const silk=weaverSilk(api.T)
 // Short transitions around each threshold keep a moving highlight from
 // blinking across a whole row of voxels. No screen-space dithering.
 function ramp(x,start,steps,width=.013){
  const rgb=c=>'vec3('+[16,8,0].map(n=>((c>>n&255)/255).toFixed(4)).join(',')+')'
  return steps.reduce((prev,[at,c])=>
   'mix('+prev+','+rgb(c)+',smoothstep('+(at-width).toFixed(4)+','+(at+width).toFixed(4)+','+x+'))',rgb(start))
 }
 // Blue-black lacquer in the lights and a nearly neutral core. Coverage
 // is identical to the original mesh, including the thin outermost wisps.
 const raven=ramp('tone',0x060913,[[.316,0x0b0c10],[.478,0x101115],[.61,0x15151b],
   [.717,0x181b21],[.799,0x20252c],[.881,0x303942],[.959,0x485765],[1.046,0x78878e]],.041)
 const velvet=ramp('lum',0x10151a,[[.103,0x161e24],[.149,0x202e33],[.202,0x2b4145],
   [.263,0x43595b],[.339,0x5c7472],[.452,0x92a4a0],[.641,0xc4c8b9],[.777,0xe1dfcc],[.911,0xfff5dd]],.026)
 const ruby=ramp('red',0x391e24,[[.33,0x581c22],[.49,0x821a18],[.635,0xa72015],
   [.77,0xc6311c],[.913,0xe04824],[1.025,0xf57247]],.031)
 const iris=ramp('gem',0x1d1518,[[.23,0x471713],[.39,0x810f14],[.60,0xc51b12],
   [.78,0xef311d],[.967,0xff6742]],.018)
 const category=(m,n)=>{
   if(m.name==='Silver')return 'silver'
   if(m.name==='Cordovan')return 'boot'
   if(m.name==='Garnet brocade & lace')return 'bell'
   if(m.name==='Parasol taffeta')return 'parasol'
   if(n.startsWith('Jet silk'))return 'hairTie'
   if(m.name==='Silk')return 'silk'
   if(m===api.mats?.skin)return 'skin'
   if(n.startsWith('Garnet'))return 'eye'
   if(/^(Onyx|Umber)/.test(n))return 'ink'
   if(/^(Ivory|Rose)/.test(n))return 'face'
   if(/^(Honey gold|Gilt|Champagne)/.test(n))return 'gold'
   return 'wool'
 }
 root.traverse(o=>{
   const m=o.material
   if(!o.isMesh||!m||seen.has(m))return
   if(m.isMeshBasicMaterial&&!m.transparent){
     seen.add(m)
     const old=m.onBeforeCompile,key=m.customProgramCacheKey()
     m.customProgramCacheKey=()=>key+'/weaver/mask'
     m.onBeforeCompile=(s,r)=>{
       old.call(m,s,r)
       s.uniforms.uDressInk=use
       s.fragmentShader='uniform float uDressInk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
        '#include <opaque_fragment>\n gl_FragColor.a=1.0-uDressInk;')
     }
     return
   }
   if(!m.isMeshStandardMaterial)return
   seen.add(m)
   const kind=category(m,o.name)
   const old=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'/weaver/xuan/'+kind
   m.onBeforeCompile=(s,r)=>{
     old.call(m,s,r)
     s.uniforms.uDressInk=use;s.uniforms.uDressFlash=flare
     if(kind==='gold')s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       if(uDressInk<.5){
         float gloss=dot(diffuseColor.rgb,vec3(.2,.72,.08));
         diffuseColor.rgb=vec3(.004,.005,.008)+vec3(.036,.052,.073)*gloss*gloss;
       }`)
     const pattern=kind==='parasol'||kind==='bell'
     s.uniforms.uSilkGrain={value:silk.grain}
     if(pattern)s.uniforms.uSilkArt={value:silk[kind]}
     const vertex=kind==='bell'?
      'vec3(transformed.x, 12.+.35*max(0.,transformed.y+44.),transformed.z)':
      kind==='parasol'?
      '(normal.y<0.?-1.:1.)*vec3(transformed.x, 78.,transformed.z)':
      kind==='gold'?'vec3(position.x,position.y-15.,position.z-1.)':
      'objectNormal'
     // The fringe and long tails share their material. On the tails read
     // the skinned normal instead of lighting them as part of the skull.
     const varyings='varying vec3 vDressPlane;\nvarying vec4 vDressLock;\n'
     s.vertexShader=varyings+s.vertexShader.replace('#include <project_vertex>',`
       // Rest centimetres, before skinning or morphing. Unfold a single
       // continuous panorama across the two mirrored halves of the dress.
       vDressLock=vec4(position,normal.y);
       ${kind==='bell'?'vDressLock.x*=sign(determinant(mat3(modelMatrix)));':''}
       #ifdef USE_SKINNING
        vDressPlane=normalMatrix*objectNormal;
       #else
        vDressPlane=normalMatrix*(${vertex}+vec3(.0001));
       #endif
       ${kind==='gold'?`
       #ifdef USE_SKINNING
        vDressLock=vec4(position,1.);
       #else
        vDressLock=vec4(position,0.);
       #endif`:''}
       #include <project_vertex>`)
     const macro={bell:.94,parasol:.94,gold:.86}[kind]??.74
     const glint={silver:.28,boot:.084,silk:.026,parasol:.008,bell:.012,gold:.02,eye:.091}[kind]??0
     const pigment=kind==='gold'?`
        // Preserve the sculpted strands, not their original amber pigment.
        float hair=dot(dye,vec3(.155,.695,.15));
        // The broad satin shine follows the sculpted head in model space.
        // Reduce high-frequency bevel darkening as hair gathers at the nape.
        float tone=hair+.052*shade+rim*.038+wash*.35;
        if(vDressLock.w<.5){
          float x=vDressLock.x;
          float h=vDressLock.y-.032*x*x;
          float rear=smoothstep(-4.,5.,vDressLock.z);
          float lay=.52+.32*smoothstep(4.,20.,h);
          tone+=.56*rear*(lay-hair);
          float strand=floor(abs(x)*.87);
          float ribbon=abs(h-17.6-.49*sin(strand*2.34));
          tone+=.099*(1.-smoothstep(.58,1.55,ribbon))*smoothstep(.55,.71,hair);
        }else{
          float lengthwise=-vDressLock.y;
          tone+=.16*(.76-hair)-.104*smoothstep(75.,143.,lengthwise);
          float stripe=abs(lengthwise-24.+.14*vDressLock.x+.23*vDressLock.z);
          tone+=.091*(1.-smoothstep(.56,5.2,stripe));
        }
        vec3 paint=${raven}+vec3(.052,.086,.103)*rim;
        paint+=vec3(.0018,.003,.0047)*uDressFlash;`:
      kind==='hairTie'?`
        vec3 t=vDressLock.xyz;
        float edge=abs(t.x)-.483*t.y;
        float red=.57+.22*shade+.69*(dye.b-.16);
        vec3 paint=mix(vec3(.092,.082,.103),${ruby},smoothstep(.03,.19,dye.b-.068));
        float wire=abs(edge+.47+.33*sin(.41*t.y));
        paint=mix(paint,vec3(.918,.724,.398),1.-smoothstep(.23,.49,wire));
        paint=mix(paint,vec3(.985,.753,.352),1.-smoothstep(.33,.6,abs(t.y-3.15)));
        if(t.y<1.68)paint=mix(vec3(.49,.10,.046),vec3(.92,.21,.103),.35+.61*dye.b+.3*shade);`:
      kind==='face'||kind==='skin'?`
        // Keep sculpted lips and blush. Large cool shadows belong under
        // the jaw, not on every bevel that makes up a cheek.
        float soft=1.-smoothstep(-.52,-.39,key);
        vec3 warmth=vec3(.055,.132,.093)*soft;
        vec3 paint=dye*vec3(1.,.995,.95)-warmth+wash*.082;
        paint=floor(max(paint,vec3(0.))*56.+.5)/56.;
        paint*=1.-.105*(1.-smoothstep(.05,.25,abs(dot(N,V))));
        paint=min(paint,vec3(1.,.947,.888));
        ${kind==='skin'?`float red=dye.r+.084*shade;
        paint=mix(paint,${ruby},smoothstep(.30,.41,dye.r-dye.g));
        paint=mix(paint,dye,smoothstep(.16,.25,dye.g-dye.b));`:''}`:
      kind==='eye'?`
        // The authored facets also contain the sclera and catchlights.
        // Only the garnet facets are remapped to the red ramp.
        float gem=dye.r+.058*uDressFlash;
        float redArea=smoothstep(.105,.215,dye.r-max(dye.g,dye.b));
        vec3 paint=mix(dye,mix(${iris},dye,.18),redArea);`:
      kind==='ink'?`
        vec3 paint=mix(dye*vec3(.96,.98,.91),vec3(.113,.09,.102),smoothstep(.12,.33,dye.r-dye.b)*.88);`:`
        float lum=dot(dye,vec3(.30,.52,.18));
        float red=dye.r+.112*shade+.046*rim+wash*.43;
        float redArea=smoothstep(.103,.212,dye.r-max(dye.g,dye.b));
        float fold=smoothstep(.075,.235,lum);
        lum+=shade*(.02+fold*.075)+rim*fold*.056+wash*.39;
        vec3 paint=mix(${velvet},${ruby},redArea);
        paint=mix(paint,dye,.036);
        paint+=rim*vec3(.058,.068,.058)*(.53+.47*fold);
        paint+=redArea*smoothstep(.14,.45,dye.g)*vec3(.062,.122,.085);
        ${kind==='silk'||kind==='wool'?`
          // Keep jade and gilt distinct from the vermilion binding.
          float couched=smoothstep(.111,.184,dye.g-dye.b);
          float brocade=smoothstep(.039,.103,min(dye.g,dye.b)-dye.r);
          paint=mix(paint,dye*(.953+.143*shade)+.084*rim+wash*.37,max(couched,brocade));
          paint+=couched*vec3(.098,.098,.051)*max(0.,dot(N,V));`:''}
        ${kind==='parasol'?`
          vec2 flatPanel=vDressLock.xz;
          float angle=atan(flatPanel.x,flatPanel.y+.0001);
          float radius=length(flatPanel);
          float flute=abs(cos(angle*4.));
          float f=radius/(96.-7.7*flute);
          // Front, back and edge use the same rest-space drawing.
          vec3 paperArt=texture2D(uSilkArt,flatPanel/192.+.5+.0015*bleed).rgb;
          float rib=radius*flute*.25;
          float width=max(.18,fwidth(rib)*.55);
          float spoke=1.-smoothstep(.22-width,.22+width,rib);
          float binding=1.-smoothstep(.34-width,.34+width,rib);
          vec3 umber=vec3(.091,.128,.136),rouge=vec3(.695,.13,.072);
          float face=smoothstep(-.3,.3,vDressLock.w);
          vec3 silkTint=mix(vec3(.76,.479,.309),vec3(.968,.944,.899),face);
          vec3 slip=paperArt*silkTint*(.937+.049*flute+.059*shade);
          slip=mix(slip,vec3(.788,.691,.457),.74*binding);
          slip=mix(slip,umber,.70*spoke);
          slip=mix(slip,rouge,smoothstep(.884,.895,f));
          slip=mix(slip,umber,smoothstep(.943,.951,f));
          slip=mix(slip,vec3(.921,.706,.4),smoothstep(.916,.924,f)*(1.-smoothstep(.928,.937,f)));
          slip=mix(slip,umber,1.-smoothstep(.067,.073,f));
          // Preserve the narrow metal struts of the folding frame.
          float surfaceHeight=123.5-(.346*f+.654*f*f)*(49.45-8.75*flute);
          paint=mix(paint,slip,smoothstep(-3.6,-1.8,vDressLock.y-surfaceHeight));
        `:kind==='bell'?`
          vec3 p=vDressLock.xyz;
          float polar=atan(p.x,p.z/.787+.0001);
          // The two halves join on the front seam. Wrap *gradients* too,
          // or the atan jump there will force a stripe of the final mip.
          float u=polar/6.2831853+.125;
          float v=-p.y/(76.26-10.58*pow(abs(sin(polar)),4.45));
          vec2 st=vec2(u,v)+.002*bleed;
          vec2 dx=dFdx(st),dy=dFdy(st);
          dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
          vec3 landscape=textureGrad(uSilkArt,st,dx,dy).rgb;
          float density=dot(dye,vec3(.26,.61,.13));
          float lace=smoothstep(.46,.64,density);
          float contour=(1.-redArea)*(1.-smoothstep(.111,.15,density));
          float gather=.98+.064*cos(12.*polar)+.047*shade;
          // A white paper reserve behind the peaks. Keep the old woven
          // binding, but reduce the expanse of scarlet on the long gores.
          float rubyHem=redArea*(1.-smoothstep(.565,.727,dye.r));
          float cut=smoothstep(.05,.19,v+.13*wash+.023*cos(8.*polar));
          float mask=cut*(1.-smoothstep(.88,.927,v))*(1.-.40*lace)*(1.-.36*contour);
          // Continue the print over the old enamel patches on the lapel.
          float lapel=(1.-smoothstep(.174,.215,abs(abs(polar)-2.414)))
                     *(1.-smoothstep(10.2,12.6,abs(-p.y-53.15)));
          mask=mix(mask,1.,lapel);
          vec3 pigmentArt=landscape*gather+rim*.04;
          pigmentArt=mix(pigmentArt,paint,rubyHem*.64*(1.-lapel));
          paint=mix(paint,pigmentArt,.99*mask);
          float sash=smoothstep(.001,.03,v)*(1.-smoothstep(.074,.123,v));
          paint=mix(paint,vec3(.22,.044,.046)+vec3(.42,.108,.057)*smoothstep(.27,.97,cos(16.*polar)),sash);
          paint=mix(paint,vec3(.90,.71,.415),1.-smoothstep(.008,.014,abs(v-.076)));
          float band=(1.-smoothstep(.012,.023,abs(v-.917)));
          paint=mix(paint,vec3(.63,.093,.064),.93*band);
          vec3 silkEdge=mix(vec3(.047,.112,.14),vec3(.147,.283,.277),.5+.5*cos(polar*64.));
          paint=mix(paint,silkEdge,smoothstep(.921,.931,v));
          float gilt=1.-smoothstep(.005,.010,abs(v-.978+.007*cos(64.*polar)));
          paint=mix(paint,vec3(.95,.786,.515),gilt);
          paint=mix(paint,vec3(.949,.853,.667),1.-smoothstep(.004,.009,abs(v-.907)));
        `:''}`
     s.fragmentShader=varyings+'uniform float uDressInk, uDressFlash;\nuniform sampler2D uSilkGrain;\n'+
      (pattern?'uniform sampler2D uSilkArt;\n':'')+s.fragmentShader.replace('#include <opaque_fragment>',`
       if(uDressInk>.5){
        vec3 V=isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        vec3 N=normalize(mix(normal,normalize(vDressPlane+vec3(.0001)),${macro.toFixed(2)})+vec3(.0001));
        vec3 lightDir=normalize(vec3(-.46,.74,.47));
        #if NUM_DIR_LIGHTS > 0
          lightDir=normalize(directionalLights[0].direction);
        #endif
        vec3 pigment=diffuseColor.rgb;
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
          pigment=vColor.rgb;
        #endif
        vec3 dye=sRGBTransferOETF(vec4(clamp(pigment,0.,1.),1.)).rgb;
        float exposure=dot(totalDiffuse,vec3(.299,.587,.114))/(dot(diffuseColor.rgb,vec3(.299,.587,.114))+.001);
        float key=dot(N,lightDir)+.16*clamp(exposure-.75,-.6,1.);
        float shade=-.63+.69*smoothstep(-.32,-.22,key)+.70*smoothstep(.29,.38,key)+.28*smoothstep(.78,.83,key);
        float rim=(1.-smoothstep(.10,.29,abs(dot(N,V))))*smoothstep(-.36,.26,N.y-.31*N.x);
        // Ink_Voxel_Horse/Anatomy/paper.glsl, sampled on the moving
        // paper instead of a full-screen horse matte. Four wetness bands.
        vec2 q=(vDressLock.xy+vDressLock.z*vec2(.48,.86))*(3.3/128.);
        vec4 fibre=texture2D(uSilkGrain,q*.83)-.5;
        vec4 fleck=texture2D(uSilkGrain,q*1.68)-.5;
        vec4 spread=texture2D(uSilkGrain,q*.28+.00172*fleck.yx)-.5;
        vec4 cloud=texture2D(uSilkGrain,q*.075+.00273*spread.xy)-.5;
        vec2 bleed=.63*spread.xy+.26*fleck.wz+.48*cloud.xz+.32*fibre.wz;
        float wash=.054*fibre.z+.058*fleck.x+.047*spread.z+.051*cloud.w;
        ${pigment}
        ${['face','eye','skin','ink'].includes(kind)?'':`
        float k=clamp(1.-dot(paint,vec3(.28,.56,.16)),0.,1.);
        float mid=4.*k*(1.-k);
        float wave=dot(spread.zx,vec2(.6,.4))+.7*cloud.w+.36*fleck.y;
        k=clamp(k+mid*wash-.19*k*max(0.,wave+.26*fibre.w-.49),0.,1.);
        vec3 soot=mix(vec3(.22,.193,.162),vec3(.078,.075,.088),smoothstep(0.,.92,k));
        vec3 xuan=vec3(.962,.927,.863)+vec3(.81,.93,1.15)*(.026*fibre.z+.014*fleck.z+.009*spread.z+.017*cloud.y);
        float inkLoad=1.-pow(max(0.,1.-k),1.04);
        vec3 glaze=mix(xuan,soot,inkLoad);
        paint=mix(paint,glaze,${kind==='gold'?'.041':'.236'}*(1.-smoothstep(.19,.34,paint.r-paint.g)));
        paint-=.51*mid*wash;`}
        vec3 cell=sRGBTransferEOTF(vec4(clamp(paint,0.,1.),1.)).rgb;
        vec3 shine=min(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.27));
        vec3 directTint=reflectedLight.directDiffuse;
        vec3 sceneTint=clamp(directTint-dot(directTint,vec3(.333)),vec3(-.013),vec3(.11));
        // Keep coloured flashes at the edge; retain the existing damage
        // signal and silver highlights without bleaching the local palette.
        vec3 spell=vec3(.138,.073,.027)*uDressFlash*rim;
        outgoingLight=cell+shine*${glint.toFixed(3)}+totalEmissiveRadiance;
        ${['ink','eye','face','gold'].includes(kind)?'':'outgoingLight+=spell+sceneTint*.16;'}
       }
       #include <opaque_fragment>
       gl_FragColor.a=1.0-uDressInk;`)
   }
 })
 return {get enabled(){return use.value===1},set enabled(value){use.value=value?1:0},
   charge(value){flare.value=Math.min(1,Math.max(0,value))}}
}
