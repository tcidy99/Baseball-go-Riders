import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),P=hartField(),rand=seeded(P.seed)
$('error').textContent='无法启动 3D 预览，请在支持 WebGL 2 的浏览器中打开。'
const renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.08,2400)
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
const soil=canvas(3072,3072),S=6
soil.setTransform(S,0,0,-S,1536,394*S)
const path=(pts,fill,stroke,width=.25)=>{
 soil.beginPath();pts.forEach(([x,y])=>soil.lineTo(x,y));if(pts.length>2)soil.closePath()
 if(fill){soil.fillStyle=fill;soil.fill()}
 if(stroke){soil.strokeStyle=stroke;soil.lineWidth=width;soil.stroke()}
}
soil.fillStyle='#658739';soil.fillRect(-256,-118,512,512)
for(const q of stripes)path(q,'#c6da7324')
for(let i=0;i<3300;i++){
 soil.fillStyle=i%2?'#dbb96720':'#38461915';soil.beginPath();soil.ellipse(rand()*510-255,rand()*445-60,.5+rand()*6,.4+rand()*3,rand()*3,0,7);soil.fill()
}
const dirt='#cd925c'
soil.save();path(fairShape);soil.clip();path(infieldArc,dirt);path(turf,'#739144');soil.restore()
for(const q of [...aprons,...P.cutouts])path(q,dirt)
path(track,'#969050')
for(let i=0;i<4200;i++){
 const [x,y]=[...BASE,MOUND][i%6];soil.fillStyle=i%2?'#73391c26':'#ffe5a52b'
 soil.fillRect(x+rand()*11-5.5,y+rand()*11-5.5,.2+rand(),.08+rand()*.3)
}
for(const side of [-1,1]){
 path([[0,0],sideline(side,wallD(Math.PI/4),0)],null,P.chalk,.36)
 path([sideline(side,45,4.5),sideline(side,90,4.5)],null,P.chalk,.22)
}
for(const q of boxes)path(q,null,P.chalk,.2)
const img=soil.getImageData(0,0,3072,3072)
for(let i=0;i<img.data.length;i+=4){const d=(rand()-.5)*26;for(let j=i;j<i+3;j++)img.data[i+j]+=d}
soil.putImageData(img,0,0)
const ground=new T.PlaneGeometry(512,512,256,256).rotateX(-Math.PI/2),pos=ground.attributes.position
for(let i=0;i<pos.count;i++){
 const d=Math.hypot(pos.getX(i),138-pos.getZ(i)-MOUND[1])
 pos.setY(i,.75*Math.max(0,Math.min(1,(9-d)/6)))
}
ground.computeVertexNormals()
mesh(ground,new T.MeshLambertMaterial({map:texture(soil)}),V(0,138))
box(0,120,-1,1600,1600,.94,'#817a46')
for(const [[,y],[cx]] of bags)box(cx,y,0,BAG_SIDE,BAG_SIDE,.25,'#fff6de',Math.PI/4)
box(0,MOUND[1]+.25,.75,2,.5,.09,'#fffdf5')
const home=new T.ExtrudeGeometry(new T.Shape(plate.map(p=>new T.Vector2(...p))),{depth:.06,bevelEnabled:false}).rotateX(-Math.PI/2)
mesh(home,new T.MeshLambertMaterial({color:0xfffdf5}),V(0,0))
function fence(a,b,h){
 const [x,y]=a,[u,v]=b,len=Math.hypot(x-u,y-v),rot=Math.atan2(v-y,u-x)
 box((x+u)/2,(y+v)/2,0,len+.12,.52,h,P.wall,rot)
 pole([x,y,h],[u,v,h],.21,'#ffcf4b');pole([x,y,0],[x,y,h],.25,'#345a5b')
}
for(let i=1;i<fieldEdge.length;i++)fence(fieldEdge[i-1],fieldEdge[i],10)
for(const a of [-.72,0,.72]){
 const d=wallD(a)-.5;sign(String(ftOf(d+.5)),Math.sin(a)*d,Math.cos(a)*d,7.3,10,3,-a)
}
for(const s of [-1,1]){
 const [x,y]=sideline(s,300,0);pole([x,y,0],[x,y,42],.38,'#ffbd1f')
 fence([x,y],[s*108,58],6);fence([s*108,58],[s*94,7],6);fence([s*94,7],[s*36,-24],6)
 box(s*98,32,0,15,49,3,'#236471');box(s*98,32,11,18,52,1,'#1a4154')
 box(s*99,32,3,2,38,1,'#d1ac84')
 for(const k of [-1,1])for(let i=9;i<58;i+=12)box(s*98+7*k,i,3,.36,.36,8,'#a2b6b7')
}
fence([-36,-BSTOP],[36,-BSTOP],7)
box(0,-35,0,66,15,23,'#d6ad88');box(0,-35,23,72,20,2,'#934d39')
for(let x=-25;x<=25;x+=10)box(x,-27,12,7,1,8,'#415571')
sign('HART MUSTANG FIELD',0,-26.4,9,39,5,Math.PI)
for(let x=-36;x<=36;x+=12)pole([x,-24,0],[x,-24,32],.19,'#5a696d')
for(let i=-66;i<=66;i+=2)for(const d of [-1,1]){
 const a=Math.max(-36,i-12),b=Math.min(36,i+12)
 if(b>a)pole([a,-24,19+d*(a-i)],[b,-24,19+d*(b-i)],.022,'#455051')
}
for(const x of [-45,-19])box(x,345,0,.9,1,27,'#434e58')
box(-32,345,16,41,1,15,'#113937')
sign('MUSTANG FIELD',-32,344.4,28,39,5)
sign('HOME   0    :    0   GUEST',-32,344.4,21,39,7,0,'#14282b','#ffe779')
for(let i=0;i<145;i++){
 const a=i*.44,r=360+rand()*100,x=Math.sin(a)*r,y=100+Math.cos(a)*r,h=8+rand()*21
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
for(const [x,y] of [[-135,48],[135,48],[-221,240],[221,240],[-96,330],[96,330]]){
 pole([x,y,0],[x,y,65],.62,'#455051')
 box(x,y,63,18,1,1,'#344254')
 for(let i=-2;i<=2;i++){
  box(x+i*3.45,y,64,3,2,3,'#344254')
  box(x+i*3.45,y-1.1,64.2,2.6,.3,2.6,'#fffbd1')
 }
}
for(const [color,gs] of groups){
 const mat=color==='#fffbd1'?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color})
 mesh(mergeGeometries(gs),mat,V(0,0))
 gs.forEach(g=>g.dispose())
}
groups.clear()
const sky=new T.Mesh(new T.SphereGeometry(1600,48,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;uniform float dusk;
 void main(){
 vec3 d=normalize(dir);float h=smoothstep(0.,.68,d.y);
 vec3 day=mix(vec3(.81,.92,1.),vec3(.13,.45,.85),pow(h,.45));
 vec3 night=mix(vec3(1.,.51,.32),vec3(.08,.12,.34),pow(h,.28));
 float r=length(d-normalize(vec3(-.45,.235,-1.)));
 vec3 c=mix(day,night,dusk)+vec3(1.,.61,.26)*exp(-r*5.)*.55;
 gl_FragColor=vec4(mix(c,vec3(1.,.97,.78),1.-smoothstep(.046,.049,r)),1.);}`
}))
scene.add(sky)
let dusk=false,index=0
function render(){sky.position.copy(cam.position);renderer.render(scene,cam)}
$('light').onclick=()=>{
 dusk=!dusk;sky.material.uniforms.dusk.value=+dusk
 ambient.color.set(dusk?0x929ade:0xfff5e1);sun.intensity=dusk?1.08:2.05
 scene.fog.color.set(dusk?0x957085:0xc5d5d5)
 $('light').textContent=dusk?'切换白天':'切换黄昏';render()
}
const views=[
 ['全场',[0,-159,195],[0,109,0],55],
 ['打击',[1,-15,7],[0,40,1],49],
 ['投球',[-3,76,9],[0,0,3],27],
 ['捕手',[0,-5,3.9],[0,60,3.3],58],
 ['守备',[0,-65,79],[0,91,0],59],
 ['一垒',[85,47,5],[62.7,63.6,2],36]
]
function select(i){
 index=i;const [,eye,aim,fov]=views[i]
 cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(V(...eye));orbit.target.copy(V(...aim));orbit.update()
 Array.from($('cams').children).forEach((b,k)=>b.classList.toggle('active',i===k));render()
}
views.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);$('cams').append(b)})
$('reset').onclick=()=>select(index)
addEventListener('keydown',e=>{if(/^[1-6]$/.test(e.key))select(+e.key-1)})
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);render()
}
orbit.addEventListener('change',render);addEventListener('resize',resize)
resize();select(0);$('error').remove()
