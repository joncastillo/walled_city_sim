import * as T from 'three'
import { random, rod } from '../../../engine/objects'

export function broom(seed=79) {
  const g=new T.Group(), r=random(seed)
  rod(g,[0,.187,0],[.097,1.226,0],.014,'#966537',12)
  for(let i=0;i<74;i++){
    const t=i/73-.5
    const z=(r()-.5)*.046
    rod(g,[t*.298,.004+r()*.013,z],[t*.044,.237,z*.68],
      .004+r()*.003,['#be985d','#927038','#d0af75','#a88253'][i%4],5)
  }
  for(const y of [.146,.174,.194]){
    const ring=new T.Mesh(new T.TorusGeometry(.034,.004,5,18),new T.MeshLambertMaterial({color:'#64352a'}))
    ring.rotation.x=Math.PI/2
    ring.scale.x=(.25-y)*6+.45
    ring.position.y=y
    g.add(ring)
  }
  return g
}
