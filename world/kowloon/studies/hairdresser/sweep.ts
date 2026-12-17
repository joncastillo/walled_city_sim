import * as T from 'three'
import { broom } from '../../../../components/household/broom'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function sweep(room:T.Group) {
  const brush=broom()
  brush.position.set(-1.49,0,-1.585)
  brush.rotation.x=-.129
  room.add(brush)
  const r=random(625)
  const map=canvasMap(384,256,c=>{
    for(let i=0;i<2200;i++){
      const a=r()*Math.PI*2, d=r()**1.25
      const x=183+153*d*Math.cos(a), y=122+89*d*Math.sin(a)
      c.strokeStyle=i%4?'#241912ce':'#4b32258a'
      c.lineWidth=.6+r()*1.4
      c.beginPath()
      c.moveTo(x,y)
      c.quadraticCurveTo(x+25*r(),y+23*r(),x+58*r()-29,y+47*r()-23)
      c.stroke()
    }
  })
  const pile=new T.Mesh(new T.PlaneGeometry(.48,.31,20,16),
    new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
  const p=pile.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const d=Math.hypot(p.getX(i)*5,p.getY(i)*8)
    p.setZ(i,Math.max(0,1-d)*(.017+r()*.014))
  }
  pile.geometry.computeVertexNormals()
  pile.rotation.x=-Math.PI/2
  pile.position.set(-1.435,.003,-1.371)
  room.add(pile)
}
