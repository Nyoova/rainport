// 云陵 · rooflines are built in metres. +Y is up and north is -Z.
// Keep the old air lanes, crossroads and hook surfaces. The sloped outer
// skirts of the roofs surround a level ridge a rider can actually land on.
function createDistrict(scene,openWorld=false) {
  const T=THREE, blocks=[],facades=[],buildings=[],streetExtensions=[]
  const {sin,cos,PI,max,min,round,abs,floor}=Math
  const bounds=openWorld?{minX:-576,maxX:576,minZ:-553,maxZ:535}:{minX:-136,maxX:136,minZ:-265,maxZ:78}
  const avenues=[[-182,9],[-128,9],[-82,10],[0,14],[82,10],[128,9],[182,9]]
  const crossings=[[-315,9],[-237,9],[-159,9],[-81,9],[-7,10],[67,9],[141,9]]
  if(openWorld){
    for(const [x,r] of [[256,11],[334,9],[414,13],[492,9],[572,12],[662,10],[748,11]]){
      avenues.unshift([-x,r]);avenues.push([x,r])
    }
    crossings.unshift([-727,10],[-639,12],[-549,10],[-471,9],[-393,13])
    crossings.push([219,11],[297,9],[375,14],[453,10],[531,12],[621,10],[709,11])
  }
  const lots=streets=>streets.slice(1).map(([c,r],i)=>[streets[i][0]+streets[i][1],c-r])
  const columns=lots(avenues).slice(avenues.length>>1),rows=lots(crossings)
  let seed=31936
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[floor(rnd()*a.length)]
  const sides=[-1,1], ink=0x28292a, timber=0x4c3531, cinnabar=0x9c3c2b, gilt=0xc6a36a, chalk=0xddd4b9
  const axis=new T.Vector3(0,1,0)
  function paint(w,h,draw){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const g=c.getContext('2d')
    const rect=(x,y,a,b,t)=>{g.fillStyle=t;g.fillRect(x,y,a,b)}
    draw(g,rect)
    const m=new T.CanvasTexture(c)
    m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;m.wrapS=m.wrapT=T.RepeatWrapping
    return m
  }
  function brush(g,x,y,w,h,n){
    for(let j=0;j<n;j++){
      g.fillStyle=pick(['#20191715','#fbeed716','#3937370c','#dec69417'])
      g.fillRect(x+rand(0,w),y+rand(0,h),rand(.7,4),rand(.7,15))
    }
  }
  // Interlocking granite pavers, fern-lined joints and worn pale edges.
  // 'street' is also the reflection receiver used by the rain pass.
  const road=paint(1024,1024,(g,r)=>{
    r(0,0,1024,1024,'#52615f')
    for(let j=0;j<16;j++){
      const z=j*64
      for(let i=-1;i<8;i++){
        const x=i*128+(j%2)*64
        r(x+1,z+1,126,62,pick(['#aaa79b','#aaa9a0','#a1a39a','#a6a89d','#a5a79d']))
        r(x+2,z+2,124,1.7,'#d3cdbb');r(x+126,z+2,1,60,'#777d74')
        r(x+3,z+61,122,2,'#777d7499')
        for(let k=0;k<26;k++){
          r(x+rand(0,115),z+rand(0,59),rand(4,16),rand(1,6),pick(['#76695819','#4b555715','#e9e0ba22']))
        }
        if(rnd()<.25){
          const p=rand(20,96)
          g.beginPath();g.moveTo(x+p,z);g.lineTo(x+p+8,z+11);g.lineTo(x+p+6,z+16)
          g.lineTo(x+p+14,z+24);g.strokeStyle='#403d3855';g.stroke()
        }
      }
    }
    for(let i=0;i<4200;i++){
      const x=rand(0,1024),y=rand(0,1024),v=rand(1,7)
      r(x,y,v,rand(1,2),pick(['#e5dec441','#2b363337','#182a351a']))
    }
  })
  road.repeat.set(100,100)
  const pavement=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.MeshLambertMaterial({map:road}))
  pavement.name='street';pavement.rotation.x=-PI/2;pavement.receiveShadow=true;scene.add(pavement)

  // A continuous timber bay. The four strips are a merchants' gallery,
  // a whitewashed compound, an upper shrine and the stone base of a keep.
  const walls=paint(1024,2048,(g,r)=>{
    for(let j=0;j<4;j++){
      const pale=j===1,stone=j===3,temple=j===2
      const post=temple?'#833929':pale?'#343536':'#4d3630'
      g.save();g.translate(0,j*512)
      r(0,0,1024,512,pale?'#e1dbca':temple?'#b5a68c':'#968a77')
      if(stone){
        r(0,0,1024,512,'#4f5554')
        for(let y=0;y<14;y++)for(let x=-1;x<10;x++){
          const a=(x+(y%2)*.5)*102.4
          r(a+1,38*y+1,100,36,pick(['#969992','#94938a','#878c88','#97988f']))
          r(a+3,38*y+2,96,2,'#c4bfa9')
        }
      }else{
        const moon=pale
        for(let k=0;k<2;k++){
          g.save();g.translate(k*512,0)
          if(moon){
            g.fillStyle='#4e4c48';g.beginPath();g.arc(256,247,116,0,2*PI);g.fill()
            g.beginPath();g.arc(256,247,106,0,2*PI);g.clip()
          }
          r(36,89,440,309,'#302b28')
          for(let x=0;x<4;x++){
            const u=43+x*108
            r(u,97,102,285,post);r(u+3,100,96,276,'#232624')
            r(u+9,109,84,249,pick(temple?['#e4be7d','#e8c582','#b59a68']:pale?['#9d9c8c','#a7a296']:['#504941','#dbc493','#b0a389','#5d5b54']))
            r(u+12,111,78,2,'#f9d9a5')
            for(let m=0;m<3;m++)r(u+28+m*21,108,3,256,'#40372f')
            for(let v=133;v<358;v+=24)r(u+9,v,84,2,'#423632')
            for(const v of [173,279]){r(u+8,v,86,8,post);r(u+10,v+1,82,1,'#c6aa71')}
            r(u+8,323,86,36,'#423733');r(u+14,330,73,22,post)
          }
          g.restore()
          const a=k*512
          if(!pale)r(a,373,512,74,post)
          r(a,0,12,512,'#302e2a');r(a+496,0,16,512,'#302e2a')
          r(a,34,21,451,post);r(a+490,34,22,451,post)
          r(a+6,34,3,440,'#c8ae8377')
          for(const sign of [0,1]){
            const xx=a+(sign?512:0),f=sign?-1:1
            for(let l=0;l<4;l++)r(xx,49+l*12,f*(110-23*l),12,'#393933')
            for(let l=0;l<3;l++)r(xx,52+l*12,f*(100-22*l),3,'#c6ac79')
          }
        }
        r(0,0,1024,43,'#232624');r(0,39,1024,5,'#bea678')
        r(0,44,1024,9,post)
        r(0,442,1024,70,'#333333')
        for(let v=0;v<1024;v+=64){
          r(v+2,460,60,37,'#6c675c');r(v+6,465,51,28,'#46423d')
        }
        r(0,439,1024,6,'#d1bea2');r(0,446,1024,11,post);r(0,500,1024,4,'#c9bb9f')
      }
      brush(g,0,0,1024,500,2400)
      const grad=g.createLinearGradient(0,0,0,512)
      grad.addColorStop(0,'#171c20bb');grad.addColorStop(.35,'#171c2025')
      grad.addColorStop(.84,'#38261800');grad.addColorStop(1,'#30281f41')
      r(0,0,1024,512,grad);g.restore()
    }
  })
  const tiles=paint(512,512,(g,r)=>{
    r(0,0,512,512,'#384044')
    for(let i=0;i<16;i++){
      const x=i*32
      for(let k=0;k<11;k++){
        const y=k*46.5
        r(x,y,32,45,pick(['#566263','#515a5e','#596467','#556266']))
        r(x+2,y,4,46,'#283436');r(x+6,y,3,46,'#93a2a0')
        r(x+9,y,3,46,'#747d7a');r(x+12,y,3,46,'#495553')
        r(x+6,y+43,25,2,'#a8a89372')
      }
      g.fillStyle='#2a3537';g.beginPath();g.arc(x+8,497,13,0,2*PI);g.fill()
      g.strokeStyle='#b0aa97';g.lineWidth=1.7;g.stroke()
      r(x+6,495,4,4,'#b3a88a')
    }
    brush(g,0,0,512,512,1600)
    const fall=g.createLinearGradient(0,0,0,512)
    fall.addColorStop(0,'#a5b3a640');fall.addColorStop(.75,'#15212340');fall.addColorStop(.96,'#15212306');fall.addColorStop(1,'#0c171988')
    r(0,0,512,512,fall)
  })
  // All architecture is instanced. Each neighbourhood has its own bounds so
  // the mirror, shadow map and main view can reject whole rows behind them.
  const groups=new Map(),unit=new T.BoxGeometry(),plain=new T.MeshLambertMaterial()
  const vermilion=new T.MeshBasicMaterial()
  function inst(geo,mat,x,y,z,w,h,d,c,angle=0,strip=0){
    const key=geo.id+'/'+mat.id+'/'+round(x/236)+'/'+round(z/236)
    if(!groups.has(key))groups.set(key,{geo,mat,items:[]})
    groups.get(key).items.push([x,y,z,w,h,d,c,angle,strip])
  }
  const box=(x,y,z,w,h,d,c,a=0)=>inst(unit,plain,x,y,z,w,h,d,c,a)
  function inkMaterial(map,masonry){
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
    mat.customProgramCacheKey=()=>masonry?'window-bays':'eave-tiles'
    mat.onBeforeCompile=sh=>{
      sh.vertexShader='attribute vec3 bay;\n'+sh.vertexShader.replace('#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv.x*=abs(normal.z)>abs(normal.x)?bay.x:bay.y;\n'+
        (masonry?'vMapUv.y=(3.-bay.z+vMapUv.y)*.25;':''))
    }
    return mat
  }
  const tile=inkMaterial(tiles,false),facade=inkMaterial(walls,true)
  // Local axes along the facade and out from it. Winding also works on the
  // reflected camera. Creases are intentional, especially on the bargeboards.
  function sculpt(fn){
    const xyz=[],uv=[],col=[],ix=[],color=new T.Color()
    function quad(a,b,c,d,tint=0xffffff,u=0,v=.002,U=1,V=.998){
      const n=xyz.length/3
      for(const p of [a,b,c,d])xyz.push(...p)
      uv.push(u,v,U,v,U,V,u,V)
      for(let k=0;k<4;k++)col.push(...color.set(tint).toArray())
      ix.push(n,n+1,n+2,n,n+2,n+3)
    }
    for(let i=0;i<4;i++){
      const x=cos(i*PI/2),z=sin(i*PI/2)
      fn(quad,(u,y,v)=>[x*u+z*v,y,x*v-z*u],i)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
    geo.setIndex(ix);geo.computeVertexNormals()
    return geo
  }
  const room=sculpt((q,p)=>{
    q(p(-.5,0,.5),p(.5,0,.5),p(.5,1,.5),p(-.5,1,.5))
  })
  // Four curved runs of barrel tile meet in a raised rib. The short
  // terminal section is swept upward twice as steeply as the main slope.
  function roof(crown,far=false){
    return sculpt((q,p,face)=>{
      function surface(u,r,lift=0){
        const ax=crown?.353:.30,az=crown?.353:.30
        const w=.5-(.5-(face%2?az:ax))*r
        const d=.5-(.5-(face%2?ax:az))*r
        const flare=(crown?.435:.59)*Math.pow(abs(u),4.5)*Math.pow(1-r,2.7)
        return p(u*w,.19*r+.81*r*r+flare+lift,d)
      }
      const us=far?[-1,-.62,.62,1]:[-1,-.92,-.75,-.48,0,.48,.75,.92,1]
      const rs=far?[0,1]:crown?[0,.32,.58,.8,1]:[0,.54,1]
      for(let i=1;i<us.length;i++){
        const a=us[i-1],b=us[i]
        for(let k=1;k<rs.length;k++){
          const r=rs[k-1],s=rs[k]
          q(surface(a,r),surface(b,r),surface(b,s),surface(a,s),0xffffff,(1+a)/2,r*.985+.005,(1+b)/2,s*.985+.005)
        }
        if(far){
          if(crown)q(surface(a,1),surface(b,1),p(0,1,0),p(0,1,0),0xbccccd)
          continue
        }
        const edge=(y,z,c)=>q(surface(a,0,y),surface(b,0,y),surface(b,0,z),surface(a,0,z),c,0,.38,1,.41)
        edge(-.15,-.045,0x5c4842);edge(-.045,-.01,0xfdd6a3)
        q(surface(a,0,-.15),surface(a,.52,-.3),surface(b,.52,-.3),surface(b,0,-.15),0x6c5750)
        if(crown){
          q(surface(a,1),surface(b,1),p(0,1,0),p(0,1,0),0xbccccd)
        }
      }
      if(far)return
      for(const s of sides){
        const line=(r,lift)=>surface(s,r,lift+(r===0?.12:0))
        for(let i=1;i<rs.length;i++){
          const a=rs[i-1],b=rs[i]
          q(surface(s*.963,a),line(a,.063),line(b,.063),surface(s*.963,b),0xfce7c9,0,.45,1,.47)
        }
        const y=crown?.435:.59
        q(p(s*.47,y-.16,.5),p(s*.52,y+.008,.52),p(s*.542,y+.47,.542),p(s*.498,y+.11,.50),0x6b6862)
        q(p(s*.494,y+.08,.50),p(s*.54,y+.42,.54),p(s*.542,y+.49,.542),p(s*.49,y+.15,.50),0xffe0a2)
      }
    })
  }
  const canopy=roof(false),crown=roof(true),farCrown=roof(true,true),farCanopy=roof(false,true)
  const lanternMap=paint(128,128,(g,r)=>{
    const tone=g.createLinearGradient(0,0,0,128)
    for(const [stop,c] of [[0,'#431408'],[.17,'#881f14'],[.43,'#d72a11'],[.61,'#d2270d'],[.85,'#901309'],[1,'#4f2215']])tone.addColorStop(stop,c)
    r(0,0,128,128,tone)
    for(let x=0;x<128;x+=16){r(x,0,1,128,'#5b1718bb');r(x+1,0,1,128,'#ffb17545')}
    for(let y=4;y<128;y+=7)r(0,y,128,1,'#1f15191f')
    r(0,21,128,2,'#deb56d');r(0,106,128,2,'#deb56d')
  })
  const lanternPaper=new T.MeshBasicMaterial({map:lanternMap})
  const lampGlobe=new T.SphereGeometry(.5,10,6)
  const fliers=new T.CylinderGeometry(.43,.5,1,8)
  function lantern(x,y,z,size){
    const s=size
    inst(lampGlobe,lanternPaper,x,y,z,s,s*1.27,s,0xffffff)
    inst(fliers,plain,x,y,z,.075*s,1.85*s,.075*s,ink)
    for(const k of sides)inst(fliers,plain,x,y+k*s*.58,z,.46*s,.16*s,.46*s,k===1?ink:gilt)
    inst(fliers,vermilion,x,y-1.03*s,z,.108*s,.72*s,.108*s,0x892013)
  }
  const nameMap=paint(512,1024,(g,r)=>{
    r(0,0,512,1024,'#3b3029')
    r(6,6,500,1012,'#bea573');r(15,15,482,994,'#302a25')
    g.fillStyle='#ffdfa1';g.font='bold 339px KaiTi,STKaiti,serif';g.textAlign='center'
    g.fillText('凌',256,418);g.fillText('霄',256,833)
    brush(g,0,0,512,1024,350)
  })
  const panel=new T.PlaneGeometry(),signMat=new T.MeshLambertMaterial({map:nameMap,side:T.DoubleSide})
  const sign=(x,y,z,size,angle)=>inst(panel,signMat,x,y,z,size,size*2,1,0xffffff,angle)
  const scrollArt={}
  function pennant(x,y,z,w,h,title,red){
    if(!scrollArt[title]){
      const texture=paint(256,1024,(g,r)=>{
        const base=red?'#852515':'#f4e4c2',line=red?'#f4d8a1':'#362d25'
        r(0,0,256,1024,base)
        for(const k of [0,1]){
          r(11+230*k,0,4,1016,line);r(20+213*k,26,2,961,line)
          r(0,27+948*k,256,7,line)
        }
        r(33,922,190,4,line);r(33,77,190,4,line)
        g.fillStyle=line;g.font='bold 188px KaiTi,STKaiti,serif';g.textAlign='center'
        for(let i=0;i<title.length;i++)g.fillText(title[i],128,258+i*234)
        r(144,802,60,60,red?'#e2c08b':'#a22915')
        g.font='44px KaiTi,serif';g.fillStyle=red?'#692112':'#f9deba';g.fillText('印',174,847)
        brush(g,0,0,256,1024,125)
      })
      scrollArt[title]=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide})
    }
    inst(panel,scrollArt[title],x,y-h*.5,z,w,h,1,0xffffff)
    for(const t of [0,h])box(x,y-t,z,w*1.11,.1,.14,ink)
    for(const t of sides)box(x+t*w*.42,y-h-w*.14,z,.07,w*.32,.07,cinnabar)
  }
  const robe=[0xfffff9,0xf4ece0,0xc0cdd1,0xe5e3cf,0xe0e4df]
  // One solid per hall. Keep the highest traversable surface near the
  // ridge and carry the overhanging eave on the outside of the footprint.
  function hall(x,z,w,d,h,kind,feature=false){
    const shell={x,z,w,d,h}
    buildings.push(shell)
    if(abs(x)-w*.5<22)facades.push(shell)
    const tower=h>34,keep=kind===3,shrine=kind===2
    const shade=pick(robe),painted=shrine?cinnabar:timber
    const thick=min(w,d),base=min(h*.17,keep?12:2.8)
    const ceremonial=feature&&h===89,books=feature&&h===71
    const levels=max(1,round((h-base)/(ceremonial?9:books?11.5:tower?rand(9,12):rand(7,9))))
    const each=(h-base)/levels
    const size=min(w,d)*.56
    const tileRise=min(each*.54,size*.44)
    const sweep=min(4.2,max(1.25,thick*.155))
    inst(room,facade,x,0,z,w+.27,base,d+.27,0xd1d1cc,0,3)
    box(x,base-.17,z,w+.65,.34,d+.65,0x595b54)
    const detailed=feature||(abs(x)<73&&z> -100&&z<310)
    const special=detailed||tower&&rnd()<.30
    for(let i=0;i<levels;i++){
      const top=i===levels-1
      const y=base+each*i,high=top?tileRise:tileRise*.74
      const spread=sweep*(top?1.29:(i%2?.96:1.05))
      const st=(tower?i/levels:.0)*(shrine?.14:.072)
      const ww=w*(1-st),dd=d*(1-st)
      const style=ceremonial||books&&i===levels-2?1:keep?(i===0?0:2):kind
      inst(room,facade,x,y,z,ww,each-(top?high*.64:high*.43),dd,shade,0,style)
      const eave=y+each-high
      inst(top?crown:canopy,tile,x,eave,z,top?w/.706:ww+2*spread,high,top?d/.706:dd+2*spread,shade)
      box(x,eave-.46,z,ww+.7,.53,dd+.7,ink)
      if(top){
        box(x,h-.09,z,(ww+spread*2)*.706,.165,(dd+spread*2)*.706,0x485253)
        box(x,h-.032,z,(ww+spread*2)*.54,.13,.38,0x222b2c)
        if(special)for(const k of sides){
          const end=x+k*(ww+2*spread)*.245
          box(end,h+.27,z,.49,.72,.49,ink)
          box(end+k*.25,h+.55,z,.54,.24,.42,gilt)
        }
      }
      if(top&&special){
        // Sculpted ridge ends leave the centre of the terrace open.
        for(const k of sides){
          const a=x+k*w*.47
          box(a,h+.36,z,.56,.81,.63,ink)
          box(a+k*.16,h+.73,z,.74,.31,.54,ink)
          box(a+k*.25,h+1.10,z,.26,.54,.25,ink)
          box(a+k*.23,h+1.38,z,.33,.17,.27,gilt)
        }
        if(ceremonial||h>100){
          const apex=z-d*.38,finial=x+w*.31
          const scale=ceremonial?1:.67
          // Place the finial off the landing line. Its raised plinth is also
          // a solid so dives and hook rays cannot pass through the metal.
          buildings.push({x:finial,z:apex,w:1.64,d:1.64,h:h+6.22*scale})
          box(finial,h+.25*scale,apex,1.59,.52*scale,1.59,ink)
          inst(fliers,plain,finial,h+3.06*scale,apex,.19,6.12*scale,.19,ink)
          for(let a=0;a<6;a++){
            const v=(1-a*.12)*scale
            inst(fliers,plain,finial,h+(.55+.67*a)*scale,apex,v*1.93,.39*scale,v*1.93,a%2?gilt:ink)
          }
          inst(lampGlobe,plain,finial,h+4.48*scale,apex,.83*scale,.98*scale,.83*scale,gilt)
          inst(lampGlobe,plain,finial,h+5.8*scale,apex,.53*scale,.84*scale,.53*scale,gilt)
        }
      }
      if(special||!i){
        if(i){
          box(x,y+.065,z,ww+1.12,.21,dd+1.12,ink)
          box(x,y+.205,z,ww+.49,.10,dd+.49,gilt)
        }
        for(const sx of sides)for(const sz of sides){
          const a=x+sx*(ww/2-.1),b=z+sz*(dd/2-.1)
          box(a,(eave+y)*.5,b,.53,eave-y+.4,.53,painted)
          if(detailed){
            box(a,eave-.85,b,.96,.37,.96,painted)
            box(a,eave-.64,b,1.5,.17,1.5,0xb29975)
            box(a,eave-.43,b,2.2,.22,2.2,ink)
          }
          if((top&&tower||detailed&&!(i%3))&&(!i||i===levels-1||i%2===0)){
            const s=min(.93,each*.086)*(tower?1.52:1)
            lantern(a+sx*spread*.77,eave+high*.07-s,b+sz*spread*.77,s)
          }
        }
      }
      if(detailed){
        const f=x>0?-1:1
        for(const sx of sides)for(const sz of sides){
          const signX=x+sx*(ww/2+.13),signZ=z+sz*(dd/2+.13)
          for(let it=1;it<4;it++){
            const v=it*.117
            box(signX,y+(eave-y)*.5,z+sz*dd*v,.29,eave-y,.29,painted)
            box(x+sx*ww*v,y+(eave-y)*.5,signZ,.29,eave-y,.29,painted)
          }
        }
        if((books||ceremonial)&&i>0&&(i===levels-1||i===levels-2||i===levels-4)){
          // Open gallery rail, timber corbels and white stone coping.
          const sideZ=z+dd*.5+1.07
          box(x,y+.7,sideZ,ww+2.4,.21,.28,0x30231b)
          box(x,y+.81,sideZ,ww+2.5,.08,.27,0xcab597)
          for(let n=-10;n<=10;n++){
            const p=x+n*(ww+2)*.05
            box(p,y+.42,sideZ,.16,.82,.18,painted)
            if(n%2===0)box(p,eave-.54,sideZ-.2,.47,.28,1.57,ink)
          }
        }
        if((books||ceremonial)&&top){
          const off=books?1:-1
          const outer=x+off*(w*.5-1.69)
          const edge=z+d*.5+4.32
          const width=books?2.42:1.62
          box(outer,eave-.21,edge-3.5,.19,.19,7.24,ink)
          pennant(outer,eave-.31,edge,width,width*3.94,books?'南煙閣':'藏經樓',!books)
        }
        if(i===0){
          const mid=x+f*(ww*.5+1.03)
          box(mid,eave-.41,z,2.5,.26,.19,ink)
          if(round(z/27)%3===0)sign(mid+f*.9,eave-2.07,z,1.57,0)
          else if(eave>4)pennant(mid+f*.9,eave-.57,z,1.14,4.38,x>0?'雲來客':'一壺春',x<0)
        }
      }
    }
  }
  // Orchard crowns are made of calligraphic, broken clusters. Crossed fans
  // give a silhouette on the lane, a third one keeps it full from above.
  const pine=paint(512,512,(g,r)=>{
    for(let i=0;i<73;i++){
      const a=rand(0,PI*2),b=Math.sqrt(rnd())*191,u=256+cos(a)*b,v=256+sin(a)*b*.79
      for(let k=0;k<65;k++){
        const dx=rand(-1,1),dy=rand(-1,1)
        g.fillStyle=pick(['#ede8cf','#b5c1ad','#d0d6c3','#81897e'])
        g.beginPath();g.ellipse(u+dx*44,v+dy*29,rand(3,17),rand(2,10),dx*.65,0,2*PI);g.fill()
      }
    }
  })
  const leaves=new T.MeshLambertMaterial({map:pine,side:T.DoubleSide,alphaTest:.45})
  const branch=new T.CylinderGeometry(.19,.46,1,5)
  function rod(a,b,w,c){
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const lean=new T.Quaternion().setFromUnitVectors(axis,dir.clone().normalize())
    inst(branch,plain,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,dir.length(),w,c,lean)
  }
  function tree(x,z,h,autumn){
    const core=[x+h*.11,h*.61,z+h*.06]
    const bend=[x-h*.028,h*.37,z+h*.045]
    rod([x,0,z],bend,h*.067,ink);rod(bend,core,h*.04,ink)
    for(const k of sides){
      const root=[x+h*.101*k,0,z-h*.035*k]
      rod(root,[x,h*.042,z+h*.019],h*.035,ink)
    }
    const a0=rand(0,6.28)
    const color=autumn?pick([0xbc4a2a,0x923926,0xbb612e]):pick([0x465a4f,0x526457,0x394d46,0x607160])
    for(let k=0;k<4;k++){
      const a=a0+k*2.19,b=k===0?.12:.36
      const end=[x+h*cos(a)*b,h*(1-k*.104),z+h*sin(a)*b]
      const tip=[end[0]+h*cos(a)*.12,end[1]+h*.11,end[2]+h*sin(a)*.09]
      rod(core,end,h*.031,ink)
      rod(end,tip,h*.018,ink)
      const w=h*rand(.48,.85)
      for(const r of [a,a+PI*.5,new T.Quaternion().setFromEuler(new T.Euler(-PI*.47,0,a))]){
        inst(panel,leaves,end[0],end[1],end[2],w,w*(typeof r==='number'?.5:.82),1,color,r)
      }
    }
  }
  // A three-bay covered footbridge matches the original east-west deck.
  // The centre opening is kept clear through the whole width of the span.
  for(const k of sides){
    box(16.15*k,2.96,48,2.1,5.92,4.5,0x757974)
    box(16.15*k,.72,48,2.77,1.44,5.3,0x535754)
    box(16.15*k,5.63,48,3.42,1.04,5.14,0x4c4640)
  }
  box(0,6.52,48,48,.74,6.7,ink)
  box(0,6.95,48,48,.14,6.72,0xcbbaa0)
  for(const k of sides){
    box(0,7.96,48+k*3.21,48,.12,.19,cinnabar)
    box(0,9.62,48+k*3.16,48,.34,.43,timber)
    for(let i=-7;i<=7;i++){
      box(i*3.25,8.27,48+k*3.16,.29,2.7,.29,timber)
      for(let n=0;n<5;n++)box(i*3.25+(n-2)*.58,7.4,48+k*3.19,.11,.98,.11,ink)
      if(i%2)lantern(i*3.25,8.94,48+k*3.57,.55)
    }
  }
  inst(crown,tile,0,9.7,48,51,1.98,8.95,0xf1eee3)

  // Deliberately asymmetric skyline along the middle valley. The two tall
  // nearby galleries give an immediate hold without blocking the horizon.
  for(const s of sides)for(const [l,r] of columns)for(const [a,b] of rows){
    const mid=(a+b)/2,remote=l>=584||a>=543||b<=-559
    const shrine=mid>150,garden=mid< -185
    const nx=!remote&&r-l>44?2:1,nz=remote?1:2
    const gap=remote?10:7.2,dx=(r-l-gap)/nx,dz=(b-a-gap)/nz
    const rich=l===14&&mid>57&&mid<300
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=s*(l+gap*.5+dx*(i+.5)),z=a+gap*.5+dz*(j+.5)
      const w=min(dx-gap,remote?38:29),d=min(dz-gap,remote?41:27)
      const high=(i+j+round(abs(mid)/76)+round(l/73)+(s<0?1:0))%2===0
      let h=high?rand(33,62):rand(11,24)
      if(garden)h=high?rand(21,39):rand(8,16)
      else if(shrine)h=high?rand(63,105):rand(15,43)
      else if(l>180)h=high?rand(46,91):rand(12,33)
      if(shrine&&abs(mid-366)<95&&high)h=rand(116,145)
      if(x<0&&l===14&&mid>300&&mid<390&&i===0&&j===0)h=142
      if(l===14&&mid>205&&mid<300){
        h=i===0?(j===0?(s>0?110:64):(s<0?118:47)):j===1?82:38
      }else if(l===14&&mid>146&&mid<204){
        h=s<0?[[47,71],[96,40]][i][j]:[[89,51],[37,63]][i][j]
      }else if(l===14&&mid>60&&mid<146){
        h=s<0?[[35,54],[71,106]][i][j]:[[54,28],[40,52]][i][j]
      }
      const kind=h>84?2:h>46?pick([0,2,3]):h<17?1:pick([0,1,2])
      hall(x,z,w,d,round(h),kind,rich)
    }
    if(!remote&&(rich||rnd()<.62)){
      const ox=l+1.7
      tree(s*ox,a+4,rand(6,11),rnd()<.17)
      if(rich||rnd()<.4)tree(s*(r-2),mid,rand(8,16),rnd()<.22)
      if(l===14){
        // Pearl strings along the eaves leave the main swing corridor free.
        const offset=s*(l+1.4)
        for(let n=0;n<3;n++){
          const pz=a+7+n*9
          box(offset,2.83,pz,.16,5.66,.16,ink)
          box(offset,5.53,pz,.68,.16,.49,ink)
          if(!n)continue
          for(let m=0;m<=4;m++){
            const y=5.47-.84*sin(m*PI/4)
            const start=[offset,y,pz-m*2.25]
            if(m<4)rod(start,[offset,5.47-.84*sin((m+1)*PI/4),pz-(m+1)*2.25],.071,ink)
            if(m>0&&m<4)lantern(offset,y-.51,pz-m*2.25,.58)
          }
        }
      }
    }
  }
  // Plum court. A separate sequence keeps the flight landmarks stable even
  // when the number of twigs or blossoms changes.
  let sap=1784299
  const bud=()=>((sap=Math.imul(sap,214013)+2531011>>>0)/4294967296)
  const blossom=paint(128,128,(g,r)=>{
    g.translate(64,64)
    for(let i=0;i<5;i++){
      g.rotate(2*PI/5)
      const v=31+bud()*5
      const wash=g.createLinearGradient(-6,3,6,55)
      wash.addColorStop(0,'#821514');wash.addColorStop(.62,'#ce2c20');wash.addColorStop(1,'#f27e5d')
      g.fillStyle=wash;g.beginPath();g.moveTo(0,4)
      g.bezierCurveTo(-32,v-7,-22,61,-2,53)
      g.bezierCurveTo(20,61,30,v-12,0,4);g.fill()
      for(let k=0;k<9;k++){
        r(bud()*23-11,bud()*18+26,2,3,bud()<.5?'#fff4d632':'#71190d35')
      }
    }
    g.strokeStyle='#571b12';g.lineWidth=2
    for(let k=0;k<11;k++){
      const v=11+bud()*10
      g.rotate(2*PI/11);g.beginPath();g.moveTo(0,0);g.lineTo(3,v);g.stroke()
      r(1,v-1,4,4,'#ffdb8c')
    }
  })
  const petals=new T.MeshBasicMaterial({map:blossom,alphaTest:.37,side:T.DoubleSide})
  const oldWood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const kerb=new T.CylinderGeometry(.5,.5,1,8)
  const blossoms=[]
  function floweringPlum(x,z,size,lean,spin){
    const xyz=[],inkWash=[],indices=[]
    for(const [width,y,h,c] of [[1.88,.055,.11,0x545657],[1.76,.18,.16,0x8e8d83],
      [1.91,.282,.08,0xbcb8a5],[1.58,.324,.014,0x333830]]){
      inst(kerb,plain,x,size*y,z,width*size,h*size,width*size,c,PI/8)
    }
    for(let n=0;n<9;n++){
      const a=n*2.44,r=(.41+.23*cos(n*4.6))*size,s=size*(.16+.08*sin(n*2.03))
      inst(lampGlobe,plain,x+r*cos(a),.34*size,z+r*sin(a),s*1.45,s*.74,s,0x596052,a)
    }
    const point=([u,h,v])=>new T.Vector3(x+size*(lean*u*cos(spin)-v*sin(spin)),h*size,z+size*(lean*u*sin(spin)+v*cos(spin)))
    function bough(guide,radius){
      const line=new T.CatmullRomCurve3(guide)
      const count=(guide.length-1)*(radius>.06?4:2)
      const frames=line.computeFrenetFrames(count,false)
      const sides=6,tint=new T.Color()
      for(let n=0;n<=count;n++){
        const t=n/count,p=line.getPointAt(t)
        const r=radius*size*(.052+Math.pow(1-t,.89))*(.87+.24*bud())
        for(let i=0;i<sides;i++){
          const a=i*PI/3+.11*sin(t*6)
          const q=p.clone().addScaledVector(frames.normals[n],cos(a)*r)
            .addScaledVector(frames.binormals[n],sin(a)*r*.89)
          const id=xyz.length/3,other=i===sides-1?id+1-sides:id+1
          xyz.push(q.x,q.y,q.z)
          tint.set(i===0?0x68554a:i===1?0x514039:i===4?0x201e21:0x362c27).multiplyScalar(.7+bud()*.58)
          inkWash.push(tint.r,tint.g,tint.b)
          if(n)indices.push(id-sides,other-sides,id,other-sides,other,id)
        }
      }
      return line
    }
    const trunk=bough([[0,-.08,0],[-.14,.41,.15],[.03,1.05,.31],[.49,1.53,.23],[.54,1.93,.16],[.39,2.2,.09],[.7,2.81,.03],[1.15,3.12,-.15],[1.82,3.27,-.22],[2.48,3.73,-.1],[2.79,4.04,.08],[3.51,4.18,.21],[4.18,4.63,.18]].map(point),.255)
    function bloom(line,t,scale){
      const pos=line.getPointAt(t)
      const radius=(.19+bud()*.205)*scale*size
      const q=new T.Quaternion().setFromEuler(new T.Euler((bud()-.5)*1.93,(bud()-.5)*2.62+spin,bud()*6.28))
      pos.y+=radius*.18
      inst(panel,petals,pos.x,pos.y,pos.z,radius,radius,1,bud()>.44?0xfff5e2:0xdfb7b2,q)
    }
    // Each guide is a single long brush stroke. Short tangential shoots
    // alternate sides; only some nodes of a flowering spur bear a blossom.
    function spray(start,control,width){
      const limb=bough([start,...control.map(point)],width)
      const cnt=width>.06?6:4
      for(let j=1;j<=cnt;j++){
        const f=(j+bud()*.34)/(cnt+1.4),p=limb.getPointAt(f),d=limb.getTangentAt(f)
        d.y+=j%2?.82:-.30;d.x+=lean*(bud()-.4)*1.44;d.z+=bud()*1.76-.88
        d.normalize().multiplyScalar((.51+bud()*.93)*size)
        const p1=p.clone().addScaledVector(d,.46);p1.y-=.08*size
        const p2=p.clone().addScaledVector(d,.71);p2.x+=.085*size
        const p3=p.clone().add(d);p3.y+=.15*size
        const twig=bough([p,p1,p2,p3],.019+bud()*.015)
        if(bud()>.31)bloom(limb,f,1)
        if(bud()>.38){
          bloom(twig,.42+bud()*.2,.87)
          if(bud()>.38)bloom(twig,.75,.61)
        }
        if(bud()>.38)bloom(twig,.94,.32)
      }
      bloom(limb,.97,.62)
    }
    const at=t=>trunk.getPoint(t)
    spray(at(3/12),[[-.35,1.86,.13],[-.62,2.39,.25],[-1.54,2.9,.44],[-2.07,3.46,.63],[-2.23,4.12,.57]],.132)
    spray(at(4/12),[[.73,2.21,.72],[1.27,2.49,1.51],[1.96,2.43,1.89],[3.41,3.03,2.08]],.073)
    spray(at(5/12),[[.27,2.99,-.46],[-.48,3.69,-.77],[-.54,4.65,-.96],[-.08,5.77,-1.15]],.105)
    spray(at(6/12),[[.67,3.55,.23],[1.22,4.22,.57],[1.41,5.07,.51],[1.96,5.87,.71],[2.56,6.16,.81]],.109)
    spray(at(7/12),[[1.67,3.79,-.97],[2.19,4.05,-1.15],[2.56,4.84,-1.57],[3.84,5.44,-2.17]],.069)
    spray(at(8/12),[[2.78,3.13,-.46],[3.96,3.47,-.81],[4.8,3.44,-.67],[5.79,3.75,-.89]],.076)
    spray(at(10/12),[[3.53,4.79,.26],[4.17,4.9,.39],[5.21,5.41,.32]],.041)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(inkWash,3))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const plum=new T.Mesh(geometry,oldWood)
    plum.name='梅影';plum.castShadow=plum.receiveShadow=true;scene.add(plum)
    for(let i=0;i<10;i++){
      const start=point([bud()*5-1.6,3.4+bud()*1.6,bud()*2.6-1.3])
      blossoms.push([start.x,start.y,start.z,bud(),.076+bud()*.078,0])
    }
  }
  for(const tree of [
    [-13.5,232,1.07,1,-.18],[15.4,215,1.27,-1,.64],
    [15.2,151,1.28,-1,.03],[-16.4,97,1.16,1,-.77],[14.2,39,.99,-1,-.41],
    [-13.8,-8,1.08,1,-.32],[14.64,-84,1.15,-1,.5],[-14.3,-260,1.31,1,.25]
  ])floweringPlum(...tree)

  // Windblown petals are tiny folded silhouettes, not a camera overlay.
  // Keep both the mountaintop horizon and the central sightline clear.
  for(const s of sides)for(let i=0;i<5;i++){
    blossoms.push([s*(3.7+bud()*4.9),77.2,249-i*3.54,(i*.24+bud()*.14)%1,.083+bud()*.078,1])
  }
  const flake=new T.BufferGeometry()
  flake.setAttribute('position',new T.Float32BufferAttribute([
    0,-.55,.23,-.31,-.02,.03,-.25,.34,.08,-.14,.45,.13,
    0,.39,.07,.18,.42,.12,.32,.19,.07,.25,-.19,.04,0,.05,-.11
  ],3))
  flake.setIndex([0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0,8])
  const drift=new T.InstancedMesh(flake,new T.MeshBasicMaterial({side:T.DoubleSide}),blossoms.length)
  drift.frustumCulled=false;drift.instanceMatrix.setUsage(T.DynamicDrawUsage)
  blossoms.forEach((_,i)=>drift.setColorAt(i,new T.Color(i%3===0?0x9f1f14:0xcb3723)))
  drift.name='落梅';scene.add(drift)
  const scale=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),color=new T.Color()
  for(const {geo,mat,items} of groups.values()){
    const mapped=mat===tile||mat===facade
    const g=mapped?geo.clone():geo
    const mesh=new T.InstancedMesh(g,mat,items.length)
    const bay=mapped?new Float32Array(items.length*3):null
    items.forEach(([x,y,z,w,h,d,c,angle,strip],i)=>{
      const rot=typeof angle==='number'?q.setFromAxisAngle(axis,angle):angle
      m.makeRotationFromQuaternion(rot).scale(scale.set(w,h,d)).setPosition(x,y,z)
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(c))
      if(mapped){
        const unit=mat===tile?6:9
        bay.set([max(1,round(w/unit)),max(1,round(d/unit)),strip],3*i)
      }
    })
    if(mapped)g.setAttribute('bay',new T.InstancedBufferAttribute(bay,3))
    mesh.receiveShadow=mat!==vermilion
    mesh.castShadow=mapped||mat===leaves||geo===unit
    if(geo===crown||geo===canopy){
      const lod=new T.LOD(),low=new T.InstancedMesh((geo===crown?farCrown:farCanopy).clone(),mat,items.length)
      low.geometry.setAttribute('bay',g.getAttribute('bay'))
      low.instanceMatrix=mesh.instanceMatrix;low.instanceColor=mesh.instanceColor
      mesh.computeBoundingSphere()
      lod.position.copy(mesh.boundingSphere.center)
      mesh.position.copy(lod.position).negate();low.position.copy(mesh.position)
      lod.addLevel(mesh,0);lod.addLevel(low,340,.075)
      scene.add(lod)
    }else scene.add(mesh)
  }
  groups.clear()
  const flutter=new T.Object3D()
  function update(dt,time){
    for(let i=0;i<blossoms.length;i++){
      const [x,y,z,p,size,high]=blossoms[i],t=(p+time*(high?.12:.16))%1
      const a=t*PI*2+i*1.4
      const length=size*min(1,t*8,(1-t)*8)
      flutter.position.set(x+t*(high?2.13:2.6)+.32*sin(a*1.8),
        y-(high?10.2:y)*t+.18*sin(a*2.35),z+.46*cos(a*1.4))
      flutter.rotation.set(.83*cos(a*2.37),a*1.57,.58+a*2.04)
      flutter.scale.setScalar(length)
      flutter.updateMatrix();drift.setMatrixAt(i,flutter.matrix)
    }
    drift.instanceMatrix.needsUpdate=true
  }
  update(0,0)
  return {blocks,facades,buildings,bounds,update,streetExtensions,avenues,crossings}
}
