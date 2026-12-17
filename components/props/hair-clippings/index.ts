import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Scatter = (random: () => number) => [x: number, z: number]

// Offsets in metres from the patch centre. Preview with ?start=sweep.
export function clippings(width:number, depth:number, count:number, seed:number, scatter:Scatter) {
  const r=random(seed)
  const px=420
  const map=canvasMap(Math.ceil(width*px),Math.ceil(depth*px),c=>{
    c.translate(width*px/2,depth*px/2)
    c.scale(px,px)
    c.lineCap='round'
    for(let i=0;i<count;i++){
      const [x,z]=scatter(r)
      c.save()
      c.translate(x,z)
      c.rotate(r()*Math.PI*2)
      const bundle=1+Math.floor(r()**3*16)
      const length=.012+r()*.052, curl=(r()-.5)*.04
      for(let j=0;j<bundle;j++){
        const a=(r()-.5)*.022, b=(r()-.5)*.017
        c.beginPath()
        c.moveTo(a,b)
        c.quadraticCurveTo(a+length*.55,b+curl,a+length*(.55+.6*r()),b+(r()-.5)*.02)
        c.strokeStyle=j%3?'#201712cc':'#372920b0'
        c.lineWidth=.001+r()*.002
        c.stroke()
      }
      c.restore()
    }
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),
    new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2
  return mesh
}
