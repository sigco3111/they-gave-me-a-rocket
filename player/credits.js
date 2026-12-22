export function credits(canvas,release){
 const desktop=matchMedia('(any-pointer: fine) and (hover: hover)')
 const button=document.querySelector('#showCredits'),dialog=document.querySelector('#credits')
 const list=dialog.querySelector('article')
 let started=false
 function sync(){
  const active=document.pointerLockElement===canvas
  started||=active
  button.toggleAttribute("data-paused",started&&!active&&desktop.matches)
  button.hidden=!desktop.matches||active
  if(button.hidden&&dialog.open)dialog.close()
  if(!active)release()
 }
 desktop.addEventListener('change',sync)
 document.addEventListener('pointerlockchange',sync)
 dialog.querySelector('button').onclick=()=>dialog.close()
 let loaded=false
 button.onclick=async()=>{
  if(button.hidden)return
  dialog.showModal()
  list.scrollTop=0
  list.focus()
  if(loaded)return
  try{
   const res=await fetch(import.meta.env.BASE_URL+'CREDITS.ko.md')
   if(!res.ok)throw Error()
   const lines=(await res.text()).split(/\r?\n/).filter(s=>s.startsWith('원본 모델: '))
   if(!lines.length)throw Error()
   list.replaceChildren(...lines.map(line=>{
    const p=document.createElement('p');p.textContent=line;return p
   }))
   loaded=true
  }catch{list.textContent='출처를 불러오지 못했습니다. 닫았다가 다시 열어 주세요.'}
 }
 sync()
 return {get open(){return dialog.open},get paused(){return dialog.open||button.hasAttribute("data-paused")}}
}
