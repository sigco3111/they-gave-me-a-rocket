import {scars} from '../destruction/scar15.js'
import {hud} from '../player/health.js'
import {cameraPath} from './sequence.js'
import {surface} from '../city/ground.js'
import {loadCast} from '../models/library.js'
import * as T from 'three'
import {assets} from './kit.js'
import {district} from '../city/view.js'
import {vehicles} from '../police/vehicles.js'
import {humans} from '../crowd/view.js'
import {launcher} from '../weapons/view.js'
import {compact} from './frustum.js'
import {optics} from './optics.js'
import {shot} from './lens.js'
import {hotGlass,projectHeat} from './vfx/heat.js'
import {layers} from './vfx/layers.js'
import {weather} from './weather.js'
export async function view(cinematic=false){
 await Promise.all([assets(),loadCast()])
 let r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),s=new T.Scene(),c=new T.PerspectiveCamera(68,1,.035,460)
 r.info.autoReset=false
 document.body.append(r.domElement);s.add(c)
 let rt=new T.WebGLRenderTarget(innerWidth,innerHeight,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 let post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let film=cinematic&&optics(r,rt,flat)
 let u={wet:{value:0},thermal:{value:new T.Vector4()},frame:{value:rt.texture},time:{value:0},veil:{value:0}}
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:hotGlass+`uniform vec4 thermal;varying vec2 v;uniform sampler2D frame;uniform float time,veil,wet;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
 vec2 uv=bend(v,thermal,time/60.);
 vec2 cell=uv*vec2(21.,12.)+vec2(0.,time*.0028);
 vec2 dq=fract(cell)-.5;
 uv+=wet*.046*dq*step(.86,hash(floor(cell)))*(1.-smoothstep(.032,.119,length(dq)));
 vec3 col=texture2D(frame,uv).rgb;
 vec2 prism=(uv-.5)*dot(uv-.5,uv-.5)*.003;
 col.r=texture2D(frame,uv+prism).r;col.b=texture2D(frame,uv-prism).b;
 vec3 blur=textureLod(frame,v,3.).rgb+textureLod(frame,v,5.).rgb*.57;
 col+=max(blur-.19,vec3(0.))*.57;
 col=col*vec3(.96,1.02,1.1)+vec3(.001,.003,.006);
 col*=.99-1.10*dot(v-.5,v-.5);
 if(veil>0.){
 float fog=0.;
 for(int j=0;j<4;j++){
 vec2 p=v*exp2(float(j)+2.)+vec2(time*.013,time*.024);vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
 fog+=mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)*.25;
 }
 col=mix(col,vec3(.155,.137,.126)*(.41+fog)+blur*.24,veil*min(.995,.74+fog*.4));
 }
 gl_FragColor=vec4(col*1.23/(1.+.47*col),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(hash(gl_FragCoord.xy+time)-.5)*.032;
 }` })))
 window.onresize=()=>{const fix=new URLSearchParams(location.search).has('export')
 const w=fix?1920:innerWidth,h=fix?1080:innerHeight
 r.setSize(w,h);rt.setSize(w,h);c.aspect=w/h;c.updateProjectionMatrix()};onresize()
 const city=district(s)
 const architecture=new Set(s.children.filter(m=>m!==c))
 const pavement=surface(s)
 const gun=launcher(c),fleet=vehicles(s),people=humans(s),fx=await weather(s,cinematic)
 const fog=cinematic&&layers(fx.clouds)
 // Prepare GPU resources before entering the simulation. Measure separately.
 let loading=performance.now()
 const pm=new T.PMREMGenerator(r)
 let pref=pm.fromEquirectangular(s.environment);s.environment=pref.texture;pm.dispose()
 for(let item of Object.values((await import('./kit.js')).maps)){
 if(item.isTexture)r.initTexture(item)
 else Object.values(item).forEach(t=>r.initTexture(t))
 }
 let gl=r.getContext()
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 window.prep=performance.now()-loading
 window.gunTriangles=gun.tris
 const damage=scars(s)
 function draw(g,mode,sample=0){
 if(!film||sample===0)r.info.reset()
 let p=g.p,jolt=g.blast?.t?Math.max(0,1-(g.t-g.blast.t)/22)*.023:0
 jolt+=Math.max(0,g.ready-g.t-76)*.0016
 c.position.set(p.x,1.75+(p.lift||0),p.z);c.rotation.set(p.pitch+jolt*Math.sin(g.t*3),p.yaw+jolt*Math.cos(g.t),0,'YXZ')
 if(mode==='runners'){c.position.set(-12.32,1.15,-49.35);c.lookAt(-13.55,1.03,-43.05);c.fov=32;c.updateProjectionMatrix()}
 if(mode==='barricade'){c.position.set(-1.3,1.88,-5.24);c.lookAt(-4.52,1.22,-12.41);c.fov=41;c.updateProjectionMatrix()}
 if(mode==='armor'){let q=g.cars[3];c.position.set(q.x+4.1,1.54,q.z-4.5);c.lookAt(q.x,1.23,q.z)}
 if(mode==='ground'){c.position.set(-2,1.34,-21);c.lookAt(8,2.25,-31)}
 if(mode==='wide'){c.position.set(-9,20,13);c.lookAt(23,25,-34)}
 if(mode==='facade'){c.position.set(6,3,-34);c.lookAt(16,6.6,-36)}
 if(mode==='road'){c.position.set(.9,.38,8);c.lookAt(4,.59,-3)}
 if(mode==='patrol'){let a=g.cars[0];c.position.set(a.x-2.45,1.31,a.z+1.73196);c.lookAt(a.x,1.01,a.z+.72);c.fov=75;c.updateProjectionMatrix()}
 if(mode==='street'){c.position.set(-29,1.86,12);c.lookAt(28,32,-32)}
 if(mode==='office'){c.position.set(6,13.43,-35);c.lookAt(16,14,-36)}
 if(mode==='roof'){c.position.set(11,83,-16);c.lookAt(28,66,-36)}
 if(mode==='lobby'){c.position.set(6,1.74,-39);c.lookAt(16,3,-36)}
 if(mode==='escape'){c.position.set(-5,9,-40);c.lookAt(-16,11,-36)}
 if(mode==='neon'){c.position.set(-8,1.76,-24);c.lookAt(-16,2.42,-32)}
 if(mode==='hotel'){c.position.set(6,2.27,46);c.lookAt(16,6.6,33)}
 if(mode==='avenue'){c.position.set(3,29,53);c.lookAt(-1,12,-52)}
 const external=['flight','intercept','wreck','film','columns','panels','pile','car','fireball','dust','floor'].includes(mode)
 let lens
 if(mode==='sequence')lens=cameraPath(g,c)
 else if(external)lens=shot(c,g,mode,!!film)
 else if(c.fov!==68&&!['runners','barricade','patrol'].includes(mode)){c.near=.035;c.fov=68;c.updateProjectionMatrix()}
 c.updateMatrixWorld()
 const initial=s.children.length
 city.update(g,c)
 damage(g)
 if(film){
  for(let j=initial;j<s.children.length;j++)architecture.add(s.children[j])
  const b=g.city[0]
  if(!sample){
  const moving=b.fall&&!b.gone
  for(const root of architecture){
   // Static props, storefronts, street surface and buildings. During
   // collapse all instanced structural geometry and office groups move.
   let fixed=root.isInstancedMesh?root.userData.staticFacade||(!moving&&!root.userData.loose):
    !(root.isGroup&&root.position.x>10&&root.position.z< -9&&root.position.z> -61)
   root.traverse(o=>{if(o.isMesh)o.userData.fixed=fixed})
  }
  }
 }
 pavement(g,c);fleet(g,c);people(g,c);gun.update(g,lens?.fp?'':external?'film':mode);window.gunTriangles=gun.tris
 u.wet.value=g.blast?Math.max(0,1-(g.t-g.blast.t)/248):0;u.time.value=g.t;u.veil.value=fx(g,c,!!mode)*(external?0:1)
 u.thermal.value=projectHeat(g,c)
 let visible=gun.root.visible;gun.root.visible=false
 compact(s,c)
 if(!sample)city.reflect(r,c,cinematic);gun.root.visible=visible
 if(film&&lens){
  film.targets[sample].setSize(rt.width,rt.height)
  fog.draw(r,s,c,film.targets[sample],sample)
  if(sample===3){
   if(g.sequence?.spec.id.startsWith('S07')){
    const h=g.city[0].anchor?.slab??g.city[0].floors*g.city[0].h, points=[]
    for(const x of [16,40])for(const z of [-56,-16])for(const y of [0,h])points.push(new T.Vector3(x,y,z).project(c))
    const target=fog.targets[sample],w=target.width,hh=target.height
    const x0=Math.max(0,Math.floor((1+Math.min(...points.map(p=>p.x)))*w/2)),x1=Math.min(w,Math.ceil((1+Math.max(...points.map(p=>p.x)))*w/2))
    const y0=Math.max(0,Math.floor((1+Math.min(...points.map(p=>p.y)))*hh/2)),y1=Math.min(hh,Math.ceil((1+Math.max(...points.map(p=>p.y)))*hh/2))
    if(x1>x0&&y1>y0){
     const pix=new Uint8Array((x1-x0)*(y1-y0)*4)
     r.readRenderTargetPixels(target,x0,y0,x1-x0,y1-y0,pix)
     let sum=0,hidden=0;for(let i=3;i<pix.length;i+=4){sum+=pix[i];if(pix[i]>=153)hidden++}
     window.dust8={mean:sum/(255*(pix.length/4)),covered: hidden/(pix.length/4)}
    }else window.dust8={mean:1,covered:1}
   }
   film.finish(g,c,lens,fog.targets)
  }
 }else{
  r.setRenderTarget(rt);r.render(s,c);r.setRenderTarget(null);r.render(post,flat)
 }
 document.body.classList.toggle('clean',!!mode)
 document.querySelector('aside span').innerHTML='<small>뉴 홀든 경찰 &nbsp; / &nbsp; 0'+g.level+'</small><br>'+'★'.repeat(g.level)+'☆'.repeat(5-g.level)
 document.querySelector('footer').textContent='체력 '+Math.max(0,Math.ceil(g.hp))+'   /   '+(g.ready>g.t?'재장전 '+((g.ready-g.t)/60).toFixed(1):'발사 준비')
 hud(g)
 return r
 }

 draw.debrisMask=()=>{
  const black=new T.MeshBasicMaterial({color:0}),white=new T.MeshBasicMaterial({color:0xffffff}),old=[]
  const bg=s.background;s.background=new T.Color(0)
  s.traverseVisible(o=>{if(o.isMesh){old.push([o,o.material]);o.material=o.userData.debris?white:black}})
  r.setRenderTarget(null);r.render(s,c)
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080
  canvas.getContext('2d').drawImage(r.domElement,0,0)
  for(const [o,m] of old)o.material=m
  s.background=bg;black.dispose();white.dispose()
  return canvas
 }
 // SwiftShader builds several pipelines on first use, even after shader linking.
 // Populate those caches at loading time without advancing the simulation.
 draw.prime=(g,pass="film")=>{
  let t=performance.now()
  r.setSize(320,180,false);rt.setSize(320,180)
  if(film){for(let i=0;i<4;i++)draw(g,pass,i)}else draw(g)
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  window.primeMs=performance.now()-t
  window.onresize()
 }
 return draw
}
