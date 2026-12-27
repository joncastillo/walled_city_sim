import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A split bamboo blind let down in front of a window: separate slats so light shows between them, three stitched
// tapes, a part of it still rolled at the foot, and the pole and hooks it hangs from. Origin: middle of the pole
// against the wall; the blind hangs down and faces +z.
export function bambooBlind(width: number, drop: number, seed: number, stand = .06) {
  const g = new T.Group(), r = random(seed * 7 + 1)
  const tones = ['#b39a6a', '#a68a58', '#bfa878', '#937a4e', '#c2ad80'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .7 }))
  const iron = aged('#3c3b34'), tape = new T.MeshLambertMaterial({ color: '#4c4636' })
  rod(g, [-width / 2 - .05, 0, stand], [width / 2 + .05, 0, stand], .018, tones[3], 8)
  for (const s of [-1, 1]) {
    rod(g, [s * (width / 2 + .02), .02, .006], [s * (width / 2 + .02), .02, stand], .007, iron, 6)
    box(g, [s * (width / 2 + .02), .02, .006], [.03, .06, .012], iron)
  }
  const sway = (y: number) => stand + .022 + Math.sin(y * 2.3 + seed) * .006
  let y = -.028
  for (; y > -drop + .09; y -= .022) {
    const slip = (r() - .5) * .016, lean = (r() - .5) * .006
    rod(g, [-width / 2 + slip, y + lean, sway(y)], [width / 2 + slip, y - lean, sway(y)], .0085, tones[Math.floor(r() * tones.length)], 6)
  }
  // The roll left at the foot.
  rod(g, [-width / 2 - .006, y - .03, sway(y)], [width / 2 + .006, y - .036, sway(y)], .042, tones[1], 12)
  for (const x of [-width * .36, 0, width * .36]) {
    for (let t = 0; t > y; t -= .2) box(g, [x, Math.max(y, t - .2) / 2 + t / 2, sway((t + Math.max(y, t - .2)) / 2) + .012], [.016, t - Math.max(y, t - .2) + .002, .003], tape)
    rod(g, [x, -.006, stand + .02], [x + .03, y - .14, sway(y) + .046], .0028, tape, 4)
  }
  return g
}
