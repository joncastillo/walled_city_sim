import * as T from 'three'
import { scan } from '../../../materials/scans'
import { random } from '../../../../engine/objects'

export function concreteSteps() {
  const finish = new T.MeshStandardMaterial({
    ...scan('concrete_floor_worn_001'), vertexColors:true, roughness:.88,
    normalScale:new T.Vector2(.69,.69),
  })
  // The front edge is local +Z. Keep both ends flush with the walls.
  return (parent:T.Group, front:[number,number,number], width:number, depth:number, thickness:number, yaw=0) => {
    const r = random(Math.round(3931*front[1]))
    const geo = new T.BoxGeometry(width,thickness,depth,22,8,6)
    const {position,normal,uv} = geo.attributes
    const colors = new Float32Array(position.count*3)
    const wear = Array.from({length:23},(_,i) => {
      const path = Math.sin(i*Math.PI/22)**2
      return { path, chip: .004+path*.009+(r()<.17 ? r()*.012 : 0) }
    })
    const offset = r()
    for (let i=0;i<position.count;i++) {
      const x = position.getX(i), h = position.getY(i)-thickness/2, z = position.getZ(i)-depth/2
      const {path,chip} = wear[Math.round((x/width+.5)*22)]
      const lip = h>-.001 && z>-.001
      const dip = path*.005*T.MathUtils.smoothstep(z,-depth,-.04)
      position.setXYZ(i,x,h-(h>-.001 ? dip : 0)-(lip ? chip*.61 : 0),z-(lip ? chip : 0))
      const up = normal.getY(i)>.9
      uv.setXY(i,x/1.1+offset,(up ? -z : h)/1.1+front[1])
      const shade = (.71+.56*path)*(up ? 1 : .91+h)*(.84+.29*r())
      colors.set([shade,shade*.97,shade*.89],3*i)
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo,finish)
    mesh.position.set(...front)
    mesh.rotation.y = yaw
    parent.add(mesh)
  }
}
