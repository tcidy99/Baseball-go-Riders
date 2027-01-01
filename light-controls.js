const lightPicker=document.createElement('button')
lightPicker.className='lang'
lightPicker.id='hartTime'
$('autoBtn').parentElement.append(lightPicker)
let period=['day','sunset','night'].indexOf(new URLSearchParams(location.search).get('light'))
function setHartTime(i){
 period=i
 window.hartLighting?.(i)
 lightPicker.textContent=lang==='en'?'Light · '+['Day','Sunset','Night'][i]:'球场 · '+['白天','黄昏','夜场'][i]
 invalidatePark()
}
lightPicker.onclick=()=>setHartTime((period+1)%3)
if(period>=0)setHartTime(period);else lightPicker.textContent=lang==='en'?'Light · Auto':'光照 · 自动'
// Use the posed joints before drawing each player. Anchor the shadow on the field plane.
function castHartShadow(c,J,project){
 if(c!==ctx||!window.hartRender||!J.lAnk||!J.rAnk)return
 const a=project([J.pel[0],0,J.pel[2]]),k=a.k
 if(!(k>.6&&k<145))return
 const reverse=mode==='pitch'&&PM?.view==='mound'?-1:1
 const phase=period>=0?period:PARK.hart?0:PARK.evening?(PARK.seed&1?2:1):PARK.brand==='SUNSET PARK'?1:0
 const slope=[.43,.77,.24][phase]*reverse
 const point=v=>{const p=project([v[0],0,v[2]]);return [p.X+k*slope*v[1],p.Y+k*slope*v[1]*.28]}
 c.save();c.fillStyle=c.strokeStyle=['#211d363c','#281c3545','#0b12284a'][phase]
 c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(.8,k*.39)
 c.beginPath()
 for(const s of ['l','r'])for(const chain of [['Ank','Kn','Hip'],['Sh','El','Hand']]){
  const v=chain.map(n=>J[s+n]);if(v.every(Boolean)){c.moveTo(...point(v[0]));c.lineTo(...point(v[1]));c.lineTo(...point(v[2]))}
 }
 c.stroke()
 c.beginPath();c.lineWidth=k*.67;c.moveTo(...point(J.pel));c.lineTo(...point(J.chest));c.lineTo(...point(J.head));c.stroke()
 c.restore()
}
