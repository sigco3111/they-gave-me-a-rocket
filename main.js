import {credits} from './player/credits.js'
import {hit,hud,filmHealth} from './player/health.js'
import {clock} from './cinematic/sequence.js'
import {expose} from './cinematic/shutter.js'
import {enable} from './destruction/rigid.js'
const options=new URLSearchParams(location.search)
import {start,step} from './sim.js'
import {view} from './cinematic/view.js'
const cine=options.has("test")&&options.get("quality")==="cinematic"
let draw,g,inputs=[],end=0
try{
 if(options.get('physics')!=='legacy')await enable()
 await document.fonts.load('700 18px "Korean UI"','뉴 홀든 경찰')
 draw=await view(cine);g=start();draw.prime(g)
}catch(error){
 document.querySelector('#loadError').hidden=false
 throw error
}
document.querySelector('#loading').remove()
function load(data){g.rigid?.free();g=start(data);inputs=data.inputs;end=data.end}
function advance(t){while(g.t<t)step(g)}
function render(mode){
 const t=performance.now()
 let r,times=[]
 if(cine&&mode)({r,times}=expose(draw,g,mode))
 else r=draw(g,mode)
 let gl=r.getContext()
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 return {dustOpacity:window.dust8,effectsMs:r.effectsStart?+(performance.now()-r.effectsStart).toFixed(2):0,samples:times,physics:g.rigid?'rapier':'legacy',launcher:window.gunTriangles,awake:g.rigid?.count||0,tick:g.t,active:g.active.length,triangles:r.info.render.triangles,ms:+(performance.now()-t).toFixed(2),gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
}
if(options.has('test')){
 window.lab={hit:long=>hit(g,long),hud:()=>hud(g),load,advance,render,
 capture(spec,frame){
  const tick=clock(spec.timeline,frame)
  if(g.t>tick)load(spec)
  advance(tick)
  if(g.t!==tick)throw Error('Replay ended early at '+g.t)
  g.sequence={spec,frame}
  // First seek into an already moving tower needs material pipelines that
  // are absent at tick zero. Warm at 320x180 without advancing the simulation.
  let warm=0
  if(g.city[0].fall&&!g.city[0].gone&&!g.prepared){
   draw.prime(g,'sequence');warm=window.primeMs;g.prepared=true
  }
  const stats=render('sequence');stats.warmupMs=warm
  const out=document.createElement('canvas');out.width=1920;out.height=1080
  const d=out.getContext('2d')
  d.drawImage(document.querySelector('canvas'),0,0)
  d.fillStyle='white';d.shadowColor='black';d.shadowBlur=15
  if(spec.title){
   d.textAlign='center';d.font='bold 86px Korean UI, Arial'
   d.globalAlpha=spec.id==='S10'?Math.min(1,Math.max(0,(frame-255)/54)):Math.max(0,Math.min(1,(182-frame)/32,frame/33))
   d.fillText('HEAT / 뉴 홀든',960,550)
  }
  if(spec.dispatch){
   d.font='bold 28px Korean UI, monospace';d.textAlign='right'
   d.fillText('뉴 홀든 경찰 / 0'+g.level,1820,86)
   for(let j=0;j<5;j++){d.fillStyle=j<g.level?'#ffc273':'#34424e';d.fillRect(1789-j*39,102,31,6)}
  }
  if(spec.dispatch)filmHealth(g,d)
  return {out,stats,mask:options.has("mask")?draw.debrisMask():null}
 },step:()=>step(g),get g(){return g}}
}else{
 const canvas=document.querySelector('canvas'),file=document.querySelector('input')
 function log(...a){if(end)return;let e=[g.t+1,...a];inputs.push(e);g.add(e)}
 onkeydown=e=>{
 if(panel.open)return
 if(e.repeat)return
 if(e.code==='KeyR'){g.rigid?.free();g=start();inputs=[];end=0;return}
 if(e.code==='KeyP'){load({seed:1899,inputs,end:end||g.t});return}
 if(e.code==='KeyL'){document.exitPointerLock();file.click();return}
 if(e.code==='KeyK'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({seed:1899,inputs,end:end||g.t})]));a.download='heat.json';a.click();return}
 log(e.code,1)
 }
 file.onchange=async()=>load(JSON.parse(await file.files[0].text()))
 onkeyup=e=>{if(!panel.open)log(e.code,0)}
 canvas.onmousedown=e=>{if(document.pointerLockElement)log('Mouse'+e.button,1);else canvas.requestPointerLock()}
 onmouseup=e=>{if(!panel.open&&e.target===canvas)log('Mouse'+e.button,0)}
 onmousemove=e=>{if(document.pointerLockElement)log('mouse',e.movementX,e.movementY)}
 onblur=()=>{for(let k in g.keys)if(g.keys[k])log(k,0)}
 const panel=credits(canvas,()=>{for(const k in g.keys)if(g.keys[k])log(k,0)})
 let last=performance.now(),acc=0
 function loop(t){acc+=Math.min(1,(t-last)/1000);last=t
 if(panel.paused){acc=0;requestAnimationFrame(loop);return}
 while(acc>=1/60){if(!end||g.t<end)step(g);acc-=1/60}
 draw(g);requestAnimationFrame(loop)}
 requestAnimationFrame(loop)
}
