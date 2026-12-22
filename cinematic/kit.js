import * as T from 'three'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const maps={}
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export async function assets(){
 let loader=new T.TextureLoader()
 await Promise.all(['aerial_asphalt_01','concrete_wall_004','pavement_02','red_brick_03','rusty_metal_02'].map(async(name,i)=>{
 let [map,normalMap,roughnessMap]=await Promise.all(['diff','nor_gl','rough'].map(async suffix=>{
 let t=await loader.loadAsync(import.meta.env.BASE_URL+'maps/'+name+'_'+suffix+'_'+(i?'1':'2')+'k.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping
 if(suffix==='diff')t.colorSpace=T.SRGBColorSpace
 return t
 }))
 maps[['road','cement','slabs','brick','metal'][i]]={map,normalMap,roughnessMap}
 }))
 maps.sky=await new RGBELoader().loadAsync(import.meta.env.BASE_URL+'maps/shanghai_bund_2k.hdr')
 maps.sky.mapping=T.EquirectangularReflectionMapping
}
const colors=new Map()
export function mat(color,props={}){
 if(!Object.keys(props).length&&colors.has(color))return colors.get(color)
 let m=new T.MeshPhongMaterial({color,specular:0x354153,shininess:27,...props})
 if(!Object.keys(props).length)colors.set(color,m)
 return m
}
export const glow=color=>new T.MeshBasicMaterial({color})
export const pbr=(color,opts={})=>new T.MeshStandardMaterial({color,metalness:.52,roughness:.24,envMapIntensity:1.55,...opts})
export function group(parent,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
export function shape(parent,geo,m,x,y,z){
 let a=new T.Mesh(geo,m.isMaterial?m:mat(m));parent.add(a);a.position.set(x,y,z);return a
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,9)
export function box(p,m,x,y,z,w,h,d,r=0){
 let a=shape(p,r?new RoundedBoxGeometry(w,h,d,1,r):cube,m,x,y,z)
 if(!r)a.scale.set(w,h,d)
 return a
}
export function oval(p,m,x,y,z,w,h,d){
 let a=shape(p,sphere,m,x,y,z);a.scale.set(w,h,d);return a
}
export function tube(p,m,x,y,z,r,h,axis='y',n=12,r2=r){
 let a=shape(p,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)
 if(axis==='z')a.rotation.x=Math.PI/2
 if(axis==='x')a.rotation.z=-Math.PI/2
 return a
}
export function decal(label,bg,fg,font='bold 76px Arial'){
 let c=document.createElement('canvas');c.width=512;c.height=112
 let d=c.getContext('2d');d.fillStyle=bg;d.fillRect(0,0,512,112);d.fillStyle=fg;d.textAlign='center';d.font=font;d.fillText(label,256,82,486)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,transparent:bg==='transparent'})
}
export function bake(root){
 let batches=new Map()
 for(let a of root.children.slice())if(a.isMesh&&!a.isInstancedMesh){
 a.updateMatrix()
 let geo=a.geometry.index?a.geometry.toNonIndexed():a.geometry.clone()
 geo.applyMatrix4(a.matrix)
 if(!batches.has(a.material))batches.set(a.material,[])
 batches.get(a.material).push(geo);root.remove(a)
 }
 for(let [m,gs] of batches)root.add(new T.Mesh(mergeGeometries(gs),m))
 return root
}
export function batch(parent,m,n,geo=cube){
 let a=new T.InstancedMesh(geo,m,n);a.frustumCulled=false;parent.add(a)
 let o=new T.Object3D()
 a.reset=()=>{a.count=0;a.instanceMatrix.needsUpdate=true}
 a.put=(x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
 if(a.count>=n)return
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
 a.setMatrixAt(a.count++,o.matrix)
 }
 a.reset();return a
}
