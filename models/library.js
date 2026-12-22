import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
export const cast={}
export async function loadCast(){
 const loader=new GLTFLoader()
 window.modelAudit={}
 await Promise.all(['sedan','armor','heli','man','woman','officer','arms','launcher','scar11','rpg11'].map(async name=>{
  try{
   let file=await loader.loadAsync(import.meta.env.BASE_URL+'models/'+name+(name.endsWith('11')?'/scene.gltf':'.glb'))
   let tris=0
   file.scene.updateMatrixWorld(true)
   file.scene.traverse(o=>{
    if(!o.isMesh)return
    if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('invalid coordinates')
    tris+=o.geometry.index.count/3
   })
   let b=new T.Box3().setFromObject(file.scene,true)
   if(b.isEmpty()||!tris)throw Error('empty geometry')
   window.modelAudit[name]={tris,clips:file.animations.length}
   cast[name]=file
  }catch(e){window.modelAudit[name]={failure:String(e)};console.warn('Fallback',name,e)}
 }))
}
// Keep the compact indexed geometry and flatten authoring transforms once.
export function parts(name,matrix=new T.Matrix4()){
 const list=[]
 cast[name].scene.traverse(o=>{
  if(!o.isMesh)return
  let geo=o.geometry.clone()
  geo.applyMatrix4(o.matrixWorld).applyMatrix4(matrix)
  list.push({geo,m:o.material,name:o.name})
 })
 return list
}
export function subset(geo,select){
 const index=geo.index.array,p=geo.attributes.position
 const indices=[]
 for(let i=0;i<index.length;i+=3){
  let a=index[i],b=index[i+1],c=index[i+2]
  if(select((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3))indices.push(a,b,c)
 }
 const sub=new T.BufferGeometry()
 for(let [key,attr] of Object.entries(geo.attributes))sub.setAttribute(key,attr)
 sub.setIndex(indices);return sub
}
