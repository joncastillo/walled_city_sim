import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { scan } from '../../../materials/scans'
import { tier } from '../../../../engine/quality'

// A balcony welded on by its household: a painted slab on joists, angle posts and upright bars, with its own thin
// tin roof. Origin on the wall at floor level, middle of the balcony; faces +z. What stands inside is the caller's.
const paints = new Map<string, T.MeshStandardMaterial>()
// `lift` brightens the dark scan under a sun-faded paint.
export function paintedSteel(tint: string, tile = .8, lift = 1) {
  let made = paints.get(tint + tile + ':' + lift)
  if (!made) {
    made = new T.MeshStandardMaterial({ ...scan('green_metal_rust'), color: tint, roughness: .85, metalness: .25, envMapIntensity: .35 })
    made.color.multiplyScalar(lift)
    made.userData.grain = tile
    paints.set(tint + tile + ':' + lift, made)
  }
  return made
}

export type BarredBalcony = {
  width: number, depth: number, height?: number, gap?: number, paint?: string, roof?: boolean, seed?: number
  /** Upright bars across the front; off leaves only the rails, posts and ends. */
  front?: boolean
}

export function barredBalcony({ width: w, depth: d, height: h = 2.3, gap = .1, paint = '#5d7a68', roof = true, seed = 1, front = true }: BarredBalcony) {
  const o = new T.Group(), r = random(seed), low = tier === 'low'
  const steel = paintedSteel(paint), dark = paintedSteel('#3a4a40'), rusty = paintedSteel('#7a5a44')
  const step = low ? gap * 2 : gap
  // The slab: a painted edge beam, joist ends showing below and the two raking brackets.
  box(o, [0, .027, d / 2], [w, .176, d - .004], dark)
  box(o, [0, .03, d + .012], [w + .03, .17, .024], steel)
  for (let x = -w / 2 + .09; x < w / 2 - .05; x += .29) box(o, [x, -.1, d / 2 + .02], [.055, .075, d - .06], dark)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .05)
    rod(o, [x, -.52, .012], [x, -.1, d - .1], .018, rusty, 8)
    box(o, [x, -.5, .01], [.05, .14, .016], rusty)
  }
  const foot = .12, top = foot + h
  const bars = Math.max(2, Math.round(w / step))
  if (front) for (let i = 1; i < bars; i++) {
    const x = -w / 2 + i * w / bars
    rod(o, [x, foot, d - .014], [x + (r() - .5) * .006, top, d - .014], .0085, i % 7 === 3 ? rusty : steel, 6)
  }
  for (const s of [-1, 1]) {
    box(o, [s * (w / 2 - .022), foot + h / 2, d - .02], [.042, h, .042], steel)
    for (let z = step; z < d - .06; z += step) rod(o, [s * (w / 2 - .018), foot, z], [s * (w / 2 - .018), top, z], .0085, steel, 6)
  }
  for (const y of [foot + .04, foot + h * .42, top - .34, top - .012]) {
    box(o, [0, y, d - .012], [w - .02, .03, .018], steel)
    for (const s of [-1, 1]) box(o, [s * (w / 2 - .019), y, d / 2], [.016, .028, d - .05], steel)
  }
  if (roof) {
    const tin = paintedSteel('#6b7068', 1)
    const lid = box(o, [0, top + .075, d / 2 + .05], [w + .06, .014, d + .1], tin)
    lid.rotation.x = .11
    for (let x = -w / 2 + .04; x < w / 2; x += .11) {
      const rib = box(o, [x, top + .089, d / 2 + .05], [.03, .012, d + .1], tin)
      rib.rotation.x = .11
    }
  }
  return o
}
