const {test}=require('node:test')
const assert=require('node:assert/strict')
const {server}=require('./lan.cjs')
test('Two LAN seats, alternating innings, extras and walk-off',{timeout:8000},async t=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>{server.close();server.closeAllConnections()})
 const base='http://127.0.0.1:'+server.address().port
 async function connect(i){
  const response=await fetch(base+'/events?create='+Number(i===0))
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  async function next(event){
   while(!buf.includes('\n\n')){
    const {value,done}=await reader.read();assert(!done);buf+=value
   }
   const n=buf.indexOf('\n\n'),msg=JSON.parse(buf.slice(6,n).split('\n')[0]);buf=buf.slice(n+2)
   if(msg.event==='lobby'&&event!=='lobby')return next(event)
   assert.equal(msg.event,event);return msg
  }
  if(i===2)return next('invalid')
  const {id,key}=await next('seat');assert.equal(id,i)
  async function post(half,event,options={},status=204){
   const res=await fetch(base+'/act',{method:'POST',headers:{'X-Seat':key},body:JSON.stringify({half,event,...options})})
   assert.equal(res.status,status)
  }
  return {post,next,reader}
 }
 const a=await connect(0),b=await connect(1)
 await connect(2)
 async function check(half,score,over=false){
  for(const p of [a,b]){
   const m=await p.next('state')
   assert.deepEqual([m.half,m.score,m.over],[half,score,over])
  }
 }
 const status=await(await fetch(base+'/status')).json()
 assert.deepEqual(status,{host:true,full:true})
 await a.post(-1,'pick',{team:0},409) // 不能和对方选同一队
 await a.post(-1,'end',{runs:0,order:0},409) // 开赛前不收比赛消息
 await a.post(-1,'pick',{team:3})
 await b.post(-1,'pick',{team:-1})
 const line={order:[...Array(12).keys()],def:{P:0,C:1,'1B':2,'2B':3,SS:4,'3B':5,LF:6,CF:7,RF:8}}
 await a.post(-1,'go',{on:true},409) // 没交阵容不能准备
 await a.post(-1,'line',{...line,def:{...line.def,RF:0}},409)
 for(const p of [a,b]){await p.post(-1,'line',line);await p.post(-1,'go',{on:true})}
 await check(0,[0,0])
 for(let half=0;half<=7;half++){
  const [bat,pit]=half%2?[b,a]:[a,b]
  await pit.post(half,'end',{runs:1,order:1},409)
  const count={balls:0,strikes:0,outs:0,order:0,name:'Test',num:2,bh:1,bases:[]}
  await bat.post(half,'ready',count)
  let {seq}=await pit.next('ready')
  await pit.post(half,'wind',{seq,h:1,num:3,name:'Rey'})
  await bat.next('wind')
  let pitch={type:'slider',vx:3,vy:2,vz:-90,h:1,mph:83,ms:1,seq,ft:.5,fx:0,fy:2.5,bounce:false,path:[[1.6,5.9,56.5],[0,2.5,0]]}
  await pit.post(half,'pitch',{...pitch,vz:4},409)
  // 游戏里能投的每一种球、最慢的长轨迹，服务器都要收下（漏掉一种，击球方就卡在出手前）
  const game=require('node:fs').readFileSync(__dirname+'/game.template.html','utf8')
  const all=[...game.match(/const PMT=\{([\s\S]*?)\n\};/)[1].matchAll(/^\s*(\w+):\s*\{n:/gm)].map(x=>x[1])
  assert(all.length>=8)
  for(const type of all){
   const slow={...pitch,seq,type,path:Array.from({length:252},()=>[0,2.5,1])}
   await pit.post(half,'pitch',slow);await bat.next('pitch')
   await bat.post(half,'ready',count);seq=pitch.seq=(await pit.next('ready')).seq
  }
  await pit.post(half,'pitch',pitch)
  await pit.post(half,'pitch',pitch,409)
  assert.deepEqual(await bat.next('pitch'),{event:'pitch',half,...pitch})
  await bat.post(half,'swing')
  await pit.next('swing')
  await bat.post(half,'result',{...count,strikes:1})
  assert.equal((await pit.next('result')).strikes,1)
  await bat.post(half,'result',{...count,hit:true,spec:{type:'fly',a:.2,d:180,T:3,h:40}})
  assert.equal((await pit.next('result')).spec.d,180)
  if(half===7){await bat.post(half,'score',{runs:1,order:13});await check(7,[1,2],true);break}
  await bat.post(half,'end',{runs:half<2?1:0,order:3})
  await check(half+1,[1,half?1:0])
  if(half%2){ // 新的一局：双方确认守备后才继续
   await a.post(half+1,'ready',{},409)
   for(const p of [a,b]){await p.post(half+1,'line',line);await p.post(half+1,'go',{on:true})}
   await check(half+1,[1,1])
  }
 }
 await a.post(7,'leave') // 主动退出：对方马上知道
 await b.next('left')
})

test('掉线后保留座位，重连补发漏掉的消息，超时才结束',{timeout:8000},async t=>{
 const {opts}=require('./lan.cjs')
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>{opts.grace=90000;server.close();server.closeAllConnections()})
 const base='http://127.0.0.1:'+server.address().port
 async function open(query){
  const reader=(await fetch(base+'/events?'+query)).body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  async function next(event){
   for(;;){
    while(!buf.includes('\n\n')){const {value,done}=await reader.read();assert(!done);buf+=value}
    const n=buf.indexOf('\n\n'),[data,id]=buf.slice(0,n).split('\n');buf=buf.slice(n+2)
    const m=JSON.parse(data.slice(6));if(m.event===event)return {...m,n:id&&+id.slice(4)}
   }
  }
  return {next,reader}
 }
 const post=async(key,body,status=204)=>assert.equal((await fetch(base+'/act',{method:'POST',headers:{'X-Seat':key},body:JSON.stringify(body)})).status,status)
 const a=await open('create=1'),ka=(await a.next('seat')).key
 const b=await open('create=0'),kb=(await b.next('seat')).key
 const line={order:[...Array(9).keys()],def:{P:0,C:1,'1B':2,'2B':3,SS:4,'3B':5,LF:6,CF:7,RF:8}}
 let cn=0
 for(const k of [ka,kb]){await post(k,{half:-1,event:'line',...line,cn:++cn});await post(k,{half:-1,event:'go',on:true,cn:++cn})}
 const last=(await b.next('state')).n
 await b.reader.cancel()
 await a.next('away')
 const ready={half:0,event:'ready',balls:1,strikes:0,outs:0,order:0,name:'T',num:2,bh:1,bases:[],cn:99}
 await post(ka,ready);await post(ka,ready) // 重试的同一条只处理一次
 const b2=await open('key='+kb+'&last='+last)
 assert.equal((await b2.next('ready')).seq,1)
 await a.next('back')
 opts.grace=100
 await b2.reader.cancel()
 await a.next('left')
 const c=await open('key='+kb+'&last=0')
 await c.next('gone')
})

test('给对方的地址：跳过虚拟网卡，家用网段优先',()=>{
 const {lanUrls}=require('./lan.cjs'),v4=(address,internal=false)=>({family:'IPv4',address,internal})
 assert.deepEqual(lanUrls({lo:[v4('127.0.0.1',true)],'vEthernet (WSL)':[v4('172.20.0.1')],Ethernet:[v4('10.0.0.5')],'Wi-Fi':[v4('169.254.1.1'),v4('192.168.1.23')]}),
  ['http://192.168.1.23:8787','http://10.0.0.5:8787'])
})
