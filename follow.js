// Follow the live ball. Keep the target and thrower in view during the transfer.
function followLive(dt,b){
 if(!D.ai||D.phase!=='live'||D.dead||D.rrParty||!b||b.hr||D.bullet)return false
 let x,y,zoom
 if(b.st==='thrown'){
  const u=Math.min(1,Math.max(0,b.t/Math.max(.05,b.T)))
  const lead=.28+.69*u
  x=L(b.x0,b.x1,lead);y=L(b.y0,b.y1,lead)
  zoom=Math.min(1.22,.58+Math.hypot(b.x1-b.x0,b.y1-b.y0)/195)
 }else if(b.st==='ground'){
  x=b.x+b.vx*.21;y=b.y+b.vy*.21;zoom=.75
 }else if(b.st==='air'){
  x=L(b.x,b.lx,.21);y=L(b.y,b.ly,.21)+Math.max(0,b.z)*.76;zoom=1.12
 }else if(b.st==='held'&&D.fl[D.holder]){
  const h=D.fl[D.holder];x=h.x;y=h.y;zoom=.54
 }else return false
 if(![x,y,zoom].every(Number.isFinite))return false
 const k=1-Math.exp(-dt*(b.st==='thrown'?6.5:4.8))
 CAM.zoom=L(CAM.zoom||1,zoom,1-Math.exp(-dt*3))
 camSet(L(CAM.tx,x,k),L(CAM.ty,Math.max(5,y),k))
 return true
}
function showHart(g,...args){
 if(!PARK.hart||!window.hartRender)return false
 try{return window.hartRender(g,...args)}
 catch(e){console.warn('Falling back to classic field',e);window.hartRender=null;return false}
}
