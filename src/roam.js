// Open Rainport shares the original street combat, grapple and spell kit.
// Its centre line connects the roof district to the waterfront.
function wardName(x,z){
 if(z<-185)return abs(x)>324?'北港船厂':'雾潮港'
 if(z>150)return abs(x)>335?'云顶环廊':'南星塔群'
 if(x<-180)return '熔金工区'
 if(x>180)return '霓光新城'
 return z< -72?'金融长街':z>21?'高架东站':'雨港中心'
}
if(openWorld){
 air.columns=[]
 for(const [x] of district.avenues)for(const [z] of district.crossings){
  if(x<district.bounds.minX+16||x>district.bounds.maxX-16||z<district.bounds.minZ+16||z>district.bounds.maxZ-16)continue
  if(!(x===0||[128,256,414,492].includes(abs(x))))continue
  if(![-471,-315,-159,-7,141,297,453].includes(z))continue
  if(x===0&&z===-7||abs(x)===492&&z!==-315&&z!==141)continue
  air.columns.push({x,z,r:6.5,height:z>150?132:z<-185?51:x>180?94:75})
 }
}
// Enter in free flight. No grapple is issued and the clock waits for input.
function openLaunch(rescue=false){
 const h=player
 const x=rescue?clamp(h.p.x,district.bounds.minX+12,district.bounds.maxX-12):0
 const z=rescue?clamp(h.p.z,district.bounds.minZ+12,district.bounds.maxZ-12):252
 if(rescue){
  const nearest=district.avenues.reduce((a,b)=>abs(a[0]-x)<abs(b[0]-x)?a:b)
  h.p.set(nearest[0],max(62,min(147,h.p.y+18)),z)
  look=z< -280?PI:0
 }else h.p.set(x,72,z)
 Object.assign(h,{floorY:0,vy:0,grounded:false,walk:0,moveX:0,moveZ:0,mps:0,lookAhead:0,
  rite:null,delivery:null,chantAge:0,casting:false,charge:0,yaw:look,jump:0,jumpBuffer:0,coast:0,land:0,coil:0,dash:0,floating:0,release:0,safe:3.2,stacks:2,hp:120,hurt:0,recovery:0})
 h.v.copy(front(look)).multiplyScalar(20)
 h.dest.copy(h.p).addScaledVector(front(look),22)
 Object.assign(air,{active:true,age:0,kick:0,skid:0,surge:0,flash:0,ride:0,inside:false,wind:V(),updraft:0,amount:1})
 switchBook(true)
 startSwing(true)
 Object.assign(air,{skyPull:true,catchWind:1,released:.37,exitRise:10,freeAim:false})
 lens.flightPitch=.37
}
function openRescue(){
 clearInput();resetAir()
 for(const p of props)if(p.carried){p.carried=false;p.hp=0}
 clearSpells();storm=forced=locked=null
 slow=halt=shake=slam=whiteout=combo=chain=0
 fx.clear();rainWake.clear();wind.stop()
 hits.length=0;$('#numbers').replaceChildren()
 openLaunch(true);initCamera()
 message('借风再起　·　击破记录保留',2.1)
}
// Vertical recovery inside a marked column is deliberate. A dive can
// cross one without being kicked off the chosen line.
function thermalStrength(c,p){
 const radial=1-ease((flat(c,p)/c.r-.42)/.64)
 return radial*(1-ease((p.y-c.height+8)/12))
}
function streetEdge(p){
 const b=district.bounds
 return min(p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z)
}
