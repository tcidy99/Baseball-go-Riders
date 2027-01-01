renderer.setSize(1080,720,false)
// Cut away the backstop and clubhouse when the field camera is behind home.
renderer.localClippingEnabled=true
const cutaway=new T.Plane(new T.Vector3(0,0,-1).normalize(),0)
let lost=false
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false})
let current,park,override
window.hartRender=(skin,ctx,eye,forward,f,x=450,y=300)=>{
 if(lost||renderer.getContext().isContextLost())return false
 if(current!==skin){
  if(park)park.scene.traverse(o=>{
   if(o.isMesh)o.geometry.dispose()
   if(o.material){o.material.map?.dispose();o.material.dispose()}
  })
  park=createPark(renderer,skin)
  current=skin
  if(override!=null)park.lighting(override)
  for(const obj of park.scene.children)if(obj.isMesh&&obj!==park.sky&&obj.geometry!==park.ground)obj.material.clippingPlanes=[cutaway]
 }
 const {cam,scene,sky}=park
 cam.position.copy(V(...eye))
 cam.lookAt(V(...forward).add(cam.position))
 cutaway.constant=eye[1]<-20?19:2400
 cam.near=f>10000?540:.3
 cam.aspect=1.5
 cam.fov=360/Math.PI*Math.atan(300/f)
 cam.updateProjectionMatrix()
 cam.projectionMatrix.elements[8]=1-x/450
 cam.projectionMatrix.elements[9]=y/300-1
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 sky.position.copy(cam.position)
 scene.fog.density=.00125*Math.min(1,320/Math.max(320,Math.hypot(...eye)))
 renderer.render(scene,cam)
 ctx.drawImage(renderer.domElement,0,0,900,600)
 return true
}
window.hartLighting=i=>{override=i;park?.lighting(i)}
