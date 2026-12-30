// Sculpted fringe and temple locks. Positions use the same 747-step
// elevation as the face. Every block closes at the back and all edges
// that catch the light have real, shallow bevels.
function carveGold(T,parent,m,light){
 const {round,ceil,min,max,sqrt,exp}=Math
 const step=28/747,points=[],pigments=[],indices=[]
 const clamp=t=>max(0,min(1,t)),bell=t=>exp(-t*t)
 const swatches=[0x6a351b,0x914820,0xaf622d,0xbf7334,0xd99548,0xf2b45e,
   0xfcc978,0xffd78c,0xffdf9b,0xffe6aa,0xfff0c4,0xfff9e1].map(v=>new T.Color(v))
 const gold=new T.Color()
 function hue(v){
   v=min(10.99,max(0,v))
   gold.copy(swatches[v|0]).lerp(swatches[1+(v|0)],v%1)
 }
 function quad(a,b,c,d,q0,q1=q0,q2=q1,q3=q2){
   const n=points.length/3
   const tint=[q0,q1,q2,q3]
   let i=0
   for(const [x,y,z] of [a,b,c,d]){
     const f=tint[i++]
     points.push(-x*step,(812-y)*step,z*step)
     pigments.push(gold.r*f,gold.g*f,gold.b*f)
   }
   indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 // A tile can be tilted, so the sides follow the rounded forehead.
 function tile(x,X,t,b,z,Z,back,tone,bevel=1.35){
   const r=min(bevel*.73,(X-x)*.22,(b-t)*.2)
   const k=(Z-z)/(X-x)
   light.add(x,X,t,t,b,b,z,Z,back-(z+Z)*.5)
   const a=[x,t,z],c=[X,t,Z],d=[X,b,Z],e=[x,b,z]
   const A=[x,t,back],C=[X,t,back],D=[X,b,back],E=[x,b,back]
   const p=[x+r,t+r,z+r*k-r],q=[X-r,t+r,Z-r*k-r],s=[X-r,b-r,Z-r*k-r],u=[x+r,b-r,z+r*k-r]
   hue(tone)
   const shine=tone<5?.86:t<177?1.06:1.055
   const shade=tone<5?1.1:t<177?.94:.97
   const edge=tone<5?1.04:t<177?.975:.96
   if(x<0)quad(p,u,s,q,shine*edge,shade*edge,shade,shine)
   else quad(p,u,s,q,shine,shade,shade*edge,shine*edge)
   quad(a,e,u,p,.85);quad(e,d,s,u,.86)
   quad(d,c,q,s,.82);quad(c,a,p,q,tone<5?.76:t<176?1.61:1.14)
   function wall(xx,start,dir) {
     const n=max(1,round((back-start)/20))
     for(let k=0;k<n;k++){
       const left=start+(back-start)*k/n,right=start+(back-start)*(k+1)/n
       const r=min(1.24,(right-left)*.25,(b-t)*.2)
       const c=[xx,t,left],d=[xx,b,left],D=[xx,b,right],C=[xx,t,right]
       const p=[xx+dir*r,t+r,left+r],q=[xx+dir*r,b-r,left+r]
       const s=[xx+dir*r,b-r,right-r],u=[xx+dir*r,t+r,right-r]
       const l=(1.08-.36*min(1,k*.34))*(1+.05*Math.cos(t*.08+k))
       const face=(a,b,c,d,f)=>dir>0?quad(a,b,c,d,f):quad(d,c,b,a,f)
       face(p,q,s,u,l);face(c,d,q,p,1.2*l);face(d,D,s,q,.68*l)
       face(D,C,u,s,.62*l);face(C,c,p,u,1.44*l)
     }
   }
   if(x<0)wall(x,z,-1)
   else quad(a,A,E,e,.48)
   if(X>0)wall(X,Z,1)
   else quad(c,d,D,C,.48)
   quad(a,c,C,A,1.32);quad(e,E,D,d,.53)
   quad(A,C,D,E,.71,.88,.73,.63)
 }
 function pair(x,X,t,b,z,Z,back,tone,r){
   tile(x,X,t,b,z,Z,back,tone,r)
   tile(-X,-x,t,b,Z,z,back,tone,r)
 }
 // Dressed crown. Each course defines a half-width, ridge depth and
 // positions of the partings that fork from the bridge of the crown.
 // Cleft crown and successive arches. Each course has three separate
 // bundles with warm, deep-set roots between the raised ridges.
 const courses=[
   // y0 y1 radius depth inner groove, inner ridge, outer groove, outer ridge
   [65,78,71,40,20,20,71,71],[78,95,104,95,0,19,77,77],
   [95,111,127,133,0,19,79,104],[111,132,145,164,0,18,98,120],
   [132,152,163,181,0,0,119,139],[152,170,179,196,20,63,139,152],
   [170,188,194,211,63,82,159,173],[188,202,209,224,84,102,175,188],
   [202,217,227,233,104,120,185,197],[217,242,249,238,126,143,206,218],
   [242,264,264,246,143,156,220,231],[264,284,278,254,160,172,232,243],
   [284,307,290,255,174,186,245,256],[307,328,298,252,185,197,254,266],
   [328,346,304,250,193,207,263,276],[346,375,311,249,201,213,267,282],
   [375,398,317,248,206,218,272,286],[398,422,322,244,207,222,275,289],
   [422,443,325,240,209,224,277,292],[443,464,327,237,210,226,277,292],
   [464,483,328,232,211,227,279,296],[483,506,330,223,211,229,279,297],
   [506,520,329,217,217,230,279,298]
 ]
 for(const [top,low,w,depth,left,right,outer,L] of courses){
   const y=(top+low)*.5
   function arc(a,b,shade,push,pitch=20){
     if(b<=a)return
     const n=max(1,round((b-a)/pitch))
     for(let j=0;j<n;j++){
       const l=round(a+(b-a)*j/n),r=round(a+(b-a)*(j+1)/n)
       const x=(l+r)/2
       let z=round(-depth*sqrt(max(.026,1-(x/w)**2))/9)*9+push
       if(top>=307&&l<224)z=max(z,bangZ(r)+24)
       const value=shade+.1*Math.cos(j*1.8)+.045*Math.sin(top*.2)-.56*(j===n-1&&n>2?1:0)+.29*bell((x-14)/122)
       pair(l,r,top,low,z,z,max(z+28,top<320?63:26),value,top<215?1.96:1.32)
     }
   }
   if(top===65){arc(20,71,10.66,-2,24);continue}
   if(top<132){
     arc(0,right,top===78?7.35:3.5,10)
     arc(right,outer,top===78?6.6:9.41,-6)
   }else if(top===132){
     arc(0,20,8.35,7);arc(20,63,10.5,-9);arc(63,119,8.9,-4)
   }else{
     if(top<242)arc(0,left,8.88,-1)
     else if(top<307){
       arc(0,top<264?44:52,6.1,16)
       arc(top<264?44:52,left,8.67-top*.0009,-2)
     }else if(top<422)arc(0,left,top<346?4.95:1.55,6)
     arc(left,right,top<240?4.1:3.27,13)
     arc(right,outer,9.6-2.57*clamp((y-184)/222),-7)
   }
   arc(outer,L,top<200?4.98:2.37,9)
   arc(L,w,9.87-2.0*clamp((y-145)/219),-5)
 }
 // Seven sculpted locks on each side of the centreline. The breaks
 // remain open at the tips so the brows can pass in front of the hair.
 const fore=[
  // inner x, outer x, root, last full row, tip, root offset, shade
  [0,24,242,461,514,0,8.26],
  [23,37,242,403,462,0,2.45],
  [37,51,307,461,486,0,7.47],
  [62,103,307,462,493,0,8.0],
  [113,157,307,464,481,-5,7.73],
  [169,195,328,441,473,-7,7.54],
  [195,204,346,424,454,-4,3.11]
 ]
 // Front depth follows the curve of the brows, with a relief of
 // several steps between luminous ridges and amber recesses.
 function bangZ(x){return -288+.00272*x*x}
 const bands=[242,264,284,307,346,375,398,421,443,461,481,493,514]
 for(let p=0;p<fore.length;p++){
   const [x0,x1,root,blade,end,drift,light]=fore[p]
   for(let q=1;q<bands.length;q++){
     const top=max(root,bands[q-1]),low=min(end,bands[q])
     if(top>=low)continue
     const y=(top+low)/2,f=clamp((y-root)/(blade-root))
     const trail=round(drift*(1-f)**1.5)
     const taper=clamp((y-blade)/(end-blade))
     const inside=p===0?0:p===1&&top<346?21:x0+trail+round((x1-x0)*taper*.10)
     const outside=p===0?(top>=493?12:top<346?21:24):p===3&&top>=481?83:x1+trail-round((x1-x0)*taper*.11)
     const count=max(1,round((outside-inside)/21))
     for(let j=0;j<count;j++){
       const a=round(inside+(outside-inside)*j/count)
       const b=round(inside+(outside-inside)*(j+1)/count)
       const x=(a+b)/2
       const highlight=2.96*bell((y-326)/20)*(p===1?.55:1-p*.062)
       const value=light+highlight+.72*bell((y-263)/34)-1.62*taper-(j===1?.48:0)-.77*clamp((y-367)/82)+.32*bell((y-355)/84)
       const crown=31*clamp((330-y)/88)**1.55
       const z=bangZ(b-2)+crown-9*bell((y-378)/41)+5*taper+(p===1?12:0)
       pair(a,b,top,low,z,z,z+54,p===1&&top<346?value+5.54:value)
     }
   }
 }
 // Deep clefts between locks and warmer reflected light at the roots.
 for(const [a,b,start] of [[37,47,242],[37,52,264],[52,62,307],[103,114,307],[157,169,328]]){
   for(let i=1;i<bands.length;i++){
     const t=bands[i-1],y=bands[i]
     if(t<start||t>=421||a===37&&(t>=307||start===242&&t>=264))continue
     const z=bangZ(b)+13+22*clamp((315-t)/77)
     pair(a,b,t,y,z,z,z+42,2.19+2.94*bell((t-310)/37))
   }
 }
 // Curled temple tips, the heavier jaw-framing locks, and a single
 // flyaway per temple. Silhouettes are formed by the tile steps.
 function sweep(rows,light,thickness){
   for(let i=1;i<rows.length;i++){
     const [top,a,b,depth]=rows[i-1],bottom=rows[i][0]
     const z=depth-(thickness===65?31*bell((top-588)/150):0)
     const count=max(1,round((b-a)/17))
     for(let q=0;q<count;q++){
       const l=round(a+q*(b-a)/count),r=round(a+(q+1)*(b-a)/count)
       const center=(q+.5)/count
       const bevel=8*(2*center-1)**2
       const tint=light-1.78*center+1.55*bell((top-365)/39)-.71*bell((top-646)/99)-1.51*clamp((top-687)/164)
       const root=thickness===64&&q===0&&count>1&&top<500
       pair(l,r,top,bottom,z+bevel,z+bevel,z+min(thickness,(b-a)*1.4),root?tint-4.9:tint)
     }
   }
 }
 // Recessed amber strand on the inside of the curl. It runs behind
 // both locks so the two silhouettes stay joined in three-quarter view.
 sweep([[458,229,261,-132],[484,224,259,-136],[507,221,262,-135],
   [530,219,264,-132],[550,215,263,-134],[570,209,258,-140],
   [590,205,254,-143],[607,197,252,-148],[628,191,242,-152],
   [643,191,232,-150],[669,195,224,-140],[689,193,218,-137],
   [709,191,204,-137],[731,191,199,-135],[746]],3.29,49)
 sweep([[345,213,263,-180],[375,209,264,-178],[398,210,265,-176],
   [422,208,263,-173],[443,209,263,-170],[465,210,261,-167],[491,222,262,-163],
   [521,220,261,-163],[532,211,259,-172],[552,205,242,-178],[571,194,230,-187],
   [589,188,219,-197],[608,178,206,-205],[626,165,192,-211],[642]],8.86,64)
 sweep([[322,228,282,-142],[351,234,284,-138],[375,237,283,-136],
   [397,239,285,-134],[422,240,282,-133],[443,242,282,-131],[465,239,282,-129],
   [488,238,281,-122],[509,240,280,-124],[531,241,279,-119],[552,240,278,-116],
   [571,229,275,-112],[589,226,271,-112],[607,221,271,-117],[628,211,263,-120],
   [649,196,257,-123],[671,195,257,-126],[688,196,245,-127],[710,190,232,-131],
   [733,190,232,-130],[749,183,221,-132],[772,174,208,-132],[795,169,196,-133],
   [818,161,184,-135],[837,157,171,-138],[854]],8.38,65)
 const stray=[[365,296,322,-63],[405,302,329,-115],[487,307,335,-111],
   [607,315,339,-108],[733,308,329,-119],[750,303,323,-116],[796,294,314,-112],
   [834,281,301,-108],[864,272,292,-101],[882,257,277,-97],[901,242,262,-93],[927,231,251,-87],[944]]
 const wisp=[]
 for(let i=1;i<stray.length;i++){
   const [top,a,b,z]=stray[i-1]
   for(let y=top;y<stray[i][0];y+=21)wisp.push([y,a,b,z+((stray[i][3]??z)-z)*(y-top)/(stray[i][0]-top)])
 }
 wisp.push([944])
 sweep(wisp,8.28,25)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(pigments,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,m)
 mesh.name='Honey gold · stepped fringe and cheek locks'
 mesh.castShadow=true
 parent.add(mesh)
 return mesh
}
