// The distemper peeling from the operating room's ceiling. The shader (theatre-surfaces.ts) bares the screed where
// 'torn' passes a level; here the same noise is worked out again, and the paint still hanging is stood along that
// edge as thin curled pieces, so the flaking has a real outline and throws its own shade.
import * as T from 'three'
import { flat } from '../../../../components/props/parts'
import { lifted } from '../../../../components/household/theatre/finishes'

export const tornLevel = .632
export const tornGlsl = 'wFbm(vec3(p * 3.4, 53.)) * .72 + wFbm(vec3(p * 13., 59.)) * .28'

// weather.ts's noise in TypeScript, rounded as the graphics card rounds it.
const f = Math.fround, fract = (v: number) => f(v - Math.floor(v))
function hash(x: number, y: number, z: number) {
  x = fract(f(x * .1031)); y = fract(f(y * .1031)); z = fract(f(z * .1031))
  const d = f(x * f(z + 31.32) + y * f(y + 31.32) + z * f(x + 31.32))
  x = f(x + d); y = f(y + d); z = f(z + d)
  return fract(f(f(x + y) * z))
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j)), w = (z - k) ** 2 * (3 - 2 * (z - k))
  const face = (c: number) => lerp(lerp(hash(i, j, c), hash(i + 1, j, c), u), lerp(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v)
  return lerp(face(k), face(k + 1), w)
}
function fbm(x: number, y: number, z: number) {
  let sum = 0
  for (const [grow, part] of [[1, .5], [2.3, .27], [2.4, .15], [2.2, .08]]) {
    ;[x, y, z] = [(-.8 * y - .6 * z) * grow, (.8 * x + .36 * y - .48 * z) * grow, (.6 * x - .48 * y + .64 * z) * grow]
    sum += noise(x, y, z) * part
  }
  return sum
}
const torn = (x: number, z: number) => fbm(x * 3.4, z * 3.4, 53) * .72 + fbm(x * 13, z * 13, 59) * .28

export type Ground = [west: number, east: number, north: number, south: number]

// 'clear' says where paint may hang: away from walls, conduit and fittings.
export function ceilingFlakes([west, east, north, south]: Ground, ceiling: number, clear: (x: number, z: number) => boolean) {
  const step = .016, across = Math.ceil((east - west) / step), down = Math.ceil((south - north) / step)
  const value = new Float32Array((across + 1) * (down + 1))
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) value[j * (across + 1) + i] = torn(west + i * step, north + j * step) - tornLevel
  const at: number[] = [], e = .006

  // The hinge, the belly and the ragged free edge of the paint at one point of the outline. It depends only on
  // where the point is, so neighbouring pieces join.
  const curl = ([x, z]: number[]) => {
    let gx = torn(x + e, z) - torn(x - e, z), gz = torn(x, z + e) - torn(x, z - e)
    const size = Math.hypot(gx, gz) || 1
    gx /= size; gz /= size
    let wide = .006 + noise(x * 23, z * 23, 5) * .022
    // Over a narrow tear the pieces are cut short, so the two sides never meet.
    while (wide > .003 && [1, 2.6].some(k => torn(x + gx * wide * k, z + gz * wide * k) < tornLevel)) wide *= .7
    const drop = .002 + noise(x * 11, z * 11, 9) ** 2 * .026
    // Never more than 1.3 times as wide as measured, and no deeper than the width allows.
    const ragged = .7 + noise(x * 90, z * 90, 3) * .6, hang = Math.min(drop, wide * 1.2)
    return [
      [x - gx * .002, ceiling - .0008, z - gz * .002],
      [x + gx * wide * .6, ceiling - .0008 - hang * .25, z + gz * wide * .6],
      [x + gx * wide * ragged, ceiling - .0008 - hang * ragged, z + gz * wide * ragged],
    ]
  }

  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [west + a * step, north + b * step, value[b * (across + 1) + a]])
    const cuts: number[][] = []
    for (let k = 0; k < 4; k++) {
      const [ax, az, av] = corners[k], [bx, bz, bv] = corners[(k + 1) % 4]
      if (av < 0 !== bv < 0) { const t = av / (av - bv); cuts.push([lerp(ax, bx, t), lerp(az, bz, t)]) }
    }
    if (cuts.length !== 2) continue
    const [x, z] = cuts[0]
    // Some stretches of the edge still hang; the rest has fallen.
    if (noise(x * 7, z * 7, 1) < .43 || !clear(x, z) || !clear(...cuts[1] as [number, number])) continue
    const a = curl(cuts[0]), b = curl(cuts[1])
    for (let k = 0; k < 2; k++) at.push(...a[k], ...b[k], ...b[k + 1], ...a[k], ...b[k + 1], ...a[k + 1])
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  // Flat finishes carry a mottled map; lay it by position.
  shape.setAttribute('uv', new T.Float32BufferAttribute(at.filter((_, i) => i % 3 !== 1).map(v => v * 6), 2))
  shape.computeVertexNormals()
  const paint = lifted(flat('#c4bb9f', .95), .2)
  paint.side = T.DoubleSide
  return new T.Mesh(shape, paint)
}
