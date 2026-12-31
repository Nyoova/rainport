// Rain Harbor. Metres, +Y up, north is -Z. Ground art is painted in
// world coordinates. All the surrounding buildings share one window atlas.
function createDistrict(scene,openWorld=false) {
  const T=THREE, blocks=[], PI=Math.PI, signs=[-1,1]
  const streetExtensions=[],facades=[],buildings=[]
  const bounds=openWorld?{minX:-576,maxX:576,minZ:-553,maxZ:535}:{minX:-136,maxX:136,minZ:-265,maxZ:78}
  // [centre, asphalt half-width]. The same grid drives the wet paint,
  // paving, building plots and street lights. Continue past the playable
  // perimeter so that a turnaround never exposes the back of the set.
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
  const onCrossing=(z,pad=0)=>crossings.some(([c,r])=>Math.abs(z-c)<r+pad)
  // Parking pockets are outside the flyable strip and between the fixed
  // shelters, lamp posts and railway footings.
  const bays=[[-67,53.5,-110,-138,-209,-254],[-66,53,-128,-182,-218,-263]]
  let seed=31936
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
  const stone=[],trim=[],lit=[],train=[],metal=[],glass=[],lamps=[],interior=[],pavers=[],lightHeads=[]
  const box=(x,y,z,w,h,d,c,batch=trim,a=0)=>batch.push([x,y,z,w,h,d,c,a])
  function batch(data,unlit=false,cast=false,material=null) {
    const mat=material||(unlit?new T.MeshBasicMaterial():new T.MeshLambertMaterial())
    // The original detailed junction is only visible on a handful of
    // routes. Allow frustum culling to retire it, also in the mirror pass.
    if(openWorld&&data.length>2000){
      const chunks=new Map()
      for(const item of data){
        const key=Math.round(item[0]/300)*16+Math.round(item[2]/300)
        if(!chunks.has(key))chunks.set(key,[])
        chunks.get(key).push(item)
      }
      const factor=data===lamps?4.8:data===lit?2.25:1
      for(const group of chunks.values())emit(group,mat,unlit,cast,factor)
      return
    }
    return emit(data,mat,unlit,cast,data===lamps?4.8:data===lit?2.25:1)
  }
  function emit(data,mat,unlit,cast,factor){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,data.length)
    const m=new T.Matrix4(),color=new T.Color()
    data.forEach(([x,y,z,w,h,d,c,a,tilt=0],i)=>{
      mesh.setMatrixAt(i,(tilt?m.makeRotationZ(tilt):m.makeRotationY(a)).scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
      mesh.setColorAt(i,color.set(c).multiplyScalar(factor))
    })
    mesh.castShadow=cast;mesh.receiveShadow=!unlit
    scene.add(mesh);return mesh
  }
  // Compress just the specular peak. A planar curtain wall otherwise
  // mirrors the directional light across every pane at the same angle.
  // Leave office lights in the emissive atlas at their original HDR level.
  function finish(properties,peak){
    const material=new T.MeshStandardMaterial(properties)
    material.defines={...material.defines,DISTRICT_PEAK:peak}
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',
        'totalSpecular *= DISTRICT_PEAK / (DISTRICT_PEAK + max3(totalSpecular));\n#include <transmission_fragment>')
    }
    return material
  }
  function sheet(w,h) {
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    return canvas.getContext('2d',{willReadFrequently:true})
  }
  function map(ctx,aniso=4) {
    const texture=new T.CanvasTexture(ctx.canvas)
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=aniso
    return texture
  }
  function ground() {
    const g=sheet(2048,2048),s=2048/80
    g.setTransform(s,0,0,s,1024,1024)
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    function circle(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,2*PI);g.fill()}
    rect(-40,-40,80,80,'#353b42')
    for(let i=0;i<2050;i++)rect(rand(-40,40),rand(-40,40),rand(.1,3),rand(.09,1.8),pick(['#2a354218','#9397990c','#cec8bc0b','#13243420']))
    // Repaired seams, blocky chips, tire rub and drains.
    for(let i=0;i<74;i++){
      let x=rand(-17,17),z=rand(-30,30),a=rand(0,6.28)
      g.strokeStyle='#2d374680';g.lineWidth=rand(.021,.054);g.beginPath();g.moveTo(x,z)
      for(let j=0;j<11;j++){
        a+=rand(-.97,.97);x+=Math.sin(a)*.21;z+=Math.cos(a)*.21
        g.lineTo(x,z)
      }
      g.stroke()
    }
    const white='#bebab4c2'
    for(let j=0;j<4;j++){
      g.save();g.rotate(j*PI/2)
      const w=j%2?10:14, start=j%2?14:10, stop=start+4.6
      for(const sign of signs){
        for(let x=1.97;x<w;x+=3.95)for(const k of signs){
          for(let t=0;t<4;t++)rect(x*sign+.85*k+rand(-.18,.18),start-5,rand(.15,.42),42,'#2d37430f')
        }
        rect(w*sign-.73*sign,start+.4,.12*sign,40,'#c3c5bfa5')
        rect(w*sign-.32*sign,start,.32*sign,40,'#283549a8')
        for(let z=start+5;z<40;z+=11){
          rect(w*sign-.61*sign,z,.52*sign,1.1,'#263442')
          for(let i=0;i<7;i++)rect(w*sign-.59*sign,z+.10+i*.14,.46*sign,.058,'#748489')
        }
        rect(.115*sign,stop,.118*sign,40,'#be873bdb')
        for(let x=4.1;x<w-2;x+=4.1)for(let z=stop+.45;z<40;z+=5.2)rect(x*sign,z,.135*sign,2.74,white)
      }
      // Pedestrian stripes and lane arrows.
      for(let x=1-w;x<w-.1;x+=.91)rect(x-.235,start+1.02,.47,2.28,white)
      rect(.28,stop-.36,w-1.02,.29,white)
      for(let x=2.05;x<w-2;x+=4.1){
        g.save();g.translate(x,stop+6.4);g.scale(.74,.84)
        g.beginPath();g.moveTo(0,-1.22);g.lineTo(.77,.23);g.lineTo(.16,-.05)
        g.lineTo(.16,1.88);g.lineTo(-.16,1.88);g.lineTo(-.16,-.05);g.lineTo(-.77,.23)
        g.fillStyle=white;g.fill();g.restore()
      }
      for(let n=0;n<1450;n++)rect(rand(-w,w),rand(start+.65,stop),rand(.02,.22),rand(.03,.19),'#222c3670')
      g.restore()
    }
    for(const [x,z] of [[7,5],[-4,-8],[4.1,-21],[-9.6,21],[13.2,-2],[-18,3]]){
      circle(x,z,.59,'#404753');circle(x,z,.544,'#87918e');circle(x,z,.49,'#293748');circle(x,z,.46,'#455260')
      for(let j=0;j<24;j++)circle(x+.4*Math.cos(j*PI/12),z+.4*Math.sin(j*PI/12),.033,'#1d2c39')
      for(let j=0;j<5;j++)rect(x-.21,z-.21+j*.1,.42,.048,'#253344')
    }
    for(let i=0;i<86000;i++)rect(rand(-34,34),rand(-38,38),rand(.017,.09),rand(.02,.065),pick(['#080f1954','#c5c4c82a','#1622354f']))
    for(let i=0;i<280;i++){
      const x=pick(signs)*(14-rnd()**3*11),z=rand(-33,33)
      if(Math.abs(z)<9&&Math.abs(x)<9)continue
      g.save();g.translate(x,z);g.rotate(rand(0,6))
      rect(-.04,-.01,.13,.09,'#34283972')
      rect(-.07,-.05,.13,.09,pick(['#644639','#735741','#82593c','#847455']))
      g.restore()
    }
    const m=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({map:map(g,8),emissive:0x0a101a}))
    m.name='street';m.rotation.x=-PI/2;m.position.z=-7;m.receiveShadow=true;scene.add(m)
    // Reuse the original intersection as a nine-slice atlas. Lane widths
    // stay aligned through the kerbs, with no stacked planes at junctions.
    const xyz=[],uv=[],indices=[]
    function cuts(list,i,sourceRadius,origin){
      const [c,r]=list[i]
      function seam(dir){
        const neighbour=list[i+dir]?.[0]
        if(c===origin||neighbour===undefined)return c+dir*40
        return neighbour===origin?origin-dir*40:(neighbour+c)/2
      }
      return [[seam(-1),-40],[c-r,-sourceRadius],[c+r,sourceRadius],[seam(1),40]]
    }
    for(let i=0;i<avenues.length;i++)for(let j=0;j<crossings.length;j++){
      if(!avenues[i][0]&&crossings[j][0]===-7)continue
      const xs=cuts(avenues,i,14,0),zs=cuts(crossings,j,10,-7),start=xyz.length/3
      for(const [z,v] of zs)for(const [x,u] of xs){
        xyz.push(x,-z-7,0)
        uv.push(.5+u/80,.5-v/80)
      }
      for(let row=0;row<3;row++)for(let col=0;col<3;col++){
        const n=start+row*4+col
        indices.push(n,n+4,n+1,n+1,n+4,n+5)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices);geo.computeVertexNormals()
    const ext=new T.Mesh(geo,m.material)
    ext.name='street-grid';ext.receiveShadow=true
    // The mirror pass hides the parent and its extension together.
    m.add(ext);streetExtensions.push(ext)
    // Backfill only beyond the atlas. Even a small depth bias on one
    // giant slab under the grid can hide the puddles at flight height.
    for(const s of signs){
      if(openWorld){
        box(932*s,-.2,-9,288,.32,1516,0x343b43)
        box(0,-.2,-9+902*s,2152,.32,288,0x343b43)
      }else{
        box(300*s,-.18,-87,156,.32,536,0x343b43)
        box(0,-.18,-87+346*s,756,.32,156,0x343b43)
      }
    }
    const palette=[0x505860,0x5e6267,0x585e62,0x595f65]
    for(const s of signs)for(const [l,r] of columns)for(const [a,b] of rows){
      const w=r-l,d=b-a,cx=s*(l+r)/2,cz=(a+b)/2
      box(cx,-.074,cz,w,.18,d,0x282f34)
      const central=l===14&&(a===3||b===-17)
      // Slightly recessed pavement within each plot. End it at the actual
      // street edge, never continuing a kerb across a side road.
      box(cx,.018,cz,w-.08,.019,d-.08,0x4d555c,pavers)
      if(!openWorld&&b===-246){
        const n=Math.round((w-6)/5),tile=(w-6)/n
        for(let i=0;i<n;i++)for(let j=0;j<5;j++){
          const tint=j===3?0x414953:palette[(i*3+j)%4]
          box(s*(l+3+(i+.5)*tile),.032,b-3-j*4,tile-.08,.012,3.93,tint,pavers)
        }
      }
      for(const side of signs){
        const x=side<0?l:r,z=side<0?a:b
        if(l===14&&side===-1){
          const step=central?1.5:3
          for(let j=0;j<d;j+=step){
            const span=Math.min(d-j,step),at=a+j+span*.5
            const pocket=bays[s<0?0:1].some(park=>Math.abs(at-park)<2.95)
            const width=pocket?3:6
            if(central){
              for(let q=pocket?2:0;q<4;q++)
                box(s*(14.75+1.5*q),.019,at,1.47,.026,span-.025,pick(palette),pavers)
            }else box(s*(20-width*.5),.019,at,width-.026,.026,span-.025,pick(palette),pavers)
            box(s*(pocket?17.13:14.13),.014,at,.26,.068,span-.025,0x787d81,pavers)
          }
        }else box(s*(x-side*.13),.014,cz,.26,.068,d-.03,0x757c81,pavers)
        if(central){
          for(let u=6;u<w;u+=1.5)for(let v=0;v<4;v++){
            const span=Math.min(w-u,1.5)
            box(s*(l+u+span*.5),.019,z-side*(.75+1.5*v),span-.025,.026,1.47,pick(palette),pavers)
          }
        }
        box(cx,.012,z-side*.13,w-.04,.068,.26,0x787d81,pavers)
        for(const edge of [l+2.1,r-2.1])
          box(s*edge,.033,z-side*.71,2.9,.009,.5,0x8b6240)
        if(l===14)box(s*14.67,.032,z-side*2.24,.5,.009,3.16,0x8b6240)
      }
    }
  }
  ground()
  // Office walls share one atlas. Its diffuse layer carries the reflected
  // skyline while its emissive layer contains individual fixtures and rooms.
  const skin=sheet(2048,2048),glow=sheet(2048,2048),pts=[],uv=[],faces=[]
  for(let k=0;k<4;k++){
    const cx=(k%2)*1024,cy=(k>>1)*1024
    for(const g of [skin,glow]){g.save();g.translate(cx,cy)}
    const paint=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    paint(glow,0,0,1024,1024,'#000')
    paint(skin,0,0,1024,1024,'#161e29')
    const rim=['#3a4550','#333d47','#273746','#424b53'][k]
    const top=['#65798b','#7794a9','#69839c','#6e7e88'][k]
    const dark=['#141d28','#192532','#19212a','#141e28'][k]
    const tint=new T.Color(top),night=new T.Color(dark)
    const horizon=Array.from({length:6},()=>rand(4,19))
    for(let j=0;j<24;j++){
      let level=rand(.024,.65)
      for(let i=0;i<16;i++){
        if(i%4===0)level=rand(.035,.68)
        const x=i*64+2,y=j*42+3,w=60,h=35
        const active=rnd()<.69,br=active?level:rand(.005,.038)
        const row=horizon[Math.floor(i/3)],glint=Math.max(.02,(row-j+6)/20)*rand(.53,.91)
        const c=night.clone().lerp(tint,Math.min(.95,glint))
        paint(skin,x,y,w,h,'#'+c.getHexString())
        paint(skin,x+1,y,w-1,h*.32,'#11191f33')
        paint(skin,x,y,rand(3,13),h,'#98b6cb0e')
        paint(skin,x-2,y-3,64,2,rim)
        paint(skin,x+60,y,1.5,h,'#b5c4d642')
        if(j>row){
          paint(skin,x+13,y,1.6,h,'#0207087a')
          paint(skin,x,y+28,w,2,'#08121c61')
        }
        const g=glow
        g.save();g.globalAlpha=br
        paint(g,x,y,w,h,'#4c3832')
        paint(g,x,y+10,w,20,'#735441')
        paint(g,x,y+10,rand(7,36),20,'#856550')
        if(i%4===1)paint(g,x+34,y,6,h,'#302e2a')
        // desks, monitors, backlit partitions
        for(let n=0;n<3;n++){
          const a=x+rand(1,40),b=y+rand(23,29)
          paint(g,a,b,rand(7,19),y+h-b,'#151921')
          paint(g,a+1,b-3,7,4,'#1d2025')
        }
        g.globalAlpha=1
        if(br>.15){
          const lamp=pick(['#ffe5c9','#f7d3af','#fff2d8','#e4dbcf','#ffdab8'])
          const v=rand(2,7)
          paint(g,x+6,y+v,rand(12,23),rand(1.7,3.6),lamp)
          if(rnd()<.7)paint(g,x+38,y+v,14,2,lamp)
          paint(g,x+23,y+v+5,11,1.5,'#b19377')
        }
        if(rnd()<.09){
          const height=rand(8,24)
          paint(g,x,y,w,height,'#111315')
          for(let n=0;n<height;n+=3)paint(g,x,y+n,w,.9,'#392f28')
        }
        for(const ctx of [g,skin]){
          paint(ctx,x+29,y,2,h,'#10161c')
          if(k%2===0)paint(ctx,x,y+h-7,w,1,'#0a131c')
        }
        g.restore()
      }
    }
    skin.restore();glow.restore()
  }
  function quad(x,y,z,w,h,a,u,v,r,t){
    const n=pts.length/3,dx=Math.cos(a)*w/2,dz=-Math.sin(a)*w/2
    pts.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz)
    uv.push(u,v,r,v,r,t,u,t);faces.push(n,n+1,n+2,n,n+2,n+3)
  }
  function flush(material){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(faces.slice());geo.computeVertexNormals()
    scene.add(new T.Mesh(geo,material))
    pts.length=faces.length=uv.length=0
  }
  const iron=0x1a232b,steel=0x3e4851
  // Freight sheds, copper works, the blue glass district, and the
  // southern observatories share four families of aviation markings.
  const ward=(x,z)=>z< -185?0:z>150?3:x< -182?1:x>182?2:4
  const accents=[0xf9bb58,0xff753d,0x5af7f7,0xff628f,0xbad9ef]
  function tower(x,z,w,d,h,k,near=true){
    const frame=[0x34414c,0x252e38,0x2e3e49,0x433d3b][k]
    // Store every footprint once. facades remains the original avenue's
    // subset, while buildings exposes all four faces of every tower.
    const shell={x,z,w,d,h}
    buildings.push(shell)
    const frontage=Math.abs(x)-w/2
    const streetFacing=frontage>=16&&frontage<=21
    if(streetFacing)facades.push(shell)
    const entry=near?5.4:0,rows=Math.max(1,Math.round((h-entry)/3.48)),pitch=(h-entry)/rows
    const bodyTop=openWorld?h-.24:h
    box(x,(bodyTop+entry)/2,z,w,bodyTop-entry,d,iron)
    if(near){
      box(x,2.71,z,w-8.6,5.38,d-8.6,0x171c20)
      box(x,.12,z,w,.2,d,0x22282d,metal)
      box(x,5.25,z,w+.13,.32,d+.13,0x433d37)
    }
    if(!openWorld||z>=-185||h>=23)for(const s of signs){
      side(x,z+s*(d/2+.045),w,s>0?0:PI,near&&(s*z<0||Math.abs(z)<22))
      side(x+s*(w/2+.045),z,d,s*PI/2,near&&(s*x<0||Math.abs(x)<23))
    }
    function side(cx,cz,span,a,detailed=near){
      const columns=Math.round(span/1.96)
      const u0=(k%2)*.5+.001,v0=.5-(k>>1)*.5+.008
      const step=span/columns
      for(let j=0;j<rows;j+=24){
        const count=Math.min(24,rows-j)
        quad(cx,entry+j*pitch,cz,span,count*pitch,a,u0,v0,u0+Math.min(.498,columns*.03125),v0+count*42/2048-.001)
      }
      if(!detailed){
        if(near)box(cx-Math.sin(a)*.16,2.6,cz-Math.cos(a)*.16,span,5.14,.28,frame,trim,a)
        return
      }
      function detail(dx,y,dz,width,height,depth,c,batch=trim){
        box(cx+Math.cos(a)*dx+Math.sin(a)*dz,y,cz-Math.sin(a)*dx+Math.cos(a)*dz,width,height,depth,c,batch,a)
      }
      for(let j=0;j<=columns;j++){
        const q=(j/columns-.5)*(span-.1),structural=j===0||j===columns||j%5===0
        // Double extrusion catches the light on the mullion edge.
        detail(q,h*.5,.072,structural?.31:.091,h,.205,frame,metal)
        detail(q-.036,h*.5,.177,.031,h,.03,0x69717a,metal)
        if(j===columns)continue
        const mid=q+step*.5
        if(j%5===2)detail(mid,2.38,.08,.08,4.62,.095,frame)
        const warm=pick([0x70513e,0x634737,0x483b35,0x493c35,0x323432,0x896752])
        // Recessed lobby. The same room remains visible around the corner.
        if(Math.abs(mid)<span/2-3.5){
          detail(mid,2.5,-4.13,step+.06,4.95,.12,warm,interior)
          detail(mid+step*.46,2.6,-3.98,.18,4.97,.15,0x322e2a)
          if(j%4!==1){
            detail(mid,4.96,-2.62,1.17,.048,.46,0xffdec3,lit)
            detail(mid,4.96,-.77,.96,.048,.39,0xffe9cb,lit)
          }
          if(j%3){
            detail(mid,.85,-2.48,1.85,.16,.88,0x55473f)
            detail(mid,.49,-2.62,1.68,.76,.61,0x1d252c)
            detail(mid+.1,1.24,-2.47,.75,.48,.09,0x14181c)
            detail(mid+.1,1.24,-2.4,.61,.38,.04,0x344656,interior)
            detail(mid+.1,.97,-2.45,.06,.15,.08,steel)
          }else{
            detail(mid,1.28,-3.88,1.48,2.22,.13,0x191f27)
            for(let t=0;t<4;t++)detail(mid,.62+t*.47,-3.75,1.35,.07,.26,0xa07b57)
          }
        }
      }
      detail(0,2.55,.005,span-.15,4.92,.046,0x324454,glass)
      for(const y of [.33,3.43,4.65])detail(0,y,.09,span,.108,.1,frame,metal)
      detail(0,5.11,.18,span+.24,.85,.69,0x212932,metal)
      detail(0,5.48,.37,span+.65,.095,.95,steel,metal)
      detail(0,4.61,.34,span-.38,.07,.48,0x121b23)
      for(let j=1;j<rows;j++){
        const major=j%6===0,level=entry+j*pitch
        detail(0,level,.055,span,major?.6:.31,major?.44:.22,frame,metal)
        detail(0,level-.16,.13,span,.075,.23,0x111820)
        if(major&&j<20){
          for(let r=0;r<4;r++)detail(0,level-.21+r*.14,.3,span,.045,.11,0x646668,metal)
        }
      }
      if(k%2===0)for(let j=0;j<columns;j+=4){
        const dx=(j-columns/2+1)*step
        detail(dx,4.28,.38,1.97,.27,.39,0x141c24)
        detail(dx,4.24,.57,1.37,.065,.05,0xf6cd9a,lit)
      }
    }
    if(openWorld){
      // The flight solver and the artwork use the very same flat top.
      // Keep the antennae and plant rooms out of the traversable deck.
      const style=ward(x,z),light=accents[style]
      box(x,h-.26,z,w+.36,.48,d+.36,steel,metal)
      box(x,h-.62,z,w+.28,.19,d+.28,light,lit)
      if(style===2||style===3){
        for(const s of signs){
          const height=style===3?h*.64:h*.36
          box(x+s*w*.5,h-height*.5-.7,z+s*d*.5,.22,height,.22,light,lit)
        }
      }
      return
    }
    box(x,h,z,w+.6,.36,d+.6,steel,metal)
    box(x,h+1.28,z,w*.78,2.23,d*.74,0x252d33)
    box(x,h+3.15,z,w*.41,2.2,d*.52,0x3c464f)
    if(rnd()<.65){
      box(x,h+7.4,z,.19,10,.19,iron)
      box(x,h+12.45,z,.21,.19,.21,0xf95537,lamps)
    }
  }
  function buildWards(){
    for(const s of signs)for(const [l,r] of columns)for(const [a,b] of rows){
      if(l===14&&(a===3||b===-17))continue
      const at=(a+b)*.5,belt=ward(s*(l+r)*.5,at)
      const far=l>=584||a>=543||b<=-559
      // Give the piers and the foundries long roofs. Break the south
      // skyline into smaller paired needles separated by service alleys.
      const split=r-l>45&&(l===14||belt===3||belt===2&&rnd()<.65)
      const nx=far||!split?1:2,nz=far?1:2
      const gap=rand(5.6,8.4),stepX=(r-l-8+gap)/nx,stepZ=(b-a-8+gap)/nz
      const tooth=(Math.floor(Math.abs(at)/75)+(s<0?1:0)+Math.round(l/76))%2
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
        const w=stepX-gap-rand(.1,2.5),d=stepZ-gap-rand(.1,2.5)
        const x=s*(l+4+stepX*(i+.5)-gap*.5),z=a+4+stepZ*(j+.5)-gap*.5
        const high=(i+j+tooth)%2===0
        let h
        switch(ward(x,z)){
          case 0:
            // Low sheds alternate with hoist houses high enough to
            // catch the next line all the way down to the waterfront.
            h=high?rand(26,40):rand(8,18)
            if(z< -455&&!high)h=rand(8,12)
            if(z> -246)h+=8
            break
          case 1:h=high?rand(48,76):rand(15,34);break
          case 2:h=high?rand(83,113):rand(35,57);break
          case 3:{
            const crown=Math.abs(z-355)<88
            h=high?rand(crown?121:94,crown?145:122):rand(49,84)
            if(l===14&&i===0&&high&&a===306)h=145
            break
          }
          default:h=high?rand(72,98):rand(39,64)
        }
        tower(x,z,w,d,Math.round(h),pick([0,1,2,3]),false)
      }
    }
  }
  function markRoofs(){
    // One sheet for all the flat aviation paint, inset skylights and
    // street-level loading bays. The lights occupy a separate mask so
    // wet concrete remains readable underneath the runway lamps.
    const size=384,g=sheet(size*4,size*4),light=sheet(size*4,size*4)
    for(let col=0;col<4;col++)for(let row=0;row<4;row++){
      const signal=['#ffb650','#ff8b52','#65e8ff','#ff719e'][col]
      const paint=['#dfa461','#c96441','#4cb6ca','#ba5568'][col]
      const deck=['#454d55','#514947','#364757','#414152'][col]
      const rect=(x,y,w,h,c,emit=false)=>{
        g.fillStyle=c;g.fillRect(x,y,w,h)
        if(emit){light.fillStyle=c;light.fillRect(x,y,w,h)}
      }
      for(const ctx of [g,light]){
        ctx.save();ctx.translate(col*size,row*size)
        ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip()
        ctx.fillStyle='#000';ctx.fillRect(0,0,size,size)
      }
      rect(0,0,size,size,deck)
      for(let x=0;x<size;x+=32)for(let y=0;y<size;y+=32){
        rect(x,y,32,1,'#1e232955')
        rect(x,y,1,32,'#12162652')
        rect(x+2,y+2,29,29,pick(['#b4bdd109','#131d280a','#ceced40b']))
      }
      for(let i=0;i<1450;i++)rect(rnd()*size,rnd()*size,rand(1,4),rand(1,3),pick(['#161d2924','#a7a7bc16']))
      if(row===3){
        // The dock walls have shutters, warning stripes and a lit
        // clerestory in place of an office slab of miniature windows.
        rect(0,0,384,72,'#26333e')
        rect(0,66,384,13,paint)
        for(let x=0;x<384;x+=12)rect(x,80,2,290,'#20263688')
        for(let x=12;x<373;x+=24){
          rect(x,17,21,34,'#171d22')
          rect(x+1,19,19,30,pick(['#897052','#364450','#637782','#626666']),true)
        }
        for(const x of [24,212]){
          rect(x,142,148,242,'#1a232b')
          rect(x+6,149,136,217,'#2d3540')
          for(let j=0;j<33;j++)rect(x+7,150+j*6,134,2,'#454b51')
          rect(x+18,130,112,5,signal,true)
          rect(x+6,220,136,18,'#17202c')
          for(let j=0;j<4;j++)rect(x+11+j*32,223,28,12,'#546375')
          for(let j=0;j<5;j++){
            rect(x-6,295+j*15,7,7,paint)
            rect(x+148,295+j*15,7,7,paint)
          }
        }
      }else{
        for(let j=0;j<4;j++){
          for(const ctx of [g,light]){ctx.translate(size,0);ctx.rotate(PI/2)}
          rect(7,7,370,8,'#263440')
          rect(15,17,354,2,'#b2c4cba6')
          rect(20,21,49,4,paint);rect(21,21,4,49,paint)
          for(let x=30;x<370;x+=46)rect(x,9,8,3,signal,true)
        }
        if(row===0){
          for(const [r,w,c] of [[136,8,paint],[125,2,'#d5d9c9'],[85,2,'#909598']]){
            g.beginPath();g.arc(192,192,r,0,PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke()
          }
          for(let j=0;j<24;j++){
            const a=j*PI/12
            rect(190+149*Math.cos(a),190+149*Math.sin(a),5,5,signal,true)
          }
          rect(144,132,19,120,'#deded3');rect(221,132,19,120,'#deded3')
          rect(160,183,64,18,'#deded3')
        }else if(row===1){
          for(const x of [41,262]){
            rect(x,44,81,296,'#1d2937')
            for(let j=0;j<9;j++){
              rect(x+4,49+32*j,73,27,'#3d5364')
              rect(x+4,49+32*j,73,4,'#627782')
              rect(x+42,49+32*j,3,26,'#1f2e3a')
            }
          }
          rect(135,49,4,286,paint);rect(245,49,4,286,paint)
          for(let j=0;j<4;j++)rect(189,50+77*j,6,52,'#c1c6ca99')
        }else{
          for(const y of [44,308]){
            for(let x=41;x<330;x+=15)rect(x,y,9,30,'#19252f')
            rect(38,y+12,308,5,'#667480')
          }
          for(const x of [39,334]){
            rect(x,105,10,174,paint)
            for(let i=0;i<4;i++)rect(x+2,113+i*45,6,23,signal,true)
          }
          for(let i=0;i<3;i++){
            g.beginPath();g.moveTo(134,165+i*51);g.lineTo(192,127+i*51);g.lineTo(250,165+i*51)
            g.strokeStyle=i===0?paint:'#83909b';g.lineWidth=10;g.stroke()
          }
        }
      }
      g.restore();light.restore()
    }
    for(const {x,z,w,d,h} of buildings){
      const col=ward(x,z)%4,u=col*.25+.002
      const ratio=Math.min(w,d)/Math.max(w,d)
      const row=ratio>.69&&rnd()<.36?0:rnd()<.5?1:2,v=.75-row*.25+.002
      const dx=w/2+.18,dz=d/2+.18,n=pts.length/3
      pts.push(x-dx,h,z+dz,x+dx,h,z+dz,x+dx,h,z-dz,x-dx,h,z-dz)
      uv.push(u,v,u+.246,v,u+.246,v+.246,u,v+.246)
      faces.push(n,n+1,n+2,n,n+2,n+3)
      if(z< -185&&h<23){
        for(const a of [0,PI/2,PI,3*PI/2]){
          const span=a%PI===0?w:d,len=a%PI===0?d:w
          const count=Math.max(1,Math.round(span/19))
          for(let i=0;i<count;i++){
            const off=span*((i+.5)/count-.5)
            quad(x+Math.sin(a)*(len*.5+.04)+Math.cos(a)*off,0,z+Math.cos(a)*(len*.5+.04)-Math.sin(a)*off,
              span/count,h-.32,a,u,.002,u+.246,.248)
          }
        }
      }
    }
    flush(finish({map:map(g,8),emissiveMap:map(light,8),emissive:0xffffff,
      emissiveIntensity:1.62,roughness:.49,metalness:.19,envMapIntensity:.4},.18))
  }
  // The four landmark corners and the railway portals remain in place.
  // Beyond the junction no tower straddles a travel lane.
  for(const p of [
    [-31,-31,22,24,62,0],[32,-31,24,24,74,1],[-29,-56,21,24,95,2],[29,-55,21,22,52,0],
    [-31,16,22,23,68,1],[32,16,24,23,55,2],[-30,40,21,23,48,2],[31,40,22,23,84,1],
    [-55,-33,23,23,93,1],[57,-34,23,25,72,3],[-55,18,23,23,84,0],[57,17,23,21,62,2],
    [-55,-57,23,21,74,2],[56,-58,23,20,81,1],[-54,42,26.8,24,56,0],[55,41,25.8,25,97,2]
  ])tower(...p)
  const originalSeed=seed
  seed=240101
  if(openWorld)buildWards()
  else{
  for(const s of signs)for(const [l,r] of columns)for(const [a,b] of rows){
    if(l===14&&(a===3||b===-17))continue
    // The northern turnaround opens into a plaza in front of the last row.
    const back=b===-246?-268:b
    const nx=l===14?2:1,nz=b===-246?1:2
    const span=(r-l-8)/nx,depth=(back-a-8)/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      // Offset pairs towards the pavement so the inner service lanes
      // stay over four metres wide, even after accounting for corner trim.
      const w=span-rand(.6,2.1)-(nx>1?2.2:0),d=depth-rand(.8,2.7)-(nz>1?2.2:0)
      const x=s*(l+4+(i+.5)*span+2*(i-(nx-1)/2)),z=a+4+(j+.5)*depth+2*(j-(nz-1)/2)
      const k=pick([0,1,2,3]),h=rnd()<.27?rand(86,123):rand(43,79)
      tower(x,z,w,d,h,k,false)
    }
  }
  // End the long sight lines behind the fog. No cap in the playable grid.
  for(const s of signs){
    for(const [z] of crossings)
      tower(s*211,z,20,29,rand(46,116),pick([0,1,2,3]),false)
    for(const [a,b] of rows)
      tower(s*212,(a+b)/2,26,Math.min(40,b-a-13),rand(48,101),3,false)
    for(const x of [43,105,155])
      tower(s*x,-342,x===43?36:19,24,rand(58,115),1,false)
  }
  for(const [x] of avenues){
    tower(x,-349,27,19,rand(58,109),2,false)
    if(x)tower(x,169,24,19,rand(44,84),1,false)
  }
  seed=originalSeed
  tower(0,98,18,19,40,1,false)
  }
  flush(finish({map:map(skin,8),emissiveMap:map(glow,8),emissive:0xffffff,
    emissiveIntensity:2.35,roughness:.31,metalness:.28,envMapIntensity:.41},.155))
  if(openWorld){
    markRoofs()
    seed=originalSeed
  }
  // A second landmark identifies the return route when the camera turns.
  const navy=0x18222e
  if(!openWorld){
    box(0,41,98,15,2,16,steel)
    box(0,44,98,11,4,12,navy)
    box(0,47,98,6,2,8,steel)
    box(0,53,98,.45,11,.45,steel)
    box(0,58.56,98,.25,.25,.25,0xff4a2c,lamps)
  }
  const posters=sheet(2048,1024)
  function ad(id,x,y,z,w,h,a=0,twoSided=false){
    const u=(id%4)*.25,v=.5-(id>>2)*.5
    box(x-Math.sin(a)*.105,y+h/2,z-Math.cos(a)*.105,w+.11,h+.11,.19,0x101a22,metal,a)
    quad(x,y,z,w,h,a,u+.002,v+.003,u+.248,v+.497)
    if(twoSided)quad(x-Math.sin(a)*.21,y,z-Math.cos(a)*.21,w,h,a+PI,u+.002,v+.003,u+.248,v+.497)
  }
  for(const [i,title] of ['','PARK AV','N Y O O V A','WEST  42 ST','SUBWAY','R  A  I  N','B O O K S','HARBOR'].entries()){
    const g=posters
    g.save();g.translate(i%4*512,(i>>2)*512)
    g.fillStyle=['#131e2b','#0e302e','#621520','#102c26','#131923','#193358','#1f2021','#111722'][i]
    g.fillRect(0,0,512,512)
    g.textAlign='center';g.fillStyle=g.strokeStyle='#ffdfbb'
    if(!i){
      g.translate(256,256)
      for(let r of [233,218,171]){
        g.beginPath();g.arc(0,0,r,0,PI*2);g.lineWidth=r===218?6:2;g.stroke()
      }
      for(let j=0;j<60;j++){
        g.rotate(PI/30);g.fillRect(-3,183,6,j%5?10:24)
      }
      g.beginPath();g.moveTo(-98,-70);g.lineTo(0,0);g.lineTo(149,-85);g.lineWidth=11;g.stroke()
    }else if(i===5||i===7){
      const grad=g.createLinearGradient(32,0,430,512)
      grad.addColorStop(0,i===5?'#50829b':'#482445')
      grad.addColorStop(.6,i===5?'#ab355d':'#31598a')
      grad.addColorStop(1,'#172537')
      g.fillStyle=grad;g.fillRect(6,6,500,500)
      g.fillStyle=i===5?'#f58b7d':'#70c5d4';g.beginPath();g.arc(254,176,128,0,PI*2);g.fill()
      for(let j=0;j<18;j++){
        const h=rand(19,194)
        g.fillStyle=pick(['#282338','#2d344e','#21283d'])
        g.fillRect(25+j*26,352-h,26,h)
        for(let m=0;m<h-20;m+=10)if(rnd()<.5){g.fillStyle='#e29876';g.fillRect(27+j*26,342-m,6,5)}
      }
      g.fillStyle='#ebedf2';g.font='bold 72px Arial';g.fillText(title,256,440,425)
      g.font='19px Arial';g.fillText('T H E    M E T R O    S E R I E S',256,478)
    }else{
      if(i===1||i===3){g.lineWidth=7;g.strokeRect(11,24,490,464)}
      g.scale(1,4)
      g.fillStyle=i===4?'#a8b4ba':'#d6cdc1'
      g.font='bold 88px Arial';g.fillText(title,256,94,452)
    }
    g.restore()
  }
  if(!openWorld)ad(0,0,18,88,10,10,PI)
  ad(2,-24,4.61,-18.28,5.4,.91)
  ad(6,25,4.6,-18.27,5.9,.93)
  ad(4,-19.34,4.62,-26,5.66,.78,PI/2)
  const blade=(id,s,wall,y,z,w,h,reverse=false)=>{
    const x=s*(wall-.38-w/2)
    ad(id,x,y,z,w,h,reverse?PI:0,true)
    for(const v of [.14,.84])box(s*(wall-.23),y+h*v,z+(reverse?.14:-.14),.87,.17,.14,steel,metal)
  }
  blade(7,-1,18.5,7.6,-45.4,3.1,5.5)
  blade(5,1,18.5,8.2,-48,2.48,6)
  blade(5,-1,18.5,6.3,-62,2.08,4.8)
  ad(6,-25,4.6,3.78,6,.92,PI)
  ad(2,25,4.61,3.75,5.5,.9,PI)
  blade(7,1,20,7.3,26,2.7,4.3,true)
  ad(5,-19.22,6,18,3,5.3,PI/2)
  ad(4,-7.4,5.92,45,5.4,1.22,PI)
  // Backlit street kiosks on the north and south avenues.
  for(const s of signs)for(const z of [-40,-63,31,46]){
    const x=s*15.93
    box(x,1.6,z,1.84,3.2,.32,navy,metal)
    box(x,3.22,z,1.99,.18,.63,steel,metal)
    box(x,3.1,z-.33,1.65,.04,.08,0xffedd6,lit)
    ad(z<-20?7:5,x,.36,z+.24,1.53,2.5)
    ad(5,x,.36,z-.24,1.53,2.5,PI)
  }
  // Raised local line with a clear gap beneath the span. The train enters
  // the east tunnel before looping back to the west end of the track.
  const girder=0x303842,lightSteel=0x606d78
  box(0,6.87,48,48,1.02,5.3,girder)
  box(0,7.52,48,48,.32,5.6,lightSteel)
  box(0,6.42,48,48,.23,5.55,0x20374b)
  for(const s of signs){
    box(s*16.15,3.1,48,1.7,6.3,4.1,0x928e80)
    box(s*16.15,5.92,48,4.5,.9,5.1,0xa5a294)
    box(0,8.17,48+s*2.72,44,.12,.1,girder)
    box(0,7.72,48+s*1.13,44,.14,.12,navy)
  }
  for(let j=-14;j<=14;j++){
    box(j*1.5,6.96,45.29,.16,1.05,.18,lightSteel)
    box(j*1.5,7.94,45.28,.065,.63,.09,girder)
    if(!(j%4))box(j*1.5,6.18,45.53,.84,.1,.32,0xffda88,lit)
  }
  for(let j=-1;j<=1;j++){
    const x=j*13.45
    box(x,9.25,48,13.15,2.66,3,0x777b7c,train)
    box(x,10.71,48,12.45,.35,2.8,0xa7b5b5,train)
    box(x,8.66,48,13.22,.44,3.04,0x6a211e,train)
    for(let i=-4;i<=4;i++){
      box(x+1.435*i,9.69,48,1.22,1.12,3.07,0x163e57,train)
      box(x+1.435*i,10.12,46.44,1,.12,.05,0xffe1a1,train)
      if(Math.abs(i)===3){
        box(x+1.435*i,9.01,46.44,.09,2.3,.06,girder,train)
        box(x+1.435*i,7.84,48,2.07,.53,2.32,navy,train)
      }
    }
  }
  function obstacle(x,z,w,d,h){
    if(Math.abs(x)<19&&z>=-33&&z<=21)blocks.push({x,z,w,d,h})
  }
  function lamp(x,z,signal,reach=1){
    const dir=-Math.sign(x)
    box(x,.36,z,.32,.72,.32,iron,stone)
    box(x,.11,z,.44,.16,.44,steel,metal)
    box(x,.79,z,.26,.17,.26,steel,metal)
    box(x,3.34,z,.148,5.75,.148,iron,stone)
    box(x,6.09,z,.22,.29,.22,steel,metal)
    // Segmented swan neck, with each link meeting the previous one.
    let px=x,py=6.13
    for(let j=1;j<=9;j++){
      const t=j/9,xx=x+dir*reach*(.8*t+2.62*t*t),yy=6.13+3.22*t-1.68*t*t
      metal.push([(px+xx)/2,(py+yy)/2,z,Math.hypot(xx-px,yy-py)+.038,.103,.105,iron,0,Math.atan2(yy-py,xx-px)])
      px=xx;py=yy
    }
    box(px,py,z,.89,.16,.44,steel,metal)
    box(px,py-.09,z,.78,.16,.4,0xffdfb7,lamps)
    lightHeads.push([px,py-.1,z])
    box(px,py+.12,z,.54,.11,.3,iron)
    box(x,5.56,z,.18,.075,.18,steel)
    if(signal){
      // Two-way street blades and a US pedestrian signal.
      for(const turn of [0,1]){
        const yy=turn?4.33:3.87
        for(const s of signs)ad(turn?3:1,x+turn*s*.2,yy,z+(1-turn)*s*.2,1.86,.39,turn*PI/2+(s<0?PI:0))
      }
      const xx=x+dir*.45
      box(xx,2.86,z,.73,.78,.54,0x975025,metal)
      box(xx,2.87,z,.56,.6,.57,0x0b1013)
      box(xx,3.23,z,.67,.055,.81,0x371e12)
      box(xx,2.86,z,.17,.155,.6,0xff7828,lamps)
      box(xx-dir*.087,2.88,z,.062,.106,.6,0xff7929,lamps)
      for(let i=0;i<4;i++)box(xx-.062+.042*i,2.98,z,.025,.075+.024*(i===1||i===2),.6,0xff7c2b,lamps)
      box(x,2.13,z,.25,.24,.23,0x957248)
    }else if(Math.abs(z)>30){
      box(x,5.74,z,1.51,.09,.08,steel)
      box(x,4.45,z,1.51,.09,.08,steel)
      ad(z<0?7:5,x-.43,4.47,z+.12,.58,1.23)
      ad(7,x+.43,4.47,z-.12,.58,1.23,PI)
    }
    obstacle(x,z,.41,.41,6.28)
  }
  function hydrant(x,z){
    const red=0x98271c
    for(const [r,y,h,c] of [[.42,.12,.18,0x461b19],[.31,.46,.64,red],[.41,.76,.09,0x761e18],[.34,.85,.11,red],[.25,.93,.07,0xc04532],[.12,1,.08,0x421d1b]]){
      box(x,y,z,r,h,r,c,metal)
    }
    box(x,.54,z,.56,.18,.21,red,metal)
    for(const s of signs){
      box(x+s*.267,.54,z,.104,.244,.254,red,metal)
      box(x+s*.329,.54,z,.045,.13,.12,0x542421,metal)
      box(x,.55,z+s*.18,.17,.17,.09,0x9f261d,metal)
    }
    obstacle(x,z,.48,.44,1.02)
  }
  // Low, stepped saloons use the existing instancing pools. Keep both
  // lights physically attached even when seen from the opposite direction.
  function sedan(x,z,dir,index,parked){
    const y=parked?.028:0
    const paint=[0x28455f,0xdca42a,0xd3d7cf,0x862f2c][index%4],window=0x122432
    const part=(u,v,t,w,h,d,c,b=metal)=>box(x+u,y+v,z+t*dir,w,h,d,c,b)
    part(0,.005,0,1.69,.008,3.93,0x10171d,trim)
    part(0,.43,0,1.72,.39,4.12,0x1d2931,stone)
    part(0,.68,0,1.74,.32,4.08,paint)
    part(0,.86,-.04,1.61,.095,3.91,paint)
    part(0,1.02,-.17,1.54,.31,2.59,window)
    part(0,1.235,-.18,1.45,.21,2.06,window)
    part(0,1.36,-.18,1.43,.09,1.94,paint)
    if(index%4===1)part(0,1.48,-.11,.67,.15,.31,0xffde89,lit)
    for(const s of signs){
      part(s*.75,1.11,-.27,.07,.45,.11,0x20252a)
      for(const end of signs){
        part(s*.76,1.01,end*1.22-.17,.065,.29,.16,paint)
        part(s*.71,1.235,end*.93-.18,.07,.22,.12,paint)
        part(s*.785,.306,end*1.31,.245,.612,.59,0x10171d,trim)
        part(s*.91,.306,end*1.31,.025,.335,.335,0x738089)
        part(s*.602,.69,end*2.036,.47,.195,.065,0x151c26)
        part(s*.602,.698,end*2.073,.385,.116,.025,end>0?0xffe9c7:0xff2715,lamps)
      }
      part(0,.44,s*2.056,1.59,.078,.046,0x677179)
      part(0,.566,s*2.053,.39,.135,.052,0xc4cac7)
      if(parked)part(0,.007,s*2.36,1.84,.01,.09,0xc1b692,trim)
    }
  }
  for(const s of signs){
    for(const z of [-71,-54,-36,-18.7,4.8,19,37,57])lamp(s*15.43,z,z===-18.7||z===4.8)
    for(const z of [-60,-27,11,40])hydrant(s*14.84,z+(s===1?1:0))
    // Service cabinets and vent stacks replace the former tree pits.
    for(const z of [-42,-32,15,31,53]){
      const x=s*17.73
      box(x,.68,z,.97,1.36,.71,0x29383d,metal)
      box(x,1.41,z,1.04,.12,.76,0x43535a,metal)
      for(let i=0;i<8;i++)box(x,.84+i*.055,z,.74,.026,.76,0x172028)
      box(x-.27,.61,z,.14,.07,.76,0xceaf69)
      obstacle(x,z,1.02,.76,1.45)
    }
    for(const z of [-47,-61,24]){
      for(const side of signs){
        const x=s*16.58+side*1.03
        box(x,1.45,z,.1,2.9,.1,steel,metal)
        box(x,1.45,z+4,.1,2.9,.1,steel,metal)
      }
      box(s*16.58,2.94,z+2,2.43,.16,4.54,iron,metal)
      box(s*16.58,2.83,z+2,.28,.07,3,0xffe7cf,lit)
      box(s*17.59,1.54,z+2,.072,2.54,4,0x32404b,glass)
      box(s*17.16,.53,z+2,.61,.12,3,0x34404a,metal)
      for(const t of [1,3])box(s*17.16,.27,z+t,.14,.49,.14,iron)
    }
    for(const z of [-18.1,4.12])for(const x of [27,42,55,70]){
      box(s*x,3.7,z,.17,7.25,.17,iron,metal)
      box(s*x,7.24,z,.4,.22,3.62,iron,metal)
      box(s*x,7.09,z+(z>0?-1.27:1.27),.41,.09,.95,0xffe8ca,lamps)
      lightHeads.push([s*x,7.09,z+(z>0?-1.27:1.27)])
    }
    // Only put cars in traffic lanes beyond the flight limits [-265,78].
    for(const [i,z] of bays[s<0?0:1].entries())sedan(s*15.02,z,-s,i+(s>0?1:0),true)
    if(!openWorld)for(const [i,z] of [-278,-294,-311,83.6].entries())
      sedan(s*[10.1,6.1,2.05,10.1][i],z+(s>0?1.34:0),-s,i+(s>0?3:1),false)
    for(const z of [-96,-50,34,79]){
      const x=s*15.7
      box(x,.28,z,1.8,.52,1.83,0x384048)
      box(x,1.88,z,.24,3.49,.23,0x342e28)
      for(let j=0;j<58;j++){
        const a=rand(0,PI*2),r=rand(.1,1.64),y=rand(3.2,5.6)-r*.24
        box(x+r*Math.cos(a),y,z+r*Math.sin(a),rand(.32,.81),rand(.34,.92),rand(.41,.79),pick([0x20302a,0x273c2d,0x354833,0x34463c]))
      }
    }
  }
  // Side-on parallax for the fast stretch. Only the street face needs
  // extruded ribs, light strips and canopies. Nothing spans the flight lane.
  for(const {x,z,w,d,h} of facades){
    if(z> -90||openWorld&&z< -185)continue
    const s=Math.sign(x),wall=Math.abs(x)-w/2,face=s*(wall-.16)
    const k=(Math.round(-z/23)+(s>0?1:0))%4
    const light=[0xffcc88,0x8fc6fa,0xe47862,0xeed9ac][k]
    const frame=[0x34414c,0x252e38,0x443936,0x425362][k]
    const cols=Math.round(d/1.96),pitch=h/Math.round(h/3.48)
    for(let j=0;j<=cols;j+=2){
      const edge=z+(j/cols-.5)*(d-.24)
      box(face,h/2,edge,.32,h,j%4?.12:.31,frame,metal)
      if(!(j%4))box(s*(wall-.33),1.9,edge,.067,3.54,.086,light,lit)
    }
    for(let floor=1;floor*pitch<h-.5;floor+=floor<8?1:4){
      const level=pitch*floor
      box(face,level,z,.34,floor%4?.2:.52,d,frame,metal)
      if(floor===4||floor===8&&k===1)
        box(s*(wall-.35),level-.15,z,.07,.086,d-.1,light,lit)
    }
    const lobby=z+s*d*.15
    box(s*(wall-.83),3.83,lobby,2.17,.37,d*.57,iron,metal)
    box(s*(wall-1.91),3.78,lobby,.066,.085,d*.55,light,lit)
    ad([2,6,4,2][k],s*(wall-.51),4.29,lobby,6.4,1.11,-s*PI/2)
    if(k!==3){
      const at=z-s*d*.26,base=7.2+2*k,width=Math.min(2.7,wall-15)
      blade(k===1?5:7,s,wall,base,at,width,5.7)
    }
  }
  for(const s of signs){
    for(let z=-101;z> -336;z-=17)if(!onCrossing(z,1))lamp(s*16.5,z,false,.56)
    for(const z of [-116,-145,-190,-213,-275])hydrant(s*15.1,z+s)
  }
  // Shopfronts mark turns. Warm western arcades and blue eastern ones
  // are identifiable from both travel directions, even above sign height.
  for(const {x,z,w,d,h} of buildings){
    const ax=Math.abs(x),s=Math.sign(x)
    if(ax>170||ax<14||z<(openWorld?-185:-302)||z>118)continue
    const light=s<0?0xffbe75:0x74cfff
    const id=(ax>118?7:s<0?6:5),band=h/Math.round(h/3.48)
    const tz=crossings.find(([c])=>Math.abs(z-c)-d/2<17)
    if(tz&&tz[0]!==-7){
      const q=Math.sign(tz[0]-z),edge=z+q*d/2
      box(x,3.9,edge+q*.71,w*.7,.35,1.7,iron,metal)
      box(x,3.82,edge+q*1.6,w*.65,.076,.07,light,lit)
      box(x,band*4,edge+q*.16,w+.06,.44,.36,steel,metal)
      box(x,band*4,edge+q*.36,w,.08,.08,light,lit)
      ad((id+2)%4+4,x,4.4,edge+q*.37,w*.34,1.54,q<0?PI:0)
    }
    if(ax<44)continue
    for(const side of signs){
      if((ax<82&&side<0)||(ax>128&&side>0))continue
      const q=s*side,edge=x+q*w/2
      for(const v of [-1,0,1])box(edge+q*.16,h*.5,z+v*(d*.5-.13),.33,h,.26,steel,metal)
      box(edge+q*.7,3.8,z,1.68,.3,d*.71,iron,metal)
      box(edge+q*1.56,3.76,z,.07,.084,d*.67,light,lit)
      box(edge+q*.17,band*3,z,.36,.43,d,steel,metal)
      box(edge+q*.36,band*3,z,.068,.09,d,light,lit)
      ad(id,edge+q*.39,4.2,z,d*.29,1.7,q*PI/2)
      if(side===s)ad(id,edge+q*.39,band*4,z+d*.26,4.2,6.6,q*PI/2)
    }
  }
  if(openWorld){
    // Give the outer streets their own shop silhouettes, also visible
    // when the rider dives below the level of the roof beacons.
    for(const {x,z,w,d,h} of buildings){
      const style=ward(x,z)
      if(style===4||Math.abs(x)>590||Math.abs(z)>564||style===0&&h<23)continue
      const facingX=rnd()<.5,axis=facingX?x:z
      let nearest=Infinity
      for(const [center] of facingX?avenues:crossings)
        if(Math.abs(center-axis)<Math.abs(nearest))nearest=center-axis
      const s=Math.sign(nearest),a=facingX?s*PI/2:s<0?PI:0
      const dx=facingX?s:0,dz=facingX?0:s,len=facingX?w:d,span=facingX?d:w
      const u=x+dx*len*.5,v=z+dz*len*.5,accent=accents[style]
      const face=(y,depth,width,height,thickness,color,pool=trim)=>
        box(u+dx*depth,y,v+dz*depth,width,height,thickness,color,pool,a)
      const wide=style<2||rnd()<.4
      face(4.82,.65,span*.81,.33,1.38,iron)
      face(4.76,1.36,span*.78,.115,.084,accent,lit)
      if(wide){
        const tag=style===0?4:style===1?6:2
        ad(tag,u+dx*.34,5.18,v+dz*.34,Math.min(11,span*.66),1.56,a)
      }else{
        const y=h*(style===3?.36:.19),size=Math.min(span*.48,10)
        ad(style===2?7:5,u+dx*.36,y,v+dz*.36,size,size*1.38,a)
        face(y-.2,.23,size+.2,.22,.28,accent,lit)
      }
    }
    for(const s of signs)for(const [l,r] of columns)for(const [a,b] of rows){
      if(l>=584||a>=543||b<=-559||r<=170&&a> -196&&b<128)continue
      for(const dir of signs){
        const wall=dir<0?l:r
        if(wall>=70&&wall<=140||wall===14&&a>=-330&&b<=59)continue
        const x=s*(wall-dir*1.34),z=dir<0?a+5:b-5,q=s*dir
        const lampColor=ward(x,z)===2?0xade3ff:0xffdea6
        box(x,3.07,z,.14,6.14,.14,iron)
        box(x+q*.84,6.12,z,1.82,.16,.3,steel)
        box(x+q*1.31,6.02,z,.84,.12,.29,lampColor,lamps)
        lightHeads.push([x+q*1.31,5.96,z])
      }
    }
  }
  // Compact lamps are pooled like the original avenue lights. Keep
  // support posts strictly on the pavement and away from the corners.
  for(const s of signs)for(const [l,r] of columns)for(const [a,b] of rows){
    for(const side of signs){
      const wall=side<0?l:r
      if(wall<70||wall>140)continue
      const x=s*(wall-side*1.25),q=s*side
      for(const z of [a+6,(a+b)/2,b-6]){
        box(x,3.13,z,.16,6.26,.16,iron,metal)
        box(x,.47,z,.34,.94,.34,steel,metal)
        box(x+q*.75,6.23,z,1.8,.18,.24,steel,metal)
        box(x+q*1.36,6.09,z,.88,.14,.32,0xffdfb7,lamps)
        lightHeads.push([x+q*1.36,6.01,z])
      }
    }
  }
  flush(new T.MeshBasicMaterial({map:map(posters,8),color:new T.Color(2.22,2.22,2.22)}))
  batch(stone,false,true);batch(trim);batch(lit,true);batch(lamps,true);batch(interior,true)
  batch(metal,false,false,finish({metalness:.32,roughness:.34,envMapIntensity:.54},.22))
  batch(glass,false,false,finish({transparent:true,depthWrite:false,opacity:.29,roughness:.22,metalness:.57,envMapIntensity:.72},.18))
  batch(pavers,false,false,finish({roughness:.66,metalness:.02,envMapIntensity:.38},.044))
  // A single depth-tested draw for every luminaire. A vertical plane turns
  // toward the eye, including in the mirrored view. A separate low-intensity
  // pool stays on the road, below the reflection camera's clipping plane.
  function streetHaze(){
    const vertices=[],coords=[],index=[]
    for(const [x,y,z] of lightHeads)for(const floor of [0,1]){
      const first=vertices.length/3
      const r=floor?3.54:2.56
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        vertices.push(x,floor?.022:y,z)
        coords.push(i*r,floor?j*r:j>0?2.5:-5.4,floor)
      }
      index.push(first,first+1,first+2,first,first+2,first+3)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('lampCoord',new T.Float32BufferAttribute(coords,3))
    geometry.setIndex(index)
    const haze=new T.Mesh(geometry,new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec3 lampCoord;
        varying vec3 p;
        varying float attenuation;
        void main(){
          p=lampCoord;
          vec3 ray=cameraPosition-position;
          float d=max(.001,length(ray));
          ray/=d;
          vec3 center=position;
          attenuation=exp(-d*d*.00016);
          if(p.z<.5){
            vec3 right=vec3(ray.z,0.,-ray.x);
            float width=length(right);
            center+=right*(p.x/max(width,.001))+vec3(0.,p.y,0.)+.37*ray;
            attenuation*=smoothstep(.16,.72,width)*smoothstep(1.6,6.,d);
          }else{
            center.xz+=p.xy;
          }
          gl_Position=projectionMatrix*viewMatrix*vec4(center,1.);
        }`,
      fragmentShader:`
        varying vec3 p;
        varying float attenuation;
        void main(){
          float r2=dot(p.xy,p.xy);
          float luminance;
          if(p.z<.5){
            float core=.40*exp(-8.8*(p.x*p.x+2.4*p.y*p.y));
            float veil=(.167*exp(-2.9*r2)+.046*exp(-.61*r2))*(1.-smoothstep(3.2,5.9,r2));
            float drop=max(-p.y,0.);
            float u=p.x/(.29+.28*drop);
            float cone=.056*exp(-u*u-.48*drop)*smoothstep(0.,.32,drop)*(1.-smoothstep(2.65,5.3,drop));
            luminance=core+veil+cone;
          }else{
            luminance=.013*exp(-.32*r2)*(1.-smoothstep(7.,12.,r2));
          }
          gl_FragColor=vec4(1.,.676,.413,luminance*attenuation);
        }`
    }))
    haze.name='street-lamp-haze'
    haze.renderOrder=2
    scene.add(haze)
  }
  streetHaze()
  const express=batch(train)
  function update(dt,time){
    express.position.x=((time+4)*10%200)-58
    express.visible=Math.abs(express.position.x)<42
  }
  update(0,0)
  return {blocks,facades,buildings,bounds,update,streetExtensions,avenues,crossings}
}
