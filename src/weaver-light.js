// The atelier is the only owner of these materials. Retain the standard
// light pass (including shadow maps, GGX and the street environment), then
// group its diffuse values into painted bands on the large forms of the rig.
function dressLight(api,root){
 const use={value:1},flare={value:0},seen=new Set()
 const category=(m,n)=>{
   if(m.name==='Silver')return 'silver'
   if(m.name==='Cordovan')return 'boot'
   if(m.name==='Garnet brocade & lace')return 'bell'
   if(m.name==='Parasol taffeta')return 'parasol'
   if(m.name==='Silk'||n.startsWith('Jet silk'))return 'silk'
   if(m===api.mats?.skin)return 'skin'
   if(/^(Garnet|Onyx|Umber)/.test(n))return 'eye'
   if(/^(Ivory|Rose)/.test(n))return 'face'
   if(/^(Honey gold|Gilt|Champagne)/.test(n))return 'gold'
   return 'wool'
 }
 root.traverse(o=>{
   const m=o.material
   if(!o.isMesh||!m?.isMeshStandardMaterial||seen.has(m))return
   seen.add(m)
   const kind=category(m,o.name)
   const old=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'/weaver/v1/'+kind
   m.onBeforeCompile=(s,r)=>{
     old.call(m,s,r)
     s.uniforms.uDressInk=use;s.uniforms.uDressFlash=flare
     const vertex=kind==='bell'?
      'vec3(transformed.x, 12.+.35*max(0.,transformed.y+44.),transformed.z)':
      kind==='parasol'?
      '(normal.y<0.?-1.:1.)*vec3(transformed.x, 78.,transformed.z)':
      kind==='gold'?'vec3(position.x,position.y-15.,position.z-1.)':
      'normal'
     // Use the macro normals for the light boundary; V-shaped pleats and
     // the original voxel bevels still receive the real local light.
     s.vertexShader='varying vec3 vDressPlane;\n'+s.vertexShader.replace('#include <project_vertex>',`
       vDressPlane=normalMatrix*(${vertex}+vec3(.0001));
       #include <project_vertex>`)
     const factor={silver:0,boot:.34,silk:.61,wool:.85,parasol:.80,bell:.84,gold:.46,skin:.57,face:.13,eye:.04}[kind]
     const macro={bell:.84,parasol:.77,gold:.36}[kind]??.33
     const glint={silver:1.16,boot:.87,silk:.73,wool:.25,parasol:.55,bell:.46,gold:.42,skin:.27,face:.09,eye:.58}[kind]
     const border={silver:.7,boot:.6,silk:.81,wool:.55,parasol:.72,bell:.63,gold:.84,skin:.17,face:0,eye:0}[kind]
     s.fragmentShader='varying vec3 vDressPlane; uniform float uDressInk, uDressFlash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       {
        vec3 V=isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        vec3 N=normalize(mix(normal,normalize(vDressPlane),${macro.toFixed(2)})+vec3(.0001));
        vec3 lightDir=normalize(vec3(-.46,.74,.47));
        #if NUM_DIR_LIGHTS > 0
          lightDir=normalize(directionalLights[0].direction);
        #endif
        float facing=dot(N,lightDir);
        float low=smoothstep(-.27,-.16,facing);
        float high=smoothstep(.32,.38,facing);
        vec3 base=diffuseColor.rgb;
        vec3 reflectance=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        vec3 hue=mix(vec3(.50,.45,.63),vec3(.82,.78,.92),low);
        hue=mix(hue,vec3(1.22,1.13,1.06),high);
        float exposure=dot(totalDiffuse,vec3(.299,.587,.114))/(dot(base,vec3(.299,.587,.114))+.003);
        vec3 paint=base*hue*clamp(.88+exposure*.17,.75,1.26);
        vec3 bodyLight=mix(outgoingLight,paint+totalEmissiveRadiance,${factor.toFixed(2)});
        bodyLight+=reflectance*${(factor*glint).toFixed(3)};
        // Rim light stays in the original colour family. Suppress it on
        // the small facets of the nose, lashes and sclera.
        float rim=(1.-smoothstep(.12,.40,abs(dot(N,V))))*smoothstep(-.20,.74,N.y-.38*N.x);
        vec3 hueRim=mix(vec3(.64,.62,.94),vec3(1.,.63,.29),smoothstep(.05,.31,base.r-base.b));
        vec3 edge=mix(hueRim,vec3(.66,.48,1.),.81*uDressFlash);
        bodyLight+=edge*(.046+.12*uDressFlash)*rim*${border.toFixed(2)};
        ${kind==='silk'||kind==='bell'||kind==='gold'?`
        float silkLine=dot(N,normalize(vec3(.24,.63,.64)));
        float sheen=smoothstep(.73,.78,silkLine)*(1.-smoothstep(.81,.91,silkLine));
        bodyLight+=sheen*(base*.105+vec3(.011,.008,.014));`:''}
        ${kind==='silver'?'bodyLight+=reflectance*.27;':''}
        ${kind==='eye'?'bodyLight+=vec3(.19,.017,.006)*smoothstep(.29,.9,base.r)*max(0.,1.-base.g*6.)*(.25+uDressFlash);':''}
        outgoingLight=mix(outgoingLight,bodyLight,uDressInk);
       }
       #include <opaque_fragment>`)
   }
 })
 return {get enabled(){return use.value===1},set enabled(value){use.value=value?1:0},
   charge(value){flare.value=Math.min(1,Math.max(0,value))}}
}
