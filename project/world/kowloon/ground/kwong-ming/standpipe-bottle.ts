import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The white bottle behind the study-14 mesh. The moulding and wear are inferred.
// Each ring gives height, half width and half depth in mm. The heel sits back
// on the lip of the notice while the broad body presses out towards the wire.
const rings = [
  [3, 0, 0], [2, 21, 6], [0, 28, 8], [0, 31, 9], [2, 35, 10],
  [6, 39, 13], [13, 41, 17], [19, 41, 19], [22, 40, 18], [25, 40, 18],
  [28, 41, 19], [114, 41, 19], [117, 40, 18], [120, 40, 18], [123, 41, 19],
  [131, 41, 19], [140, 39, 18], [150, 34, 17], [162, 20, 13], [166, 13, 11],
  [169, 12, 11], [173, 12, 11], [174, 14, 13], [176, 14, 13], [177, 12, 11],
  [179, 12, 11], [180, 15, 14], [193, 15, 14], [195, 13, 12], [195, 0, 0],
]

export function standpipeBottle() {
  const segments = 32
  const profile = rings.map(([y, radius]) => new T.Vector2(radius / 1000, y / 1000))
  const shape = new T.LatheGeometry(profile, segments)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const [y, , depth] = rings[i % rings.length]
    const angle = 2 * Math.PI * uv.getX(i)
    const offset = 10 * Math.max(0, 1 - y / 19)
    position.setZ(i, (offset + depth * Math.cos(angle)) / 1000)
    uv.setY(i, y / 195)
  }
  shape.computeVertexNormals()
  // Keep the highlight continuous across the UV seam.
  for (let i = 0; i < rings.length; i++) {
    const normal = shape.attributes.normal, end = i + segments * rings.length
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    n.add(new T.Vector3().fromBufferAttribute(normal, end)).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    normal.setXYZ(end, n.x, n.y, n.z)
  }

  const map = canvasMap(256, 256, c => {
    const r = random(1422)
    const plastic = c.createLinearGradient(0, 0, 0, 256)
    plastic.addColorStop(0, '#b6ae96')
    plastic.addColorStop(.16, '#d2cbb7')
    plastic.addColorStop(.36, '#e2dece')
    plastic.addColorStop(.86, '#d6d1bf')
    plastic.addColorStop(1, '#96856c')
    c.fillStyle = plastic
    c.fillRect(0, 0, 256, 256)
    // Grit settles into the two recessed bands and around the heel.
    for (let i = 0; i < 1300; i++) {
      const y = i % 3 ? [101, 225, 249][Math.floor(r() * 3)] + (r() - .5) * 9 : r() * 256
      c.fillStyle = `rgba(85,66,41,${r() * .34})`
      c.fillRect(r() * 256, y, .4 + r() * 1.6, .5 + r() * 2)
    }
    c.fillStyle = '#aaa38f'
    for (let i = 0; i < 256; i += 8) c.fillRect(i, 3, 3, 16)
  })
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map, roughness: .49, bumpMap: map, bumpScale: .0005 }))
}
