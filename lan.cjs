// Trusted LAN only. No external packages or access to arbitrary files.
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const game=read('index.html'),lobby=read('lan.html'),port=Number(process.env.PORT||8787)
const rooms=new Map(),types=['fast','change','curve','slider','sinker','split']
const send=(p,data)=>p.res.write('data: '+JSON.stringify(data)+'\n\n')
const both=(r,data)=>r.players.forEach(p=>send(p,data))
function status(r){
 both(r,{event:'state',half:r.half,score:r.score,order:r.order,over:r.over})
}
function act(r,id,m){
 const side=r.half%2,other=r.players[1-id]
 if(!other||m.half!==r.half||r.over)return false
 if(id!==side){
  if(m.event!=='pitch'||!r.ready||m.seq!==r.seq||!types.includes(m.type)||
    !Number.isFinite(m.x)||!Number.isFinite(m.y)||Math.abs(m.x)>1.5||m.y<.5||m.y>4.5)return false
  r.ready=false
  send(other,{event:'pitch',type:m.type,x:m.x,y:m.y})
  return true
 }
 if(m.event==='frame'){
  if(typeof m.img!=='string'||!m.img.startsWith('data:image/jpeg;base64,'))return false
  if(!other.res.writableNeedDrain)send(other,{event:'frame',img:m.img})
 }else if(m.event==='ready'){
  if(!r.ready){r.ready=true;send(other,{event:'ready',seq:++r.seq})}
 }else if(m.event==='score'||m.event==='end'){
  if(!Number.isSafeInteger(m.runs)||m.runs<r.runs||m.runs>r.runs+4||!Number.isSafeInteger(m.order)||m.order<0)return false
  r.score[side]+=m.runs-r.runs;r.runs=m.runs;r.order[side]=m.order
  const [away,home]=r.score
  if(side===1&&r.half>=5&&home>away)r.over=true
  if(m.event==='end'){
   if(r.half>=4&&(side===0?home>away:home!==away))r.over=true
   if(!r.over){r.half++;r.runs=0;r.ready=false}
  }
  status(r)
 }else return false
 return true
}
const server=http.createServer(async(req,res)=>{
 const reply=(code,msg='',type='text/plain')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(msg)}
 try{
 const url=new URL(req.url,'http://localhost'),path=url.pathname
 if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return reply(403)
 if(path==='/')return reply(200,lobby,'text/html')
 if(path==='/game')return reply(200,game,'text/html')
 const code=url.searchParams.get('room')
 if(!/^[0-9]{6}$/.test(code))return reply(400)
 let r=rooms.get(code)
 if(path==='/events'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
  const expected=url.searchParams.get('create')==='1'?0:1
  if((r?.players.length||0)!==expected)return res.end('data: {"event":"invalid"}\n\n')
  if(!r){r={players:[],over:false,half:0,score:[0,0],order:[0,0],runs:0,seq:0};rooms.set(code,r)}
  const p={res,key:crypto.randomUUID()}
  r.players.push(p);send(p,{event:'seat',id:expected,key:p.key})
  if(expected)status(r)
  res.on('close',()=>{
   if(rooms.get(code)!==r)return
   rooms.delete(code)
   for(const q of r.players)if(q!==p){send(q,{event:'left'});q.res.end()}
  })
  return
 }
 if(path!=='/act'||req.method!=='POST'||!r)return reply(404)
 const id=r.players.findIndex(p=>p.key===req.headers['x-seat'])
 if(id<0)return reply(403)
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>400000)return reply(413)}
 return reply(act(r,id,JSON.parse(raw))?204:409)
 }catch{reply(400)}
})
if(require.main===module){
 setInterval(()=>{for(const r of rooms.values())for(const p of r.players)p.res.write(': ping\n\n')},10000).unref()
 server.listen(port,'0.0.0.0',()=>{
 console.log('Host: http://localhost:'+port)
 for(const a of Object.values(os.networkInterfaces()).flat())if(a.family==='IPv4'&&!a.internal)console.log('LAN: http://'+a.address+':'+port)
 })
}
module.exports={server,act}
