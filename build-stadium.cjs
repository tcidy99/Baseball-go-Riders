const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),s=read('index.html')
function slice(a,b){let i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error(a);return s.slice(i,j)}
const geo=['const HALF=90/','const wallD=a=>','function ring(cx,cy,R,n)','function wallPts(off,n)','function seeded(n)','const BSTOP=24','const FT=2/3'].map(a=>slice(a,'\n')).join('\n')+'\n'+slice('const PLATE=17/12','// Clip polygons')+slice('function hartField(){','  for(let i=0;i<175;i++){')+'return p}\n'
const code=require('esbuild').buildSync({stdin:{contents:geo+read('stadium.js'),resolveDir:process.cwd()},nodePaths:require("module").globalPaths,bundle:true,minify:true,write:false}).outputFiles[0].text
const license=read(require.resolve('three').replace(/build[\\/]three.cjs$/,'LICENSE'))
fs.writeFileSync('stadium.html',read('stadium.template.html')+'<script>/* Three.js\n'+license+'*/\n'+code+'</script></html>')

