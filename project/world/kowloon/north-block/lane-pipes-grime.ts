import * as T from 'three'
import type { Parts } from './fittings'

// Rust, soot and chipped paint worked into the vertex colours, by world position, so it costs no texture or draw.
const hash = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n) }
const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - i), v = ease(y - j), w = ease(z - k)
  const mix = T.MathUtils.lerp, row = (b: number, c: number) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u)
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
}
const rust = new T.Color('#6e3416'), soot = new T.Color('#16130f'), chip = new T.Color('#b9b3a0')

export function weather(g: T.BufferGeometry) {
  const at = g.getAttribute('position'), tint = g.getAttribute('color') as T.BufferAttribute, c = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    c.fromBufferAttribute(tint, i)
    c.lerp(rust, T.MathUtils.smoothstep(noise(x * 5, y * 7, z * 5), .46, .7) * .9)
    c.lerp(soot, T.MathUtils.smoothstep(noise(x * 2.3 + 9, y * 3, z * 2.3), .42, .75) * .75)
    if (noise(x * 17, y * 17 + 4, z * 17) > .82) c.lerp(chip, .25)
    c.multiplyScalar(.75 + .45 * noise(x * 31, y * 31, z * 31))
    tint.setXYZ(i, c.r, c.g, c.b)
  }
}

// Soft blotches of another colour, and light and dark grain, over a piece already placed. It needs spare segments.
export function mottle(g: T.BufferGeometry, color: string, amount: number) {
  const at = g.getAttribute('position'), tint = g.getAttribute('color') as T.BufferAttribute, c = new T.Color(), stain = new T.Color(color)
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    c.fromBufferAttribute(tint, i).lerp(stain, T.MathUtils.smoothstep(noise(x * 11, y * 9 + 3, z * 11), .42, .72) * amount)
    c.multiplyScalar(.7 + .5 * noise(x * 27, y * 27, z * 27))
    tint.setXYZ(i, c.r, c.g, c.b)
  }
}

// The same parts list, with every round or boxed metal piece weathered as it goes in.
// raw is the plain list underneath, for work that brings its own colour.
export const weathered = (soup: Parts): Parts & { raw: Parts } => ({
  raw: soup,
  box: (...a) => soup.box(...a),
  strap: soup.strap && ((...a) => soup.strap!(...a)),
  add(geo, color, x, y, z, yaw) {
    soup.add(geo, color, x, y, z, yaw) // Paints and places the geometry itself, which is then stained in place.
    if (/Tube|Cylinder|Torus|Box/.test(geo.type)) weather(geo)
  },
})
