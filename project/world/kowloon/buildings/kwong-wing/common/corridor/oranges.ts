import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Inferred load. Three fruit nest in the gaps of the three below, one rests on top.
export const radius = .033
const pitch = 2 * radius / Math.sqrt(3)
const rise = pitch * Math.sqrt(2)
export const centres = Array.from({ length: 7 }, (_, i) => {
  const a = 1.3 + i * Math.PI * 2 / 3 + (i >= 3 ? Math.PI / 3 : 0)
  return i === 6 ? new T.Vector3(0, 2 * rise, 0)
    : new T.Vector3(pitch * Math.cos(a), i < 3 ? 0 : rise, pitch * Math.sin(a))
})

function rind() {
  const r = random(47)
  const map = canvasMap(512, 256, c => {
    c.fillStyle = '#f59629'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 180; i++) {
      const x = r() * 512, y = r() * 256, size = 5 + r() * 35
      const patch = c.createRadialGradient(x, y, 0, x, y, size)
      patch.addColorStop(0, i % 3 ? '#ffcc4b42' : '#ac451848')
      patch.addColorStop(1, '#ed941600')
      c.fillStyle = patch
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 13000; i++) {
      const x = r() * 512, y = r() * 256
      c.fillStyle = i % 113 ? '#97360951' : '#64360d99'
      c.fillRect(x, y, 1.3, 1.4)
      c.fillStyle = '#fff59360'
      c.fillRect(x, y + 1.4, 1, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .15, roughness: .54, vertexColors: true })
}

export function oranges(bag: T.Group) {
  const peel = rind(), r = random(32)
  centres.forEach((centre, i) => {
    const geo = new T.SphereGeometry(radius, 32, 22)
    const p = geo.attributes.position, colours = []
    const tilt = new T.Euler(r() * 4.8, r() * 6, r() - .5)
    const tint = new T.Color(['#ffe8cd', '#ffdabe', '#fff9bd', '#ffe7ca'][i % 4])
    for (let k = 0; k < p.count; k++) {
      const v = new T.Vector3().fromBufferAttribute(p, k).normalize()
      const pole = Math.max(0, v.y), a = Math.atan2(v.x, v.z)
      const rib = (1 + Math.sin(9 * a)) * .5 * pole ** 9 * (1 - pole ** 30)
      const stem = pole ** 310
      const colour = tint.clone().lerp(new T.Color('#695621'), Math.min(1, stem * 3 + .48 * pole ** 18))
      v.multiplyScalar(radius - .003 * pole ** 24 - .001 * stem - .0013 * rib).applyEuler(tilt)
      p.setXYZ(k, v.x, v.y, v.z)
      // Darken the close contacts between fruit, including on tiers without shadows.
      const point = v.add(centre)
      for (const other of centres) if (other !== centre) {
        const gap = point.distanceTo(other) - radius
        colour.multiplyScalar(1 - .68 * Math.exp(-gap / .006))
      }
      colours.push(colour.r, colour.g, colour.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geo.computeVertexNormals()
    const fruit = new T.Mesh(geo, peel)
    fruit.position.copy(centre)
    bag.add(fruit)
  })
}
