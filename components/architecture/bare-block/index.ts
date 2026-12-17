import * as T from 'three'
import { random } from '../../../engine/objects'
import { painted } from '../../../materials/painted'

const block = 1.8

// Fallen render that bares a hollow block wall. Origin at its middle on the wall, front faces +Z.
export function bareBlock(width: number, height: number, seed = 1) {
  const g = new T.Group(), r = random(seed * 977 + 13)
  const waves = Array.from({ length: 7 }, (_, i) => [(.2 + r() * .22) / (i + 1.4), r() * 6.3])
  // Render breaks off in flat plates, so the edge runs in short straight bites.
  const bites = Array.from({ length: 17 }, () => (r() - .5) * .46)
  const edge = (a: number, grow: number) => {
    const at = a / (Math.PI * 2) * bites.length, low = Math.floor(at) % bites.length
    const cut = T.MathUtils.smoothstep(at % 1, .55, .75)
    let reach = 1 + (r() - .5) * .07 + T.MathUtils.lerp(bites[low], bites[(low + 1) % bites.length], cut)
    for (const [i, [size, phase]] of waves.entries()) reach += size * Math.sin(a * (i + 2) + phase) * .5
    return new T.Vector2(Math.cos(a) * (width / 2 * reach + grow), Math.sin(a) * (height / 2 * reach + grow))
  }
  const turns = Array.from({ length: 150 }, (_, i) => i / 150 * Math.PI * 2)
  const inner = turns.map(a => edge(a, 0))
  const face = new T.ShapeGeometry(new T.Shape(inner))
  const uv = face.attributes.uv, at = face.attributes.position, shift = r()
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / block + shift, at.getY(i) / block + shift * .37)
  const wall = new T.Mesh(face, painted('hollowblock', '#ffffff', block))
  wall.position.z = .001
  g.add(wall)
  // Broken render stands proud round the hole, so the blocks look set back.
  const lip = new T.Shape(inner.map(p => p.clone().multiplyScalar(1.012 + r() * .03).add(new T.Vector2((r() - .5) * .006, (r() - .5) * .006))))
  lip.holes.push(new T.Path([...inner].reverse()))
  const rim = new T.ExtrudeGeometry(lip, { depth: .009, bevelEnabled: false })
  const rimUV = rim.attributes.uv
  for (let i = 0; i < rimUV.count; i++) rimUV.setXY(i, rimUV.getX(i) / 2.3, rimUV.getY(i) / 2.3)
  g.add(new T.Mesh(rim, painted('stairplaster', '#8f8472', 2.3)))
  return g
}
