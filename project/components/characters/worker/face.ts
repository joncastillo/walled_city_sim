import * as T from 'three'
import type { XYZ } from '../../../../engine/objects'

export function oval(g:T.Group,at:XYZ,size:XYZ,color:string){
  const m=new T.Mesh(new T.SphereGeometry(1,14,9),new T.MeshLambertMaterial({color}))
  m.scale.set(...size)
  m.position.set(...at)
  g.add(m)
  return m
}
