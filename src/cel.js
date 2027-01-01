// The character writes coverage to inverse alpha in the opaque pass.
// Keep a native-pixel centre sample for hair and fine painted plum twigs.
// Only an exposed, damp edge gets the second spread ring from the horse.
const celCode=`
 uniform vec2 pixel;
 uniform sampler2D viewColor;
 uniform float cellSize;
 float coverage(vec2 uv){
  return 1.-smoothstep(.26,.62,texture2D(viewColor,uv).a);
 }
 vec4 paintCel(vec2 uv){
  vec2 unit=pixel*max(.89,.67*cellSize);
  vec4 core=texture2D(viewColor,uv);
  float f=1.-smoothstep(.20,.79,core.a);
  vec2 dx=vec2(unit.x,0.),dy=vec2(0.,unit.y);
  float L=coverage(uv-dx),R=coverage(uv+dx),U=coverage(uv+dy),D=coverage(uv-dy);
  float close=max(max(L,R),max(U,D));
  float inner=min(min(L,R),min(U,D));
  if(max(close,f)<.003)return vec4(0.);
  vec3 ink=vec3(.0069,.0091,.012);
  if(close<.25&&f>.5)return vec4(core.rgb*.86,.96);
  float nearby=(L+R+U+D)*.25;
  float stain=max(0.,nearby-f)*.78;
  if(nearby>.005&&nearby<.98){
   vec2 sx=dx*2.35,sy=dy*2.35;
   float halo=.25*(coverage(uv+sx)+coverage(uv-sx)+coverage(uv+sy)+coverage(uv-sy));
   stain+=max(0.,halo-f)*.38;
  }
  // A weighted line, heavier on the shadow side and lighter on the top.
  float downstroke=clamp(.52+.31*(U-D)+.15*(R-L),.06,.96);
  float pressure=(1.-inner)*(.15+.40*downstroke);
  vec3 pigment=mix(core.rgb,ink,pressure);
  return vec4(mix(ink,pigment,f),max(f,min(.95,.24*close+.26*downstroke*close+stain)));
 }
`
const studioCel=(()=>{
 const color=new T.WebGLRenderTarget(1,1,{samples:4,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={viewColor:{value:color.texture},pixel:{value:new T.Vector2()},cellSize:{value:1}}
 const ink=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:celCode+`
 varying vec2 st;
 void main(){
  vec4 cel=paintCel(st);
  gl_FragColor=vec4(mix(texture2D(viewColor,st).rgb,cel.rgb,cel.a),1.);
  #include <colorspace_fragment>
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),ink))
 return function(studio,cam,span){
  const w=canvas.width,h=canvas.height
  color.setSize(w,h);uniforms.pixel.value.set(1/w,1/h)
  // Finer sampling on the small face than on the full silhouette.
  uniforms.cellSize.value=max(1,Math.round(h/(span<1.3?415:327)))
  renderer.setRenderTarget(color);renderer.render(studio,cam)
  renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
})()
