import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { bowl } from './bowl'
import { once, rust, steel, weathered } from './finishes'
import { loft, tinted, type Section } from './shapes'

// A side-entry road lantern. Its neck points to -Z and its length runs to +Z; the seam between the cast canopy and
// the hinged frame below is at height 0. The form is the general one of the period, not a measured make.

// z, half width, bottom, widest line, top.
const canopy: Section[] = [
  [-.365, .05, .002, .05, .096], [-.29, .072, 0, .035, .108], [-.18, .14, 0, .018, .132], [0, .183, 0, .016, .142],
  [.18, .176, 0, .016, .126], [.3, .148, 0, .016, .1], [.38, .098, .002, .016, .068], [.41, .03, .008, .018, .034],
]
const frame: Section[] = [
  [-.215, .07, -.024, -.012, -.002], [-.19, .128, -.024, -.012, -.002], [0, .17, -.024, -.012, -.002],
  [.18, .164, -.024, -.012, -.002], [.29, .134, -.024, -.012, -.002], [.345, .07, -.024, -.012, -.002],
]

// Cut each corner twice, keeping the flat end faces for the socket and catch.
function rounded(profile: Section[]) {
  for (let pass = 0; pass < 2; pass++) {
    const next = [profile[0]]
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i]
      for (const t of [.25, .75]) next.push(a.map((value, k) => T.MathUtils.lerp(value, b[k], t)) as Section)
    }
    next.push(profile[profile.length - 1])
    profile = next
  }
  return profile
}

// Paler than the column where the sun and rain reach, dirty underneath and streaked from the crown.
const cast = (x: number, y: number, z: number): [number, number, number] => {
  const under = y < .025 ? .72 : 1
  const streak = y > .05 ? Math.max(0, Math.sin(x * 83 + z * 11) * Math.sin(z * 47 - x * 29) - .45) : 0
  const shade = 1.22 * under + streak * 1.1
  return [shade, shade, shade * .96]
}

const casting = once(() => tinted(loft(rounded(canopy), 32, .8, .3), cast))
const rim = once(() => loft(rounded(frame), 32, .35, .05))

export function lantern(glass: T.Material) {
  const g = new T.Group()
  g.add(new T.Mesh(casting(), weathered()), new T.Mesh(rim(), steel()), new T.Mesh(bowl(), glass))
  // The socket that takes the arm, with its two clamping screws.
  rod(g, [0, .05, -.41], [0, .05, -.31], .056, steel(), 16)
  for (const s of [-1, 1]) rod(g, [s * .048, .075, -.385], [s * .066, .085, -.385], .009, rust(), 6)
  // Hinge at the neck end and the latch at the nose, holding the frame up to the canopy.
  for (const s of [-1, 1]) rod(g, [s * .03, -.012, -.2266], [s * .068, -.012, -.2266], .0115, steel(), 12)
  box(g, [0, -.014, .3542], [.042, .026, .018], rust())
  return g
}
