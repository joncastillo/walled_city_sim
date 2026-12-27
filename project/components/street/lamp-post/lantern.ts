import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { once, rust, steel, weathered } from './finishes'
import { loft, tinted, type Section } from './shapes'

// A side-entry road lantern. Its neck points to -Z and its length runs to +Z; the seam between the cast canopy and
// the hinged frame below is at height 0. The form is the general one of the period, not a measured make.

// A pressed refractor bowl: rings and ribs, with grime and dead insects settled along its lowest line, which is
// three quarters of the way across the picture.
export const refractor = once(() => canvasMap(256, 256, c => {
  c.fillStyle = '#d8d4c6'
  c.fillRect(0, 0, 256, 256)
  for (let x = 0; x < 256; x += 8) { c.fillStyle = '#8f8a7a'; c.fillRect(x, 0, 2, 256); c.fillStyle = '#f4f1e6'; c.fillRect(x + 3, 0, 2, 256) }
  for (let y = 6; y < 256; y += 21) { c.fillStyle = '#9b9584'; c.fillRect(0, y, 256, 3) }
  const r = random(53)
  for (let i = 0; i < 420; i++) {
    c.fillStyle = i % 3 ? '#5a513c60' : '#241f16a0'
    c.fillRect(192 + (r() - r()) * 46, r() * r() * 256, 1 + r() * 3, 1 + r() * 4)
  }
}))

// z, half width, bottom, widest line, top.
const canopy: Section[] = [
  [-.365, .05, .002, .05, .096], [-.29, .072, 0, .035, .108], [-.18, .14, 0, .018, .132], [0, .183, 0, .016, .142],
  [.18, .176, 0, .016, .126], [.3, .148, 0, .016, .1], [.38, .098, .002, .016, .068], [.41, .03, .008, .018, .034],
]
const frame: Section[] = [
  [-.215, .07, -.022, -.012, -.002], [-.19, .128, -.024, -.012, -.002], [0, .17, -.024, -.012, -.002],
  [.18, .164, -.024, -.012, -.002], [.29, .134, -.024, -.012, -.002], [.345, .07, -.022, -.012, -.002],
]
// Stepped in and out along its length, so the prisms show in the outline too.
const bowl: Section[] = Array.from({ length: 29 }, (_, i): Section => {
  const t = i / 28, full = Math.max(.14, Math.sqrt(1 - Math.abs(t * 2 - 1) ** 3)) * (i % 2 ? 1.025 : 1)
  return [-.17 + t * .48, .14 * full, -.022 - .105 * full, -.023, -.022]
})

// Paler than the column where the sun and rain reach, dirty underneath and streaked from the crown.
const cast = (x: number, y: number, z: number): [number, number, number] => {
  const under = y < .025 ? .72 : 1
  const streak = y > .05 ? Math.max(0, Math.sin(x * 83 + z * 11) * Math.sin(z * 47 - x * 29) - .45) : 0
  const shade = 1.22 * under + streak * 1.1
  return [shade, shade, shade * .96]
}

export function lantern(glass: T.Material) {
  const g = new T.Group()
  g.add(new T.Mesh(tinted(loft(canopy, 32, .8, .3), cast), weathered()),
    new T.Mesh(loft(frame, 32, .35, .35), steel()), new T.Mesh(loft(bowl, 32, .8, .85), glass))
  // The socket that takes the arm, with its two clamping screws.
  rod(g, [0, .05, -.41], [0, .05, -.31], .056, steel(), 16)
  for (const s of [-1, 1]) rod(g, [s * .048, .075, -.385], [s * .066, .085, -.385], .009, rust(), 6)
  // Hinge at the neck end and the latch at the nose, holding the frame up to the canopy.
  for (const s of [-1, 1]) rod(g, [s * .03, -.008, -.212], [s * .08, -.008, -.212], .012, steel(), 8)
  box(g, [0, -.008, .342], [.042, .04, .018], rust())
  return g
}
