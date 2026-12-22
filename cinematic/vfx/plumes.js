import * as T from 'three'

// One depth-sorted draw for all the Cycles flipbooks. Lighting is evaluated on
// a tessellated billboard; the thickness gradient bends it at texel frequency.
const types=['dust','blast','flame','soot']
const count=[72,64,72,56]
const vert=`
attribute vec4 origin,shape,clip,look;
varying vec3 localFire; varying vec4 st;
varying vec4 data;
varying vec3 light,incident,ambient;
uniform vec4 flash,beam,coals[5],bars[3];
uniform vec3 tip;
#ifdef LAYER
uniform vec2 shift,invSize;
#endif
void addLight(vec3 w,vec4 lamp,vec3 color){
 vec3 d=lamp.xyz-w;
 float atten=lamp.w/(3.5+dot(d,d));
 light+=color*atten;
 incident+=mat3(viewMatrix)*d*(atten*inversesqrt(.01+dot(d,d)));
}
void main(){
 vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 vec2 q=position.xy*vec2(origin.w,shape.x);
 float roll=shape.y;
 q.x+=shape.z*pow(uv.y,1.52)*shape.x;
 q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q;
 vec3 w=origin.xyz+right*q.x+up*q.y;
 vec4 view=viewMatrix*vec4(w,1.);
 light=vec3(0.);
 incident=vec3(-.035,.058,.017);
 for(int i=0;i<5;i++)addLight(w,coals[i],vec3(1.,.276,.057));
 for(int i=0;i<3;i++){
  vec4 siren=bars[i];
  addLight(w,vec4(siren.xyz,abs(siren.w)),siren.w<0.?vec3(.028,.19,1.):vec3(1.,.018,.032));
 }
 addLight(w,flash,vec3(1.,.44,.113));
 addLight(w,vec4(sign(w.x)*9.,7.92,30.*round((w.z+15.)/30.)-15.,1.54),vec3(1.,.73,.46));
 if(beam.w>0.){
  float cone=smoothstep(.979,.997,dot(normalize(w-beam.xyz),normalize(tip-beam.xyz)));
  addLight(w,vec4(beam.xyz,cone*beam.w),vec3(.58,.8,1.));
 }
 float dist=length(view.xyz);
 ambient=mix(vec3(.096,.132,.178),vec3(.06,.081,.12),smoothstep(8.,85.,dist));
 float alpha=shape.w*smoothstep(.35,2.1,-view.z)*smoothstep(-.13,.14,w.y);
 vec2 p=vec2(look.w<0.?1.-uv.x:uv.x,uv.y);
 vec2 grid=clip.zw;
 // Stay inside the tile at bilinear sample points, including mirrored billboards.
 p=clamp(p,vec2(.004),vec2(.996));
 vec2 a=vec2(mod(clip.x,grid.x),grid.y-1.-floor(clip.x/grid.x));
 vec2 b=vec2(mod(clip.y,grid.x),grid.y-1.-floor(clip.y/grid.x));
 localFire=vec3(p,clip.x+look.y);
 st=vec4((a+p)/grid,(b+p)/grid);
 data=vec4(look.x,look.y,alpha,look.z*look.w);
 gl_Position=projectionMatrix*view;
 #ifdef LAYER
 gl_Position.xy+=shift*invSize*gl_Position.w*2.;
 #endif
}`
const frag=`
varying vec3 localFire; varying vec4 st,data;
varying vec3 light,incident,ambient;
#ifdef LAYER
uniform sampler2D sceneZ;
uniform vec2 shift,invSize;
#endif
uniform sampler2D atlas0,atlas1,atlas2,atlas3,n0,n1,n2,n3;
void main(){
 #ifdef LAYER
 vec2 inv=1./vec2(textureSize(sceneZ,0));
 float d=texture2D(sceneZ,(gl_FragCoord.xy*2.-shift)*inv).x;
 if(gl_FragCoord.z>d)discard;
 #endif
 vec4 value;
 vec3 grad;
 float k=data.x;
 #define READ(A,N) value=mix(texture2D(A,st.xy),texture2D(A,st.zw),data.y); grad=texture2D(N,st.xy).xyz;
 if(k<.5){READ(atlas0,n0)}
 else if(k<1.5){READ(atlas1,n1)}
 else if(k<2.5){READ(atlas2,n2)}
 else {READ(atlas3,n3)}
 float alpha=clamp(value.a*data.z,0.,1.);
 if(alpha<.003)discard;
 vec2 slopes=(grad.xy*2.-1.)*vec2(sign(data.w),1.);
 vec3 normal=vec3(slopes,sqrt(max(.002,1.-dot(slopes,slopes))));
 float response=max(.0,dot(normal,normalize(incident)));
 float e=clamp(value.r-value.b,0.,1.);
 float brightness=abs(data.w);
 vec3 tint=k<.5?vec3(1.05,.936,.801):k>3.5?vec3(.92,.98,1.06):vec3(.22,.235,.25);
 float shade=.19+1.72*value.g*value.g;
 if(k<.5)shade*=.66+.77*smoothstep(.15,.83,value.g);
 float wrap=.39+1.1*response;
 vec3 base=shade*tint*(ambient+light*wrap)*(.98-.26*grad.z);
 if(k<.5){
  float rim=1.-smoothstep(.15,.83,value.a);
  vec3 concrete=vec3(.132,.12,.102)*(.52+shade*.75);
  vec3 scatter=min(light,vec3(.36))*(.15+.62*rim)*(.52+.64*response);
  base=concrete*(.96-.3*grad.z)+scatter;
  alpha=1.-pow(1.-alpha,1.46);
 }
 if(k>3.5)base*=2.5;
 if(k>2.5&&k<3.5){
   base=min(base*.24,vec3(.052,.046,.046))+.004;
   alpha=1.-pow(1.-alpha,1.46);
 }
 if(k>.5&&k<2.5){
  vec3 emission=pow(value.rgb,vec3(2.31,2.85,2.8))*vec3(1.85,1.04,.68);
  base+=emission*(smoothstep(.021,.34,e)+.18*e);
  alpha=max(alpha,smoothstep(.1,.81,e)*min(1.,data.z)*.84*smoothstep(.001,.315,value.a));
 }
 if(k>1.5&&k<2.5){
  // Advect fine filaments with the fluid texture. Keep the inlet warm,
  // taper the red tips and allow gaps through the boundary of the flame.
  float y=localFire.y,x=localFire.x,t=localFire.z*.29;
  float u=x+.046*sin(y*13.-t)+.018*sin(y*36.-t*1.41)+.078*slopes.x;
  float ridges=sin(u*54.+sin(y*14.-t)*1.12)+.54*sin(87.*u-4.*y+t*.8)+.33*sin(131.*u+t);
  float heat=clamp(.41*e+.23*value.g+.60-1.42*y+.142*ridges,0.,1.);
  float tongue=smoothstep(.04,.44,heat)*smoothstep(.012,.28,value.a);
  vec3 flame=mix(vec3(.44,.015,.002),vec3(2.4,.225,.008),smoothstep(.12,.58,heat));
  flame=mix(flame,vec3(2.5,1.34,.14),smoothstep(.57,.98,heat));
  alpha*=.07+.93*tongue;
  base=flame*(.28+.89*heat);
 }
 gl_FragColor=vec4(base*brightness,alpha);
}`
export async function plumes(scene,cinema){
 const uniforms={}
 const level=cinema?'cinematic':'game'
 const loader=new T.TextureLoader()
 window.fxFiles=[]
 await Promise.all(types.map(async (type,i)=>{
  await Promise.all(['','-n'].map(async suffix=>{
   const url=import.meta.env.BASE_URL+'flip/'+level+'/'+type+suffix+'.png'
   const tex=await loader.loadAsync(url)
   tex.generateMipmaps=false
   tex.minFilter=tex.magFilter=T.LinearFilter
   tex.colorSpace=T.NoColorSpace
   uniforms[(suffix?'n':'atlas')+i]={value:tex}
   window.fxFiles.push([url,tex.image.width,tex.image.height])
  }))
 }))
 const v=()=>new T.Vector4(0,0,0,0)
 const flash=v(),beam=v(),tip=new T.Vector3(),coals=Array.from({length:5},v),bars=Array.from({length:3},v)
 for(let [key,value] of Object.entries({beam,tip,flash,coals,bars}))uniforms[key]={value}
 const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,transparent:true,depthWrite:false,side:T.FrontSide})
 const quad=new T.PlaneGeometry(1,1,cinema?8:4,cinema?8:4)
 const geo=new T.InstancedBufferGeometry()
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.setAttribute('uv',quad.attributes.uv)
 const attrs=['origin','shape','clip','look'].map(key=>{
  let a=new T.InstancedBufferAttribute(new Float32Array(4*360),4)
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,a);return a
 })
 const mesh=new T.Mesh(geo,material)
 mesh.renderOrder=31;mesh.frustumCulled=false;scene.add(mesh)
 let pending=[],camera
 function begin(g,c,fires){
  camera=c;pending.length=0
  let b=g.blast,h=g.air[0]
  flash.set(b?.x||0,b?.y||0,b?.z||0,b?12*Math.exp(-Math.max(0,g.t-b.t)*.169):0)
  beam.set(h?.x||0,h?.y||0,h?.z||0,h?480:0)
  tip.set(g.p.x,.7,g.p.z)
  bars.forEach((v,i)=>{
   let q=g.cars[i]
   v.set(q?.x||0,2.18,q?.z||0,q&&!q.destroyed?((Math.floor(g.t/8)+i)%2?7.3:-10):0)
  })
  coals.forEach((v,i)=>{
   let f=fires[i]
   if(f)v.set(f.x,f.y+.7,f.z,f.lumen*.011)
   else v.set(0,0,0,0)
  })
 }
 function put(k,x,y,z,w,h,frame,alpha,brightness=1,roll=0,lean=0,flip=1){
  if(alpha<.005||w<.004||h<.004)return
  let e=camera.matrixWorldInverse.elements
  let distance=-(x*e[2]+y*e[6]+z*e[10]+e[14])
  if(distance<.39||distance>182)return
  // Bound integrated extinction through overlapping billboards, and reduce
  // distant smoke rather than replacing the scene with a uniform veil.
  if(k===0)alpha*=.12/(1+distance*.005)
  if(k===4)alpha*=.35/(1+distance*.003)
  const n=k===4?3:k,stride=cinema?1:2
  frame=Math.max(0,Math.min(count[n]/stride-1,frame/stride))
  let a=Math.floor(frame)
  pending.push({distance,k,x,y,z,w,h,a,b:Math.min(count[n]/stride-1,a+1),f:frame-a,alpha,brightness,roll,lean,flip,rows:count[n]/8})
 }
 function end(){
  pending.sort((a,b)=>b.distance-a.distance)
  geo.instanceCount=Math.min(360,pending.length)
  for(let i=0;i<geo.instanceCount;i++){
   let p=pending[i]
   attrs[0].setXYZW(i,p.x,p.y,p.z,p.w)
   attrs[1].setXYZW(i,p.h,p.roll,p.lean,p.alpha)
   attrs[2].setXYZW(i,p.a,p.b,cinema?8:4,p.rows)
   attrs[3].setXYZW(i,p.k,p.f,p.brightness,p.flip)
  }
  for(const a of attrs)a.needsUpdate=true
 }
 return {begin,put,end,mesh}
}
