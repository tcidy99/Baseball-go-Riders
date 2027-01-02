// Trusted LAN only. No external packages or access to arbitrary files.
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const game=read('index.html'),lobby=read('lan.html'),port=Number(process.env.PORT||8787)
const types=['fast','change','curve','slider','sinker','split','knuckle','sweeper']
let room=null // 一个房主一场比赛，不用房间号
const opts={grace:90000,stale:25000} // 掉线后座位保留多久；多久没心跳算掉线
const note=(p,data)=>p?.res?.write('data: '+JSON.stringify(data)+'\n\n') // 只发给在线的，不补发
// 比赛消息带编号留底，重连后补发漏掉的；守备画面帧过时就没用了，不留
function send(p,data){
 if(!p)return
 if(data.event==='frame'&&!data.end)return note(p,data)
 const line='data: '+JSON.stringify(data)+'\nid: '+(++p.n)+'\n\n'
 p.log.push([p.n,line]);if(p.log.length>400)p.log.shift()
 p.res?.write(line)
}
function leave(r,p){
 if(room!==r||!r.players.includes(p))return
 for(const q of r.players)clearTimeout(q.timer)
 const other=r.players.find(q=>q!==p)
 p.res?.end();p.res=null
 if(!r.started&&r.players[1]===p){r.players.pop();r.go=[false,false];note(other,{event:'back'});return pickState(r)} // 客机赛前退出，房主继续等
 room=null
 if(other){send(other,{event:'left'});other.res?.end()}
}
function attach(r,p,res){
 clearTimeout(p.timer);p.res=res;p.seen=Date.now()
 res.on('close',()=>{
  if(p.res!==res||room!==r||!r.players.includes(p))return
  p.res=null
  if(r.players.length<2){room=null;return}
  note(r.players.find(q=>q!==p),{event:'away',ms:opts.grace})
  p.timer=setTimeout(()=>leave(r,p),opts.grace);p.timer.unref?.()
 })
}
function sweep(){
 for(const p of room?.players||[]){
  if(!p.res)continue
  if(Date.now()-p.seen>opts.stale)p.res.destroy();else note(p,{event:'ping'})
 }
}
const both=(r,data)=>r.players.forEach(p=>send(p,data))
function status(r){
 both(r,{event:'state',half:r.half,score:r.score,order:r.order,over:r.over,teams:r.teams,lines:r.line,brk:r.brk})
}
function pickState(r){both(r,{event:'lobby',teams:r.teams,go:r.go,joined:r.players.length===2,brk:r.brk,half:r.half,score:r.score,lines:r.line})}
const POS=['P','C','1B','2B','SS','3B','LF','CF','RF']
function validLine(m){
 const o=m.order,d=m.def,n=o?.length
 return Array.isArray(o)&&n>=9&&n<=60&&new Set(o).size===n&&o.every(i=>Number.isInteger(i)&&i>=0&&i<n)&&
  !!d&&Object.keys(d).length===9&&POS.every(k=>Number.isInteger(d[k])&&d[k]>=0&&d[k]<n)&&new Set(Object.values(d)).size===9
}
function act(r,id,m){
 if(!r.started||r.brk){ // 赛前选队、局间调整阵容
  if(m.event==='line'){
   if(!validLine(m))return false
   r.line[id]={order:m.order,def:m.def};r.go[id]=false
  }else if(m.event==='pick'&&!r.started){
   if(!Number.isInteger(m.team)||m.team<-1||m.team>199||m.team===r.teams[1-id])return false
   r.teams[id]=m.team;r.line[id]=null;r.go[id]=false
  }else if(m.event==='go'){
   if(typeof m.on!=='boolean'||m.on&&!r.line[id])return false
   r.go[id]=m.on
  }else return false
  if(r.players.length===2&&r.go[0]&&r.go[1]){r.started=true;r.brk=false;pickState(r);status(r)}else pickState(r)
  return true
 }
 const side=r.half%2,other=r.players[1-id]
 if(!other||m.half!==r.half||r.over)return false
 if(id!==side){
  if(!r.ready||m.seq!==r.seq||![1,-1].includes(m.h))return false
  if(m.event==='wind'){
   if(r.wind||typeof m.name!=='string'||m.name.length>80||!Number.isInteger(m.num))return false
   r.wind=true;send(other,{event:'wind',h:m.h,num:m.num,name:m.name});return true
  }
  if(m.event!=='pitch'||!types.includes(m.type)||
   ![m.vx,m.vy,m.vz,m.ms,m.mph].every(Number.isFinite)||m.vz>=0||m.ms<0||m.ms>2||
   Math.max(Math.abs(m.vx),Math.abs(m.vy),Math.abs(m.vz),Math.abs(m.mph))>250)return false
  if(m.fl&&!['A','f1','f2','f3','f4','p1','p2','p3','p4'].every(k=>Number.isFinite(m.fl[k])&&Math.abs(m.fl[k])<100))return false
  if(!Array.isArray(m.path)||m.path.length<2||m.path.length>260||!m.path.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)))return false
  r.ready=r.wind=false
  send(other,m)
  return true
 }
 if(m.event==='frame'){ // 守备画面，原样转给投球方
  send(other,m)
 }else if(m.event==='swing'){
  if(!r.ready)send(other,{event:'swing'})
 }else if(m.event==='ready'||m.event==='result'){
  if(![m.balls,m.strikes,m.outs,m.order,m.num].every(Number.isInteger)||!Array.isArray(m.bases)||
     m.bases.length>3||!m.bases.every(b=>[1,2,3].includes(b))||typeof m.name!=='string'||
     typeof (m.call??'')!=='string'||![1,-1].includes(m.bh))return false
  if(m.event==='result'){
   if(m.spec&&(!['ground','fly','line','pop'].includes(m.spec.type)||
    ![m.spec.a,m.spec.v,m.spec.d,m.spec.T,m.spec.h].every(v=>v===undefined||Number.isFinite(v))))return false
   send(other,m)
  }
  else if(!r.ready){r.ready=true;send(other,{...m,seq:++r.seq})}
 }else if(m.event==='score'||m.event==='end'){
  if(!Number.isSafeInteger(m.runs)||m.runs<r.runs||m.runs>r.runs+4||!Number.isSafeInteger(m.order)||m.order<0)return false
  r.score[side]+=m.runs-r.runs;r.runs=m.runs;r.order[side]=m.order
  const [away,home]=r.score
  if(side===1&&r.half>=5&&home>away)r.over=true
  if(m.event==='end'){
   if(r.half>=4&&(side===0?home>away:home!==away))r.over=true
   if(!r.over){r.half++;r.runs=0;r.ready=r.wind=false
    if(r.half%2===0){r.brk=true;r.go=[false,false]} // 新的一局开始前让双方调整守备
   }
  }
  status(r);if(r.brk)pickState(r)
 }else return false
 return true
}
// 对方要输入的地址：跳过虚拟网卡，家用网段排前面
function lanUrls(list=os.networkInterfaces()){
 const rank=ip=>ip.startsWith('192.168.')?0:ip.startsWith('10.')?1:/^172\.(1[6-9]|2\d|3[01])\./.test(ip)?2:3
 const all=Object.entries(list).flatMap(([name,v])=>(v||[]).filter(a=>a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.')).map(a=>({name,ip:a.address})))
 const real=all.filter(a=>!/vethernet|virtual|vmware|vbox|wsl|docker|hyper-v|tailscale|zerotier|vpn|^(tun|tap|utun|br-|veth)/i.test(a.name))
 return (real.length?real:all).sort((a,b)=>rank(a.ip)-rank(b.ip)).map(a=>'http://'+a.ip+':'+port)
}
const server=http.createServer(async(req,res)=>{
 const reply=(code,msg='',type='text/plain')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(msg)}
 try{
 const url=new URL(req.url,'http://localhost'),path=url.pathname
 if(path==='/status'){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Private-Network','true')}
 else if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return reply(403)
 if(path==='/')return reply(200,lobby,'text/html')
 if(path==='/strikeout.mp3'){ // 房主自备的三振音乐（可没有）
  const f=__dirname+'/strikeout.mp3';if(!fs.existsSync(f))return reply(404)
  res.writeHead(200,{'Content-Type':'audio/mpeg'});return void fs.createReadStream(f).pipe(res)
 }
 if(path==='/game')return reply(200,game,'text/html')
 if(path==='/status')return reply(200,JSON.stringify({host:!!room,full:room?.players.length===2}),'application/json')
 if(path==='/events'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
  const back=url.searchParams.get('key')
  if(back){ // 断线重连：接回原来的座位，补发漏掉的消息
   const r=room,p=r?.players.find(q=>q.key===back)
   if(!p)return res.end('data: {"event":"gone"}\n\n')
   const old=p.res,last=Number(url.searchParams.get('last'))||0,other=r.players.find(q=>q!==p)
   attach(r,p,res);old?.end()
   note(p,{event:'hello'})
   for(const [n,line] of p.log)if(n>last)res.write(line)
   note(other,{event:'back'})
   if(other&&!other.res)note(p,{event:'away',ms:opts.grace})
   return
  }
  const seat=url.searchParams.get('create')==='1'?0:1
  if((room?.players.length||0)!==seat)return res.end('data: {"event":"invalid"}\n\n')
  if(!room)room={players:[],seed:100000+crypto.randomInt(900000),started:false,brk:false,line:[null,null],teams:[-1,0],go:[false,false],over:false,half:0,score:[0,0],order:[0,0],runs:0,seq:0}
  const r=room,p={key:crypto.randomUUID(),n:0,cn:0,log:[]}
  r.players.push(p);attach(r,p,res);note(p,{event:'seat',id:seat,key:p.key,seed:r.seed,urls:seat?undefined:lanUrls()})
  pickState(r)
  return
 }
 if(path!=='/act'||req.method!=='POST'||!room)return reply(404)
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>2000000)return reply(413)}
 const r=room;if(!r)return reply(404)
 const m=JSON.parse(raw),key=req.headers['x-seat']||m.key // 关页面时的 sendBeacon 带不了请求头
 const id=r.players.findIndex(p=>p.key===key)
 if(id<0)return reply(403)
 const p=r.players[id];p.seen=Date.now()
 if(m.event==='leave'){leave(r,p);return reply(204)}
 if(m.event==='ping')return reply(204)
 const cn=m.cn;delete m.cn
 if(cn){if(cn<=p.cn)return reply(204);p.cn=cn} // 重试过的消息只处理一次
 return reply(act(r,id,m)?204:409)
 }catch{reply(400)}
})
if(require.main===module){
 setInterval(sweep,3000).unref()
 server.listen(port,'0.0.0.0',()=>{
 console.log('Host: http://localhost:'+port)
 if(process.argv.includes('--open'))require('node:child_process').exec((process.platform==='win32'?'start "" ':process.platform==='darwin'?'open ':'xdg-open ')+'http://localhost:'+port)
 for(const u of lanUrls())console.log('LAN: '+u)
 })
}
module.exports={server,act,lanUrls,opts}
