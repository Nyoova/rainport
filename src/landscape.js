// A rolled landscape surrounding the whole city. Build the mountains once,
// in splashes of ink, then sample the scroll by azimuth, never by screen x.
function paintShanShui(){
 const W=6144,H=1024,pp=W/TAU,zero=670
 const sheet=document.createElement('canvas')
 sheet.width=W;sheet.height=H
 const c=sheet.getContext('2d',{alpha:false})
 c.fillStyle='#fff';c.fillRect(0,0,W,H)
 let seed=24017
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const hash=n=>{let a=Math.imul(n^23913,1597334677);a=Math.imul(a^(a>>>13),2246822519);return (a^(a>>>17))*.000000000465661287}
 const noise=(v,k)=>{const p=v*k,j=Math.floor(p),f=p-j;return lerp(hash(j),hash(j+1),f*f*(3-2*f))}
 const wash=(x,y,w,h,a)=>{
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 // Broken bristles below each ridge. Group stroke direction by rock face.
 function rangeOfHills(layer,level,gain,opacity){
  const curve=new Float32Array(W+1)
  const spires=[],k=layer*170
  for(let i=-W*.5-400;i<W*.5+300;){
   if(abs(i)>405)spires.push([i,rand()*gain*.78+gain*.29,41+rand()*147,.91+rand()*1.85])
   i+=48+rand()*156
  }
  const peaks=[
   [[-452,253,181,1.23],[-231,228,79,1.74],[-129,149,81,2.5],[6,79,56,1.75],[195,229,98,2.18],[255,351,67,1.07],[414,193,105,.98]],
   [[-385,288,138,1.2],[-173,167,73,.88],[-109,124,44,2.21],[-25,77,106,1.08],[81,153,56,2.12],[127,191,38,2.22],[220,167,95,1.42],[380,270,104,1.12]],
   [[-470,251,120,1.06],[-261,185,111,.82],[-216,203,65,1.32],[-78,96,82,1.72],[36,108,73,2.07],[205,204,95,1.57],[342,235,100,1.22]],
   [[-361,196,184,.77],[-163,118,111,1.45],[-125,79,41,1.05],[-33,49,82,1.31],[137,132,80,1.2],[291,161,150,1.68]]
  ][layer]
  spires.push(...peaks)
  for(let i=0;i<=W;i++){
   const x=i-W/2,x0=i+k,u=x+noise(x0,.035)*18+noise(x0,.084)*5+noise(x0,.25)*3
   let h=34+gain*.29*noise(x0,.005)
   for(const [cx,cy,w,s] of spires){
    const d=abs(cx-u)
    if(d<2.7*w)h=max(h,cy*exp(-Math.pow(d/w,s)))
   }
   curve[i]=zero-level-h-16*noise(x0,.05)-7*noise(x0,.135)-3*noise(x0,.46)-5*rand()
  }
  for(let i=0;i<180;i++)curve[W-i]=lerp(curve[0],curve[W-i],(i/180)**2)
  c.save()
  c.beginPath();c.moveTo(0,H)
  for(let i=0;i<=W;i++)c.lineTo(i,curve[i])
  c.lineTo(W,H);c.closePath();c.clip()
  c.globalAlpha=opacity
  const g=c.createLinearGradient(0,zero-level-gain*.73,0,zero-level+46)
  g.addColorStop(0,'#252525');g.addColorStop(.38,'#727272');g.addColorStop(.82,'#e2e2e2');g.addColorStop(1,'white')
  c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1
  const brush=(x,y,width,len,slope)=>{
   const v=rand()*18
   c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo(x+v+slope*len*.39+width,y+len*.42,x+slope*len,y+len)
   c.quadraticCurveTo(x+v+slope*len*.39-width*.68,y+len*.42,x-width*.36,y)
   c.fill()
  }
  for(let j=0;j<1900;j++){
   const x=rand()*W|0,y=curve[x],slope=(curve[min(W,x+28)]-curve[max(0,x-28)])*.005+noise(x+k,.048)*.28-.2
   const len=32+rand()*159,light=slope<-.32
   c.fillStyle=light?'white':'#0d0d0d'
   for(let f=0;f<7;f++){
    c.globalAlpha=(.012+rand()*.126)*opacity
    brush(x+rand()*11,y+rand()*25-10,1+rand()*(f?3:23),len*(.13+.87*rand()),slope)
   }
  }
  c.globalAlpha=1
  for(let j=0;j<250;j++)wash(W*rand(),zero-level-48+rand()*100,66+rand()*266,8+rand()*45,.45)
  c.restore()
  // Dabs of moss and distant clusters of pine silhouettes.
  for(let j=0;j<1000;j++){
   const x=rand()*W|0
   if(noise(x+k,.056)<.16)continue
   c.fillStyle='rgba(15,15,15,'+(.55*opacity)+')'
   for(let n=0;n<7;n++){
    const a=min(W,x+(rand()*25|0)),y=curve[a]+1
    const w=.4+rand()*(.56+.5*layer)
    c.beginPath();c.ellipse(a,y-1,w,w*(1+rand()*2.7),rand()*.33-.1,0,TAU);c.fill()
   }
  }
 }
 rangeOfHills(0,24,321,.227)
 rangeOfHills(1,-7,286,.36)
 rangeOfHills(2,-39,232,.52)
 rangeOfHills(3,-73,209,.71)
 for(let i=0;i<170;i++)wash(rand()*W,zero-42+rand()*108,90+rand()*200,12+rand()*39,.45)
 const t=new T.CanvasTexture(sheet)
 t.wrapS=T.RepeatWrapping
 return t
}

function makeHorizon(){
 const shader=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{scroll:{value:paintShanShui()}},
  vertexShader:`varying vec3 d;
  void main(){
   d=position;
   vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=clip.xyww;
  }`,
  fragmentShader:`varying vec3 d;uniform sampler2D scroll;
   float h(vec2 v){
    vec3 p=fract(vec3(v.xyx)*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float n(vec2 p){
    vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1.,0)),f.x),mix(h(i+vec2(0.,1)),h(i+1.),f.x),f.y);
   }
   void main(){
    vec3 v=normalize(d);
    vec2 q=v.xz/max(.001,length(v.xz));
    float y=v.y/max(.01,length(v.xz));
    float horizon=y+(cameraPosition.y-72.)*.00066;
    float u=.5+atan(q.x,-q.y)*.15915494+dot(cameraPosition.xz,vec2(-q.y,q.x))*.000088;
    vec2 uv=vec2(u,.345703+horizon*.955);
    float low=1.-smoothstep(.32,.6,abs(horizon));
    float mount=(1.-texture2D(scroll,uv).r)*low;
    vec2 m=vec2(dot(q,vec2(11.,-8.)),y*88.);
    float clouds=.53*n(m)+.32*n(m*2.7)+.15*n(m*9.);
    float stroke=.5*n(m*vec2(2.,14.))+.5*n(m*vec2(7.,18.));
    float sun=distance(v,normalize(vec3(-.064,.224,-1.)));
    float halo=1.-smoothstep(.04,.42,sun);
    float red=1.-smoothstep(.054,.056,sun+(stroke-.5)*.003);
    float fog=smoothstep(.51,.81,clouds+.06*stroke)*low;
    float disk=red*(.95-.38*fog)*max(0.,1.-3.5*mount);
    vec3 col=mix(vec3(.97,.951,.867),vec3(.59,.71,.712),smoothstep(.16,.96,v.y)*(.61+.48*clouds));
    col=mix(col,vec3(.076,.156,.18),clamp(1.64*mount,0.,.96));
    col+=vec3(.037,.009,.0)*halo;
    col=mix(col,vec3(1.,.965,.88),fog*.36);
    col=mix(col,vec3(.86,.041,.013),disk);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 const sky=new T.Mesh(new T.SphereGeometry(220,48,24),shader)
 sky.frustumCulled=false
 sky.renderOrder=1
 scene.add(sky)
 // Small groups turn through the morning haze. They stay behind real
 // rooflines, including when the scene is viewed in a shallow puddle.
 const birdGeo=new T.BufferGeometry(),verts=[],flock=[]
 for(let c=0;c<5;c++)for(let j=0;j<(c?8:11);j++){
  const b=verts.length/3
  const size=.86+1.65*(.5+.5*sin(33*j+c))
  for(let k of [-1,1]){
   const wing=[[0,.12],[.68,.31],[1.35,.04],[.7,.49],[.33,.395],[0,.235]]
   for(const i of [0,1,4,0,4,5,1,2,3,1,3,4]){
    const [x,y]=wing[i]
    verts.push(k*x*size,y*size,0)
   }
  }
  verts.push(-.11,.2,0,0,-.25*size,0,.19,.22,0)
  for(let i=b;i<verts.length/3;i++)flock.push(j,c)
 }
 birdGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 birdGeo.setAttribute('flock',new T.Float32BufferAttribute(flock,2))
 const birds=new T.Mesh(birdGeo,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock:{value:0}},depthWrite:false,transparent:true,
  vertexShader:`attribute vec2 flock;uniform float clock;varying float fade;
   void main(){
    float i=flock.x,c=flock.y,k=i+66.*c;
    float t=.021+1.24*c+.022*i-.034*clock+.007*sin(k*7.1+clock*.35);
    float r=224.+25.*sin(k*6.43)+4.*i;
    vec2 p=position.xy;
    p.y+=.57*pow(abs(p.x),1.36)*sin(k*4.+clock*(5.+sin(k)*.72));
    p.y+=p.x*.21*sin(k+clock*.75);
    float y=63.+9.*sin(k*17.)-1.91*i+2.4*sin(clock*.84+k);
    vec3 d=vec3(sin(t)*r+p.x*cos(t),y+p.y-(cameraPosition.y-70.)*.124,-cos(t)*r+p.x*sin(t));
    fade=.92-.07*sin(k);
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);
   }`,
  fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(.014,.02,.022,fade);}`
 }))
 birds.frustumCulled=false;birds.renderOrder=2
 scene.add(birds)
 sky.userData.scrollTime=birds.material.uniforms.clock
 return sky
}
