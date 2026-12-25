import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { layout } from './layout'
import { clippings, hairHeap } from '../../../../components/props/hair-clippings'
import { broom } from '../../../../components/household/broom'
import { dustpan } from '../../../../components/household/dustpan'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function sweep(room:T.Group, stowed = false) {
  const said=sections(room)
  const brush=broom(79,'grass','#1c130d')
  if(stowed) brush.name='salon-broom'
  // In the fitted salon the usual place is the open doorway, so the broom is stood in the far corner instead.
  // Here +x runs towards the back wall: the head stands clear of it and the handle rests on the side wall.
  if(stowed) brush.position.set(.13,0,1.6)
  else brush.position.set(-1.49,0,-1.585)
  brush.rotation.x=stowed?.121:-.129
  room.add(brush)
  // A tin dustpan beside the stowed broom, mouth to the room. Inferred; no photo of this shop shows one.
  if(stowed) {
    const pan=dustpan('#1c130d')
    pan.position.set(-.168,0,1.672)
    pan.rotation.y=Math.PI/2+.08
    room.add(pan)
  }
  said('shop-salon-broom')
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
  const locks=hairHeap()
  locks.position.set(-1.435,.004,-1.371)
  room.add(locks)

  const {chairX,seats,depth,width}=layout
  const loose=clippings(depth,width,410,158,r=>{
    if(r()<.35) return [(r()-.5)*1.82,(r()-.5)*3.2]
    const angle=r()*Math.PI*2, radius=.36+r()**1.6*.65
    return [chairX+depth/2+Math.cos(angle)*radius,seats[0]+Math.sin(angle)*radius]
  })
  loose.position.set(-depth/2,.002,0)
  room.add(loose)
  said('shop-hair-clippings')
}
