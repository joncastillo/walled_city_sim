import * as T from 'three'
import { random } from '../../../../engine/objects'

// Metres, face up. Keep the original UVs so the torn alpha edge follows the curl.
// Pair with a double-sided paper material with vertex colours enabled.
export function foldedPaper(width: number, depth: number, seed: number) {
  const r = random(seed * 733 + 51)
  const steps = width > .2 ? 20 : 10
  const shape = new T.PlaneGeometry(width, depth, steps, steps - 2).rotateX(-Math.PI / 2)
  const p = shape.attributes.position
  const colours: number[] = []
  const side = r() < .5 ? -1 : 1
  const slope = r() * .6 - .3
  const crease = .25 + r() * .5
  const rise = .035 + r() * .09
  const turn = .16 + r() * .21
  const damp = .2 + r() * .35
  for (let i = 0; i < p.count; i++) {
    const u = shape.attributes.uv.getX(i), v = shape.attributes.uv.getY(i)
    // A crushed fold running across the sheet, pressed flat at one end.
    const distance = Math.abs(u - crease + slope * (v - .5) + .022 * Math.sin(9 * v))
    const ridge = Math.max(0, 1 - distance * 5) * rise * (.12 + .88 * v)
    // Roll one corner up in an arc, drawing the free edge inward as it rises.
    const across = side > 0 ? u : 1 - u
    const angle = Math.max(0, across - (1 - turn) - .32 * v) * 1.55 / turn
    const radius = width * turn / 1.55
    const curl = radius * (1 - Math.cos(angle))
    const wrinkle = Math.max(0, Math.sin(17 * u + 6 * v) + r() - .85) * .014
    const height = width * (ridge + wrinkle) + curl
    p.setXYZ(i, p.getX(i) - side * radius * (angle - Math.sin(angle)), height, p.getZ(i))

    // Silt wicks into the low edges. Leave the raised fibres lighter.
    const edge = Math.min(u, 1 - u, v, 1 - v)
    const stain = damp * Math.max(0, 1 - edge * 5) * Math.exp(-height * 230)
    const value = .86 + .14 * r()
    colours.push(value - stain * .74, value - stain * .86, value - stain)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shape.computeVertexNormals()
  return shape
}
