// Reuse each block of a prop as flying material when the spell breaks it.
const streets=batch(3000),glass=batch(600,true),ruins=batch(1250,false,false),sparks=batch(850,true),char=batch(900,false,false)
const army=batch(4500),optics=batch(2000,true),shards=[],scars=[],props=[],flares=[],foes=[]
const slab=0xd5d9da,tar=0x17191f,chrome=0x999fa3,red=0xc72929
function vehicle(x,z,yaw,paint,police){
 const pieces=[]
 const b=(...a)=>pieces.push(a)
 const rubber=0x101319,iron=0x3a444e,windowFrame=0x202832,upholstery=0x293640
 const navy=0x172d49,hood=police?navy:paint
 // Undertray, sills, front lip and rear diffuser. The tyres are proud of
 // the body so their outer surfaces stay visible during a roll.
 b(0,.414,0,1.76,.322,4.08,rubber)
 b(0,.752,0,1.915,.505,4.368,paint)
 b(0,.49,-2.076,1.869,.212,.284,hood)
 b(0,.366,-2.092,1.862,.058,.314,iron)
 b(0,.52,2.078,1.855,.19,.284,paint)
 b(0,.394,2.076,1.777,.107,.269,tar)
 b(0,.998,-1.742,1.793,.089,.837,hood,false,-.079)
 b(0,1.042,1.835,1.827,.113,.711,paint,false,.054)
 b(0,1.104,2.116,1.744,.055,.138,hood)
 // Calibrated offsets separate the grille, chrome and mesh layers.
 b(0,.787,-2.196,1.127,.304,.057,rubber)
 for(let k=0;k<4;k++)b(0,.683+k*.068,-2.232,1.043,.019,.024,k===3?chrome:iron)
 b(0,.528,-2.225,1.24,.139,.035,tar)
 b(0,.812,-2.259,.115,.113,.033,chrome,false,0,.785)
 b(0,.575,-2.259,.455,.112,.029,0xcac5b0)
 b(0,.879,2.189,1.821,.206,.057,0x411722)
 b(0,.84,2.224,1.038,.135,.028,hood)
 b(0,.695,2.204,.469,.14,.033,0xd6ccb1)
 b(0,.719,2.228,.357,.032,.014,0x36373c)
 // Recessed cabin. The dark upper border hints at tinted side glass
 // without needing another transparent pass for the near and far windows.
 b(0,1.025,.112,1.773,.062,2.675,windowFrame)
 b(0,1.128,-.905,1.58,.145,.316,tar)
 b(-.433,1.212,-.706,.302,.062,.184,iron,false,.52)
 b(0,1.192,.955,1.547,.281,.239,upholstery,false,-.21)
 b(0,1.552,.153,1.75,.094,1.978,paint)
 b(0,1.602,.164,1.584,.039,1.743,paint)
 b(0,1.301,-1.096,1.682,.051,.804,0x344957,false,-.741)
 b(0,1.307,1.332,1.677,.056,.746,0x293f50,false,.786)
 b(0,1.104,-1.329,1.562,.046,.065,windowFrame,false,-.74)
 b(0,1.479,-.895,1.615,.024,.064,0x6e8593,false,-.74)
 b(0,1.329,1.366,1.601,.018,.051,0x556c7c,false,.785)
 for(const j of [-1,1]){
  const X=j*.948
  b(j*.394,1.241,.064,.546,.397,.154,upholstery,false,.109)
  b(j*.394,1.433,.097,.307,.116,.142,tar)
  b(j*.446,1.372,.937,.263,.123,.141,tar)
  b(j*.862,1.293,-1.087,.104,.087,.828,paint,false,-.73)
  b(j*.863,1.297,1.322,.119,.126,.78,paint,false,.78)
  b(j*.889,1.267,.082,.071,.508,.118,windowFrame)
  b(j*.88,1.487,.14,.061,.062,1.963,windowFrame)
  b(j*.924,1.044,.121,.043,.043,2.59,chrome)
  b(X,.652,0,.083,.479,1.959,paint)
  b(X,.408,.008,.105,.082,2.07,iron)
  b(j*.998,.746,.097,.022,.459,.022,tar)
  b(j*.981,1.111,-.861,.23,.047,.083,tar)
  b(j*1.116,1.155,-.889,.204,.118,.184,hood)
  b(j*1.117,1.156,-.793,.168,.079,.023,0x92a2aa)
  b(j*.963,.933,-1.529,.068,.141,1.064,hood)
  b(j*.947,.916,1.548,.091,.179,1.117,paint)
  b(j*.747,.834,-2.199,.39,.198,.082,iron)
  b(j*.724,.842,-2.246,.318,.086,.029,0xffeec6,true)
  b(j*.893,.818,-2.243,.041,.128,.021,0xff872c,true)
  b(j*.777,.523,-2.224,.216,.081,.032,tar)
  b(j*.774,.517,-2.246,.138,.034,.021,0xffd099,true)
  b(j*.722,.912,2.226,.341,.066,.032,0xff2518,true)
  b(j*.851,.839,2.228,.077,.071,.026,0xff3c19,true)
  b(j*.68,.388,2.188,.14,.086,.113,chrome)
  b(j*.68,.39,2.25,.097,.055,.024,tar)
  for(const k of [-1,1]){
   const z=k*1.453
   // Radial tread blocks give the tyre eight flats and a full contact patch.
   for(let m=0;m<4;m++)b(j*.939,.392,z,.234-m*.004,.781,.323,rubber,false,m*PI*.25)
   b(j*1.049,.392,z,.047,.457,.453,iron)
   b(j*1.06,.392,z,.041,.408,.414,iron,false,PI*.25)
   for(let m=0;m<3;m++)b(j*(1.08+m*.004),.392,z,.033,.063,.437,chrome,false,PI*m/3)
   b(j*1.103,.392,z,.036,.13,.13,tar,false,PI*.25)
   b(j*1.125,.392,z,.018,.061,.065,chrome)
   b(j*.969,.788,z,.066,.067,.673,iron)
   b(j*.993,.936,k*.438+.357,.057,.042,.213,chrome)
   if(police)b(j*.994,.814,k*.509+.014,.026,.132,.975,navy)
  }
  if(police){
   b(j*.46,1.661,.024,.073,.091,.158,tar)
   b(j*.349,1.784,.021,.52,.119,.212,j<0?0xff2820:0x319eff,true)
  }
 }
 if(police){
  b(0,1.707,.02,1.307,.062,.249,tar)
  b(0,1.785,.021,.155,.112,.211,chrome)
  b(0,1.851,.02,1.277,.032,.239,iron)
 }
 props.push({x,z,yaw,pieces,kind:'car',hp:64,h:1.65,w:2*abs(cos(yaw))+4.4*abs(sin(yaw)),d:4.4*abs(cos(yaw))+2*abs(sin(yaw))})
}
function blockade(x,z,angle=0){
 const pieces=[[0,.18,0,3.1,.36,.87,0x8d8d94],[0,.51,0,3.1,.36,.67,0xcabdaf],[0,.87,0,3.1,.42,.49,0xf1e2bf]]
 for(let k=-1.25;k<=1.25;k+=.5)pieces.push([k,.87,0,.24,.4,.506,k<0?tar:0xf45121,false,0,.29])
 for(const k of [-1.28,1.28])pieces.push([k,1.17,0,.18,.17,.19,0xff7614,true])
 props.push({x,z,yaw:angle,pieces,hp:30,h:1.05,w:3,d:1,kind:'block'})
}
function bollard(x,z){
 props.push({x,z,yaw:0,w:.38,d:.4,h:.65,hp:4,kind:'cone',pieces:[[0,.05,0,.48,.1,.48,tar],[0,.18,0,.31,.18,.31,0xff5820],[0,.33,0,.23,.15,.23,slab],[0,.51,0,.16,.23,.16,0xff5720]]})
}
function layout(){
 shards.length=scars.length=flares.length=props.length=0
 vehicle(-8.9,3.4,.54,slab,true);vehicle(9.1,1.4,-.93,slab,true)
 vehicle(-12.1,-10,.08,0x9f2c27);vehicle(9.7,-19.2,2.72,0xdca028)
 vehicle(12.3,14.4,3.02,0x1f7283);vehicle(-10,18.45,-.27,0x316297)
 vehicle(-6.3,-25.8,1.5,slab,true);vehicle(3.6,-26.5,1.4,slab,true)
 for(const a of [[-4.4,2.5,.08],[4.4,1.23,-.16],[.5,-16,.33],[3.7,-17,.13],[-14,-6,1],[12.5,-12,.4],[-12.3,8,.4],[12,9,-.3],[-10,-23],[6.6,-23]])blockade(...a)
 for(const j of [-1,1])for(let k=0;k<4;k++)bollard(j*(5+k*1.02),5+k*.6)
 for(const p of props)p.mat=rootMatrix(V(p.x,0,p.z),p.yaw)
 repaint()
}
function repaint(){
 streets.begin();glass.begin()
 for(const p of props)if(p.hp>0)for(const [x,y,z,w,h,d,c,light,tilt,roll] of p.pieces)(light?glass:streets).put(x,y,z,w,h,d,c,tilt,0,roll,p.mat)
 streets.end();glass.end()
}
function fragment(p,c,size,push,glow=false,stretch=1){
 if(shards.length>=1330)return
 const life=range(.45,1.55)*(glow?.63:1)
 shards.push({p:p.clone(),c,size:size*(glow?.69:.64),push,glow,t:life,life,w:stretch,spin:range(-10,10),r:random()*TAU})
}
function crack(p,r=1,element='fire'){
 if(openWorld&&p.y>3.8)return
 if(r<.6)return
 const sc={x:p.x,z:p.z,marks:[],time:9}
 for(let j=0;j<16;j++){
  const a=j*TAU/16+random()*.22,k=range(.49,.88)*r
  sc.marks.push([sin(a)*k,cos(a)*k,range(.04,.12)*r,range(.1,.33)*r,a,element==='ice'?pick([0x7cbed4,0xc6eef4]):pick([0x3a3037,0x272731,0x55464a])])
 }
 scars.push(sc);if(scars.length>30)scars.shift()
 for(let i=0;i<min(48,r*9);i++){
  const a=random()*TAU,d=r*range(.15,.9),f=front(a)
  fragment(ground(p).addScaledVector(f,d),pick([0x524c53,0x737076,0x232537]),range(.046,.21),f.multiplyScalar(range(1,r*2)).setY(range(1,r*2.6)),false,range(.5,1.9))
 }
}
function smash(p,origin){
 const out=V(p.x-origin.x,0,p.z-origin.z).normalize()
 for(const [x,y,z,w,h,d,c,glow] of p.pieces){
  // Do not spawn a separate flying shard for every spoke, latch or fastener.
  if(p.kind==='car'&&!glow&&w*h*d<.021)continue
  for(let i=0,n=min(16,Math.ceil(w*h*d*15));i<n;i++){
   const q=V(x+range(-w,w)*.46,y+range(-h,h)*.31,z+range(-d,d)*.46).applyMatrix4(p.mat)
   fragment(q,c,clamp((w+h+d)*.14,.065,.36),V(range(-6,6),range(3,13),range(-6,6)).addScaledVector(out,6),glow,range(.7,1.9))
  }
 }
 if(p.kind==='car'){
  flares.push({p:V(p.x,.15,p.z),t:9})
  fx.burst('fire',V(p.x,.2,p.z),2.6,V(0,1,0));boom(1,V(p.x,.2,p.z),'fire')
  crack(p,2.65);SFX.play('car')
 }else if(p.kind!=='cone')SFX.play('crash')
 p.hp=0;repaint();broken++
}
function wreck(p,r,power){
 for(const obj of props)if(obj.hp>0&&flat(p,obj)<r+min(obj.w,obj.d)*.65){
  obj.hp-=power
  if(obj.hp<=0)smash(obj,p)
 }
}
function rubble(dt){
 ruins.begin();sparks.begin();char.begin()
 for(let i=shards.length-1;i>=0;i--){
  const b=shards[i];b.t-=dt
  if(b.t<=0){shards[i]=shards[shards.length-1];shards.pop();continue}
  b.p.addScaledVector(b.push,dt);b.push.y-=(b.glow?8:24)*dt
  if(b.p.y<b.size*.5&&b.push.y<0){
   b.p.y=b.size*.5;b.push.y*=-.32;b.push.x*=.67;b.push.z*=.67;b.spin*=.66
  }
  const l=b.size*min(1,b.t*4),a=b.r+b.spin*b.t
  ;(b.glow?sparks:ruins).put(b.p.x,b.p.y,b.p.z,l,l*b.w,l*.8,b.c,a,a*.67,a*.35)
 }
 for(const s of scaresAlive(dt))for(const [x,z,w,d,a,c] of s.marks){
  const k=min(s.time*.6,1)
  char.put(s.x+x,.025,s.z+z,w*k,.042,d*k,c,0,a)
 }
 for(const f of flares){
  f.t-=dt
  if(f.t>0&&random()<dt*40)fragment(up(f.p,.4),pick([0xff6111,0xffc156,0xff5422]),range(.13,.33),V(range(-1,1),range(1,4),range(-.95,.95)),true,1.24)
 }
 ruins.end();sparks.end();char.end()
}
function scaresAlive(dt){
 for(let i=scars.length-1;i>=0;i--)if((scars[i].time-=dt)<=0)scars.splice(i,1)
 return scars
}
// Street solids are shared by landing, flight, the camera and blood silk.
// The train has one consistent overhead clearance even between carriages.
const viaduct=[-1,1].map(s=>({x:s*16.15,z:48,w:2.1,d:4.5,h:6.15}))
function insideDeck(p,r=0){return abs(p.z-48)<3.36+r&&abs(p.x)<24+r}
function deckRay(a,b,pad=0){
 const start=V(a.x,a.y-6.15,a.z),end=V(b.x,b.y-6.15,b.z)
 if(max(a.y,b.y)<6.15-pad)return 1
 if(a.y<6.15-pad){
  const t=(6.15-pad-a.y)/(b.y-a.y)
  start.lerp(end,t)
  return t+(1-t)*cameraHit(start,end,{x:0,z:48,w:48,d:6.72,h:5},pad)
 }
 if(b.y<6.15-pad){
  const t=(a.y-6.15+pad)/(a.y-b.y)
  end.lerp(start,1-t)
  const hit=cameraHit(start,end,{x:0,z:48,w:48,d:6.72,h:5},pad)
  return hit===1?1:t*hit
 }
 return cameraHit(start,end,{x:0,z:48,w:48,d:6.72,h:5},pad)
}
function streetBlocked(a,b){
 if(openWorld){
  if(cityRay(a,b,.06,false)<.9999)return true
 }else for(const o of streetSolids)if(cameraHit(a,b,o,.06)<.9999)return true
 return deckRay(a,b,.06)<.9999
}
const streetSolids=[...district.buildings,...viaduct]
// Neighbourhood lookups share the actual tower footprints. Expand the
// bin assignment for the rider, the camera boom and roof-edge contacts.
const blockGrid=new Map(),emptyBlock=[]
const cell=n=>Math.floor(n/40),cellKey=(i,j)=>i*512+j
if(openWorld)for(let id=0;id<streetSolids.length;id++){
 const b=streetSolids[id]
 for(let i=cell(b.x-b.w*.5-3);i<=cell(b.x+b.w*.5+3);i++)
  for(let j=cell(b.z-b.d*.5-3);j<=cell(b.z+b.d*.5+3);j++){
   const k=cellKey(i,j)
   if(!blockGrid.has(k))blockGrid.set(k,[])
   blockGrid.get(k).push(id)
  }
}
function nearBlock(x,z){return blockGrid.get(cellKey(cell(x),cell(z)))||emptyBlock}
function cityRay(a,b,pad,wide){
 let t=1
 const walls=wide?cameraWalls:streetSolids
 const endX=cell(max(a.x,b.x)),endZ=cell(max(a.z,b.z))
 for(let i=cell(min(a.x,b.x));i<=endX;i++)
  for(let j=cell(min(a.z,b.z));j<=endZ;j++)
   for(const id of blockGrid.get(cellKey(i,j))||emptyBlock){
    const o=walls[id]
    if(min(a.y,b.y)<=o.h+pad)t=min(t,cameraHit(a,b,o,pad))
   }
 return t
}
function roofAt(x,z,pad=0){
 if(!openWorld)return 0
 let floor=0
 for(const id of nearBlock(x,z)){
  if(id>=district.buildings.length)continue
  const b=streetSolids[id]
  if(abs(x-b.x)<=b.w*.5+pad&&abs(z-b.z)<=b.d*.5+pad)floor=max(floor,b.h)
 }
 return floor
}
function underFoot(p,pad=.24){
 const floor=roofAt(p.x,p.z,pad)
 return floor<=p.y+.005?floor:0
}
function resolveStreet(p,v,r){
 const bounds=district.bounds
 let hit=false
 function slide(axis,edge,normal){
  p[axis]=edge
  if(v&&v[axis]*normal<0){
   if(abs(v[axis])>3)hit=true
   v[axis]=0
  }
 }
 if(p.x<bounds.minX)slide('x',bounds.minX,1)
 if(p.x>bounds.maxX)slide('x',bounds.maxX,-1)
 if(p.z<bounds.minZ)slide('z',bounds.minZ,1)
 if(p.z>bounds.maxZ)slide('z',bounds.maxZ,-1)
 const places=openWorld?nearBlock(p.x,p.z):streetSolids
 for(const obj of places){
  const o=openWorld?streetSolids[obj]:obj
  if(openWorld?p.y>=o.h-.001:p.y>o.h+.08)continue
  const dx=p.x-o.x,dz=p.z-o.z,rx=o.w*.5+.38+r,rz=o.d*.5+.38+r
  const ox=rx-abs(dx),oz=rz-abs(dz)
  if(ox<=0||oz<=0)continue
  if(ox<oz)slide('x',o.x+Math.sign(dx||1)*rx,Math.sign(dx||1))
  else slide('z',o.z+Math.sign(dz||1)*rz,Math.sign(dz||1))
 }
 if(insideDeck(p,r))p.y=p.y<7.4?min(p.y,3.54):max(p.y,11.7)
 return hit
}
function blockPush(p,r,hero=false){
 for(const o of obstacles){
  if(o.hp<=0||o.carried)continue
  const dx=p.x-o.x,dz=p.z-o.z,X=o.w*.5+r-abs(dx),Z=o.d*.5+r-abs(dz)
  if(X<=0||Z<=0)continue
  if(hero&&o.pieces&&(player.dash>.02||o.kind==='cone')){smash(o,p);continue}
  if(p.y>=(o.h||3)-.09&&o.pieces)continue
  if(X<Z)p.x+=Math.sign(dx||1)*X
  else p.z+=Math.sign(dz||1)*Z
 }
 if(hero||openWorld)resolveStreet(p,hero?player.v:null,r)
 else{p.x=clamp(p.x,-18.6,18.6);p.z=clamp(p.z,-32,20)}
}
// Shared pose, independent plated silhouette. +Z is the backpack side.
function sentinelHull(b,walk,aim,warning,cold){
 const recess=0x0e141c,joint=0x202832,plate=0x37424e,iron=0x4d5965
 const worn=0x838990,rim=0x785c4b,heat=cold?0xafffff:warning?0xffbc54:0xff6817
 function slit(x,y,z,w,h,d){b(x,y,z,w,h,d,heat,0,0,0,true)}
 // Narrow exposed waist under a suspended rib cage.
 b(0,.901,.036,.462,.228,.361,recess)
 b(0,.866,-.098,.274,.207,.248,plate,.12)
 b(0,1.255,.051,.617,.619,.514,joint)
 b(0,1.476,.052,.807,.339,.586,plate,-.12)
 for(let i=0;i<3;i++){
  b(0,1.025+i*.096,-.183-i*.036,.42+i*.084,.077,.154,i===1?iron:plate,.12)
  b(0,1.003+i*.096,-.265-i*.036,.277,.012,.023,rim)
 }
 b(0,1.404,-.281,.66,.294,.181,iron,.27)
 b(0,1.375,-.385,.213,.193,.068,recess,.04)
 for(let i=0;i<3;i++)slit(0,1.333+i*.043,-.426,.102+i*.009,.014,.019)
 b(0,1.56,-.245,.719,.103,.248,joint,-.18)
 // Deep-set helmet with an uninterrupted hot visor under the brow.
 b(0,1.716,-.176,.359,.345,.434,recess)
 b(0,1.849,-.217,.408,.154,.458,iron,-.13)
 b(0,1.923,-.196,.304,.061,.34,plate,-.13)
 b(0,1.791,-.441,.396,.052,.078,plate)
 b(0,1.823,-.469,.306,.012,.028,worn)
 b(0,1.727,-.405,.33,.089,.075,joint)
 slit(0,1.732,-.457,.301,.034,.036)
 b(0,1.618,-.427,.21,.089,.127,plate,-.35)
 b(0,1.62,-.493,.127,.055,.036,recess,-.35)
 // Cooling spine and short antennae tucked between the shoulder bells.
 b(0,1.509,.388,.57,.686,.254,joint)
 for(let i=0;i<5;i++)b(0,1.328+i*.088,.519,.28,.045,.094,iron,-.3)
 for(const j of [-1,1]){
  b(j*.204,1.702,-.296,.085,.217,.218,plate,0,j*.18)
  b(j*.182,1.67,-.443,.055,.126,.068,iron,0,0,j*.27)
  b(j*.28,1.407,-.371,.295,.137,.088,plate,.12,0,j*.54)
  b(j*.3,1.382,-.413,.194,.026,.024,rim,0,0,j*.54)
  b(j*.257,1.665,.408,.144,.761,.261,plate,-.081)
  b(j*.257,2.03,.386,.163,.078,.257,iron,-.081)
  b(j*.26,2.17,.398,.032,.276,.047,joint,-.126)
  for(let i=0;i<4;i++)slit(j*.256,1.698+i*.066,.541,.077,.018,.024)
  // Nested arched pauldrons. The gaps expose a dark bearing and collar.
  b(j*.497,1.518,.025,.408,.41,.439,recess,0,0,j*.17)
  b(j*.552,1.553,-.129,.353,.347,.229,joint,.785)
  b(j*.535,1.591,.065,.454,.221,.556,plate,0,0,-j*.12)
  b(j*.514,1.747,.062,.394,.118,.487,iron,0,0,-j*.13)
  b(j*.509,1.818,.085,.301,.054,.399,plate,0,0,-j*.15)
  for(let i=0;i<3;i++){
   const q=i-1,angle=-q*.59
   const y=1.533+.254*cos(angle),z=.015+.277*sin(angle)
   b(j*.581,y,z,.392,.085,.164,i===1?iron:plate,angle,0,-j*.23)
   b(j*.756,y-.039,z,.034,.102,.163,rim,angle,0,-j*.23)
  }
  b(j*.593,1.484,-.261,.258,.182,.132,recess)
  b(j*.598,1.557,-.312,.28,.043,.1,iron)
  slit(j*.598,1.502,-.334,.213,.029,.032)
  b(j*.557,1.26,.006,.27,.473,.307,plate,aim*.55)
  b(j*.56,1.098,.06,.366,.233,.307,recess,.321)
  // Gauntlet plates follow the same warning pose as the original forearms.
  const reach=j<0?.047:-.036
  const fistY=1.079+.16*aim+reach,fistZ=-.407+reach
  b(j*.512,fistY,-.203,.329,.31,.657,joint,aim*.38)
  b(j*.505,fistY+.094,fistZ,.386,.222,.462,plate,.11)
  for(let i=0;i<3;i++){
   const z=fistZ+.143-i*.143
   b(j*.515,fistY+.043,z,.425,.279,.128,i===1?plate:iron,.083)
   b(j*.734,fistY+.025,z,.033,.185,.085,joint)
   b(j*.746,fistY+.067,z,.024,.033,.028,worn)
  }
  b(j*.512,fistY-.026,fistZ-.226,.321,.261,.112,recess)
  for(let i=0;i<4;i++){
   const x=j*(.398+i*.077),y=fistY+.02-.011*abs(i-1)
   b(x,y,fistZ-.287,.067,.117,.115,iron,.17)
   b(x,y-.102,fistZ-.278,.066,.069,.094,plate,-.37)
  }
  b(j*.347,fistY-.082,fistZ-.199,.107,.128,.168,joint,.18,0,j*.38)
  // Knees, hydraulic struts and boot soles inherit the walking offsets.
  const a=walk*.69*j,k=max(0,walk*j)
  const hipZ=k*.04-a*.22,kneeY=.42+k*.16,kneeZ=-a*.49
  const shinY=.264+k*.15,shinZ=-a*.51,bootY=.096+k*.24,bootZ=-.044-a*.54
  b(j*.22,.64,hipZ,.26,.47,.303,plate,a)
  b(j*.23,.65,hipZ-.132,.224,.276,.099,joint,a)
  b(j*.362,.671,hipZ,.052,.287,.221,iron,a)
  b(j*.227,kneeY,kneeZ,.303,.19,.265,recess)
  b(j*.227,shinY,shinZ,.266,.379,.264,joint,a-k*.5)
  b(j*.227,shinY,shinZ-.131,.238,.256,.082,plate,a-k*.5)
  b(j*.38,shinY,shinZ+.066,.039,.261,.048,worn,a-k*.5)
  b(j*.226,kneeY,kneeZ-.167,.292,.183,.119,iron,-.178)
  b(j*.226,kneeY+.004,kneeZ-.226,.201,.11,.042,plate,-.178)
  b(j*.226,kneeY-.012,kneeZ-.25,.112,.019,.018,rim)
  b(j*.223,bootY,bootZ,.316,.151,.44,joint)
  b(j*.223,bootY+.031,bootZ-.129,.328,.12,.223,iron,-.091)
  b(j*.223,bootY-.056,bootZ-.017,.333,.068,.49,recess)
  for(let i=0;i<3;i++)b(j*(.13+i*.091),bootY-.038,bootZ-.262,.058,.044,.032,plate)
 }
}
function drawFoes(dt,time){
 army.begin();optics.begin()
 for(const e of foes){
  const {p,dead,kind}=e,brute=kind==='guard',boss=kind==='boss',sniper=kind==='gun',floating=kind==='drone'
  const warning=e.warn>0,cold=e.cold>0,blink=e.flash>.035,glow=cold?0xc1ffff:warning?0xffbd48:0xff2c24
  const base=rootMatrix(p,e.yaw,e.flinch*.34+(dead?min(1.5,e.deadT*5):0)+e.tumble,e.stagger*.1+e.tumble*.7,e.size*(dead?clamp(1.6-e.deadT*3.1):1))
  function b(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,lit=false){
   const highlight=blink||lit
   ;(highlight?optics:army).put(x,y,z,w,h,d,blink?0xfff7d7:cold?(lit?0xcaffff:0x59b5e2):c,rx,ry,rz,base)
  }
  const black=0x141921,steel=0x4d5b69,armor=brute?0x304156:sniper?0x514b40:0x2d3744,trim=sniper?0xc48e4f:0x939ea9
  const walk=sin(e.phase)*clamp(e.walk),aim=warning?1:.64
  e.shade.position.set(p.x,.057,p.z);e.shade.scale.setScalar(e.size*(floating?1.9:1.44));e.shade.material.opacity=dead?.04:clamp(1-p.y*.18,.16,1)
  if(floating){
   b(0,.06,0,.76,.43,.72,black);b(0,.32,0,.82,.12,.84,steel)
   b(0,.402,.022,.59,.072,.626,armor)
   b(0,.083,-.382,.489,.203,.107,armor)
   b(0,.063,-.447,.28,.097,.04,glow,0,0,0,true)
   b(0,-.157,-.23,.251,.179,.192,steel)
   b(0,-.177,-.354,.106,.083,.06,black)
   for(const i of [-1,1]){
    b(i*.75,.06,0,.84,.13,.32,armor,0,0,i*.15)
    b(i*.405,.104,-.121,.118,.151,.323,trim)
    b(i*.258,-.185,.029,.076,.22,.474,armor)
    for(const j of [-1,1]){
     b(i*.93,.12,j*.36,.48,.19,.44,steel)
     b(i*.93,.235,j*.36,.83,.025,.12,black,0,time*33*i)
     b(i*.93,.244,j*.36,.133,.128,.133,armor)
     b(i*.93,.017,j*.36,.27,.088,.25,black)
     b(i*.96,.1,j*.59,.25,.075,.03,glow,0,0,0,true)
    }
   }
  }else if(boss){
   sentinelHull(b,walk,aim,warning,cold)
  }else{
   const webbing=sniper?0x8c7855:0x4f575d,cloth=sniper?0x383630:0x222933
   b(0,1.19,0,.553,.64,.39,cloth);b(0,1.49,-.05,.64,.18,.39,armor)
   b(0,1.322,-.217,.424,.337,.119,black);b(0,1.39,-.282,.162,.031,.019,glow,0,0,0,true)
   b(0,1.309,-.277,.346,.074,.036,armor)
   b(0,1.26,.262,.43,.55,.18,black);b(0,.89,0,.47,.17,.43,black)
   b(0,1.27,.351,.381,.348,.083,armor)
   b(0,1.412,.39,.319,.043,.044,webbing)
   b(0,.926,-.223,.145,.084,.034,steel)
   b(-.22,1.606,.238,.026,.461,.024,black,0,0,.08)
   // Ballistic helmet, visor rim, comms and respirator.
   b(0,1.74,-.043,.33,.41,.36,black);b(0,1.878,-.02,.416,.19,.45,armor)
   b(0,1.983,-.02,.321,.046,.349,steel)
   b(0,1.821,-.097,.432,.06,.429,steel)
   b(0,1.754,-.246,.315,.099,.097,0x0d1016)
   b(0,1.754,-.302,.273,.043,.025,glow,0,0,0,true)
   b(0,1.654,-.234,.168,.104,.092,armor,-.19)
   b(0,1.646,-.287,.097,.058,.027,black)
   b(.045,1.896,-.251,.091,.106,.045,black)
   for(const j of [-1,1]){
    const a=walk*.69*j,k=max(0,walk*j)
    b(j*.197,1.742,-.047,.081,.177,.124,armor)
    b(j*.238,1.75,-.041,.038,.104,.082,steel)
    b(j*.184,1.428,-.228,.059,.265,.066,webbing,0,0,-j*.172)
    b(j*.19,1.45,-.267,.067,.054,.029,steel)
    b(j*.097,1.106,-.245,.159,.227,.134,armor)
    b(j*.097,1.168,-.315,.14,.053,.028,webbing)
    b(j*.254,.938,.004,.115,.16,.258,webbing)
    b(j*.164,.64,k*.04-a*.22,.23,.47,.272,cloth,a)
    b(j*.266,.661,k*.04-a*.22,.092,.182,.209,armor,a)
    b(j*.176,.264+k*.15,-a*.51,.235,.4,.25,black,a-k*.5)
    b(j*.174,.42+k*.16,-a*.49-.116,.247,.162,.104,armor)
    b(j*.174,.432+k*.16,-a*.49-.177,.175,.094,.022,steel)
    b(j*.176,.096+k*.24,-.044-a*.54,.246,.17,.37,black)
    b(j*.176,.048+k*.24,-.052-a*.54,.256,.061,.397,0x0f1318)
    b(j*.365,1.39,0,.227,.258,.37,armor)
    b(j*.37,1.506,-.02,.245,.083,.383,steel,0,0,-j*.18)
    b(j*.479,1.389,-.008,.049,.107,.192,trim)
    b(j*.371,1.427,-.192,.112,.037,.029,trim)
    b(j*.36,1.23,0,.194,.35,.257,steel,aim*.55)
    b(j*.31,1.17+aim*.08,-.26,.2,.22,.48,black,aim*.38)
    b(j*.24,1.16+aim*.16,-.428,.18,.198,.215,armor)
    if(brute){
     b(j*.5,1.45,.04,.26,.48,.49,armor,0,0,j*.19)
     b(j*.499,1.54,-.232,.16,.103,.067,glow,0,0,0,true)
     b(j*.42,1.79,.247,.28,.67,.38,black,-.2)
     b(j*.42,2.1,.177,.26,.14,.33,trim,-.2)
     b(j*.38,.99,-.14,.25,.4,.32,armor)
    }
   }
   if(brute){
    b(-.23,1,-.715,.93,1.54,.15,armor,.06)
    b(-.23,1.44,-.791,.708,.187,.045,black,.06)
    b(-.23,1.449,-.817,.596,.052,.025,glow,.06,0,0,true)
    for(const i of [-1,1]){
     b(-.23+i*.4,1,-.804,.06,1.5,.04,steel,.06)
     b(-.23+i*.245,.92,-.823,.126,.503,.052,black,.06)
     b(-.23+i*.245,.929,-.854,.078,.379,.024,steel,.06)
     for(let m=0;m<3;m++)b(-.23+i*.306,.48+m*.21,-.853,.034,.034,.024,trim)
    }
    b(-.23,.37,-.856,.847,.088,.048,steel,.06)
    b(-.23,1.237,-.804,.37,.039,.025,trim,.06)
    b(.42,1.23,-.48,.1,1.15,.11,black,-.45)
   }else{
    b(.16,1.26,-.62,.16,.205,.72,black);b(.16,1.37,-.52,.1,.1,.24,steel)
    b(.16,1.266,-1.02,.09,.093,sniper?.74:.28,steel);b(.16,1.269,sniper?-1.39:-1.18,.109,.109,.06,glow,0,0,0,true)
    b(.16,1.107,-.654,.101,.215,.155,armor,.19)
    b(.16,1.365,-.823,.139,.057,.251,steel)
    b(.16,1.27,-.944,.158,.151,.082,armor)
    if(sniper){
     b(.16,1.47,-.48,.15,.16,.39,black)
     b(.16,1.469,-.679,.123,.119,.038,steel)
     b(.16,1.472,-.705,.073,.071,.024,glow,0,0,0,true)
    }
   }
  }
  if(warning&&!dead){
   const lit=1-e.warn/e.windup
   e.mark.material.map=e.inner.material.map=e.aim.y>.1?tracerMap:warningMap
   e.mark.visible=true;e.mark.position.set(e.aim.x,max(.068,e.aim.y),e.aim.z)
   e.mark.scale.setScalar(2*e.area);e.mark.material.opacity=.68+.28*lit
   e.inner.visible=true;e.inner.position.set(e.aim.x,max(.082,e.aim.y+.014),e.aim.z);e.inner.scale.setScalar(2*e.area*lit)
  }else e.mark.visible=e.inner.visible=false
 }
 army.end();optics.end()
}
