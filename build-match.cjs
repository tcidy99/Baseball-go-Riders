const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const {geo,license}=require('./build-stadium.cjs')
function swap(s,a,b){if(!s.includes(a))throw Error('Missing hook: '+a);return s.replace(a,()=>b)}
let source=read('stadium.js').split('const {scene,cam,sky,ground,lighting,lightMode}=createPark')[0].split('\n').filter(l=>!l.includes('OrbitControls}')&&!l.startsWith("$('error')")&&!l.startsWith('document.body.appendChild')&&!l.startsWith('orbit.')).join('\n').replace(/,orbit=new OrbitControls.*/,'')
const bundle=require('esbuild').buildSync({stdin:{contents:geo+source+read('match-render.js'),resolveDir:process.cwd()},nodePaths:require('module').globalPaths,bundle:true,minify:true,write:false}).outputFiles[0].text
let html=read('game.template.html')
html=swap(html,'g.putImageData(img,0,0);c.drawImage(canvas','castHartShadow(c,J,project);g.putImageData(img,0,0);c.drawImage(canvas')
html=swap(html,'<script>','<script>/* Three.js\n'+license+'*/try{'+bundle+'}catch(e){console.warn(e)}</script><script>')
for(const [hook,code] of [
 ['function drawFieldBG(){','if(showHart(ctx,CAM.C,CAM.f,CAM.foc&&fvWide()?CAM.foc:FOC,450,YC))return;'],
 ['function buildBgC(g){',"if(showHart(g,[0,-PD,CAMH],[0,1,0],mode==='catch'&&diamond.on?catchLens:F,450,HOR))return;"],
 ['function buildBgP(g){','if(showHart(g,[-PV.cx,PV.cz,PV.ch],[0,-1,0],PV.F,PV.Xc,PV.Yc))return;'],
 ['function camUpdate(dt){','if(D&&followLive(dt,D.ball))return;'],

])html=swap(html,hook,hook+'\n'+code+'\n')
html=swap(html,'const wallD=a=>300+30*Math.cos','const wallD=a=>typeof PARK!=="undefined"&&PARK.hart?220+50*Math.cos(2*Math.max(-Math.PI/4,Math.min(Math.PI/4,a))):300+30*Math.cos')
html=swap(html,"$('mLan').onclick=async()=>{",read('follow.js')+read('light-controls.js')+`
if(location.pathname.endsWith('/match.html')&&!location.search.includes('menu')){
 setOpponent(0,false)
 setAuto(true)
 start(location.search.includes('field')?'fly':'game')
}
$('mLan').onclick=async()=>{`)
fs.writeFileSync('index.html',html)
fs.writeFileSync('match.html',html)
