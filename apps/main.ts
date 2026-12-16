import * as T from 'three'

const canvas=document.querySelector('canvas')!
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(68,1,.035,70)
const mobile=matchMedia('(pointer:coarse)').matches
function resize() {
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.75))
  renderer.setSize(innerWidth,innerHeight)
}
window.addEventListener('resize',resize)
resize()

async function start(){
  const {preview}=await import('../components/plumbing/pipe/preview')
  const tick=preview(scene,camera,canvas)
  renderer.setAnimationLoop(()=>{
    tick()
    renderer.render(scene,camera)
  })
}
void start()
