import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { corners, turn } from '../../../survey/south'

export function passageTurn(g: T.Group, paving: T.Material, wall: T.Material) {
  const outline = new T.Shape(corners.map(p => new T.Vector2(p.x,-p.z)))
  for (const [y,depth,id] of [[-.08,.08,'lane-arrival-floor'],[3.18,.14,'lane-arrival-ceiling']] as const) {
    const geo = new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false})
    geo.rotateX(-Math.PI/2)
    geo.translate(0,y,0)
    g.add(tag(new T.Mesh(geo,y<0 ? paving : wall),id))
  }
  for (const side of [-1,1]) {
    const path = turn(side)
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz)
      const face = new T.Group()
      face.position.set((a.x+b.x)/2,0,(a.z+b.z)/2)
      face.rotation.y = -Math.atan2(dz,dx)
      g.add(face)
      tag(box(face,[0,1.6,side*.1],[length+.018,3.2,.2],wall),'lane-arrival-wall')
      for (const y of [2.4,2.52])
        tag(rod(face,[-length/2,y,-side*.048],[length/2,y,-side*.048],.035,'#564333',8),'lane-passage-pipes')
    }
    tag(rod(g,[path[1].x,0,path[1].z],[path[1].x,3.18,path[1].z],.065,'#634739',10),'pipe')
  }
}
