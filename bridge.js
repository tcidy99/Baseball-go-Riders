window.previewPlay=function(c,project,t,view){
 time=t
 const queue=[],release=1.55,hit=release+.61,dt=t-hit,rel=t-release
 const put=(x,y,h,dir,draw)=>{
  const a=project(x,y,h)
  if(!a||a.k>c.canvas.height*.37)return
  const p=([u,v,w])=>project(x+dir*u,y+dir*w,h+v,true)
  queue.push([a.k,()=>draw(p,a.k<10)])
 }
 const pl=ROSTER[0],j=SW3.pose(.76),target=mix(j.batKnob,j.batTip,.815)
 const P=pitcherPose(rel<0?sat(1+rel/WU):null,Math.max(0,rel))
 put(0,60.5,.75,-1,(p,small)=>thrower(c,P,p,false,pal(false),['','Lee',12,'R'],rel<0,0,small))
 const rig=pitchRig(pitcherPose(1,0),pal(false),['','Lee',12,'R'])
 const [sx,sy,sz]=handBall(settle(rig.J,rig.lk,Z,{pitch:true}),Z)
 const start=[-sx,sy+.75,60.5-sz]
 if(rel>=0){
  const u=sat(rel/.61),b=mix(start,target,u)
  b[1]+=8.8*u*(1-u)
  if(dt>0){b[0]+=10*dt;b[2]+=45*dt;const land=(25+Math.sqrt(625+96*(target[1]-.17)))/48,r=dt-land;b[1]=r<0?target[1]+25*dt-24*dt*dt:.17+Math.max(0,10*r-24*r*r)}
  put(b[0],b[2],b[1],1,p=>{const a=p([0,0,0]);sphere15(c,a.X,a.Y,Math.max(2,a.k*.13),spin15('fast'),rel)})
 }
 const run=(x,y,phase)=>put(x,y,0,1,(p,small)=>ready(c,([a,b,d])=>p([(d+a)*.707,b,(d-a)*.707]),pal(true),2,pl[1],true,phase,true,false,0,null,small))
 if(dt<.83)put(0,0,0,1,(p,small)=>swing(c,SW3.pose(Math.min(SW3.DUR,Math.max(0,.76+dt))),p,pal(true),batterLook('us#2'),2,pl[1],.32,small))
 else {const d=dt-.83;run(-2+d*18.55,d*18,d*17)}
 if(view!==3){
  put(0,-3.3,0,1,(p,small)=>ready(c,p,pal(false),8,'Kim',false,0,false,true,0,[.25,2.2,1.1],small))
  put(-.5,-5.6,0,1,p=>umpire(0,0,c,p))
 }
 ;[[60,71],[27,95],[-29,95],[-61,69],[-102,149],[0,207],[109,147]].forEach(([x,y],i)=>{
  put(x,y,0,-1,(p,small)=>ready(c,p,pal(false),i+1,'',false,0,false,false,0,null,small))
 })
 queue.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]())
}
