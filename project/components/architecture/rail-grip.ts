// A continuous red enamel handrail with a crown polished by hands. The straight lengths and bends share a tangent.
// Same finish as grip() in Kwong Wing's entry stair, which should adopt this when that building is next edited.
import * as T from 'three'
import { tier } from '../../../engine/quality'
import { aged } from '../../materials/oxidation'

export function railGrip(group: T.Group, points: number[][], radius = .023) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const geo = new T.TubeGeometry(curve, points.length * (tier === 'low' ? 4 : 8), radius, tier === 'low' ? 8 : 16)
  const { normal, uv } = geo.attributes
  const length = curve.getLength()
  const color = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  for (let i = 0; i < normal.count; i++) {
    const distance = uv.getX(i) * length
    const top = T.MathUtils.smoothstep(normal.getY(i), .16, .83)
    const shine = top * (.74 + .19 * Math.sin(23 * distance) + .07 * Math.sin(87 * distance))
    color.setXYZ(i, .68 + .52 * shine, .71 + .72 * shine, .69 + .64 * shine)
    uv.setXY(i, distance / .77, uv.getY(i) * .19)
  }
  geo.setAttribute('color', color)
  const paint = (aged('#913921') as T.MeshStandardMaterial).clone()
  paint.normalScale.set(.11, .11)
  paint.vertexColors = true
  paint.roughness = .51
  paint.metalness = .18
  group.add(new T.Mesh(geo, paint))
}
