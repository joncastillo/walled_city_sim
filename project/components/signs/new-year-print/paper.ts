import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Paper coordinates in the artwork, measured from the top left.
export const W = 512, H = 882
export const FOLDS = [.26, .5, .74]
const WIDE = .36, HIGH = .62
export type Edge = { x: number, y: number, torn: boolean, index: number }

// Smooth noise from 0 to 1, along a line or over a surface.
export function noise(seed: number) {
  const r = random(seed), table = Float32Array.from({ length: 1024 }, () => r())
  const at = (i: number, j: number) => table[((i + j * 57) % 1024 + 1024) % 1024]
  return (x: number, y = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), a), T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
  }
}

// Depth of the missing paper, measured in from either side at each height.
const bite = [[370, 0], [384, 20], [406, 13], [428, 31], [450, 0]]
const corner = [[734, 0], [764, 30], [806, 38], [820, 80], [856, 92], [H, 122]]

function missing(profile: number[][], y: number) {
  for (let i = 1; i < profile.length; i++) {
    const [a, from] = profile[i - 1], [b, to] = profile[i]
    if (y >= a && y <= b) return T.MathUtils.lerp(from, to, (y - a) / (b - a))
  }
  return 0
}

// Sample the ragged stretches more closely. The last interval leaves room for the uneven hem.
export function sheetShape(seed: number) {
  const n = noise(seed * 3 + 1), wear = noise(seed * 17 + 3)
  const side = random(seed)() < .5 ? -1 : 1
  const nibble = (d: number) => 1 + 5 * wear(d / 23) ** 3 + 3 * wear(d / 5.5) + wear(d / 2)
  const rows: number[] = []
  for (let y = 0; y < H - 18; y += (y >= 360 && y <= 450) || y >= 730 ? 3 : 11) rows.push(y)
  rows.push(H)
  const cols = 48, last = rows.length - 1
  const geometry = new T.PlaneGeometry(WIDE, HIGH, cols, last)
  const { position, uv } = geometry.attributes
  const top: Edge[] = [], right: Edge[] = [], bottom: Edge[] = [], left: Edge[] = []
  rows.forEach((row, j) => {
    const cut = missing(bite, row), rip = missing(corner, row)
    const start = nibble(row + 3300) + Math.max(0, cut + (cut ? (wear(row / 3) - .5) * 5 : 0))
    const end = W - nibble(row + 900) - Math.max(0, rip + (rip ? (wear(row / 2) - .5) * 6 : 0))
    let hem = H - 6
    for (let i = 0; i <= cols; i++) {
      const index = j * (cols + 1) + i
      const x = T.MathUtils.lerp(start, end, i / cols)
      let y = j === 0 ? nibble(x) * .6 : row
      if (j === last) {
        // Limit the slope where the last row draws in sharply under the tear.
        const depth = Math.min(9, nibble(x + 2100) + 4 * wear(x / 31) ** 4)
        hem = T.MathUtils.clamp(H - depth, hem - 1.8, hem + 1.8)
        y = hem
      }
      const u = x / W - .5, v = .5 - y / H
      const lift = Math.max(0, u * side + v - .68) / .32
      const foot = Math.max(0, u - v - .48) / .29
      const loose = cut / 31 * Math.exp(-(x - start) / 19)
      let z = .0006 + .0019 * n(u * 12, v * 14) + .0006 * n(u * 38, v * 56)
      for (const share of FOLDS) z += (share === .5 ? .0019 : .0012) * Math.exp(-(((y / H - share) / .014) ** 2))
      z += lift * lift * .026 + foot * foot * .012 + loose * .004
      position.setXYZ(index, u * WIDE - side * lift * lift * .007 - foot * foot * .003, v * HIGH - lift * lift * .006, z)
      uv.setXY(index, x / W, 1 - y / H)
      if (i && i < cols && j && j < last) continue
      const torn = (i === 0 && cut > 0) || (i === cols && rip > 0 && j < last)
      const edge = { x, y, index, torn }
      if (!j) top.push(edge)
      else if (j === last) bottom.push(edge)
      else if (!i) left.push(edge)
      else right.push(edge)
    }
  })
  geometry.computeVertexNormals()
  const edge = [...top, ...right, ...bottom.reverse(), ...left.reverse()]
  return { geometry, edge, shadow: contactShadow(geometry, edge) }
}

// Project the curled rim back onto the pier. Several close projections soften only the loose parts.
function contactShadow(geometry: T.BufferGeometry, edge: Edge[]) {
  const at = geometry.attributes.position
  const width = WIDE + .06, height = HIGH + .06
  const map = canvasMap(384, 624, c => {
    c.translate(192, 312)
    c.scale(384 / width, -624 / height)
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4, spread = Math.sqrt(i / 12) * .45
      c.beginPath()
      for (const { index } of edge) {
        const h = at.getZ(index) + .0015
        c.lineTo(at.getX(index) + h * (.32 + spread * Math.cos(angle)), at.getY(index) - h * (.56 + spread * Math.sin(angle)))
      }
      c.fillStyle = 'rgba(24,12,5,.046)'
      c.fill()
    }
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  shadow.position.z = -.0015
  shadow.raycast = () => {}
  return shadow
}
