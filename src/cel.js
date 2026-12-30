// The character writes coverage to inverse alpha in the opaque pass.
// Sample a fixed screen grid only at covered pixels, so the street, rain,
// lights and UI remain native resolution. Both cameras use the same ink.
const celCode=`
 uniform vec2 pixel;
 uniform sampler2D viewColor;
 uniform float cellSize;
 float coverage(vec2 uv){
  return 1.-smoothstep(.26,.62,texture2D(viewColor,uv).a);
 }
 vec4 paintCel(vec2 uv){
  vec2 unit=pixel*cellSize;
  vec2 c=(floor(uv/unit)+.5)*unit;
  vec4 core=texture2D(viewColor,c);
  float f=1.-smoothstep(.29,.55,core.a);
  float real=coverage(uv);
  vec2 dx=vec2(unit.x,0.),dy=vec2(0.,unit.y);
  float L=coverage(c-dx),R=coverage(c+dx),U=coverage(c+dy),D=coverage(c-dy);
  float close=max(max(L,R),max(U,D));
  float inner=min(min(L,R),min(U,D));
  vec3 ink=vec3(.012,.007,.031);
  vec3 col=core.rgb;
  // Preserve fine flyaways even if the grid centre misses a thin strand.
  if(real>.5&&f<.5&&close<.5)return vec4(texture2D(viewColor,uv).rgb*.83,.96);
  float keyline=clamp(1.-inner,0.,1.);
  col=mix(col,col*vec3(.65,.54,.62)+.18*ink,keyline*.56);
  return vec4(mix(ink,col,f),max(f,max(close*.77,real)));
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
