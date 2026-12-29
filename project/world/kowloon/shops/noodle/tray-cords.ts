import * as T from 'three'
import { rod } from '../../../../../engine/objects'
import { gatePaint } from '../../../../materials/shop-metal'

// Inferred suspension for the desk tray. Follow the underside of each batten
// in noodleTray, then turn outside the rolled edges without piercing the mat.
const halfDepth = .245, bend = .016, outside = halfDepth + bend
const under = -.016 - .0065

function sling(head: number) {
  const point = (z: number, y: number) => new T.Vector3(0, y, z)
  const path = new T.CurvePath<T.Vector3>()
  const left = point(-outside, under + bend), right = point(outside, under + bend)
  const a = point(-halfDepth, under), b = point(halfDepth, under)
  path.add(new T.LineCurve3(point(-outside, head), left))
  path.add(new T.QuadraticBezierCurve3(left, point(-outside, under), a))
  path.add(new T.LineCurve3(a, b))
  path.add(new T.QuadraticBezierCurve3(b, point(outside, under), right))
  path.add(new T.LineCurve3(right, point(outside, head)))

  // Two ridges twist around one continuous core. Darken the valleys and
  // lighten the fibres rubbed against the wood.
  const length = path.getLength(), sides = 10
  const steps = Math.ceil(length / .003)
  const tube = new T.TubeGeometry(path, steps, 1, sides)
  const p = tube.attributes.position
  const colors = new Float32Array(p.count * 3)
  for (let i = 0; i <= steps; i++) {
    const centre = path.getPointAt(i / steps)
    const turn = 2 * Math.PI * length * i / steps / .024
    const wear = 1 - T.MathUtils.smoothstep(centre.y, .01, .12)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      const ridge = Math.cos(2 * (j * 2 * Math.PI / sides - turn))
      const radius = .0053 + .0008 * ridge
      const v = new T.Vector3().fromBufferAttribute(tube.attributes.normal, k)
      v.multiplyScalar(radius).add(centre)
      p.setXYZ(k, v.x, v.y, v.z)
      const shade = .78 + .19 * ridge + .16 * wear
      colors.set([shade, shade, shade + .12 * wear], k * 3)
    }
  }
  tube.setAttribute('color', new T.BufferAttribute(colors, 3))
  tube.computeVertexNormals()
  return tube
}

// Height in metres above the local tray floor.
export function hangTray(tray: T.Object3D, ceiling: number) {
  const hemp = new T.MeshStandardMaterial({ color: '#a48a5c', roughness: .95, vertexColors: true })
  const iron = gatePaint('#88796b')
  const head = ceiling - .034
  const rope = sling(head)
  for (const x of [-.21, .21]) {
    const loop = new T.Mesh(rope, hemp)
    loop.position.x = x
    tray.add(loop)
    for (const z of [-outside, outside]) {
      // Socket and mounting foot just below the plaster.
      rod(tray, [x, head + .0003, z], [x, ceiling - .0075, z], .011, iron, 12)
      rod(tray, [x, ceiling - .007, z], [x, ceiling - .001, z], .027, iron, 16)
    }
  }
}
