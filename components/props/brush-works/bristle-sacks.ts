// Sacks of raw fibre at the brush works: two of the shared jute sacks, slumped against one another, fibre standing
// out of the open mouth of one and spilt round their feet, with an emptied sack folded in front. About .75 by .45,
// .58 high; floor at y = 0, back to -Z. Inferred.
import * as T from 'three'
import { sack } from '../sack'
import { parts } from './kit'

export function bristleSacks(seed = 1) {
  const p = parts(seed), { box, rod, rng } = p
  // The shared sack reaches .77 of its height below its middle.
  const full = new T.Group()
  sack(full, [-.19, .77 * .31, -.02], [.17, .31, .16], [0, .4, 0], seed)
  sack(full, [.19, .77 * .26, .01], [.165, .26, .15], [0, 2.6, .07], seed + 1)
  // Bundles of fibre stuffed head up in the second sack's mouth.
  const mouth = new T.Vector3(.09 * .165, .9 * .26, 0).applyEuler(new T.Euler(0, 2.6, .07)).add(new T.Vector3(.19, .77 * .26, .01))
  for (let i = 0; i < 260; i++) {
    const a = rng() * Math.PI * 2, near = Math.sqrt(rng()) * .035, lean = near * 2.4 + rng() * .02, high = .06 + rng() * .08
    const x = mouth.x + Math.cos(a) * near, z = mouth.z + Math.sin(a) * near
    rod(i % 5 ? 'bristle' : 'fibre', [x, mouth.y - .02, z], [x + Math.cos(a) * lean, mouth.y + high, z + Math.sin(a) * lean], .0017, 3, .0009)
  }
  for (const k of [-1, 1]) rod('cord', [mouth.x - .032, mouth.y + .045 + k * .004, mouth.z], [mouth.x + .032, mouth.y + .045, mouth.z + .01],
    .0026, 4)
  // An emptied sack folded over twice.
  box('sacking', [.27, .018, .15], [-.04, .011, .2], [0, .12, 0], .008)
  box('sacking', [.24, .016, .13], [-.03, .029, .197], [0, -.05, 0], .007)
  for (let i = 0; i < 170; i++) {
    const x = .05 + (rng() - .5) * .72, z = .14 + rng() * .2, turn = rng() * Math.PI, long = .025 + rng() * .04
    // The strands over the folded sack lie on top of it.
    const y = (x > -.17 && x < .09 && z > .12 && z < .26 ? .04 : .002) + (i % 5) * .0004
    rod(i % 4 ? 'bristle' : 'fibre', [x, y, z], [x + Math.cos(turn) * long, y, z + Math.sin(turn) * long], .0012, 3)
  }
  const g = p.build('bristle-sacks')
  g.add(full)
  return g
}
