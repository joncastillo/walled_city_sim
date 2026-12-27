import * as T from 'three'
import { random } from '../../../../engine/objects'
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
  // The blocks themselves stand off their mortar beds, each cut to the edge of the break.
  const face3 = painted('hollowblock', '#e4ddd0', block), dark = new T.MeshStandardMaterial({ color: '#1c1712', roughness: 1 })
  const long = .235, high = .112, bed = .012
  for (let row = 0, y = -height; y < height; row++, y += high + bed)
    for (let x = -width - (row % 2) * long / 2; x < width; x += long + bed) {
      const cut = clip(inner, x, y, x + long, y + high)
      if (cut.length < 3) continue
      const brick = new T.ExtrudeGeometry(new T.Shape(cut), { depth: .004 + r() * .003, bevelEnabled: false })
      const map = brick.attributes.uv, move = r()
      for (let i = 0; i < map.count; i++) map.setXY(i, map.getX(i) / block + move, map.getY(i) / block + move * .7)
      const m = new T.Mesh(brick, face3)
      m.position.z = .001
      g.add(m)
      // A block knocked open shows its two cores.
      if (cut.length === 4 && r() > .62) for (const dx of [.075, .175]) {
        const core = new T.Mesh(new T.CircleGeometry(.03, 4, Math.PI / 4), dark)
        core.scale.set(1.3, .9, 1)
        core.position.set(x + dx, y + high / 2, .0095)
        g.add(core)
      }
    }
  // Loose plates of render still cling round the break, tipped off the wall.
  const flake = painted('stairplaster', '#cfc6b2', 2.3)
  for (let i = 0; i < 26; i++) {
    const at = inner[Math.floor(r() * inner.length)], size = .012 + r() * r() * .04
    const plate = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(Array.from({ length: 5 }, (_, k) =>
      new T.Vector2(Math.cos(k * 1.26) * size * (.5 + r()), Math.sin(k * 1.26) * size * (.5 + r())))), { depth: .003, bevelEnabled: false }), flake)
    plate.position.set(at.x * (1.02 + r() * .1), at.y * (1.02 + r() * .1), .009 + r() * .004)
    plate.rotation.set((r() - .5) * .7, (r() - .5) * .7, r() * 3)
    g.add(plate)
  }
  return g
}

// Sutherland-Hodgman: the part of an outline inside one upright rectangle.
function clip(outline: T.Vector2[], left: number, low: number, right: number, top: number) {
  let out = outline
  for (const [axis, limit, sign] of [['x', left, 1], ['x', right, -1], ['y', low, 1], ['y', top, -1]] as const) {
    const from = out
    out = []
    for (let i = 0; i < from.length; i++) {
      const a = from[i], b = from[(i + 1) % from.length]
      const da = (a[axis] - limit) * sign, db = (b[axis] - limit) * sign
      if (da >= 0) out.push(a)
      if (da * db < 0) out.push(a.clone().lerp(b, da / (da - db)))
    }
  }
  return out
}
