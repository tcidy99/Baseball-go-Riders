// RR 01 • 2D skeleton, world units, positive y down. No global game state.
const RidersRig=(()=>{
let ctx;
const OL='#10192c',inkPaths=new Map(),PAL={us:{},them:{}};
const shd=()=> '#17253a33';
function line3(pts,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.X,p.Y):ctx.moveTo(p.X,p.Y));ctx.stroke();}
function ink(c,d,fill,weight=.032,line='#111525'){
  let p=inkPaths.get(d);
  if(!p){p=new Path2D(d);inkPaths.set(d,p);}
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(weight){c.strokeStyle=line;c.lineWidth=weight;c.stroke(p);}
}
function tLimb(pts,w,c,noShade){
  // Project each segment into its local frame so the folds follow the joint.
  if(w>=5&&!noShade&&pts.length>=2){
    const kit=[PAL.us,PAL.them];
    const pant=kit.some(k=>k.pants===c),shirt=kit.some(k=>k.jer===c);
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b.X-a.X,dy=b.Y-a.Y,len=Math.hypot(dx,dy);
      if(len<w*.32){tCircle(a.X,a.Y,w*.47,c,w*.09);continue;}
      ctx.save();ctx.translate(a.X,a.Y);ctx.rotate(Math.atan2(dy,dx)-Math.PI/2);
      ctx.scale(w,len);ctx.lineJoin='round';
      const edge=.095*Math.sqrt(w/len);
      ink(ctx,'M-.54 .06Q-.48 -.19 0 -.18Q.57 -.18 .55 .12L.39 .92Q.34 1.12 0 1.12Q-.39 1.12 -.4 .91Z',c,edge);
      ink(ctx,'M.24 -.08Q.55 -.05 .5 .19L.36 .97L.04 1.08L.25 .5964L.17 .54Z','#14183138',0);
      ink(ctx,'M-.46 .06L-.37 .63L-.32 .08Z','#ffffff45',0);
      if(pant){
        ink(ctx,'M-.39 .74L.21 .88L-.23 .85L-.35 .96L.17 .99L-.38 1Z M.45 .55L-.06 .7L.42 .64Z','#1c223455',0);
        ink(ctx,'M-.4 .2L-.34 .7M-.34 .91L.01 .94',null,edge*.43,'#313a51');
      }
      if(shirt){
        ink(ctx,'M-.43 .8Q0 .94 .43 .8L.4 .94Q0 1.05 -.4 .94Z',kit.find(k=>k.jer===c).trim,0);
        ink(ctx,'M-.5 .37L-.16 .74L-.42 .58Z','#13233655',0);
      }
      ctx.restore();
    }
    return;
  }
  const ow=Math.max(1.2,w*.16+1.2);line3(pts,w+ow*2,OL);line3(pts,w,c);
  if(noShade||w<5)return;const a=pts[0],b=pts[pts.length-1];let nx=b.Y-a.Y,ny=-(b.X-a.X);const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;if(nx+ny<0){nx=-nx;ny=-ny;}
  line3(pts.map(p=>({X:p.X+nx*w*.24,Y:p.Y+ny*w*.24})),w*.44,shd(c));
}
function tCircle(x,y,r,c,lw){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.strokeStyle=OL;ctx.lineWidth=lw||Math.max(1.2,r*.12);ctx.stroke();}
function tGlove(x,y,r,palmOut,mitt=false){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.lineJoin=ctx.lineCap='round';
  const p=(...args)=>ink(ctx,...args),lace=mitt?'#d99860':'#ffc445';
  p('M-.62 .78Q-1.14 .12 -.94 -.53Q-.79 -.94 -.15 -.99Q.59 -1.09 .73 -.63L.59 -.04Q1.15 -.57 1 .04Q.84 .63 .29 .94L-.46 .93Z',mitt?'#302127':palmOut?'#ecaa27':'#152544',.09);
  p('M-.7 .47Q-.96 -.53 -.43 -.77Q.07 -.99 .57 -.5964M.48 .68L.85 .03',null,.076,lace);
  p('M-.61 -.51L-.27 .2M-.26 -.68L-.06 .09M.11 -.68L.16 .09M.43 -.59L.3 -.05',null,.085,'#080a1b');
  p('M-.54 .35Q-.25 -.28 .49 .16L.28 .62L-.4 .74Z','#04081a77',.036,lace);
  p('M-.51 .63L.27 .55L.32 .85L-.41 .89Z',mitt?'#684332':'#1c315b',.04,lace);
  p('M-.84 -.4L-.62 -.52M-.69 -.5964L-.51 -.56M-.36 -.9L-.28 -.68M-.02 -.92L.04 -.73M.31 -.9L.28 -.67',null,.05,'#fff6c9');
  ctx.restore();
}
function rrLogo(cx,x,y,size,fill){fill=fill||'#8ef02b';cx.save();cx.textAlign='center';cx.textBaseline='alphabetic';cx.lineJoin='round';
  cx.font='italic 900 '+Math.round(size)+'px Georgia,"Times New Roman",serif';
  const P=[[-.24,-.08],[.22,.1]].map(([dx,dy])=>[x+dx*size,y+dy*size]);
  // 先画两个字的描边、再一起填色，两个 R 才像交错扣在一起
  cx.lineWidth=Math.max(2,size*.26);cx.strokeStyle='#1b2a4a';for(const [px,py] of P)cx.strokeText('R',px,py);
  cx.lineWidth=Math.max(1.2,size*.11);cx.strokeStyle='#ffffff';for(const [px,py] of P)cx.strokeText('R',px,py);
  cx.fillStyle=fill;for(const [px,py] of P)cx.fillText('R',px,py);
  cx.lineWidth=Math.max(.8,size*.05);cx.strokeStyle='#1b2a4a';cx.strokeText('R',P[1][0],P[1][1]);
  cx.restore();}
function rpProfile(c,x,y,K,look,helmet,dir,pitch){
  c.save();c.translate(x,y);c.scale(dir,1);c.rotate(pitch);
  c.lineJoin=c.lineCap='round';
  const p=(d,color,w=1.45,line=OL)=>ink(c,d,color,w,line);
  p('M-14 -6Q-10 -19 13 -10L16 -4L16 2L20 6L16 7L15 13Q14 18 9 18L-4 14L-13 7Z',look.skin);
  p('M-8 -2L16 -4L16 0L6 -1L1 10L13 16L8 17L-8 12Z',look.skin2,0);
  p('M-18 -6L11 -7L5 1L5 -4L0 5L-4 4L-6 15L-10 11L-10 15Q-19 9 -18 -6Z',look.hair);
  p('M-6 7Q-12 -1 -5 -1Q0 -1 -1 7Q-3 10 -6 7Z',look.skin,1);
  p('M-6 3Q-4 1 -4 5',null,.9,look.skin2);
  if(!look.acc?.sh){
    p('M7 6Q6 -1 13 1L14 6Q11 8 7 6Z','#fff',1);
    p('M11 2Q14 0 14 5Q12 8 11 5Z','#291d20',.7);
    p('M12 3h.5',null,1,'white');
  }else{
    p('M-6 1L16 0L15 7Q7 11 5 3L-6 3Z','#132035',1.2);
    p('M8 2H12L8 5Z','#92bbde',0);
  }
  p('M6 -3L15 0L14 1L6 -1Z',look.hair,.7);
  p('M10 11L15 10M7 9L9 8',null,1,'#753e33');
  const crown=helmet?K.helm:K.cap;
  p('M-20 0Q-21 -22 0 -22Q16 -22 18 -6Q3 -7 -20 0Z',crown,1.8);
  p('M-17 -6Q-13 -19 1 -20L-7 -16L-11 -8Z','#ffffff33',0);
  p('M-5 -20Q6 -18 6 -7',null,1,'#0006');
  p('M3 -6Q20 -11 30 -6L28 -4Q19 -5 10 -3Z',helmet?crown:K.bill,1.4);
  if(helmet){
    p('M-15 -3L1 -6L0 7Q-5 14 -12 8Z',crown);
    p('M-9 3Q-7 -2 -5 3Q-7 8 -9 3Z','#111622',1,'#ffffff66');
    p('M-11 -10L-8 -14M-6 -11L-3 -15',null,1.8);
  }
  if(K===PAL.us)rrLogo(c,10,-10,8);
  c.restore();
}
const base={jer:'#99fc20',trim:'#142b50',pants:'#c6c9cf',sock:'#172c52',cap:'#172e55',bill:'#96fc24',helm:'#192e51',skin:'#ffcb99',skin2:'#dc8964',hair:'#141620',number:2,height:1,width:1};
const point=(X,Y)=>({X,Y}),add=(p,x,y)=>point(p.X+x,p.Y+y),mix=(a,b,t)=>a+(b-a)*t;
const lerp=(a,b,t)=>point(mix(a.X,b.X,t),mix(a.Y,b.Y,t));
const rad=a=>a*Math.PI/180;
function joint(a,b,l,sign){
  const dx=b.X-a.X,dy=b.Y-a.Y,d=Math.hypot(dx,dy)||.001;
  const q=sign*Math.sqrt(Math.max(0,l*l-d*d/4))/d;
  return add(lerp(a,b,.5),dy*q,-dx*q);
}
function chain(p,t,l,s){
  const d=Math.hypot(t.X-p.X,t.Y-p.Y);
  const end=d>2*l?lerp(p,t,2*l/d):t;
  return [p,joint(p,end,l,s),end];
}
// Phase, pelvis X and Y, spine tilt, two ankles, glove and throwing hand
// offsets from shoulder, bat angle. Interpolate targets before solving joints.
const pitch=[
[0,-19,-69,3,-33,-6,-7,-6,24,8,18,10,0],
[.21,-28,-72,-7,-33,-6,2,-39,20,0,15,1,0],
[.36,-24,-70,-5,-33,-6,12,-46,25,0,15,2,0],
[.51,-8,-60,8,-33,-6,39,-18,54,1,-46,18,0],
[.59,3,-58,16,-33,-7,48,-6,47,9,-44,-28,0],
[.66,13,-57,27,-30,-12,48,-6,20,23,14,-52,0],
[.70,19,-56,38,-23,-20,48,-6,1,27,53,-12,0],
[.79,26,-54,54,-26,-44,48,-6,-20,30,24,48,0],
[.87,24,-55,45,-26,-38,48,-6,-13,28,4,52,0],
[1,7,-67,14,-20,-6,36,-6,25,23,19,42,0]];
const hit=[
[0,0,-62,8,-33,-6,33,-6,0,0,-19,5,-104],
[.23,-8,-64,1,-33,-6,24,-19,0,0,-22,2,-112],
[.38,-6,-61,3,-33,-6,34,-12,0,0,-26,1,-113],
[.46,0,-57,10,-33,-6,41,-6,0,0,-12,12,-57],
[.53,4,-57,15,-33,-6,41,-6,0,0,19,24,-16],
[.58,8,-58,17,-30,-7,41,-6,0,0,43,21,8],
[.64,11,-59,14,-27,-8,41,-6,0,0,51,2,-22],
[.74,12,-62,2,-23,-10,41,-6,0,0,21,-13,-94],
[.84,10,-63,-6,-23,-10,41,-6,0,0,-11,-4,-170],
[1,7,-64,-4,-25,-9,41,-6,0,0,-14,4,-181]];
for(const keys of [pitch,hit]){
  for(const row of keys)row[0]*=.84;
  keys.push([1,...keys[0].slice(1)]);
}
function sample(keys,t){
  const i=Math.max(1,keys.findIndex(k=>k[0]>=t)),a=keys[i-1],b=keys[i],lo=keys[i-2]||a,hi=keys[i+1]||b;
  const h=b[0]-a[0],u=(t-a[0])/h;
  return a.map((x,j)=>x+(b[j]-x)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*(b[j]-lo[j])/(b[0]-lo[0])-u*(hi[j]-x)/(hi[0]-a[0])));
}
function pose(action,t){
  t=Math.max(0,Math.min(1,t));
  const run=action==='run',bat=action==='hit';
  const f=sample(bat?hit:pitch,t),phi=t*2*Math.PI;
  const hip=run?point(0,-65+3*Math.sin(2*phi)):point(f[1],f[2]);
  const a=rad(run?19+2*Math.cos(phi*2):f[3]),shoulder=add(hip,52*Math.sin(a),-52*Math.cos(a));
  const head=add(shoulder,5,-22);
  const legs=[],arms=[];
  for(const d of [-1,1]){
    const u=(t+(d<0?.5:0))%1,s=Math.cos(2*Math.PI*u);
    let ankle=point(f[d<0?4:6],f[d<0?5:7]);
    if(run){
      const v=Math.max(0,(u-.36)/.64);
      ankle=point(u<=.36?23-138*u:mix(-26.68,23,v*v*(3-2*v))-11*Math.sin(v*2*Math.PI),-6-33*Math.sin(Math.PI*v)**2*(1+.36*Math.cos(v*Math.PI)));
    }
    legs.push(chain(add(hip,4*d,0),ankle,36,1));
    const hand=run?add(shoulder,5-36*s,12+14*s):bat?add(shoulder,f[10]+d*3*Math.cos(rad(f[12])),f[11]+d*3*Math.sin(rad(f[12]))):add(shoulder,f[d<0?8:10],f[d<0?9:11]);
    const root=add(shoulder,-d*5,0);
    let sign=bat?(d<0?1:-1):-1;
    if(!run&&!bat&&d>0&&t<.67)sign=1;
    const arm=chain(root,hand,30,sign);
    // Fold elbows below the bat grip and lift the pitching elbow during load.
    if(run){arm[1]=add(root,-8-20*s,26-10*s*s);arm[2]=add(arm[1],24-7*s*s,-10+15*s); }
    if(bat)arm[1]=add(lerp(root,hand,.48),bat?-d*15:-17,bat?23:17);
    if(!bat&&!run&&d>0)arm[1]=add(lerp(root,hand,.5),-16,16-26*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.3444)/.2436))));
    arms.push(arm);
  }
  return {hip,shoulder,head,legs,arms,a,bat,run,angle:rad(f[12]),t};
}

function shoe(p){
  ctx.save();ctx.translate(p.X,p.Y);
  ink(ctx,'M-7 -6Q0 -3 4 -7L10 -3Q19 -2 18 4Q14 7 -7 5Z','#fafafa',1.6);
  ink(ctx,'M-6 2Q7 5 17 2M0 -4L7 -2M3 -5L10 -3',null,1,'#62697a');
  ink(ctx,'M-4 -3L1 0L9 -2L1 3Z','#db3840',0);ctx.restore();
}
function body(r,k){
  ctx.save();ctx.translate(r.hip.X,r.hip.Y);ctx.rotate(r.a);
  ink(ctx,'M-17 -1L-19 -10L-15 -12L-21 -47Q-24 -59 -9 -61L7 -61Q22 -60 20 -45L16 -18L19 -10L15 0Z',k.jer,2);
  ink(ctx,'M-20 -49L-6 -23L-15 -30L-10 -13L5 -10L-14 -8L-17 -11L-15 -16Z M16 -27L7 -13L16 -19Z','#19253f44',0);
  ink(ctx,'M-12 -58Q2 -44 12 -58M-15 -4H16',null,4,k.trim);
  ink(ctx,'M-5 -6H4V-2H-5Z',k.trim,1,'#fff');
  ctx.fillStyle=k.trim;ctx.textAlign='center';ctx.font='900 6px Arial';ctx.fillText('ROUGH RIDERS',3,-37,31);
  ctx.font='900 19px Arial';ctx.fillText(String(k.number),6,-16);ctx.restore();
}
function render(c,action,t,opts={}){
  const k={...base,...opts};ctx=c;PAL.us=k;PAL.them=k;
  const r=pose(action,t),gear=k.gear!==false;
  ctx.save();ctx.scale(k.height*k.width,k.height);ctx.lineCap='round';ctx.lineJoin='round';
  function leg([h,n,p]){
    tLimb([n,p],12,k.sock);tCircle(n.X,n.Y,9,k.pants,1.6);
    tLimb([h,n,lerp(n,p,.46)],19,k.pants);shoe(p);
  }
  function arm([a,b,p]){
    tLimb([a,b,p],11,k.skin,true);
    tLimb([a,lerp(a,b,.68)],17,k.jer);
    tCircle(p.X,p.Y,5.8,r.bat||r.run?'#fff':k.skin,1.4);
    if(!r.run&&!r.bat&&gear){
      if(p===r.arms[0][2])tGlove(p.X,p.Y,15,true);
      else if(t<.5964)tCircle(p.X+3,p.Y-4,5,'#fff',1);
    }
  }
  if(!k.bonesOnly){
    if(!r.run&&!r.bat&&gear&&t>=.5964&&t<.77){
      const p=pose(action,.5964).arms[1][2],v=(t-.5964)*800;
      tCircle(p.X+3+v,p.Y-4-.17*v+.001*v*v,5,'#fff',1);
    }
    leg(r.legs[0]);leg(r.legs[1]);arm(r.arms[0]);
    tLimb([r.shoulder,r.head],14,k.skin,true);body(r,k);
    if(k.head!==false)rpProfile(ctx,r.head.X,r.head.Y,k,k,r.run||r.bat,.999,r.a*.24);
    if(r.bat&&gear){
      const p=lerp(r.arms[0][2],r.arms[1][2],.5);
      ctx.save();ctx.translate(p.X,p.Y);ctx.rotate(r.angle);
      const grad=ctx.createLinearGradient(0,0,87,0);
      ['#0b8497','#37e4de','#caff3b','#ff9934','#fa3685'].forEach((v,i)=>grad.addColorStop(i/4,v));
      ink(ctx,'M-10 -4H-7V-2L32 -2L64 -5H86Q91 0 86 5H64L32 2H-7V4H-10Z',grad,1.4);
      ink(ctx,'M38 -1L84 -3',null,1.1,'white');ctx.restore();
    }
    arm(r.arms[1]);
    if(r.bat)for(const [, ,p] of r.arms)tCircle(p.X,p.Y,5,'#fafafa',1.2);
  }
  if(k.bones||k.bonesOnly){
    for(const chain of [[r.hip,r.shoulder,r.head],...r.legs,...r.arms]){
      line3(chain,3.8,'#132140');line3(chain,1.6,'#00d5ff');
      for(const p of chain)tCircle(p.X,p.Y,3.1,'#ffe152',1.1);
    }
  }
  ctx.restore();return r;
}
return {pose,render};
})();