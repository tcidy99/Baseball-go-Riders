const {test}=require('node:test')
const assert=require('node:assert/strict')
const {server}=require('./lan.cjs')
test('Two LAN seats, alternating innings, extras and walk-off',{timeout:8000},async t=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>{server.close();server.closeAllConnections()})
 const base='http://127.0.0.1:'+server.address().port
 async function connect(i){
  const response=await fetch(base+'/events?room=123456&create='+Number(i===0))
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  async function next(event){
   while(!buf.includes('\n\n')){
    const {value,done}=await reader.read();assert(!done);buf+=value
   }
   const n=buf.indexOf('\n\n'),msg=JSON.parse(buf.slice(6,n));buf=buf.slice(n+2)
   assert.equal(msg.event,event);return msg
  }
  if(i===2)return next('invalid')
  const {id,key}=await next('seat');assert.equal(id,i)
  async function post(half,event,options={},status=204){
   const res=await fetch(base+'/act?room=123456',{method:'POST',headers:{'X-Seat':key},body:JSON.stringify({half,event,...options})})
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
 await check(0,[0,0])
 for(let half=0;half<=7;half++){
  const [bat,pit]=half%2?[b,a]:[a,b]
  await pit.post(half,'end',{runs:1,order:1},409)
  const count={balls:0,strikes:0,outs:0,order:0,name:'Test',num:2,bh:1,bases:[]}
  await bat.post(half,'ready',count)
  const {seq}=await pit.next('ready')
  await pit.post(half,'wind',{seq,h:1,num:3,name:'Rey'})
  await bat.next('wind')
  const pitch={type:'slider',vx:3,vy:2,vz:-90,h:1,mph:83,ms:1,seq,ft:.5,fx:0,fy:2.5,bounce:false,path:[[1.6,5.9,56.5],[0,2.5,0]]}
  await pit.post(half,'pitch',{...pitch,vz:4},409)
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
 }
 await a.reader.cancel()
 await b.next('left')
})
