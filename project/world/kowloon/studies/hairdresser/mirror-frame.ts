import * as T from 'three'
import { random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shopFinish } from '../../../../materials/shop-finish'
import { layout } from './layout'
import { nickel } from './chair'

// The moulding round the long mirror, in the mirror wall's frame (-x to the wall). Outer size is that of the backing
// board; the inner lip laps a few millimetres over the glass. The section is inferred.
const half = { z: 1.61, y: .523 }, middle = 1.43
// [inset from the outer edge, height off the wall]: flank, rounded back, hollow and lip.
const section = [[0, .05], [0, .074], [.005, .08], [.014, .081], [.019, .074], [.026, .069], [.033, .071], [.038, .067], [.04, .06]]

// Four lengths swept along the section and mitred at the corners.
function moulding() {
  const position: number[] = [], uv: number[] = []
  // Corners anticlockwise as seen from the room: [across to the right, up].
  const corners = [[-half.z, -half.y], [half.z, -half.y], [half.z, half.y], [-half.z, half.y]]
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const tx = (b[0] - a[0]) / long, ty = (b[1] - a[1]) / long
    const point = (k: number, end: number) => {
      const [d, h] = section[k], along = end ? long - d : d
      position.push(h, middle + a[1] + ty * along + tx * d, -(a[0] + tx * along - ty * d))
      uv.push(along / .9 + i * .27, (d + h) / .12)
    }
    for (let k = 0; k + 1 < section.length; k++)
      for (const [n, end] of [[k, 0], [k, 1], [k + 1, 1], [k, 0], [k + 1, 1], [k + 1, 0]]) point(n, end)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

// The silver has gone at the edges, worst along the bottom where water off the counter gets behind the glass.
function foxing(width: number, height: number) {
  const r = random(1961)
  const map = canvasMap(1536, 480, c => {
    c.clearRect(0, 0, 1536, 480)
    const blot = (x: number, y: number, size: number, ink: string) => {
      const shade = c.createRadialGradient(x, y, 0, x, y, size)
      shade.addColorStop(0, ink)
      shade.addColorStop(1, ink.slice(0, 7) + '00')
      c.fillStyle = shade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 1100; i++) {
      const along = r() * 1536, inward = r() ** 4 * 56, side = r()
      const [x, y] = side < .5 ? [along, 480 - inward] : side < .7 ? [along, inward] : [r() < .5 ? inward : 1536 - inward, r() * 480]
      blot(x, y, 1 + r() ** 3 * 9, i % 3 ? '#2c251c88' : '#6e5c3c66')
    }
    // Black blooms creeping out of the lower corners.
    for (const x of [0, 1536]) for (let i = 0; i < 40; i++) blot(x + (x ? -1 : 1) * r() ** 2 * 90, 480 - r() ** 2 * 70, 3 + r() * 14, '#1c181488')
  })
  return new T.Mesh(new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .3 }))
}

export function mirrorFrame(g: T.Group) {
  const frame = new T.Group()
  frame.position.x = -layout.depth
  frame.userData.excludeFromBake = true
  frame.add(new T.Mesh(moulding(), shopFinish('rosewood', .38, 0, '#b08a72', .5)))
  // Just off the glass, which lies .063 from the wall.
  const age = foxing(3.14, .97)
  age.position.set(.0636, middle, 0)
  age.rotation.y = Math.PI / 2
  frame.add(age)
  // A domed screw through each mitre.
  for (const z of [-1, 1]) for (const y of [-1, 1]) {
    const at: [number, number] = [middle + y * (half.y - .012), z * (half.z - .012)]
    rod(frame, [.079, ...at], [.0835, ...at], .0055, nickel, 10)
  }
  g.add(frame)
}
