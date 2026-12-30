// Bake local contact shadows into the vertex colours once. The temporary
// grid is made entirely from the solid blocks. It is never sent to WebGL.
function relief(){
 const side=176,plane=side*side,volume=new Uint8Array(side*plane)
 const {round,min,max}=Math
 function add(x,X,y,Y,b,B,z,Z,t){
   const top=round((y+Y)*.1),end=round((b+B)*.1)
   for(let u=round(x/5);u<round(X/5);u++){
     const front=z+((u+.5)*5-x)*(Z-z)/(X-x)
     const lo=round(front/5)+80,hi=round((front+t)/5)+80
     for(let v=top;v<end;v++){
       const at=u+88+v*side
       for(let k=lo;k<hi;k++)volume[at+k*plane]=1
     }
   }
 }
 // The upper hemisphere contributes more of the bounce light. Rays
 // shorten towards the horizon so only nearby relief shades a vertex.
 const rays=[]
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const weight=(1-j*.31)/(i*i+j*j+2)**.57,ray=[]
   for(const r of [1.45,2.85,4.56,7.4,11.2]){
     ray.push(round(r*i*.71)+round(r*j*.71)*side-round(r)*plane)
   }
   rays.push({weight,ray})
 }
 const total=rays.reduce((s,r)=>s+r.weight,0)
 function bake(parent){
   const cached=new Float32Array(volume.length)
   const strength=[1,.85,.66,.41,.2]
   const bell=(v,c,s)=>Math.exp(-((v-c)**2)/(s*s)),absX=v=>Math.abs(v-88)
   for(const mesh of parent.children){
     const attr=mesh.geometry?.attributes
     if(!attr||!mesh.name.match(/^(Ivory · voxel|Honey gold|Garnet)/))continue
     const skin=mesh.name.startsWith('Ivory'),hair=mesh.name.startsWith('Honey')
     const p=attr.position.array,c=attr.color.array,n=attr.normal.array
     const f=747/28/5
     for(let k=0;k<p.length;k+=3){
       if(n[k+2]>-.56)continue
       const x=round(-p[k]*f)+88,y=round(812/5-(mesh.position.y+p[k+1])*f)
       const z=round(p[k+2]*f)+80,at=x+y*side+z*plane
       let occ=cached[at]
       if(!occ){
         occ=.0001
         for(const {ray,weight} of rays){
           for(let j=0;j<ray.length;j++){
             if(volume[at+ray[j]]){occ+=weight*strength[j];break}
           }
         }
         occ=cached[at]=occ/total
       }
       const shadow=skin
         ?min(.44,occ*(.075+.49*max(bell(y,99,6),bell(absX(x),42,6)*bell(y,116,14),bell(absX(x),2,2)*bell(y,130,3))))
         :min(.59,occ*(hair?(y>55?.52:.39):.26))
       c[k]*=1-shadow*.65
       c[k+1]*=1-shadow
       c[k+2]*=1-shadow*(hair?1.16:1.12)
     }
   }
 }
 return {add,bake}
}
// Hand-built head, in a 747-unit sculpting grid. One head = 24 cm.
// Local +Y points upwards and -Z is forward. All parts are solid geometry.
// Colours are material swatches. No bitmap, projection or camera dependency.
function carvePortrait(T,parent,glow,light){
 const {abs,min,max,sqrt,exp,ceil}=Math
 const step=28/747

 const bell=x=>exp(-x*x)
 const lerp=(a,b,t)=>a+(b-a)*t
 const tint=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),max(0,min(t,1))).getHex()
 function material(fill,roughness){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness,envMapIntensity:.32})
   if(glow)m.emissive=glow
   // A broad ambient bounce keeps the painted porcelain readable from the street.
   m.customProgramCacheKey=()=> 'ivory_'+fill
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight=mix(outgoingLight,diffuseColor.rgb+totalEmissiveRadiance,${fill});
     #include <opaque_fragment>`)}
   return m
 }
 const ivory=material(.76,.87),iris=material(.69,.49),ink=material(.39,.92)
 // Light grazing the turned facets falls off to a warm penumbra. The
 // effect follows the face normals while the view moves round the rig.
 const ivoryProgram=ivory.onBeforeCompile
 ivory.onBeforeCompile=s=>{
   ivoryProgram(s)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float edgeInk=1.0-smoothstep(0.02,0.44,abs(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition))));
     outgoingLight*=mix(vec3(1.),vec3(0.49,0.31,0.29),edgeInk);
     #include <opaque_fragment>`)
 }
 // Join each independently carved set into one indexed buffer. All front
 // planes have backs, return faces and, on the skin, a shallow chamfer.
 function part(name,m,pivot=0){
  const p=[],rgb=[],idx=[],color=new T.Color(),bottom=new T.Color()
  function quad(a,b,c,d,shade,f=1){
    const n=p.length/3
    const ramp=Array.isArray(shade)
    const lo=Math.min(a[1],b[1],c[1],d[1]),hi=Math.max(a[1],b[1],c[1],d[1])
    if(ramp)bottom.setHex(shade[1])
    else color.setHex(shade).multiplyScalar(f)
    for(const [x,y,z] of [a,b,c,d]){
      if(ramp)color.setHex(shade[0]).lerp(bottom,(y-lo)/max(.01,hi-lo)).multiplyScalar(f)
      p.push(-x*step,(pivot?pivot-y:812-y)*step,z*step)
      rgb.push(color.r,color.g,color.b)
    }
    idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  // A keystone block with independent heights at its ends. Joining
  // several of these gives a brow or an eyelash its upswept contour.
  function stone(x,X,y,Y,b,B,z,Z,t,c,r=0){
   if(X<x){stone(X,x,Y,y,B,b,Z,z,t,c,r);return}
   if(!pivot&&name.startsWith("Ivory"))light.add(x,X,y,Y,b,B,z,Z,t)
   const a=[x,y,z],d=[X,Y,Z],e=[X,B,Z],h=[x,b,z]
   const A=[x,y,z+t],D=[X,Y,Z+t],E=[X,B,Z+t],H=[x,b,z+t]
   r=min(r,(X-x)*.23,(b-y)*.24,(B-Y)*.24)
   if(r>0){
    const tilt=r*(Z-z)/(X-x)
    const u=[x+r,y+r,z+tilt-r*.34],v=[X-r,Y+r,Z-tilt-r*.34],w=[X-r,B-r,Z-tilt-r*.34],s=[x+r,b-r,z+tilt-r*.34]
    quad(u,s,w,v,c)
    const cut=pivot?.455:.891
    quad(a,h,s,u,c,cut);quad(h,e,w,s,c,cut)
    quad(e,d,v,w,c,cut+.04);quad(d,a,u,v,c,pivot?.71:1.08)
   }else quad(a,h,e,d,c)
   quad(a,A,H,h,c,.86);quad(d,e,E,D,c,.85)
   quad(a,d,D,A,c,1.04);quad(h,H,E,e,c,.78)
   quad(A,D,E,H,c,.83)
  }
  function tile(x,X,a,b,z,Z,t,c,r=0){stone(x,X,a,a,b,b,z,Z,t,c,r)}
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,m)
    mesh.name=name;mesh.castShadow=true;mesh.position.y=pivot?(812-pivot)*step:0
    parent.add(mesh);return mesh
  }
  function wedge(a,b,top,end,z,Z,fall,c){
    const start=p.length
    tile(a,b,top,end,z,Z,54,c,.7)
    for(let k=start;k<p.length;k+=3){
      const y=812-p[k+1]/step
      if(p[k+2]/step<z+21)p[k+2]+=step*fall*sat((y-top)/(end-top))
    }
  }
  return {stone,tile,wedge,finish}
 }
 const skin=part('Ivory · voxel portrait',ivory)
 // One ring per course. The turn from cheek to ear is dimensioned in
 // depth separately from the front half-width, including at the chin.
 // bottom, half-width, front, rear, depth of cheek arc
 const rows=[
  [363,228,-215,251],[420,240,-224,255],[453,247,-228,255],
  [480,250,-230,246],[496,251,-231,237],[515,251,-230,227],
  [534,250,-229,215],[552,249,-229,197],[570,247,-229,192],
  [588,239,-232,179,97],[606,231,-237,162,93],[624,219,-240,140,89],
  [642,210,-244,118,88],[662,194,-242,93,88],[688,175,-237,48,87],
  [707,159,-231,12,82],[727,142,-224,-22,75],[735,124,-218,-40,70],
  [748,108,-214,-60,65],[763,89,-212,-78,56],[770,72,-211,-92,49],
  [782,56,-210,-108,42],[795,38,-209,-122,34],[808,20,-208,-141,24],
  [812,17,-207,-150,20]
 ]
 const round=x=>.00169*x*x
 // Cup the orbital rim into the skull. The eye and the block it rests
 // in use the same concave arc, including when seen in exact profile.
 const socket=q=>3.4*bell((abs(q)-112)/68)
 const sat=t=>max(0,min(1,t))
 for(let j=1;j<rows.length;j++){
   const [y,w,z,d,roll]=rows[j],top=rows[j-1][0],v=(y+top)/2
   const depth=q=>roll?z+roll*(abs(q)/w)**(2+.64*sat((v-605)/88)):z+round(q)+socket(q)*sat((v-452)/39)
   // Stop thin slivers at the end of a course from creating separate
   // teeth in profile. The visible edge belongs to the cheek itself.
   const n=max(1,Math.floor((w+8)/18))
   for(let i=-n;i<n;i++){
    const a=i===-n?-w:i*18,b=i===n-1?w:(i+1)*18,x=abs((a+b)/2)
    const rim=x/w
    const shade=.54*bell((v-457)/45)+.11*bell((v-500)/17)*bell((x-104)/66)
      +.23*bell((v-518)/22)*bell(x/20)+.028*rim**4+.095*bell((v-814)/6)
      +.48*bell((x-207+.59*max(v-551,0))/20)*bell((v-540)/89)
      +.053*bell((v-576)/18)*bell((x-152)/42)
      +.34*bell((v-488)/28)*bell(x/78)+.19*bell((v-515)/17)*bell(x/22)
      +.27*bell((x-219+.50*max(v-551,0))/23)*bell((v-555)/80)
      +.13*bell((v-658)/13)*bell(x/18)
    const flush=bell((x-142)/45)*bell((v-594)/23)
    const blush=tint(0xffe9dc,0xff938e,flush*.61)
    const tone=tint(blush,0xa45347,shade)
    const end=min(d,-13+(1-rim**3)*174-v*.026)-sat((v-612)/80)*rim*15
    const far=max(12,end-depth(x))
    const edge=sat((x-(w-20))/20)
    const rimShade=tint(tone,0xc87d67,.12*edge)
    // The edge has a slim warm turn. The deeper contact shadow runs
    // down the side, never as a stack of fins between courses.
    const shadeUnder=roll?.27*bell((v-813)/6)+.11*edge:0
    skin.tile(a,b,top,y,depth(a),depth(b),far,
      [rimShade,tint(rimShade,0xa94f3c,shadeUnder)],.70)
    if(roll&&(a===-w||b===w)){
     const front=depth(w),side=Math.sign(a+b),sideLength=far+.4
     if(v>621){
       const wide=1.7+10*sat((v-622)/40)*sat((777-v)/22)
       // Back the turning cheek with the next course of amber shadow.
       // Terminate at the inside of the jaw, not at the edge of the neck.
       const depthBand=front+.7
       const below=rows[j+1]
       if(below&&v>=645){
         const join=below[2]+below[4]
         const under=tint(0xa85b48,0x7b372f,sat((v-704)/78))
         skin.tile(side*below[1],side*(w+wide),y-.7,y+2.65,join+1,front+4,5,
           [under,tint(under,0x643434,.52)],.51)
       }
       const t=sat((v-697)/80)
       skin.tile(side*(w-10),side*(w+wide),top,y,depthBand,depthBand+4,9,
         [tint(0xb57558,0x915147,t),tint(0xba7957,0x8e4436,t)],1.45)
     }
     const segments=ceil(sideLength/17)
     for(let k=0;k<segments;k++){
       const t=(k+.5)/segments
       const start=front+k*sideLength/segments
       const dark=.34+.58*t**.64+.11*bell((v-768)/72)*sat(6*t)
       const tintSide=tint(0xffdfd1,0x9c5448,dark)
       skin.tile(side*(w-12),side*(w+.5+1.15*bell((t-.17)/.22)),top,y,
         start,start,sideLength/segments,tintSide,.48)
     }
    }
   }
 }
 // Subtle supporting blocks behind the eyebrows taper from the
 // forehead into the fringe, visible specifically in a true profile.
 for(const f of [-1,1]){
   for(const [x,X,y,b] of [[42,75,443,495],[75,113,436,483],[113,154,421,472],[154,193,420,466]]){
     const front=v=>-241+.0023*v*v+socket(v)
     skin.tile(f*x,f*X,y,b,front(x),front(X),45,0xe1ae98,1)
   }
 }
 // The bridge, tip and underside are a small stack of tapered solids.
 // Separate front and rear depths keep the tip connected in profile.
 for(const [top,y,w,z,b,lit,warm] of [
   [591,605,4,-240,-247,0xfff6de,0xf6ccbd],
   [605,621,10,-249,-263,0xfffbef,0xe1ab9a],
   [621,639,15,-273,-281,0xfff4e7,0xe6af9f],
   [639,650,13,-271,-262,0xf8cdbf,0xb5796c],
   [650,660,7,-257,-250,0xc98777,0xb8756a]
 ]){
   // Sculpt across Z by moving the front edge of this row before the
   // faces are joined. The left facet catches the main light.
   skin.wedge(-w,0,top,y,z+8,z,b-z,lit)
   skin.wedge(0,w,top,y,z,z+8,b-z,warm)
 }
 // Ears are nested terraces on the two sides of the skull. Their
 // helix, hollow and tragus have depth in the YZ plane, not on XY.
 for(const f of [-1,1]){
   const rows=[[515,528,-42,-5,269],[528,544,-52,14,280],[544,560,-58,25,285],
     [560,577,-60,28,288],[577,594,-58,23,286],[594,610,-58,18,280],
     [610,625,-58,8,269],[625,642,-54,-14,260]]
   for(let i=0;i<rows.length;i++){
     const [lo,hi,start,end,extent]=rows[i]
     for(let z=start;z<end;z+=14){
       const u=(z-start+6)/(end-start)
       const rim=i===0||i===7||z===start||z+20>=end||i===6&&u>.47||i===1&&u>.72
       const fold=!rim&&((i===1&&u<.65)||(u<.29&&i>2)||(u>.66&&i>3&&i<6))
       const outer=extent+3-(rim?0:fold?8:16)
       let tone=rim?(i===0||z+14>=end?0xffefe4:0xffdbc8):fold?0xe6a093:i<4?(u>.65?0xc07668:u<.3?0xce7e74:0xae544b):u>.61?0xb35449:0xe28d7c
       skin.tile(f*205,f*outer,lo,hi,z-3,z-3,min(end-z,14),tone,.78)
     }
     skin.tile(f*182,f*246,lo,hi,-103,-82,103,0xd7947b,1)
   }
 }
 const base=skin.finish()
 const lips=part('Rose · carved lips',ivory)
 lips.stone(-23,-18,706,705,713,713,-237,-239,12,0x763930)
 lips.tile(-18,18,705,713,-239,-239,14,[0x8a393c,0xc95f5e],.68)
 lips.stone(18,23,705,706,713,713,-239,-237,12,0x793b3c)
 lips.tile(-18,18,713,717,-236,-236,10,0xf9c9b4)
 lips.finish().position.z=1.8*step
 // The sclera, jewelled iris, pupil and the catchlights have separate
 // depths. Their pitches follow the larger facial blocks; thinner solids
 // for the lashes preserve the sharp tips of the character design.
 const upper=part('Onyx · articulated upper lashes',ink,555)
 const jewels=part('Garnet · inset eyes',iris,559)
 const brows=part('Umber · brows',ink)
 const rest=part('Onyx · resting lids',ink)
 const plane=x=>-231.5+round(x)+socket(x)
 for(const f of [-1,1]){
   const strip=(obj,nodes,inset,shade,depth=7,z=plane)=>{
     for(let i=1;i<nodes.length;i++){
       const [x,y,b]=nodes[i-1],[X,Y,B]=nodes[i]
       obj.stone(x*f,X*f,y,Y,b,B,z(x)-inset,z(X)-inset,depth,Array.isArray(shade)?shade[i-1]:shade)
     }
   }
   // Curved white, then a carved socket carrying individual garnet facets.
   // All courses interlock. No two neighbouring red faces share a Z plane.
   const gem=(x,X,y,Y,c,z=5,r=.56)=>jewels.tile(f*x,f*X,y,Y,plane(x)-z,plane(X)-z,z+3,c,r)
   const facet=(x,X,a,A,b,B,c,z=6,r=.66)=>jewels.stone(f*x,f*X,a,A,b,B,plane(x)-z,plane(X)-z,z+3,c,r)
   strip(jewels,[[60,550,552],[71,536,552],[72,535,569],[150,515,569],[164,515,563],[176,513,554],[189,511,538],[195,512,513]],1,0xfffcf9,11)
   facet(67,86,535,531,552,552,[0x653f47,0xad9395],2,.4)
   facet(145,181,516,512,539,539,[0x71545c,0xc2a8a4],2,.56)
   facet(145,177,539,539,554,554,[0xeee4e0,0xfffaf7],2,.48)
   facet(85,150,532,520,569,569,0x310208,3,.35)
   // Cool dark fringe directly under the lash, warm refracted light
   // below the pupil. The iris narrows slightly towards the lower lid.
   facet(86,103,529,526,543,543,[0x220009,0x780719],5.45)
   facet(103,119,526,522,543,543,[0x25030c,0x620517],6.7)
   facet(119,136,522,520,543,543,[0x1f0106,0x6b0512],6.45)
   facet(136,149,520,520,543,543,[0x240206,0x580817],5.4)
   gem(86,93,543,554,[0x40050b,0x850719],5.65)
   gem(93,108,543,554,[0xa01022,0xdd1421],7.05)
   gem(108,120,543,554,0x5e0712,6.56)
   gem(120,136,543,554,[0xa80c14,0xcd1823],7.24)
   gem(136,149,543,554,[0x6b0010,0x61040e],5.65)
   gem(86,92,554,568,[0xa80a1b,0x6c020d],5.1)
   gem(92,105,554,568,[0xff3f3d,0xe12a33],6.75)
   gem(105,122,554,560,[0xda1e28,0xff3530],7.42,.4)
   gem(105,122,560,568,[0xff4537,0xff533f],7.78,.38)
   gem(122,136,554,568,[0xcf1429,0xfa3936],6.75)
   gem(136,145,554,568,[0xc31c28,0x9d1019],5.35)
   gem(145,149,554,557,0x740819,4.2,.35)
   facet(145,154,560,554,566,565,[0xf0e6df,0xffffff],4.15,.3)
   facet(146,148,557,556,560,558,0x911425,5.1,.27)
   gem(105,120,530,544,[0x100004,0x300405],8.9,1.12)
   gem(105,120,544,554,[0x180102,0x430407],8.8,1.18)
   gem(130,140,540,547,[0xffffff,0xfffdf5],10.64,.54)
   // Lower waterline and outer corner. The cream and wine terraces
   // turn into the socket instead of sitting flat on the face.
   facet(146,161,566,564,570,570,[0x4e1427,0x9a5b5b],4.56,.52)
   gem(164,174,555,561,0xa85f62,3.75)
   gem(161,171,560,565,0xdaa098,3.1,.34)
   gem(168,169.5,561,568,0xcc8874,3.6,.3)
   gem(167,177,553,560,0x733140,4.4)
   facet(174,189,543,537,554,554,[0x652039,0x3b0517],5.9)
   facet(176,190,538,533,548,550,[0x3c071e,0x6b1a2a],6.1)
   facet(180,196,522,521,543,530,[0x180209,0x491224],5.8)
   // Split the upper edge into lashes with a shadow bevel below each
   // step, and a second, short fan toward the tips.
   strip(upper,[[58,552,553],[71,536,552],[72,536,539],[85,525,536],[86,524,535],
     [105,521,533],[123,517,529],[141,514,526],[160,511,525],[180,509,524],
     [200,509,522],[219,507,508]],12.4,0x15050a,17)
   strip(upper,[[58,551,552],[71,538,551],[86,524,533],[104,520,526],[140,511,521],
    [180,506,518],[201,508,516],[219,507,508]],13.4,
    [0x4c1627,0x290c15,0x240816,0x210612,0x16030e,0x2d0b1b,0x220613],8)
   const lash=(x,X,a,A,b,B,c,d)=>upper.stone(f*x,f*X,a,A,b,B,plane(x)-d,plane(X)-d,9,c,.83)
   lash(83,104,521,519,531,527,[0x582035,0x290a18],14.8)
   lash(104,123,514,514,527,523,[0x511f36,0x351027],15.2)
   lash(123,142,513,509,523,519,[0x4a1930,0x38112a],15.5)
   lash(142,160,504,503,519,517,[0x4d1b2d,0x2d071b],15.3)
   lash(160,180,502,502,517,515,[0x3b1528,0x1e0613],14.8)
   lash(180,195,502,500,515,514,[0x46122a,0x230613],14.5)
   strip(upper,[[174,510,515],[198,496,511],[190,512,515]],15.7,[0x440b29,0x23020f],7)
   lash(170,173,498,493,506,506,[0x904750,0x411421],15.8)
   strip(upper,[[182,510,521],[202,508,522],[220,507,508]],16,[0x4a142a,0x2b081c],8)
   // A shallow fold set behind the lash line, cut on the same courses
   // as the porcelain instead of several continuous drawn lines.
   for(const [l,r,t,b] of [[60,72,521,524],[72,84,508,521],[84,102,504,513],[102,122,496,507],
     [122,142,494,501],[142,158,494,499],[158,174,494,497]]){
     upper.stone(l*f,r*f,t,t-2,b,b-2,plane(l)-4,plane(r)-4,7,[0x903624,0xffe5d3],.51)
     if(l<143)upper.stone(l*f,r*f,b,b-2,b+6,b+4,plane(l)-3,plane(r)-3,7,[0xffdfcb,0xffefd9],.26)
   }
   strip(upper,[[58,538,539],[72,535,537],[85,533,534]],7,0x874036)
   strip(rest,[[62,550,551],[88,559,564],[116,561,570],[140,561,567],[164,554,561],[187,542,550],[207,533,534]],10,0x291221,14)
   // The narrow raised brows cross the fringe like the drawn silhouette.
   const arch=x=>min(-239+round(x),-288+x*x/372+17*bell((x-49)/14))
   strip(brows,[[47,492,494],[63,481,492],[86,474,485],[118,464,476],[148,459,469],[176,456,463],[200,453,455]],7,0x572811,27,arch)
   strip(brows,[[51,491,493],[64,485,489],[86,477,481],[118,467,473],[148,461,466],[176,457,461],[197,454,455]],8,0x965428,7,arch)
 }
 brows.finish()
 const gems=jewels.finish(),lid=upper.finish(),closed=rest.finish()
 const blinking=base.userData.lid={value:-1}
 // Slide the upper lid over a fixed iris. Only vertices above the
 // aperture are folded behind the moving lash, so the reflection and
 // pupil do not shrink when the eye is partly closed.
 const lashes=lid.geometry.attributes.position,glass=gems.geometry.attributes.position
 const lashRest=lashes.array.slice(),glassRest=glass.array.slice()
 const openEdge=x=>x<85?553-.65*(x-58):x<144?535-.184*(x-85):524-.10*(x-144)
 const shutEdge=x=>x<117?550+.28*(x-62):566-.00395*(x-117)**2
 const lashDelta=new Float32Array(lashes.count)
 const limit=new Float32Array(glass.count),sweep=new Float32Array(glass.count)
 for(let i=0;i<lashes.count;i++){
   const x=abs(lashes.getX(i))/step,y=555-lashes.getY(i)/step
   const line=openEdge(x),angle=x>180?.58:.38
   lashDelta[i]=(y-shutEdge(x)-angle*(y-line+8))*step
 }
 for(let i=0;i<glass.count;i++){
   const x=abs(glass.getX(i))/step
   const start=openEdge(x)-7
   limit[i]=(559-start)*step
   sweep[i]=(shutEdge(x)+5-start)*step
 }
 return phase=>{
   if(phase===blinking.value)return
   blinking.value=phase
   gems.visible=lid.visible=phase<.96
   closed.visible=!lid.visible
   for(let i=0,k=1;i<glass.count;i++,k+=3){
     glass.array[k]=phase===0?glassRest[k]:min(glassRest[k],limit[i]-phase*sweep[i])
   }
   for(let i=0,k=1;i<lashes.count;i++,k+=3)lashes.array[k]=lashRest[k]+phase*lashDelta[i]
   glass.needsUpdate=lashes.needsUpdate=true
 }
}
