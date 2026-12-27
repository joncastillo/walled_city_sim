import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { layout } from './layout'
import { clippings, hairHeap, hairTuft } from '../../../../components/props/hair-clippings'
import { broom } from '../../../../components/household/broom'
import { dustpan } from '../../../../components/household/dustpan'
import { random } from '../../../../../engine/objects'

export function sweep(room:T.Group, stowed = false) {
  const said=sections(room)
  const brush=broom(79,'grass','#1c130d')
  if(stowed) brush.name='salon-broom'
  // In the fitted salon the usual place is the open doorway, so the broom is stood in the far corner instead.
  // Here +x runs towards the back wall: the head stands clear of it and the handle rests on the side wall.
  if(stowed) brush.position.set(.13,0,1.6)
  else brush.position.set(-1.49,0,-1.585)
  brush.rotation.x=stowed?.119:-.129
  room.add(brush)
  // A tin dustpan beside the stowed broom, mouth to the room. Inferred; no photo of this shop shows one.
  if(stowed) {
    const pan=dustpan('#1c130d')
    pan.position.set(-.195,0,1.672)
    pan.rotation.y=Math.PI/2+.08
    room.add(pan)
  }
  said('shop-salon-broom')
  const locks=hairHeap()
  locks.position.set(-1.435,.004,-1.371)
  room.add(locks)
  strays(room,-1.435,-1.371)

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

// Locks the broom left behind round the heap, thinning outwards and drawn out the way it came.
function strays(room:T.Group, x:number, z:number) {
  const r=random(625), count=70, spot=new T.Object3D()
  const tufts=new T.InstancedMesh(hairTuft(31,6),new T.MeshStandardMaterial({color:'#1c130e',roughness:.45}),count)
  for(let i=0;i<count;i++){
    const a=r()*Math.PI*2, far=r()**2
    // Mostly trailing back towards the chairs, and never into the walls behind the corner.
    spot.position.set(Math.max(-1.99,x+Math.cos(a)*(.16+far*.14)+far*.12),.0015+r()*.002,
      Math.max(-1.66,z+Math.sin(a)*(.11+far*.1)+far*.08))
    spot.rotation.set(0,r()*Math.PI*2,0)
    spot.scale.setScalar(.45+r()*.6)
    spot.updateMatrix()
    tufts.setMatrixAt(i,spot.matrix)
  }
  room.add(tufts)
}
