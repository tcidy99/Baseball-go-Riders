import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),P=hartField(),rand=seeded(P.seed)
$('error').textContent='无法启动 3D 预览，请在支持 WebGL 2 的浏览器中打开。'
const renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.3,2400)
document.body.appendChild(renderer.domElement)
const V=(x,y,h=0)=>new T.Vector3(x,h,-y),orbit=new OrbitControls(cam,renderer.domElement)
orbit.maxPolarAngle=Math.PI*.496;orbit.minDistance=2;orbit.maxDistance=650;orbit.enablePan=false
const ambient=new T.HemisphereLight(0xfff5e1,0x77876a,1.95),sun=new T.DirectionalLight(0xffedc6,2.05)
sun.position.set(-120,170,80);scene.add(ambient,sun)
scene.fog=new T.FogExp2(0xc5d5d5,.00125)
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')}
function texture(c){const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const groups=new Map()
function part(g,color,p,rot=0){
 g.rotateY(rot);g.translate(p.x,p.y,p.z)
 if(!groups.has(color))groups.set(color,[])
 groups.get(color).push(g)
}
function box(x,y,h,w,d,z,color,rot=0){part(new T.BoxGeometry(w,z,d),color,V(x,y,h+z/2),rot)}
function pole(a,b,r,color){
 const u=V(...a),v=V(...b),g=new T.CylinderGeometry(r,r,u.distanceTo(v),7)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize()))
 part(g,color,u.lerp(v,.5))
}
function mesh(g,m,p){const o=new T.Mesh(g,m);o.position.copy(p);scene.add(o);return o}
function sign(text,x,y,h,w,z,rot=0,bg='#183f41',fg='#fff6da'){
 const c=canvas(512,128);c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='italic 900 76px Arial';c.textAlign='center';c.fillText(text,256,91,480)
 mesh(new T.PlaneGeometry(w,z),new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide}),V(x,y,h)).rotation.y=rot
}
// Map game x,y to ground x,-z using a single atlas.
// Seeded wear in world coordinates, independent of the random sequence used by trees.
function wearSurface(){
 const rng=seeded(4517)
 soil.save()
 for(const [x,y] of [[-3,1],[3,1],[0,59],[0,55],...BASE.slice(1,4)]){
  for(let i=0;i<70;i++){
   const u=x+(rng()+rng()-1)*5,v=y+(rng()+rng()-1)*6
   soil.fillStyle=i%3?'#743d2820':'#ffe1ae38'
   soil.beginPath();soil.ellipse(u,v,.15+rng()*.9,.06+rng()*.2,rng()*2,0,7);soil.fill()
  }
 }
 // Faded rake marks across the arc behind the bases.
 soil.strokeStyle='#fff2cf2a';soil.lineWidth=.16
 for(let i=0;i<26;i++){
  const a=-2.25+rng()*.95
  soil.beginPath();soil.arc(0,59,64+rng()*15,-a,-a+.08+rng()*.23);soil.stroke()
 }
 soil.restore()
}
function weatherAtlas(img){
 const rng=seeded(1173),data=img.data,w=img.width
 const field=new Float32Array(256*256)
 for(let i=0;i<field.length;i++)field[i]=rng()-.5
 function noise(x,y){
  const i=x|0,j=y|0,u=x-i,v=y-j,a=(j&255)*256,b=((j+1)&255)*256,l=i&255,r=(i+1)&255
  return (field[a+l]*(1-u)+field[a+r]*u)*(1-v)+(field[b+l]*(1-u)+field[b+r]*u)*v
 }
 for(let y=0;y<img.height;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),grass=data[i]<data[i+1],fine=rng()-.5
  const patch=noise(x/111,y/89)*.64+noise(x/31,y/24)*.36+noise(x/7,y/5)*.24
  const mow=grass?Math.sin((x+y*.26)*.043)*4:0
  const d=fine*(grass?34:42)+patch*(grass?48:42)+mow
  const dry=grass?Math.max(0,patch-.08)*90:0
  data[i]+=d+dry;data[i+1]+=d+dry*.29;data[i+2]+=d*.74-dry*.22
 }
}

const soil=canvas(3072,3072),S=6
soil.setTransform(S,0,0,-S,1536,394*S)
const path=(pts,fill,stroke,width=.25)=>{
 soil.beginPath();pts.forEach(([x,y])=>soil.lineTo(x,y));if(pts.length>2)soil.closePath()
 if(fill){soil.fillStyle=fill;soil.fill()}
 if(stroke){soil.strokeStyle=stroke;soil.lineWidth=width;soil.stroke()}
}
soil.fillStyle='#658739';soil.fillRect(-256,-118,512,512)
for(const q of stripes)path(q,'#c6da7309')
for(let i=0;i<3300;i++){
 soil.fillStyle=i%2?'#dbb96720':'#38461915';soil.beginPath();soil.ellipse(rand()*510-255,rand()*445-60,.5+rand()*6,.4+rand()*3,rand()*3,0,7);soil.fill()
}
const hartRadius=a=>220+50*Math.cos(2*a)
const boundary=fieldEdge.map(([x,y])=>{const a=Math.atan2(x,y),r=hartRadius(a);return [r*Math.sin(a),r*Math.cos(a)]})
const dirt='#cd925c'
// Trace the visible first-base half of the aerial and mirror the shaded third-base half.
const aerial=(u,v)=>[(u-515-v+490)/Math.SQRT2/1.5,(515-u+490-v)/Math.SQRT2/1.5]
function symmetric(edge){
 const pts=edge.map(p=>aerial(...p))
 return pts.concat(pts.slice().reverse().map(([x,y])=>[-x,y]))
}
path(symmetric([[515,490],[513,369],[562,369],[562,342],[519,345],[493,341],[468,336],[451,336],[419,334],[398,334],[385,336],[377,339],[372,343]]),dirt)
path(symmetric([[515,490],[512,468],[511,406],[479,400],[449,396],[430,396],[423,399]]),'#75813e')
path(symmetric([[501,476],[486,450],[469,424],[462,420],[445,420]]),'#bf8054')
path(ring(0,0,11,48),dirt)
for(let i=0;i<4200;i++){
 const [x,y]=[...BASE,MOUND][i%6];soil.fillStyle=i%2?'#73391c26':'#ffe5a52b'
 soil.fillRect(x+rand()*11-5.5,y+rand()*11-5.5,.2+rand(),.08+rand()*.3)
}
wearSurface()
for(const side of [-1,1]){
 path([[0,0],sideline(side,hartRadius(Math.PI/4),0)],null,P.chalk,.36)
 path([sideline(side,45,4.5),sideline(side,90,4.5)],null,P.chalk,.22)
}
for(const q of boxes)path(q,null,P.chalk,.2)
const img=soil.getImageData(0,0,3072,3072)
weatherAtlas(img)
soil.putImageData(img,0,0)
const ground=new T.PlaneGeometry(512,512,256,256).rotateX(-Math.PI/2),pos=ground.attributes.position
for(let i=0;i<pos.count;i++){
 const d=Math.hypot(pos.getX(i),138-pos.getZ(i)-MOUND[1])
 pos.setY(i,.75*Math.max(0,Math.min(1,(9-d)/6)))
}
ground.computeVertexNormals()
const lightMode={value:0}
const turfMaterial=new T.MeshLambertMaterial({map:texture(soil)})
turfMaterial.onBeforeCompile=shader=>{
 shader.uniforms.timeOfDay=lightMode
 shader.vertexShader='varying vec3 parkPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n parkPoint=(modelMatrix*vec4(position,1.)).xyz;')
 shader.fragmentShader='uniform float timeOfDay;varying vec3 parkPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 p=vec2(abs(parkPoint.x),-parkPoint.z);
 vec2 a=(p-vec2(38.,40.))/vec2(82.,90.);
 vec2 b=(p-vec2(97.,155.))/vec2(98.,108.);
 vec2 c=(p-vec2(42.,216.))/vec2(82.,82.);
 float lit=exp(-dot(a,a))+exp(-dot(b,b))*.81+exp(-dot(c,c))*.52;
 outgoingLight+=diffuseColor.rgb*vec3(.94,1.,1.09)*lit*min(1.,timeOfDay*.5);
 #include <opaque_fragment>`)
}
mesh(ground,turfMaterial,V(0,138))

box(0,120,-3,1600,1600,.94,'#817a46')
for(const [[,y],[cx]] of bags)box(cx,y,0,BAG_SIDE,BAG_SIDE,.25,'#fff6de',Math.PI/4)
box(0,MOUND[1]+.25,.75,2,.5,.09,'#fffdf5')
const home=new T.ExtrudeGeometry(new T.Shape(plate.map(p=>new T.Vector2(...p))),{depth:.06,bevelEnabled:false}).rotateX(-Math.PI/2)
mesh(home,new T.MeshBasicMaterial({color:0xfffdf5}),V(0,0))
function fence(a,b,h){
 const [x,y]=a,[u,v]=b,len=Math.hypot(x-u,y-v),rot=Math.atan2(v-y,u-x)
 box((x+u)/2,(y+v)/2,0,len+.12,.52,h,P.wall,rot)
 pole([x,y,h],[u,v,h],.21,'#ffcf4b');pole([x,y,0],[x,y,h],.25,'#345a5b')
}
for(let i=1;i<fieldEdge.length;i++)fence(boundary[i-1],boundary[i],10)
for(const a of [-.72,0,.72]){
 const d=hartRadius(a)-.5;sign(String(ftOf(d+.5)),Math.sin(a)*d,Math.cos(a)*d,7.3,10,3,-a)
}
for(const s of [-1,1]){
 const [x,y]=sideline(s,220,0);pole([x,y,0],[x,y,42],.38,'#ffbd1f')
 // u runs along the foul line, v measures perpendicular distance into foul territory.
 const at=(u,v)=>sideline(s,u,v)
 const beam=(u,v,h,length,width,height,color)=>box(...at(u,v),h,length,width,height,color,s*Math.PI/4)
 fence([x,y],at(108,37),6)
 fence(at(108,37),at(81,37),6)
 fence(at(19,37),[s*36,-24],6)
 beam(50,45,11,52,18,1,'#1a4154')
 beam(50,52,0,50,1,11,'#236471')
 beam(50,37,0,48,1,3,'#236471')
 beam(50,49,2,42,3,1,'#d1ac84')
 for(const u of [30,50,70])beam(u,49,0,1,2,2,'#485766')
 for(const v of [37,52])for(let u=26;u<=74;u+=12)beam(u,v,0,1,1,11,'#a2b6b7')
}
fence([-36,-BSTOP],[36,-BSTOP],7)
box(0,-35,0,66,15,23,'#d6ad88')
part(new T.CylinderGeometry(5,43,11,8).rotateY(Math.PI/8),'#628491',V(0,-65,28))
part(new T.CylinderGeometry(37,37,23,8).rotateY(Math.PI/8),'#d6ad88',V(0,-65,11.5))
box(0,-35,23,72,20,2,'#628491')
for(let x=-25;x<=25;x+=10)box(x,-27,12,7,1,8,'#415571')
sign('HART MUSTANG FIELD',0,-26.4,9,39,5,Math.PI)
for(let x=-36;x<=36;x+=12)pole([x,-24,0],[x,-24,32],.19,'#5a696d')
for(let i=-66;i<=66;i+=2)for(const d of [-1,1]){
 const a=Math.max(-36,i-12),b=Math.min(36,i+12)
 if(b>a)pole([a,-24,19+d*(a-i)],[b,-24,19+d*(b-i)],.022,'#455051')
}
for(const x of [-45,-19])box(x,285,0,.9,1,27,'#434e58')
box(-32,285,16,41,1,15,'#113937')
sign('MUSTANG FIELD',-32,284.4,28,39,5)
sign('HOME   0    :    0   GUEST',-32,284.4,21,39,7,0,'#14282b','#ffe779')
for(let i=0;i<145;i++){
 const a=i*.44,r=360+rand()*100,h=8+rand()*21
 const [x,y]=i<12?aerial(626+rand()*12,188+i*23):i<21?aerial(343+(i-12)*21,600+rand()*12):[Math.sin(a)*r,100+Math.cos(a)*r]
 box(x,y,0,2,2,h,'#755642')
 for(let k=0;k<5;k++){
  const g=new T.DodecahedronGeometry(6+rand()*8).scale(1,1.18,1)
  part(g,['#284d35','#39633b','#597b39','#739043','#90a147'][k],V(x+rand()*13-6,y+rand()*12-6,h+k*1.6),rand()*4)
 }
}
for(let i=0;i<80;i++){
 const a=i*Math.PI/40,h=65+rand()*90
 part(new T.ConeGeometry(110+rand()*130,h,7),i%2?'#657996':'#7788a0',V(720*Math.sin(a),100+720*Math.cos(a),h/2))
}
for(const x of [-225,-155]){
 for(const s of [-1,1]){
  pole([x+s*13,366,0],[x+s*3,366,110],.65,'#2b3947')
  for(let i=0;i<10;i++)pole([x+s*(13-i),366,i*10],[x-s*(12-i),366,i*10+10],.3,'#2b3947')
 }
 for(let h of [77,94,108])box(x,366,h,38,1,1,'#2b3947')
}
for(const h of [77,94,108])for(const a of [-620,-225,-155]){
 const end=a===-620?-225:a===-225?-155:450
 const wire=t=>[a+t*(end-a),366,h-4*t*(1-t)*(end-a)*.042]
 for(let k=0;k<22;k++)pole(wire(k/22),wire((k+1)/22),.13,'#2b3947')
}
const lightPoles=[[-135,48],[135,48],[-182,188],[182,188],[-96,270],[96,270]]
for(const [x,y] of lightPoles){
 pole([x,y,0],[x,y,65],.62,'#455051')
 box(x,y,63,18,1,1,'#344254')
 for(let i=-2;i<=2;i++){
  box(x+i*3.45,y,64,3,2,3,'#344254')
  box(x+i*3.45,y-1.1,64.2,2.6,.3,2.6,'#fffbd1')
 }
}
for(const [color,gs] of groups){
 const mat=(color==='#fffbd1'||color==='#fff6de')?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color})
 mesh(mergeGeometries(gs),mat,V(0,0))
 gs.forEach(g=>g.dispose())
}
groups.clear()
const sky=new T.Mesh(new T.SphereGeometry(1600,48,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;uniform float dusk;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
 float clouds(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }
 void main(){
  vec3 d=normalize(dir);float h=pow(smoothstep(0.,.76,d.y),.32);
  float evening=min(1.,dusk),night=max(0.,dusk-1.);
  vec3 day=mix(vec3(.70,.84,.93),vec3(.08,.36,.75),h);
  vec3 sunset=mix(vec3(1.,.54,.26),vec3(.12,.14,.38),h);
  vec3 c=mix(mix(day,sunset,evening),mix(vec3(.19,.25,.41),vec3(.027,.045,.13),h),night);
  vec2 p=d.xz*3./max(.14,d.y+.1);
  float cloud=smoothstep(.46,.77,.55*clouds(p)+.27*clouds(2.3*p)+.18*clouds(5.2*p));
  vec3 tint=mix(mix(vec3(.99),vec3(1.,.54,.49),evening),vec3(.19,.23,.34),night);
  c=mix(c,tint,cloud*.67*smoothstep(.018,.16,d.y));
  float r=length(d-normalize(vec3(-.63,.39-.26*evening,-1.)));
  c+=vec3(1.,.57,.27)*exp(-r*6.)*.64*(1.-night);
  c=mix(c,vec3(1.,.94,.71),(1.-smoothstep(.034,.036,r))*(1.-night));
  gl_FragColor=vec4(c,1.);}`
}))
scene.add(sky)
const glows=[]
const halo=canvas(96,96),gradient=halo.createRadialGradient(48,48,0,48,48,48)
gradient.addColorStop(0,'#fffef2ef');gradient.addColorStop(.24,'#e3f5ff5c');gradient.addColorStop(1,'#c9e1ff00')
halo.fillStyle=gradient;halo.fillRect(0,0,96,96)
const glowMaterial=new T.SpriteMaterial({map:texture(halo),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
for(const [x,y] of lightPoles){
 const glow=new T.Sprite(glowMaterial);glow.position.copy(V(x,y-1.5,65));glow.scale.set(46,28,1);scene.add(glow);glows.push(glow)
}
function lighting(i){
 lightMode.value=sky.material.uniforms.dusk.value=i
 ambient.color.set([0xfff5e1,0xb2a6d8,0x8199c1][i])
 ambient.intensity=[1.95,1.43,.94][i]
 sun.color.set([0xffedc6,0xffac72,0xcbe3ff][i])
 sun.position.set(-120,[170,59,210][i],-80)
 sun.intensity=[2.05,1.35,.53][i]
 scene.fog.color.set([0xc5d5d5,0x967487,0x233451][i])
 glowMaterial.opacity=[0,.63,.92][i]
}
lighting(0)

let dusk=false,index=0
function render(){scene.fog.density=index===6?.0004:.00125;sky.position.copy(cam.position);renderer.render(scene,cam)}
$('light').onclick=()=>{
 lighting((lightMode.value+1)%3);$('light').textContent=['切换傍晚','切换夜场','切换白天'][lightMode.value];render()
}
const views=[
 ['全场',[0,-159,195],[0,109,0],55],
 
 ['打击',[2,-16,9],[0,9,1.6],45],
 ['投球',[-5,78,9],[0,0,0],29],
 ['捕手',[.5,-6,3.9],[0,60,3.3],60],
 ['守备',[0,-65,79],[0,91,0],59],
 ['一垒',[82,44,5.2],[61,61,2],27]
 ,['卫星',[-.3,109.7,440],[0,110,0],54]
]
function select(i){
 index=i;const [,eye,aim,fov]=views[i]
 cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(V(...eye));orbit.target.copy(V(...aim));orbit.update()
 Array.from($('cams').children).forEach((b,k)=>b.classList.toggle('active',i===k));render()
}
views.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);$('cams').append(b)})
$('reset').onclick=()=>select(index)
addEventListener('keydown',e=>{if(/^[1-7]$/.test(e.key))select(+e.key-1)})
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);render()
}
orbit.addEventListener('change',render);addEventListener('resize',resize)
resize();select(1);$('error').remove()
const overlay=canvas(1,1),layer=overlay.canvas
layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0'
document.body.insertBefore(layer,document.querySelector('header'))
const engine=document.createElement('iframe')
engine.hidden=true
document.body.appendChild(engine)
let elapsed=0,playing=true,prev=0
function drawPlay(t){
 const w=renderer.domElement.width,h=renderer.domElement.height
 if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
 overlay.clearRect(0,0,w,h)
 const f=h*.5*cam.projectionMatrix.elements[5]
 function project(x,y,z,force){
  const v=V(x,y,z).applyMatrix4(cam.matrixWorldInverse),k=f/Math.max(.1,-v.z)
  const X=w/2+v.x*k,Y=h/2-v.y*k
  if(!force&&(v.z>-.5||X<-5*k||X>w+5*k||Y<-5*k||Y>h+9*k))return
  return {X,Y,k}
 }
 engine.contentWindow.previewPlay(overlay,project,t,index)
}
const toggle=document.createElement('button')
toggle.textContent='暂停'
$('light').before(toggle)
toggle.onclick=()=>{playing=!playing;toggle.textContent=playing?'暂停':'播放'}
function tick(ms){
 if(playing)elapsed=(elapsed+Math.min(.1,(ms-prev)/1000))%6.6
 prev=ms
 drawPlay(elapsed)
 requestAnimationFrame(tick)
}
engine.onload=()=>{if(engine.contentWindow.previewPlay){$('tip').textContent='投打演示 · 拖动旋转 · 1–7 切换机位';requestAnimationFrame(tick)}else $('tip').textContent='球员加载失败'}
engine.srcdoc=window.parkGame
