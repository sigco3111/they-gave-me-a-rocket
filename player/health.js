export function hit(g,long){
 if(!g.hp)return
 g.hp=Math.max(0,g.hp-(long?1.26:.81))
 g.lastHit=g.t
 if(!g.hp)g.caught=g.t
}
export function recover(g){
 if(g.t-g.lastHit>360)g.hp=Math.min(100,g.hp+5/60)
 if(!g.p.airborne&&!g.level&&g.hp===100&&!g.rockets.length)g.safe={...g.p}
}
const flash=g=>Math.max(0,1-(g.t-(g.lastHit??-100))/17)
const fade=g=>g.hp?0:Math.min(.94,(g.t-g.caught)/42)
export function hud(g){
 const bar=document.querySelector('#health')
 bar.firstElementChild.style.width=g.hp+'%'
 bar.firstElementChild.style.background=g.hp<25?'#ff785e':'#65f8e6'
 const edge=document.querySelector('#edge')
 edge.style.boxShadow='inset 0 0 100px rgba(255,42,29,'+flash(g)+')'
 edge.style.background='rgba(3,10,19,'+fade(g)+')'
 document.querySelector('section').textContent=g.hp?'':'체포됨'
}
export function filmHealth(g,d){
 d.save()
 d.shadowBlur=0
 d.fillStyle='#071527';d.fillRect(1620,129,200,9)
 d.fillStyle=g.hp<25?'#ff785e':'#65f8e6';d.fillRect(1620,129,2*g.hp,9)
 d.font='bold 17px Korean UI, monospace';d.fillText('체력',1594,140)
 if(flash(g)){
 const v=d.createRadialGradient(960,540,385,960,540,1090)
 v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(255,42,29,'+flash(g)+')')
 d.fillStyle=v;d.fillRect(0,0,1920,1080)
 }
 if(!g.hp){
 d.fillStyle='rgba(3,10,19,'+fade(g)+')';d.fillRect(0,0,1920,1080)
 d.textAlign='center';d.font='900 60px Korean UI, Arial';d.fillStyle='#ffb257';d.fillText('체포됨',960,550)
 }
 d.restore()
}
