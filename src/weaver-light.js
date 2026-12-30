// Only the character's materials opt in. Work in display swatches to keep
// the drawn colours legible, then return to the renderer's linear pipeline.
function dressLight(api,root){
 const use={value:1},flare={value:0},seen=new Set()
 // Short transitions around each threshold keep a moving highlight from
 // blinking across a whole row of voxels. No screen-space dithering.
 function ramp(x,start,steps,width=.013){
  const rgb=c=>'vec3('+[16,8,0].map(n=>((c>>n&255)/255).toFixed(4)).join(',')+')'
  return steps.reduce((prev,[at,c])=>
   'mix('+prev+','+rgb(c)+',smoothstep('+(at-width).toFixed(4)+','+(at+width).toFixed(4)+','+x+'))',rgb(start))
 }
 const blonde=ramp('tone',0x733331,[[.316,0xa85235],[.478,0xc9733f],[.61,0xe59a4b],
   [.717,0xf6b959],[.799,0xffd680],[.881,0xffe7a3],[.959,0xfff4c9]],.019)
 const velvet=ramp('lum',0x131022,[[.103,0x211c34],[.149,0x302a47],[.202,0x423959],
   [.263,0x574b70],[.339,0x756589],[.452,0x988aaa],[.641,0xbcb1d0],[.777,0xded8ed],[.911,0xfff4f0]],.011)
 const ruby=ramp('red',0x480f2a,[[.33,0x70132d],[.49,0x921432],[.635,0xb41134],
   [.77,0xd91b3e],[.913,0xf83550],[1.025,0xff6b70]],.016)
 const iris=ramp('gem',0x22091f,[[.23,0x4b0922],[.39,0x8e0724],[.60,0xcd0c2a],
   [.78,0xf91e38],[.967,0xff5256]],.018)
 const category=(m,n)=>{
   if(m.name==='Silver')return 'silver'
   if(m.name==='Cordovan')return 'boot'
   if(m.name==='Garnet brocade & lace')return 'bell'
   if(m.name==='Parasol taffeta')return 'parasol'
   if(m.name==='Silk'||n.startsWith('Jet silk'))return 'silk'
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
   m.customProgramCacheKey=()=>key+'/weaver/cel2/'+kind
   m.onBeforeCompile=(s,r)=>{
     old.call(m,s,r)
     s.uniforms.uDressInk=use;s.uniforms.uDressFlash=flare
     const vertex=kind==='bell'?
      'vec3(transformed.x, 12.+.35*max(0.,transformed.y+44.),transformed.z)':
      kind==='parasol'?
      '(normal.y<0.?-1.:1.)*vec3(transformed.x, 78.,transformed.z)':
      kind==='gold'?'vec3(position.x,position.y-15.,position.z-1.)':
      'objectNormal'
     // The fringe and long tails share their material. On the tails read
     // the skinned normal instead of lighting them as part of the skull.
     const varyings='varying vec3 vDressPlane;\n'+(kind==='gold'?'varying vec4 vDressLock;\n':'')
     s.vertexShader=varyings+s.vertexShader.replace('#include <project_vertex>',`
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
     const glint={silver:.48,boot:.19,silk:.068,parasol:.05,bell:.035,gold:.024,eye:.08}[kind]??0
     const pigment=kind==='gold'?`
        // A honey shadow, a warm midtone and a pale, broken silk highlight.
        float hair=dot(dye,vec3(.155,.695,.15));
        // The broad satin shine follows the sculpted head in model space.
        // Reduce high-frequency bevel darkening as hair gathers at the nape.
        float tone=hair+.052*shade+rim*.038;
        if(vDressLock.w<.5){
          float x=vDressLock.x;
          float h=vDressLock.y-.032*x*x;
          float rear=smoothstep(-4.,5.,vDressLock.z);
          float lay=.52+.32*smoothstep(4.,20.,h);
          tone+=.56*rear*(lay-hair);
          float strand=floor(abs(x)*.87);
          float ribbon=abs(h-17.6-.49*sin(strand*2.34));
          tone+=.092*(1.-smoothstep(.81,1.12,ribbon))*smoothstep(.55,.71,hair);
        }else{
          tone+=.28*(.84-hair);
        }
        vec3 paint=mix(${blonde},dye,.076);`:
      kind==='face'||kind==='skin'?`
        // Keep sculpted lips and blush. Large cool shadows belong under
        // the jaw, not on every bevel that makes up a cheek.
        float soft=1.-smoothstep(-.52,-.39,key);
        vec3 warmth=vec3(.055,.132,.093)*soft;
        vec3 paint=dye*vec3(1.,.988,.968)-warmth;
        paint=floor(max(paint,vec3(0.))*39.+.5)/39.;
        paint*=1.-.105*(1.-smoothstep(.05,.25,abs(dot(N,V))));
        paint=min(paint,vec3(1.,.936,.913));`:
      kind==='eye'?`
        // The authored facets also contain the sclera and catchlights.
        // Only the garnet facets are remapped to the red ramp.
        float gem=dye.r+.058*uDressFlash;
        float redArea=smoothstep(.105,.215,dye.r-max(dye.g,dye.b));
        vec3 paint=mix(dye,mix(${iris},dye,.18),redArea);`:
      kind==='ink'?`
        vec3 paint=dye*vec3(.98,.90,1.02);`:`
        float lum=dot(dye,vec3(.30,.52,.18));
        float red=dye.r+.128*shade+.055*rim;
        float redArea=smoothstep(.103,.212,dye.r-max(dye.g,dye.b));
        float fold=smoothstep(.075,.235,lum);
        lum+=shade*(.024+fold*.086)+rim*fold*.065;
        vec3 paint=mix(${velvet},${ruby},redArea);
        paint=mix(paint,dye,.085);
        paint+=rim*vec3(.063,.055,.086)*(.53+.47*fold);
        paint+=redArea*smoothstep(.14,.45,dye.g)*vec3(.062,.159,.139);`
     s.fragmentShader=varyings+'uniform float uDressInk, uDressFlash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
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
        ${pigment}
        vec3 cell=sRGBTransferEOTF(vec4(clamp(paint,0.,1.),1.)).rgb;
        vec3 shine=min(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.27));
        vec3 directTint=reflectedLight.directDiffuse;
        vec3 sceneTint=clamp(directTint-dot(directTint,vec3(.333)),vec3(-.013),vec3(.11));
        // Keep coloured flashes at the edge; retain the existing damage
        // signal and silver highlights without bleaching the local palette.
        vec3 spell=vec3(.076,.048,.158)*uDressFlash*rim;
        outgoingLight=cell+shine*${glint.toFixed(3)}+totalEmissiveRadiance;
        ${['ink','eye','face'].includes(kind)?'':'outgoingLight+=spell+sceneTint*.26;'}
       }
       #include <opaque_fragment>
       gl_FragColor.a=1.0-uDressInk;`)
   }
 })
 return {get enabled(){return use.value===1},set enabled(value){use.value=value?1:0},
   charge(value){flare.value=Math.min(1,Math.max(0,value))}}
}
